<#
.SYNOPSIS
    修复移动硬盘/U盘上 DeepSeek Harness 的 Windows 沙箱 ACL 权限（Win32 Error 5）。
.DESCRIPTION
    外置 NTFS 硬盘默认仅继承 Authenticated Users:(M)，缺少 WRITE_DAC 权限，
    会导致 DeepSeek Harness 的 Windows 沙箱在调用 SetNamedSecurityInfoW 时失败。
    本脚本仅对 workspace 与 tmp 两个隔离目录备份原 ACL，并授予通用 SID *S-1-5-11 (Authenticated Users) 完全控制，
    使其插到任意不同用户名的 Windows 电脑上均可正常运行沙箱命令。
#>
param(
    [Parameter(Mandatory = $true)]
    [string]$PortableRoot,

    [switch]$Rollback
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$root = (Resolve-Path -LiteralPath $PortableRoot).Path.TrimEnd('\')
$toolsDir = Join-Path $root 'tools'
if (-not (Test-Path -LiteralPath $toolsDir)) {
    New-Item -ItemType Directory -Path $toolsDir -Force | Out-Null
}

$targets = @(
    @{ Name = 'workspace'; Path = (Join-Path $root 'workspace'); Bak = (Join-Path $toolsDir 'workspace_acl.bak') },
    @{ Name = 'tmp';       Path = (Join-Path $root 'tmp');       Bak = (Join-Path $toolsDir 'tmp_acl.bak') }
)

if ($Rollback) {
    foreach ($t in $targets) {
        if (Test-Path -LiteralPath $t.Bak) {
            Write-Host "[Rollback] Restoring ACL for $($t.Path)..."
            & icacls $root /restore $t.Bak /C | Out-Host
        } else {
            Write-Warning "Backup file not found: $($t.Bak). Falling back to icacls /reset on $($t.Path)."
            if (Test-Path -LiteralPath $t.Path) {
                & icacls $t.Path /reset /T /C | Out-Host
            }
        }
    }
    Write-Host '[Done] ACL rollback finished.'
    exit 0
}

foreach ($t in $targets) {
    if (-not (Test-Path -LiteralPath $t.Path)) {
        New-Item -ItemType Directory -Path $t.Path -Force | Out-Null
    }
    if (-not (Test-Path -LiteralPath $t.Bak)) {
        Write-Host "[Backup] Saving original ACL -> $($t.Bak)"
        & icacls $t.Path /save $t.Bak | Out-Host
    }
    Write-Host "[Grant] Applying *S-1-5-11:(OI)(CI)F -> $($t.Path)"
    & icacls $t.Path /grant '*S-1-5-11:(OI)(CI)F' /T /C | Out-Host
}

Write-Host '[Done] Portable sandbox ACL configured successfully.'
