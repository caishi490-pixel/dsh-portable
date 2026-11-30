@echo off
chcp 65001 >nul
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
set "DSH_PORTABLE_ROOT=%ROOT%"
set "DSH_HOME=%ROOT%\dsh-home"
set "PATH=%ROOT%\runtime\nodejs;%ROOT%\tools;%ROOT%\app\node_modules\.bin;%PATH%"
set "TMP=%ROOT%\tmp"
set "TEMP=%ROOT%\tmp"
set "NPM_CONFIG_CACHE=%ROOT%\cache\npm"
if not exist "%ROOT%\tmp" mkdir "%ROOT%\tmp"
if not exist "%ROOT%\workspace" mkdir "%ROOT%\workspace"
"%ROOT%\runtime\nodejs\node.exe" "%ROOT%\tools\index_engine.mjs" init-workspace >nul
if not "%~1"=="" (
  "%ROOT%\runtime\nodejs\node.exe" "%ROOT%\app\node_modules\@deepseek-ai\dsh\lib\bin.js" headless %*
  exit /b %ERRORLEVEL%
)
cd /d "%ROOT%\workspace"
"%ROOT%\runtime\nodejs\node.exe" "%ROOT%\tools\banner.mjs" cli
cmd /k
