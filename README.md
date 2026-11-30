# 移动大肥鱼 · DSH-Portable

<p align="left">
  <a href="https://github.com/caishi490-pixel"><img src="https://img.shields.io/badge/Publisher-caishi490--pixel-181717?style=for-the-badge&logo=github&logoColor=white" alt="Publisher caishi490-pixel" /></a>
  <img src="https://img.shields.io/badge/Gemini-Google-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini" />
  <img src="assets/badge-codex.svg" alt="Codex OpenAI" />
  <img src="https://img.shields.io/badge/Claude-Anthropic-D97757?style=for-the-badge&logo=claude&logoColor=white" alt="Claude" />
  <img src="https://img.shields.io/badge/DeepSeek-Harness-4D6BFE?style=for-the-badge&logo=deepseek&logoColor=white" alt="DeepSeek Harness" />
</p>

> 别人带 U 盘是装 PPT、装简历、装 PE 救砖；  
> 你带 U 盘是把一整条会写代码、带记忆库、还会自己查资料的 **[DeepSeek Harness (`dsh`)](https://github.com/deepseek-ai/deepseek-harness)** 塞进移动硬盘到处串门。  
> **插哪台 Windows 就在哪台电脑里原地游起来，拔盘走人连 C 盘一滴水都不沾。**

## 为什么叫「移动大肥鱼」？

- **`DSH`** = **D**eep**S**eek **H**arness = **大肥鱼**（官方小鲸鱼余额组件一挂，它甚至还真长着鱼尾巴）。
- 把它从 C 盘老鱼缸连水（绿色 Node.js v24）、带鱼食（纯 API Key）、带水草（Skills + 本地 SQLite FTS5 全文索引）整体打包进 U 盘 / 移动硬盘 = **移动大肥鱼**。

---

## 这只赛博鱼桶帮你避开了哪些让人血压飙升的坑？

| 你以为会发生的事 | 移动大肥鱼的实际表现 |
| :--- | :--- |
| 换台电脑盘符从 `H:` 变成 `D:`，环境当场暴毙 | 每次双击先用 `%~dp0` 认门牌号，自动把 `DSH_HOME`、缓存、工作区全锁在当前盘符，插成 `Z:` 照样活蹦乱跳 |
| 在机房 / 甲方电脑跑完留一地配置和聊天记录，社死 | `DSH_HOME` / `TMP` / `NPM_CONFIG_CACHE` 全部关在硬盘内部，**零管理员权限、零 C 盘污染**，拔盘不留痕 |
| 换台电脑就弹窗“请重新扫码登录” | **纯 API Key 驱动**，不绑客户端 OAuth，不吃 Windows 本机 DPAPI 锁，插上就能干活 |
| 对方电脑啥开发软件都没装，连 Python 都没有 | 随盘自带 **绿色 Node.js v24**；全文索引直接白嫖 Node 24 原生内置 `node:sqlite` + FTS5 + 中文双字切分，零外部依赖 |

### 附赠三块真机踩出来的“祖传防雷护甲”

1. **专治外置 NTFS 盘沙箱报错 `SetNamedSecurityInfoW failed (Win32 5)`**  
   移动硬盘默认只继承 `Authenticated Users:(M)`，没有修改 ACL 权限，大肥鱼一想开 PowerShell 沙箱就被 Windows 当场拷打。仓库内置 `scripts/fix-portable-acl.ps1`，用中英文 Windows 通用 SID `*S-1-5-11` 一键只给 `workspace` 和 `tmp` 开光（自带备份与后悔药 `-Rollback`），**修一次，插任意不同用户名的 Windows 电脑全通用**。
2. **专治 `cmd.exe` 的 `chcp 65001` 灵异吞字事件**  
   Windows 批处理一旦混了 UTF-8 + LF 换行再切代码页，`cmd.exe` 重读偏移会直接把下一行命令嚼掉半截（让你喜提 `'DSH_HOME' 不是内部或外部命令` 这种抽象报错）。本仓库全部 `.bat` 强制 **纯 ASCII + CRLF**（由 `.gitattributes` 焊死），中文台词全外包给 Node.js 念，彻底告别玄学乱码。
3. **专治 `0.2.0-rc.2` 里的“幽灵 TUI”**  
   官方 `--help` 里写着 `dsh tui`，实际一跑报错告诉你压根没打这个包。`启动CLI终端.bat` 直接给你拉起配好隔离环境的便携命令行，内置四件套：`dsh-run web`、`dsh-run headless`、`dsh-search`、`dsh-reindex`。

---

## 30 秒把鱼装进你的硬盘（一键构建）

### 方式一：在线一键捞鱼（推荐）

在 Windows PowerShell 中执行（自动下载官方绿色 Node.js v24 并安装 `@deepseek-ai/dsh`，自动建好 FTS5 索引和跨机沙箱 ACL）：

```powershell
powershell -ExecutionPolicy Bypass -File .\build-portable.ps1 -TargetDir "H:\DSH-Portable"
```

### 方式二：离线复用本机现成的 Node.js 与 `dsh`

```powershell
powershell -ExecutionPolicy Bypass -File .\build-portable.ps1 `
  -TargetDir "H:\DSH-Portable" `
  -NodeDir "D:\PortableApps\nodejs" `
  -DshAppDir "D:\dsh-install"
```

### 只想单修外置盘的 `Win32 5` 沙箱报错？

```powershell
# 一键修复（自动备份原 ACL）
powershell -ExecutionPolicy Bypass -File .\scripts\fix-portable-acl.ps1 -PortableRoot "H:\DSH-Portable"

# 后悔药：一键还原原 ACL
powershell -ExecutionPolicy Bypass -File .\scripts\fix-portable-acl.ps1 -PortableRoot "H:\DSH-Portable" -Rollback
```

---

## 装完之后，硬盘里长这样

```text
<任意盘符>:\DSH-Portable\
├── 启动DeepSeekHarness.bat   # 双击放鱼（自动弹带随机安全令牌的 Web 工作台）
├── 启动CLI终端.bat           # 极客黑框模式（内置 dsh-run / dsh-search / dsh-reindex）
├── 重建独立索引.bat          # 塞进新文档后双击，毫秒刷新 FTS5 索引与 INDEX.md
├── INDEX.md                  # 人类也能一眼看懂的随身目录清单
├── runtime\nodejs\           # 鱼自带的水（绿色 Node.js v24）
├── app\                      # 鱼本体（@deepseek-ai/dsh）
├── dsh-home\                 # 鱼的私人物品（配置、插件、Skills、凭据、会话）
├── knowledge\                # 随身知识水草（丢 .md/.txt/.json 进来随便搜）
├── index\                    # portable_index.db（全相对路径，换盘符永不失忆）
├── tools\                    # 索引引擎与便携快捷命令
└── workspace\                # 随身工作区（换一台电脑自动更新成新盘符）
```

---

## 仓库源码结构

```text
dsh-portable/
├── build-portable.ps1              # 一键构建脚本
├── scripts/fix-portable-acl.ps1    # 外置 NTFS 盘沙箱 ACL 修复与回滚
├── src/
│   ├── index_engine.mjs            # 纯 Node 24 SQLite FTS5 索引引擎 & 工作区盘符同步
│   └── banner.mjs                  # 负责好好说中文的启动横幅
├── skills/portable-index/SKILL.md  # 教大肥鱼自己查随身索引的技能
├── templates/                      # 纯 ASCII+CRLF 批处理启动器与默认文档
├── .gitattributes                  # 焊死 *.bat = CRLF
└── LICENSE                         # MIT
```

---

## 养鱼须知（防翻车指南）

1. **给随身鱼配一张限额子 API Key**：移动硬盘走南闯北，别把无限额主力 Key 塞进去——万一硬盘丢了，账单可能会比鱼还肥。
2. **别趁鱼还在冒泡时硬拔 USB**：拔盘前请先关掉黑色控制台窗口，再用 Windows“安全删除硬件”，不然 SQLite 索引库容易呛水。
3. **关于硬盘速度**：USB 机械硬盘完全能游，只是冷启动前 5–15 秒像刚睡醒的胖鱼，进了 Web UI 就顺滑了；换成高速 NVMe 移动固态 SSD（或固态 U 盘）直接进化成赛博旗鱼，秒开。

## 发布人与全球 AI 生态全家福

**核心发布与协作**：[@caishi490-pixel](https://github.com/caishi490-pixel) × **Gemini** × **Codex (OpenAI)** × **Claude (Anthropic)** × **DeepSeek Harness**

*(顺便把这颗星球上几乎所有能叫上名字的 AI 伙伴都请来合张影——反正 DeepSeek Harness 支持多协议 API 接入，四海之内皆鱼友)*

<p align="left">
  <a href="https://github.com/caishi490-pixel"><img src="https://img.shields.io/badge/Publisher-caishi490--pixel-181717?style=for-the-badge&logo=github&logoColor=white" alt="caishi490-pixel" /></a>
  <img src="https://img.shields.io/badge/Gemini-Google-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini" />
  <img src="assets/badge-codex.svg" alt="Codex OpenAI" />
  <img src="https://img.shields.io/badge/Claude-Anthropic-D97757?style=for-the-badge&logo=claude&logoColor=white" alt="Claude" />
  <img src="https://img.shields.io/badge/DeepSeek-AI-4D6BFE?style=for-the-badge&logo=deepseek&logoColor=white" alt="DeepSeek" />
  <img src="https://img.shields.io/badge/Qwen-通义千问-615CED?style=for-the-badge&logo=qwen&logoColor=white" alt="Qwen" />
  <img src="https://img.shields.io/badge/Kimi-Moonshot-111111?style=for-the-badge&logo=kimi&logoColor=white" alt="Kimi" />
  <img src="https://img.shields.io/badge/MiniMax-AI-E94E77?style=for-the-badge&logo=minimax&logoColor=white" alt="MiniMax" />
  <img src="https://img.shields.io/badge/Doubao-ByteDance-3C8CFF?style=for-the-badge&logo=bytedance&logoColor=white" alt="ByteDance" />
  <img src="https://img.shields.io/badge/ERNIE-Baidu-2932E1?style=for-the-badge&logo=baidu&logoColor=white" alt="Baidu" />
  <img src="https://img.shields.io/badge/Llama-Meta-0467DF?style=for-the-badge&logo=meta&logoColor=white" alt="Meta Llama" />
  <img src="https://img.shields.io/badge/Grok-xAI-000000?style=for-the-badge&logo=x&logoColor=white" alt="xAI Grok" />
  <img src="https://img.shields.io/badge/Mistral-AI-FA520F?style=for-the-badge&logo=mistralai&logoColor=white" alt="Mistral AI" />
  <img src="https://img.shields.io/badge/Perplexity-AI-1FB8CD?style=for-the-badge&logo=perplexity&logoColor=white" alt="Perplexity" />
  <img src="https://img.shields.io/badge/Hugging_Face-Hub-FFD21E?style=for-the-badge&logo=huggingface&logoColor=black" alt="Hugging Face" />
  <img src="https://img.shields.io/badge/OpenRouter-API-6366F1?style=for-the-badge&logo=openrouter&logoColor=white" alt="OpenRouter" />
  <img src="https://img.shields.io/badge/NVIDIA-NIM-76B900?style=for-the-badge&logo=nvidia&logoColor=white" alt="NVIDIA" />
  <img src="https://img.shields.io/badge/GitHub-Copilot-24292F?style=for-the-badge&logo=githubcopilot&logoColor=white" alt="GitHub Copilot" />
  <img src="https://img.shields.io/badge/Cursor-IDE-1E1E1E?style=for-the-badge&logo=cursor&logoColor=white" alt="Cursor" />
  <img src="https://img.shields.io/badge/Windsurf-IDE-09B6A2?style=for-the-badge&logo=windsurf&logoColor=white" alt="Windsurf" />
  <img src="https://img.shields.io/badge/Ollama-Local-222222?style=for-the-badge&logo=ollama&logoColor=white" alt="Ollama" />
  <img src="https://img.shields.io/badge/MCP-Protocol-3B82F6?style=for-the-badge&logo=modelcontextprotocol&logoColor=white" alt="MCP" />
</p>

## 致谢与许可

- 本项目为社区便携化包装与踩坑工具集，上游核心智能体框架来自 [DeepSeek AI / deepseek-harness](https://github.com/deepseek-ai/deepseek-harness)（MIT License）。
- 本仓库遵循 **MIT License** 开源，详见 [LICENSE](LICENSE)。
