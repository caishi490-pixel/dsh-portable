---
name: portable-index
description: 使用移动硬盘内置的零依赖独立 SQLite FTS5 全文索引检索随身知识库、技能文档与便携工作区内容。当需要查找已有资料、规范、笔记或确认硬盘里有哪些技能时优先使用。
---

# 随身独立索引检索（Portable Index）

本便携工作台自带纯 Node.js（Node v24 内置 `node:sqlite` FTS5）独立索引系统，全部采用相对路径，插到任何盘符均可离线毫秒检索。

## 检索命令

在工作台终端中直接运行（自动读取启动器注入的 `DSH_PORTABLE_ROOT`）：

```bat
"%DSH_PORTABLE_ROOT%\runtime\nodejs\node.exe" "%DSH_PORTABLE_ROOT%\tools\index_engine.mjs" search "你的关键词" 10
```

## 重建索引

向 `knowledge/`、`dsh-home/skills/` 或 `workspace/` 新增或修改文档后，执行：

```bat
"%DSH_PORTABLE_ROOT%\runtime\nodejs\node.exe" "%DSH_PORTABLE_ROOT%\tools\index_engine.mjs" rebuild
```

## 目录约定

- `INDEX.md`：人类可读的随身总目录清单（可直接浏览）
- `index/portable_index.db`：SQLite FTS5 独立全文索引库
- `index/manifest.json`：文档哈希与分类元数据
- `knowledge/`：随身知识库与长期参考资料
- `workspace/`：随身工作区（每次启动自动适配当前盘符）
