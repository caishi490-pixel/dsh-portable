<#
.SYNOPSIS
    一键在目标 U 盘 / 移动硬盘构建“移动大肥鱼 (DSH-Portable)”随身独立版。
.PARAMETER TargetDir
    目标安装路径，例如 H:\DSH-Portable
.PARAMETER NodeDir
    可选。复用本机已有的绿色 Node.js v24+ 目录；留空则自动下载官方 Windows x64 zip。
.PARAMETER NodeVersion
    在线下载的 Node.js 版本，默认 24.19.0（需 >= 22.5 以内置 node:sqlite FTS5）。
.PARAMETER DshAppDir
    可选。复用本机已安装 @deepseek-ai/dsh 的目录（离线构建）；留空则使用随身 npm 安装。
.PARAMETER DshVersion
    在线安装时的 @deepseek-ai/dsh 版本标签，默认 latest。
.PARAMETER SkipAclFix
    跳过外置 NTFS 盘沙箱 ACL 自动修复。
#>
param(
    [Parameter(Mandatory = $true)]
    [string]$TargetDir,

    [string]$NodeDir = '',
    [string]$NodeVersion = '24.19.0',
    [string]$DshAppDir = '',
    [string]$DshVersion = 'latest',
    [switch]$SkipAclFix
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$Target = $TargetDir.TrimEnd('\')

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  Building DSH-Portable (移动大肥鱼) -> $Target" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

$dirs = @(
    "$Target\runtime\nodejs",
    "$Target\app",
    "$Target\dsh-home",
    "$Target\dsh-home\skills\portable-index",
    "$Target\dsh-home\profiles",
    "$Target\dsh-home\storages",
    "$Target\knowledge",
    "$Target\index",
    "$Target\tools",
    "$Target\workspace",
    "$Target\cache\npm",
    "$Target\tmp"
)
foreach ($d in $dirs) {
    New-Item -ItemType Directory -Path $d -Force | Out-Null
}

# 1. Portable Node.js runtime
if ($NodeDir -and (Test-Path -LiteralPath (Join-Path $NodeDir 'node.exe'))) {
    Write-Host "[1/5] Copying local Node.js from $NodeDir ..."
    & robocopy.exe $NodeDir "$Target\runtime\nodejs" /E /R:2 /W:2 /NP /NFL /NDL /MT:4 | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Failed to copy Node.js (robocopy exit $LASTEXITCODE)" }
} else {
    $zipName = "node-v$NodeVersion-win-x64.zip"
    $url = "https://nodejs.org/dist/v$NodeVersion/$zipName"
    $tmpZip = Join-Path "$Target\tmp" $zipName
    $tmpExtract = Join-Path "$Target\tmp" "node-extract"
    Write-Host "[1/5] Downloading official portable Node.js $NodeVersion from $url ..."
    Invoke-WebRequest -Uri $url -OutFile $tmpZip
    if (Test-Path -LiteralPath $tmpExtract) { Remove-Item -LiteralPath $tmpExtract -Recurse -Force }
    Expand-Archive -Path $tmpZip -DestinationPath $tmpExtract -Force
    $inner = Get-ChildItem -LiteralPath $tmpExtract -Directory | Select-Object -First 1
    & robocopy.exe $inner.FullName "$Target\runtime\nodejs" /E /R:2 /W:2 /NP /NFL /NDL /MT:4 | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Failed to deploy Node.js (robocopy exit $LASTEXITCODE)" }
    Remove-Item -LiteralPath $tmpZip, $tmpExtract -Recurse -Force -ErrorAction SilentlyContinue
}

$NodeExe = Join-Path "$Target\runtime\nodejs" 'node.exe'
$NpmCmd = Join-Path "$Target\runtime\nodejs" 'npm.cmd'
if (-not (Test-Path -LiteralPath $NodeExe)) { throw "node.exe missing at $NodeExe" }
Write-Host ("      Portable Node.js ready: " + (& $NodeExe -v))

# 2. DeepSeek Harness (@deepseek-ai/dsh)
if ($DshAppDir -and (Test-Path -LiteralPath (Join-Path $DshAppDir 'node_modules\@deepseek-ai\dsh\lib\bin.js'))) {
    Write-Host "[2/5] Copying local @deepseek-ai/dsh app from $DshAppDir ..."
    & robocopy.exe $DshAppDir "$Target\app" /E /R:2 /W:2 /NP /NFL /NDL /MT:4 | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Failed to copy dsh app (robocopy exit $LASTEXITCODE)" }
} else {
    Write-Host "[2/5] Installing @deepseek-ai/dsh@$DshVersion into $Target\app ..."
    $env:PATH = "$Target\runtime\nodejs;$env:PATH"
    $env:NPM_CONFIG_CACHE = "$Target\cache\npm"
    Push-Location "$Target\app"
    try {
        if (-not (Test-Path -LiteralPath 'package.json')) {
            '{"name":"dsh-portable-app","private":true}' | Set-Content -Path 'package.json' -Encoding UTF8
        }
        & $NpmCmd install --no-audit --no-fund "@deepseek-ai/dsh@$DshVersion"
        if ($LASTEXITCODE -ne 0) { throw "npm install @deepseek-ai/dsh failed ($LASTEXITCODE)" }
    } finally {
        Pop-Location
    }
}

# 3. Deploy portable engine, launchers, skills, and initial knowledge
Write-Host "[3/5] Deploying launchers, index engine, and portable-index skill..."
Copy-Item -LiteralPath "$RepoRoot\src\index_engine.mjs" -Destination "$Target\tools\index_engine.mjs" -Force
Copy-Item -LiteralPath "$RepoRoot\src\banner.mjs" -Destination "$Target\tools\banner.mjs" -Force
Copy-Item -LiteralPath "$RepoRoot\skills\portable-index\SKILL.md" -Destination "$Target\dsh-home\skills\portable-index\SKILL.md" -Force
Copy-Item -LiteralPath "$RepoRoot\templates\knowledge\00_便携工作台总览.md" -Destination "$Target\knowledge\00_便携工作台总览.md" -Force
Copy-Item -LiteralPath "$RepoRoot\README.md" -Destination "$Target\README.md" -Force

foreach ($bat in @('启动DeepSeekHarness.bat', '启动CLI终端.bat', '重建独立索引.bat')) {
    Copy-Item -LiteralPath "$RepoRoot\templates\$bat" -Destination "$Target\$bat" -Force
}
foreach ($toolBat in @('dsh-run.bat', 'dsh-search.bat', 'dsh-reindex.bat')) {
    Copy-Item -LiteralPath "$RepoRoot\templates\tools\$toolBat" -Destination "$Target\tools\$toolBat" -Force
}

# 4. Initialize portable workspace and build standalone FTS5 index
Write-Host "[4/5] Initializing portable workspace and building FTS5 index..."
& $NodeExe "$Target\tools\index_engine.mjs" init-workspace
& $NodeExe "$Target\tools\index_engine.mjs" rebuild

# 5. Configure portable Windows sandbox ACL on NTFS drives
if (-not $SkipAclFix) {
    Write-Host "[5/5] Configuring portable Windows sandbox ACL..."
    & "$RepoRoot\scripts\fix-portable-acl.ps1" -PortableRoot $Target
} else {
    Write-Host "[5/5] Skipped ACL fix (-SkipAclFix)."
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  Build complete! Double-click:" -ForegroundColor Green
Write-Host "    $Target\启动DeepSeekHarness.bat" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
