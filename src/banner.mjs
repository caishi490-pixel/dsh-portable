import path from "node:path";

const mode = process.argv[2] || "web";
const root = process.env.DSH_PORTABLE_ROOT || path.resolve(process.cwd(), "..");
const home = process.env.DSH_HOME || path.join(root, "dsh-home");

if (mode === "web") {
  console.log("====================================================================");
  console.log("  移动大肥鱼 · DeepSeek Harness Portable (随身独立版)");
  console.log("  当前路径 : " + root);
  console.log("  DSH_HOME : " + home);
  console.log("  默认地址 : http://127.0.0.1:3080");
  console.log("====================================================================");
  console.log("");
  console.log("[启动中] 正在拉起 DeepSeek Harness Web UI（就绪后将自动打开浏览器）...");
  console.log("[提示]   关闭本窗口即停止服务；拔盘前请先关闭本窗口再安全弹出硬盘。");
  console.log("");
} else if (mode === "cli") {
  console.log("====================================================================");
  console.log("  移动大肥鱼 · DSH-Portable 便携命令行 (已隔离，零污染宿主机 C 盘)");
  console.log("  当前路径 : " + root);
  console.log("  DSH_HOME : " + home);
  console.log("====================================================================");
  console.log("  常用命令：");
  console.log('    dsh-run web                       启动 Web 图形工作台（推荐）');
  console.log('    dsh-run headless "你的任务描述"    在命令行直接执行一次 Agent 任务');
  console.log('    dsh-search "关键词"               毫秒检索随身独立 FTS5 索引库');
  console.log("    dsh-reindex                       重建随身独立索引库");
  console.log("====================================================================");
  console.log("");
} else if (mode === "reindex") {
  console.log("正在重建 移动大肥鱼 (DSH-Portable) 独立全文索引...");
}