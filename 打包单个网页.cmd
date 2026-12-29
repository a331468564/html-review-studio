@echo off
chcp 65001 >nul
setlocal EnableExtensions
if "%~1"=="" (
  echo.
  echo   用法：把一个或多个本地 .html 文件拖拽到本图标上松手，即可自动生成离线双语可标注评审版！
  echo   Usage: Drag and drop one or more local .html files onto this script to pack offline review HTML.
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
  echo [跳过] 不支持直接拖拽文件夹: "%~1"
  set "ANY_ERR=1"
  shift
  goto next_file
)
if /I not "%~x1"==".html" if /I not "%~x1"==".htm" (
  echo [跳过] 非 HTML 文件: "%~1"
  set "ANY_ERR=1"
  shift
  goto next_file
)
set "IN_FILE=%~1"
set "OUT_FILE=%~dpn1-Review.html"
echo 正在打包可标注评审版: "%IN_FILE%"
echo 输出文件: "%OUT_FILE%"
%PY_CMD% -u "%~dp0scripts\pack-review-html.py" "%IN_FILE%" -o "%OUT_FILE%" --title "%~n1 Review" --title-zh "%~n1 批注评审" --lang zh
if errorlevel 1 (
  echo [失败] 打包出错: "%IN_FILE%"
  set "ANY_ERR=1"
) else (
  echo [完成] 已生成单文件离线评审版: "%OUT_FILE%"
)
echo.
shift
goto next_file

:done
if "%ANY_ERR%"=="0" (
  echo 全部打包完成！直接双击生成的 *-Review.html 即可打开体验。
)
echo.
pause
exit /b %ANY_ERR%