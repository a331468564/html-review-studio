@echo off
chcp 65001 >nul
setlocal EnableExtensions
if "%~1"=="" (
  echo.
  echo   用法：把对方回传的批注 .html / .json 文件（支持多选）拖拽到本图标上，即可自动提取修改单 .md！
  echo   Usage: Drag and drop returned annotated .html/.json file(s) onto this script to extract Markdown brief.
  echo.
  pause
  exit /b 1
)

set "PY_CMD="
where python >nul 2>&1 && (
  python -c "import sys; assert sys.version_info >= (3, 9)" >nul 2>&1 && set "PY_CMD=python"
)
if "%PY_CMD%"=="" (
  where py >nul 2>&1 && (
    py -3 -c "import sys; assert sys.version_info >= (3, 9)" >nul 2>&1 && set "PY_CMD=py -3"
  )
)
if "%PY_CMD%"=="" (
  echo [失败] 未检测到可用的 Python 3.9+（请先安装 Python 3 并加入 PATH）。
  pause
  exit /b 1
)

set "ANY_ERR=0"
:next_file
if "%~1"=="" goto done
if exist "%~1\" (
  echo 正在批量提取文件夹内所有批注: "%~1"
  %PY_CMD% -u "%~dp0scripts\extract-review-feedback.py" "%~1" --status all --format md -o "%~1\Merged-Feedback.md"
  if errorlevel 1 (
    echo [失败] 提取出错: "%~1"
    set "ANY_ERR=1"
  ) else (
    echo [完成] 合并修改单已导出到: "%~1\Merged-Feedback.md"
  )
  echo.
  shift
  goto next_file
)
if /I not "%~x1"==".html" if /I not "%~x1"==".htm" if /I not "%~x1"==".json" (
  echo [跳过] 非 HTML/JSON 文件: "%~1"
  set "ANY_ERR=1"
  shift
  goto next_file
)
set "IN_FILE=%~1"
set "OUT_MD=%~dpn1-Feedback.md"
echo 正在提取回传批注: "%IN_FILE%"
%PY_CMD% -u "%~dp0scripts\extract-review-feedback.py" "%IN_FILE%" --status all --format md -o "%OUT_MD%"
if errorlevel 1 (
  echo [失败] 提取出错，请确认该文件是包含批注数据的评审版 HTML 或 JSON: "%IN_FILE%"
  set "ANY_ERR=1"
) else (
  echo [完成] 修改单已导出到: "%OUT_MD%"
)
echo.
shift
goto next_file

:done
if "%ANY_ERR%"=="0" (
  echo 全部提取完成！直接把生成的 *-Feedback.md 发给 AI 或开发即可按 CSS Selector 精准修改。
)
echo.
pause
exit /b %ANY_ERR%