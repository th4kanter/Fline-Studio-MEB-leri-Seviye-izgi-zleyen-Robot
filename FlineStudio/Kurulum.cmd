@echo off
setlocal
cd /d "%~dp0"
title Fline Studio - On kosullar
echo Bu yardimci eksik Python ve MSYS2 araclarini winget ile edinir.
echo Ardindan MSYS2 ucrt64 GCC paketini pacman ile kurar.
echo Internet gereklidir. Ozel kurulumlar icin README.md yolunu kullanin.
choice /C EH /M "Kurulumu baslat"
if errorlevel 2 exit /b
py -3 -c "import sys;assert sys.version_info[:2]>=(3,10)" >nul 2>&1
if not errorlevel 1 goto compiler
python -c "import sys;assert sys.version_info[:2]>=(3,10)" >nul 2>&1
if not errorlevel 1 goto compiler
winget install --exact --id Python.Python.3.12 --source winget
if errorlevel 1 goto failed
:compiler
if exist "C:\msys64\ucrt64\bin\g++.exe" goto ready
if exist "C:\msys64\mingw64\bin\g++.exe" goto ready
where g++ >nul 2>&1
if not errorlevel 1 goto ready
if exist "C:\msys64\usr\bin\bash.exe" goto gcc
winget install --exact --id MSYS2.MSYS2 --source winget
if errorlevel 1 goto failed
:gcc
if not exist "C:\msys64\usr\bin\bash.exe" goto failed
"C:\msys64\usr\bin\bash.exe" -lc "pacman -S --needed mingw-w64-ucrt-x86_64-gcc"
if errorlevel 1 goto failed
if not exist "C:\msys64\ucrt64\bin\g++.exe" goto failed
:ready
echo Kurulum adimlari tamamlandi. Pencereyi kapatip Baslat.cmd dosyasini acin.
pause
exit /b 0
:failed
echo Kurulum tamamlanamadi. README.md dosyasindaki elle kurulum adimlarini izleyin.
pause
exit /b 1
