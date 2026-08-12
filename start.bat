@echo off
setlocal
cd /d "%~dp0"

set "SCRIPT=%~dp0scripts\start-dev.ps1"

where pwsh >nul 2>nul
if %errorlevel%==0 (
  pwsh -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%"
) else (
  echo [warning] pwsh not found, fallback to Windows PowerShell.
  powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%"
)

if errorlevel 1 (
  echo.
  echo Startup failed. Press any key to close this window.
  pause >nul
)

endlocal
