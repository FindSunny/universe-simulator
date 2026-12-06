@echo off
setlocal
cd /d "%~dp0"
echo.
echo   轨道图谱 / ORBITAL ATLAS
echo   正在启动本地服务器 http://127.0.0.1:8788
echo   关闭此窗口即可停止服务。
echo.
start "" /min cmd /c "python -m http.server 8788 --bind 127.0.0.1"
timeout /t 2 >nul
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if exist "%CHROME%" (
  start "" "%CHROME%" "http://127.0.0.1:8788/"
) else (
  start "" "http://127.0.0.1:8788/"
)
