@echo off
setlocal
cd /d "%~dp0"
title Fline Studio
set "PYTHONUTF8=1"
py -3 -c "import sys;assert sys.version_info[:2]>=(3,10)" >nul 2>&1
if not errorlevel 1 (
  py -3 start.py
  goto :done
)
python -c "import sys;assert sys.version_info[:2]>=(3,10)" >nul 2>&1
if not errorlevel 1 (
  python start.py
  goto :done
)
echo Python 3.10+ gerekli. Once Kurulum.cmd dosyasini veya README.md kilavuzunu kullanin.
pause
exit /b 1
:done
if errorlevel 1 pause
endlocal
