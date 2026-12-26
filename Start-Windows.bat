@echo off
setlocal
cd /d "%~dp0"
title CiteBodh AI
echo CiteBodh AI - local study workspace
echo.
if exist ".venv\Scripts\python.exe" goto install
where py >nul 2>&1
if errorlevel 1 goto trypython
py -3.12 -m venv .venv 2>nul
if not errorlevel 1 goto install
py -3 -m venv .venv
if not errorlevel 1 goto install
:trypython
python -m venv .venv
if errorlevel 1 goto nopython
:install
".venv\Scripts\python.exe" -c "import sys; sys.exit(sys.version_info[:2] < (3,10))"
if errorlevel 1 goto nopython
if exist ".venv\citebodh-1.ready" goto run
echo Installing Python dependencies. Internet is needed for the first run.
".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -r requirements.txt
if errorlevel 1 goto failed
echo installed> ".venv\citebodh-1.ready"
:run
".venv\Scripts\python.exe" launch.py %*
if errorlevel 1 goto failed
exit /b 0
:nopython
echo Install Python 3.12 from python.org, enable Add Python to PATH, and try again.
echo If .venv was made with an old Python version, remove that folder before retrying.
pause
exit /b 1
:failed
echo Check the error above. The quick start guide is in README.md.
pause
exit /b 1
