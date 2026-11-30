# 移动大肥鱼 · DSH-Portable

把开源智能体框架 **[DeepSeek Harness (`dsh`)](https://github.com/deepseek-ai/deepseek-harness)** 装进任意 U 盘或移动硬盘，做成**零安装、零管理员权限、盘符自适应、不污染宿主机 C 盘、纯 API Key 驱动**的随身便携 AI 工作台。

> 插到任何一台 Windows 电脑上，双击即可游起来；拔掉硬盘不留痕。

## 核心特性

- **真正随插随用（盘符自适应）**：每次启动自动获取当前目录 `%~dp0`，动态绑定 `DSH_HOME`、`TMP/TEMP`、`NPM_CONFIG_CACHE` 与便携默认工作区 `workspace/`，无论盘符变成 `D:`、`F:`、`H:` 还是 `Z:` 都不报错。
- **自带绿色运行时（裸机可跑）**：随盘携带免安装 **Node.js v24** 与 `@deepseek-ai/dsh` 本体，宿主机无需安装 Node.js、Python 或任何 IDE。
- **纯 API Key，告别本机登录态绑定**：不依赖客户端 OAuth 或 Windows 本机 DPAPI 凭据，换任意生产机即插即用。
- **内置零依赖独立全文索引（SQLite FTS5）**：直接基于随身 Node.js v24 原生 `node:sqlite` + FTS5 + 中文双字切分，对 `knowledge/`、`dsh-home/skills/` 与 `workspace/` 建立全相对路径本地索引，并内置 `portable-index` 技能供 Agent 毫秒检索。
- **真机踩平 Windows 便携部署 3 大暗坑**：
  1. **修复外置 NTFS 盘沙箱 ACL 报错**（`SetNamedSecurityInfoW failed (Win32 5)`）：提供带备份与回滚的 `scripts/fix-portable-acl.ps1`，用通用 SID `*S-1-5-11` (`Authenticated Users`) 为隔离目录授予完全控制，一次修复、跨任意用户名 Windows 电脑通用。
  2. **根治 `cmd.exe` 的 `chcp 65001` 吞字符乱码**：全部 `.bat` 严格采用纯 ASCII + Windows CRLF（`.gitattributes` 强制锁定），中文横幅由随身 Node.js 输出。
  3. **完善命令行模式入口**：针对 `0.2.0-rc.2` 无内置 `tui` profile 的现状，`启动CLI终端.bat` 提供隔离环境便携命令行，内置 `dsh-run web`、`dsh-run headless`、`dsh-search`、`dsh-reindex` 四大快捷命令。

---

## 目录结构

```text
dsh-portable/
├── build-portable.ps1              # 一键在目标 U 盘 / 移动硬盘构建随身工作台
├── scripts/
│   └── fix-portable-acl.ps1        # 外置 NTFS 盘沙箱 ACL 备份、修复与回滚脚本
├── src/
│   ├── index_engine.mjs            # 纯 Node 24 FTS5 独立全文索引 & 工作区自适应同步
│   └── banner.mjs                  # 启动横幅输出
├── skills/
│   └── portable-index/SKILL.md     # 随身独立索引检索技能
├── templates/                      # 纯 ASCII+CRLF 启动脚本与初始知识模板
├── .gitattributes                  # 强制 *.bat 使用 CRLF
├── LICENSE                         # MIT
└── README.md
```

构建完成后，目标移动硬盘中将生成完全自包含的目录：

```text
<任意盘符>:\DSH-Portable\
├── 启动DeepSeekHarness.bat         # 双击启动 Web 图形工作台（推荐）
├── 启动CLI终端.bat                 # 双击打开隔离命令行（headless / 索引检索）
├── 重建独立索引.bat                # 放进新资料后双击重建 FTS5 索引与 INDEX.md
├── INDEX.md                        # 人类可读的随身总目录清单
├── runtime\nodejs\                 # 随身绿色 Node.js v24
├── app\                            # @deepseek-ai/dsh 本体
├── dsh-home\                       # 完全隔离的 DSH_HOME（配置、插件、skills、会话）
├── knowledge\                      # 随身知识库
├── index\                          # portable_index.db (SQLite FTS5) & manifest.json
├── tools\                          # 索引引擎与快捷命令脚本
└── workspace\                      # 盘符自适应默认工作区
```

---

## 快速构建你自己的“移动大肥鱼”

### 方式一：在线一键构建（推荐）

在 Windows PowerShell 中运行（自动拉取官方绿色 Node.js v24 与最新 `@deepseek-ai/dsh`）：

```powershell
powershell -ExecutionPolicy Bypass -File .\build-portable.ps1 -TargetDir "H:\DSH-Portable"
```

### 方式二：离线复用本机已有 Node.js 与 `dsh` 安装目录

```powershell
powershell -ExecutionPolicy Bypass -File .\build-portable.ps1 `
  -TargetDir "H:\DSH-Portable" `
  -NodeDir "D:\PortableApps\nodejs" `
  -DshAppDir "D:\dsh-install"
```

### 单独修复外置盘沙箱 ACL（`SetNamedSecurityInfoW failed Win32 5`）

如果你已有便携目录，只是在运行 PowerShell 工具时遇到 `SetNamedSecurityInfoW failed (Win32 5): grantWrite(...)`：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\fix-portable-acl.ps1 -PortableRoot "H:\DSH-Portable"
```

需要回滚 ACL 时：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\fix-portable-acl.ps1 -PortableRoot "H:\DSH-Portable" -Rollback
```

---

## 日常使用与安全建议

1. **首次启动配置 API Key**：双击 `启动DeepSeekHarness.bat`，等待浏览器自动打开带随机安全令牌的 Web 工作台，在设置中填入 DeepSeek（或任意兼容接口）的 API Key 即可。
2. **推荐使用限额子 Key**：移动硬盘可能接入多台电脑，建议专门创建带月度消费上限的独立 API Key。
3. **安全弹出硬盘**：拔出移动硬盘前请先关闭运行中的黑色命令行窗口，再使用 Windows“安全删除硬件”，避免 SQLite 索引库或会话写入中断。
4. **介质建议**：USB 机械硬盘可正常使用（冷启动约 5–15 秒）；若高频随身携带，推荐使用高速移动固态硬盘（NVMe SSD）或固态 U 盘，随机小文件加载速度可提升一个数量级。

## 致谢与许可

- 本项目为社区便携化包装工具，上游智能体框架来自 [DeepSeek AI / deepseek-harness](https://github.com/deepseek-ai/deepseek-harness)（MIT License）。
- 本仓库代码遵循 **MIT License** 开源，详见 [LICENSE](LICENSE)。
