# 移动大肥鱼 · DSH-Portable

<p align="left">
  <a href="https://github.com/caishi490-pixel"><img src="https://img.shields.io/badge/Publisher-caishi490--pixel-181717?style=for-the-badge&logo=github&logoColor=white" alt="Publisher caishi490-pixel" /></a>
  <img src="https://img.shields.io/badge/Gemini-Google-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini" />
  <img src="assets/badge-codex.svg" alt="Codex OpenAI" />
  <img src="https://img.shields.io/badge/Claude-Anthropic-D97757?style=for-the-badge&logo=claude&logoColor=white" alt="Claude" />
  <img src="https://img.shields.io/badge/DeepSeek-Harness-4D6BFE?style=for-the-badge&logo=deepseek&logoColor=white" alt="DeepSeek Harness" />
</p>

```text
           ___
     ___.-'   '-.
    /  o         \   <-- 别看它胖，肚子里揣着完整 Node.js v24 + SQLite FTS5
   <     DSH      ><|
    \___      ___/   <-- 拔 U 盘不沾 C 盘一滴水，走哪游哪，深藏功与名
        `'--'`
```

> 正常人揣根 U 盘出门：装答辩 PPT、装简历、装大白菜 PE 救砖。  
> 你的 U 盘插进机房 / 甲方 / 网吧电脑：嗡的一声——一条重达 600 MB、满肚皮 `node_modules`、两眼泛着 API Key 金光的 **[DeepSeek Harness (`dsh`)](https://github.com/deepseek-ai/deepseek-harness)** 直接从 USB 口游了出来，反手开始干活。  
> 干完活关黑框、拔硬盘，留下一台连 `.dsh` 影儿都没见过的纯洁宿主机，仿佛刚才那条胖鱼只是显卡驱动做的一场春梦。

## 为什么叫「移动大肥鱼」？

- **`DSH`** = **D**eep**S**eek **H**arness = **大肥鱼**（挂上官方小鲸鱼余额组件，它甚至真有尾巴）。
- 把它从 C 盘老鱼缸连水（绿色 Node.js v24）、带鱼食（纯 API Key）、带水草（Skills + 本地 SQLite FTS5 全文索引）一起打包进移动硬盘 = **移动大肥鱼**。

---

## 为什么传统装法一换电脑就翻白肚？

| 传统部署的惨状 | 移动大肥鱼的从容 |
| :--- | :--- |
| **盘符老年痴呆**：家里住 `H:` 豪宅，去机房发配 `F:` 地下室，绝对路径当场心梗 | 每次睁眼先拿 `%~dp0` 摸一遍门牌号，动态绑定 `DSH_HOME` 和 `workspace\`，发配到 `Z:` 都能原地拎包入住 |
| **C 盘随地大小便**：干完活把聊天记录、记忆库和 `npm cache` 全拉在别人家 `C:\Users` 里，社死 | 自带随身猫砂盆（`dsh-home\` + `tmp\` + `cache\`），吃喝拉撒全在硬盘里解决，**零管理员权限、零 C 盘污染** |
| **扫码登录综合症**：借别人电脑急着改两行代码，客户端弹窗“请手机扫码并完成双因素认证” | **纯 API Key 投币式劳工**，不绑 OAuth、不吃 Windows 本机 DPAPI 锁，插上就能开工 |
| **裸机营养不良**：遇到连 Python 都没装、记事本就是最高级 IDE 的远古生产机，原地瘫痪 | 鱼肚子里自带 **Node.js v24**，全文索引直接白嫖 Node 24 原生 `node:sqlite` + FTS5 + 中文双字切分，自己就是便携发电站 |

---

## 出厂前已经替你挨过的三记真机毒打

以下全部是真机实测现场踩爆、又现场焊死的血泪坑：

### 毒打 ①：Windows 保安贴脸嘲讽 `SetNamedSecurityInfoW failed (Win32 5)`
鱼刚游进外置 NTFS 硬盘，摩拳擦掌想跑一句 PowerShell，结果被 Windows 保安一脚踹回水面：
> `SetNamedSecurityInfoW failed (Win32 5): grantWrite(H:\DSH-Portable\workspace)`

鱼委屈巴巴地汇报：“老板，我读写都好着呢，就是保安不让我碰键盘。”  
**真相**：外置 NTFS 硬盘默认只给普通用户 `Authenticated Users:(M)`（能看能摸，但不让改 ACL 门锁），而 `dsh` 启动沙箱前偏要动态改一次权限。  
**解法**：内置 `scripts/fix-portable-acl.ps1`，用中英文 Windows 通用通行证 `*S-1-5-11` 只给 `workspace` 和 `tmp` 办终身 VIP 门卡（自带原 ACL 备份 + 后悔药 `-Rollback`），**办一次，换十台不同用户名的电脑保安都得立正敬礼**。

### 毒打 ②：`cmd.exe` 的克苏鲁吃字魔术
谁能想到都 2026 年了，Windows 批处理只要带 UTF-8 中文 + `LF` 换行再执行一句 `chcp 65001`，`cmd.exe` 就会当场失智、字节偏移错位，把下一行嚼掉半截：
- `set "DSH_HOME=..."` → `'DSH_HOME' 不是内部或外部命令`
- `set "NPM_CONFIG_CACHE=..."` → `'ACHE' 不是内部或外部命令`
- `exit /b %ERRORLEVEL%` → `'EVEL' 不是内部或外部命令`

仿佛在命令行现场念咒召唤古神。  
**解法**：全仓 `.bat` 强制 **100% 纯 ASCII + CRLF**（用 `.gitattributes` 拿铁链锁死），所有中文台词外包给 Node.js 的 `src/banner.mjs` 念——**永远不要相信 `cmd.exe` 的中文阅读理解**。

### 毒打 ③：薛定谔的 `dsh tui`
`dsh --help` 里深情写着示例 `dsh tui`，你满怀期待双击进去，它冷漠回敬：
> `Error: dsh: profile "tui" does not exist`

合着写说明书的哥们和发包的哥们压根没在一个群里。  
**解法**：`启动CLI终端.bat` 直接改造成预配置隔离环境的便携驾驶舱，焊死四颗真能按的实体键：`dsh-run web`、`dsh-run headless`、`dsh-search`、`dsh-reindex`，绝不画饼。

---

## 30 秒把鱼装进你的硬盘（一键捞鱼）

### 方式一：在线一键构建（推荐）

在 Windows PowerShell 中执行（自动捞官方绿色 Node.js v24 + `@deepseek-ai/dsh`，顺手建好独立 FTS5 索引并给保安塞好 VIP 门卡）：

```powershell
powershell -ExecutionPolicy Bypass -File .\build-portable.ps1 -TargetDir "H:\DSH-Portable"
```

### 方式二：离线复用本机已有 Node.js 与 `dsh`

```powershell
powershell -ExecutionPolicy Bypass -File .\build-portable.ps1 `
  -TargetDir "H:\DSH-Portable" `
  -NodeDir "D:\PortableApps\nodejs" `
  -DshAppDir "D:\dsh-install"
```

### 只想单治外置盘的 `Win32 5` 沙箱报错？

```powershell
# 一键给保安发通行证（自动备份原 ACL）
powershell -ExecutionPolicy Bypass -File .\scripts\fix-portable-acl.ps1 -PortableRoot "H:\DSH-Portable"

# 后悔药：一键恢复原状
powershell -ExecutionPolicy Bypass -File .\scripts\fix-portable-acl.ps1 -PortableRoot "H:\DSH-Portable" -Rollback
```

---

## 装完之后，鱼桶内部解剖图

```text
<任意盘符>:\DSH-Portable\
├── 启动DeepSeekHarness.bat   # 双击放鱼（自动打开带随机安全令牌的 Web 工作台）
├── 启动CLI终端.bat           # 极客黑框驾驶舱（dsh-run / dsh-search / dsh-reindex）
├── 重建独立索引.bat          # 塞进新资料后双击，毫秒刷新 FTS5 索引与 INDEX.md
├── INDEX.md                  # 人类也能一眼看懂的随身目录清单
├── runtime\nodejs\           # 鱼自带的水（绿色 Node.js v24）
├── app\                      # 鱼本体（@deepseek-ai/dsh）
├── dsh-home\                 # 鱼的私人物品（配置、插件、Skills、凭据、会话）
├── knowledge\                # 随身知识水草（丢 .md/.txt/.json 进来随便搜）
├── index\                    # portable_index.db（全相对路径，换盘符永不失忆）
├── tools\                    # 索引引擎、中文横幅与快捷命令
└── workspace\                # 随身工作区（插哪台电脑自动认哪台的新盘符）
```

---

## 养鱼违禁事项（防翻车血泪版）

1. **别拿无限额主力 Key 喂鱼**：U 盘在人类历史上的平均存活周期是三个月。丢盘事小，别人捡到你的大肥鱼连夜刷完一亿 Token 让你账单比鱼还肥事大——请专门配一张**带消费上限的零花钱子 Key**。
2. **别趁鱼还在冒泡时硬扯 USB 线**：拔盘前先关黑色控制台窗口，再点“安全删除硬件”。强拔线等于直接把鱼缸砸地板上，SQLite 索引库当场脑震荡。
3. **机械盘能游，固态盘起飞**：插在 USB 机械硬盘上冷启动前 5–15 秒，胖鱼需要缓缓翻个身把 26,687 个 `node_modules` 小文件咽下去，进了 Web UI 就丝滑了；换一根高速固态 U 盘 / NVMe SSD，大肥鱼直接进化成涡轮增压赛博旗鱼。
4. **友情提示**：千万别把 NTFS 移动硬盘直接怼进 iPhone 企图往里拷东西，iPhone 会礼貌地告诉你“只读”，并让你陷入三分钟的人生沉思。*(别问我们怎么知道的。)*

## 联合发布人（本鱼塘幕后全体作案成员）

<p align="left">
  <a href="https://github.com/caishi490-pixel"><img src="https://img.shields.io/badge/鱼塘主-caishi490--pixel-181717?style=for-the-badge&logo=github&logoColor=white" alt="caishi490-pixel" /></a>
  <img src="https://img.shields.io/badge/Gemini-现场捞鱼与写桶-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini" />
  <img src="assets/badge-codex.svg" alt="Codex OpenAI" />
  <img src="https://img.shields.io/badge/Claude-毒舌架构把关-D97757?style=for-the-badge&logo=claude&logoColor=white" alt="Claude" />
  <img src="https://img.shields.io/badge/DeepSeek-本鱼本人-4D6BFE?style=for-the-badge&logo=deepseek&logoColor=white" alt="DeepSeek" />
</p>

- **鱼塘主**：[@caishi490-pixel](https://github.com/caishi490-pixel)（提出“把大肥鱼塞进移动硬盘”的始作俑者）
- **Gemini**：全套便携启动器、FTS5 独立索引、现场排雷与搞笑文档执笔
- **Codex (OpenAI)**：本地开发日常并肩作战与自动化工具链协作伙伴
- **Claude (Anthropic)**：高冷毒舌的架构审查与工程洁癖督导
- **DeepSeek Harness**：被装进桶里到处串门、顺便自己报错提醒修 ACL 的大肥鱼本人

## 致谢与许可

- 本项目为社区便携化包装与踩坑工具集，上游智能体框架来自 [DeepSeek AI / deepseek-harness](https://github.com/deepseek-ai/deepseek-harness)（MIT License）。
- 本仓库代码遵循 **MIT License** 开源，详见 [LICENSE](LICENSE)。
