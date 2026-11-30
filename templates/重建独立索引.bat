@echo off
chcp 65001 >nul
setlocal EnableExtensions
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
"%ROOT%\runtime\nodejs\node.exe" "%ROOT%\tools\banner.mjs" reindex
"%ROOT%\runtime\nodejs\node.exe" "%ROOT%\tools\index_engine.mjs" rebuild
echo.
if /i not "%~1"=="--no-pause" pause
