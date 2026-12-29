@echo off
chcp 65001 >nul
setlocal EnableExtensions
echo ============================================================
echo   HTML Review Studio - One-Click AI Skill Installer
echo ============================================================
echo.

set "SRC_DIR=%~dp0"
set "FAILED=0"

call :install_target "%USERPROFILE%\.agents\skills\html-review-studio"
if exist "%USERPROFILE%\.gemini\config" call :install_target "%USERPROFILE%\.gemini\config\skills\html-review-studio"
if exist "%USERPROFILE%\.claude" call :install_target "%USERPROFILE%\.claude\skills\html-review-studio"
if exist "%USERPROFILE%\.codex" call :install_target "%USERPROFILE%\.codex\skills\html-review-studio"

echo.
if "%FAILED%"=="0" (
  echo [OK] Done! Restart or open a new chat in Antigravity / Codex / Claude Code / Orca,
  echo      then say: "Use html-review-studio to pack my page.html for review"
) else (
  echo [ERROR] One or more targets failed to install. Check directory permissions above.
)
echo.
pause
exit /b %FAILED%

:install_target
set "TARGET=%~1"
echo [Install] %TARGET%
if not exist "%TARGET%\scripts" mkdir "%TARGET%\scripts"
if errorlevel 1 (set "FAILED=1" & exit /b 1)
if not exist "%TARGET%\examples" mkdir "%TARGET%\examples"
if errorlevel 1 (set "FAILED=1" & exit /b 1)
copy /Y "%SRC_DIR%skill\SKILL.md" "%TARGET%\SKILL.md" >nul
if errorlevel 1 (set "FAILED=1" & exit /b 1)
copy /Y "%SRC_DIR%scripts\*" "%TARGET%\scripts\" >nul
if errorlevel 1 (set "FAILED=1" & exit /b 1)
if exist "%SRC_DIR%examples\*" (
  copy /Y "%SRC_DIR%examples\*" "%TARGET%\examples\" >nul
  if errorlevel 1 (set "FAILED=1" & exit /b 1)
)
exit /b 0