#!/usr/bin/env node
/**
 * DSH-Portable 独立全文索引与盘符自适应工作区同步引擎
 * 仅依赖随身 Node.js v24 内置模块 (node:sqlite / node:fs / node:path)，零外部依赖、零绝对路径绑定。
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const INDEX_DIR = path.join(ROOT, "index");
const DB_PATH = path.join(INDEX_DIR, "portable_index.db");
const MANIFEST_PATH = path.join(INDEX_DIR, "manifest.json");
const INDEX_MD_PATH = path.join(ROOT, "INDEX.md");

const SCAN_ROOTS = [
  { rel: "knowledge", category: "knowledge" },
  { rel: path.join("dsh-home", "skills"), category: "skills" },
  { rel: "workspace", category: "workspace" },
];

const TEXT_EXTS = new Set([
  ".md", ".txt", ".json", ".yaml", ".yml", ".toml",
  ".js", ".mjs", ".cjs", ".ts", ".py", ".ps1", ".bat", ".sh", ".html", ".css",
]);

const SKIP_DIRS = new Set([
  "node_modules", ".git", ".venv", "venv", "__pycache__", "dist", "build", "cache", "tmp",
]);

const MAX_FILE_BYTES = 1024 * 1024 * 2; // 2 MB per text file

function toPosixRel(absPath) {
  return path.relative(ROOT, absPath).split(path.sep).join("/");
}

function sha256Text(text) {
  return crypto.createHash("sha256").update(text, "utf8").digest("hex").slice(0, 16);
}

function extractTitle(content, fallbackName) {
  const lines = content.split(/\r?\n/);
  for (const line of lines.slice(0, 25)) {
    const m = line.match(/^\s*#\s+(.+?)\s*$/);
    if (m) return m[1].trim();
  }
  const fm = content.match(/^---[\s\S]*?^name:\s*(.+?)\s*$/m);
  if (fm) return fm[1].trim();
  return fallbackName;
}

/**
 * 为中文/英文混合文本生成双字切分索引串，确保 FTS5 对中文子串同样精准命中。
 */
function tokenizeForFts(text) {
  const normalized = text.replace(/\s+/g, " ").trim();
  const cjkTokens = [];
  const runs = normalized.match(/[\u4e00-\u9fff]{2,}/g) || [];
  for (const run of runs) {
    for (let i = 0; i < run.length - 1; i++) {
      cjkTokens.push(run.slice(i, i + 2));
    }
  }
  return normalized + (cjkTokens.length ? "\n" + cjkTokens.join(" ") : "");
}

function walkFiles(dirPath, category, out) {
  if (!fs.existsSync(dirPath)) return;
  let entries;
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name.startsWith(".credentials")) continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkFiles(full, category, out);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!TEXT_EXTS.has(ext)) continue;
      let stat;
      try {
        stat = fs.statSync(full);
      } catch {
        continue;
      }
      if (stat.size === 0 || stat.size > MAX_FILE_BYTES) continue;
      out.push({
        absPath: full,
        relPath: toPosixRel(full),
        category,
        size: stat.size,
        mtimeMs: Math.round(stat.mtimeMs),
      });
    }
  }
}

function ensurePortableWorkspace() {
  const storagesDir = path.join(ROOT, "dsh-home", "storages");
  const wsDir = path.join(ROOT, "workspace");
  fs.mkdirSync(storagesDir, { recursive: true });
  fs.mkdirSync(wsDir, { recursive: true });

  const wsFile = path.join(storagesDir, "workspace.json");
  const PORTABLE_ID = "portable-dsh-workspace-0001";
  const nowIso = new Date().toISOString();

  let data = null;
  if (fs.existsSync(wsFile)) {
    try {
      data = JSON.parse(fs.readFileSync(wsFile, "utf8"));
    } catch {
      data = null;
    }
  }

  if (!data || !data.tables || !data.tables.workspaces) {
    data = {
      unit: { name: "workspace", version: 2 },
      global: { initialized: true, workspaceIds: [PORTABLE_ID], archivedSessionIds: [] },
      tables: { workspaces: {} },
    };
  }

  const existing = data.tables.workspaces[PORTABLE_ID];
  data.tables.workspaces[PORTABLE_ID] = {
    path: wsDir,
    title: "Portable Workspace",
    sessionIds: existing?.sessionIds ?? [],
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
  };

  if (!Array.isArray(data.global.workspaceIds)) {
    data.global.workspaceIds = [];
  }
  if (!data.global.workspaceIds.includes(PORTABLE_ID)) {
    data.global.workspaceIds.unshift(PORTABLE_ID);
  }

  fs.writeFileSync(wsFile, JSON.stringify(data, null, 2) + "\n", "utf8");
  return wsDir;
}

function rebuildIndex() {
  fs.mkdirSync(INDEX_DIR, { recursive: true });
  const files = [];

  // Root README if present
  const readmePath = path.join(ROOT, "README.md");
  if (fs.existsSync(readmePath)) {
    const st = fs.statSync(readmePath);
    files.push({
      absPath: readmePath,
      relPath: "README.md",
      category: "root",
      size: st.size,
      mtimeMs: Math.round(st.mtimeMs),
    });
  }

  for (const item of SCAN_ROOTS) {
    walkFiles(path.join(ROOT, item.rel), item.category, files);
  }
  files.sort((a, b) => a.relPath.localeCompare(b.relPath));

  const tmpDb = DB_PATH + ".tmp";
  if (fs.existsSync(tmpDb)) fs.unlinkSync(tmpDb);

  const db = new DatabaseSync(tmpDb);
  db.exec(`
    CREATE TABLE docs (
      rel_path TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      size INTEGER NOT NULL,
      mtime_ms INTEGER NOT NULL,
      sha TEXT NOT NULL,
      preview TEXT NOT NULL,
      content TEXT NOT NULL
    );
    CREATE VIRTUAL TABLE docs_fts USING fts5(
      rel_path,
      category,
      title,
      tokens,
      tokenize = 'unicode61'
    );
  `);

  const insertDoc = db.prepare(
    "INSERT INTO docs (rel_path, category, title, size, mtime_ms, sha, preview, content) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  );
  const insertFts = db.prepare(
    "INSERT INTO docs_fts (rel_path, category, title, tokens) VALUES (?, ?, ?, ?)"
  );

  const manifestEntries = [];
  const byCategory = new Map();

  for (const f of files) {
    let raw;
    try {
      raw = fs.readFileSync(f.absPath, "utf8");
    } catch {
      continue;
    }
    const title = extractTitle(raw, path.basename(f.relPath));
    const preview = raw.replace(/\s+/g, " ").trim().slice(0, 180);
    const sha = sha256Text(raw);
    const tokens = tokenizeForFts(`${f.relPath}\n${title}\n${raw}`);

    insertDoc.run(f.relPath, f.category, title, f.size, f.mtimeMs, sha, preview, raw);
    insertFts.run(f.relPath, f.category, title, tokens);

    const entry = {
      rel_path: f.relPath,
      category: f.category,
      title,
      size: f.size,
      mtime_ms: f.mtimeMs,
      sha,
    };
    manifestEntries.push(entry);
    if (!byCategory.has(f.category)) byCategory.set(f.category, []);
    byCategory.get(f.category).push(entry);
  }

  db.close();
  fs.renameSync(tmpDb, DB_PATH);

  const manifest = {
    schema: "dsh-portable-index.v1",
    built_at: new Date().toISOString(),
    doc_count: manifestEntries.length,
    categories: Object.fromEntries([...byCategory.entries()].map(([k, v]) => [k, v.length])),
    entries: manifestEntries,
  };
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", "utf8");

  const mdLines = [
    "# DSH-Portable 独立索引总目录",
    "",
    `> 最近重建：${manifest.built_at} ｜ 收录文档：**${manifest.doc_count}** 篇 ｜ 索引库：\`index/portable_index.db\`（全相对路径，换盘符不失效）`,
    "",
    "## 快速检索命令",
    "",
    "```bat",
    'runtime\\nodejs\\node.exe tools\\index_engine.mjs search "关键词"',
    "```",
    "",
  ];

  const order = ["root", "knowledge", "skills", "workspace"];
  const labels = {
    root: "根说明文档",
    knowledge: "随身知识库 (knowledge/)",
    skills: "随身技能库 (dsh-home/skills/)",
    workspace: "便携工作区 (workspace/)",
  };

  for (const cat of order) {
    const list = byCategory.get(cat) || [];
    mdLines.push(`## ${labels[cat] || cat} (${list.length})`);
    mdLines.push("");
    if (list.length === 0) {
      mdLines.push("- *(暂无文档，直接放 `.md`/`.txt`/`.json` 进来后双击 `重建独立索引.bat` 即可)*");
    } else {
      for (const item of list) {
        mdLines.push(`- \`${item.rel_path}\` — ${item.title} (${(item.size / 1024).toFixed(1)} KB)`);
      }
    }
    mdLines.push("");
  }

  fs.writeFileSync(INDEX_MD_PATH, mdLines.join("\n"), "utf8");
  console.log(`[INDEX] Rebuilt OK: ${manifest.doc_count} docs -> index/portable_index.db & INDEX.md`);
}

function makeSnippet(content, query) {
  const lower = content.toLowerCase();
  const qLower = query.toLowerCase().trim();
  const idx = lower.indexOf(qLower);
  if (idx === -1) return content.replace(/\s+/g, " ").trim().slice(0, 160);
  const start = Math.max(0, idx - 50);
  const end = Math.min(content.length, idx + qLower.length + 110);
  return (start > 0 ? "..." : "") + content.slice(start, end).replace(/\s+/g, " ").trim() + (end < content.length ? "..." : "");
}

function searchIndex(query, limit = 10) {
  if (!fs.existsSync(DB_PATH)) {
    rebuildIndex();
  }
  const q = query.trim();
  if (!q) {
    console.error("Usage: node tools/index_engine.mjs search <query> [limit]");
    process.exit(1);
  }

  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  const results = new Map();

  // 1) FTS5 search using tokenized query terms
  const terms = [];
  const rawTerms = q.split(/\s+/).filter(Boolean);
  for (const t of rawTerms) {
    if (/^[\u4e00-\u9fff]{2,}$/.test(t)) {
      for (let i = 0; i < t.length - 1; i++) terms.push(`"${t.slice(i, i + 2).replace(/"/g, "")}"`);
    } else {
      terms.push(`"${t.replace(/"/g, "")}"`);
    }
  }

  if (terms.length > 0) {
    try {
      const ftsQuery = terms.join(" AND ");
      const rows = db.prepare(`
        SELECT d.rel_path, d.category, d.title, d.content, bm25(docs_fts) AS rank
        FROM docs_fts
        JOIN docs d ON d.rel_path = docs_fts.rel_path
        WHERE docs_fts MATCH ?
        ORDER BY rank
        LIMIT ?
      `).all(ftsQuery, limit);
      for (const r of rows) {
        results.set(r.rel_path, {
          rel_path: r.rel_path,
          category: r.category,
          title: r.title,
          snippet: makeSnippet(r.content, q),
          match: "fts5",
        });
      }
    } catch {
      // Fallback to substring scan below
    }
  }

  // 2) Substring fallback to guarantee exact CJK/symbol recall
  if (results.size < limit) {
    const likePattern = `%${q}%`;
    const rows = db.prepare(`
      SELECT rel_path, category, title, content
      FROM docs
      WHERE rel_path LIKE ? OR title LIKE ? OR content LIKE ?
      LIMIT ?
    `).all(likePattern, likePattern, likePattern, limit);
    for (const r of rows) {
      if (!results.has(r.rel_path)) {
        results.set(r.rel_path, {
          rel_path: r.rel_path,
          category: r.category,
          title: r.title,
          snippet: makeSnippet(r.content, q),
          match: "substring",
        });
      }
    }
  }

  db.close();
  const list = [...results.values()].slice(0, limit);
  console.log(JSON.stringify({ query: q, total: list.length, root: ROOT, hits: list }, null, 2));
}

const [, , cmd, ...rest] = process.argv;
if (cmd === "rebuild") {
  rebuildIndex();
} else if (cmd === "init-workspace") {
  const ws = ensurePortableWorkspace();
  console.log(`[WORKSPACE] Bound portable workspace -> ${ws}`);
} else if (cmd === "search") {
  const query = rest[0] || "";
  const limit = Number(rest[1] || 10);
  searchIndex(query, Number.isFinite(limit) ? limit : 10);
} else {
  console.log("Usage:");
  console.log("  node tools/index_engine.mjs rebuild");
  console.log("  node tools/index_engine.mjs init-workspace");
  console.log('  node tools/index_engine.mjs search "<query>" [limit]');
}
