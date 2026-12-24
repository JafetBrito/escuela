@echo off
rem Abre Oliver Academy de escritorio con doble clic.
rem Enciende el servidor local de la web si hace falta y abre la app.
cd /d "%~dp0"
set APP=desktop\src-tauri\target\debug\oliver-academy.exe
if not exist "%APP%" (
  echo Primera vez: compilando la app, tarda unos minutos...
  cd desktop
  npm run dev
  exit /b
)
netstat -ano | findstr /c:":5173 " | findstr LISTENING >nul && goto open
start "Oliver Academy - servidor web (no cerrar)" /min cmd /c npm run dev
set /a tries=0
:wait
netstat -ano | findstr /c:":5173 " | findstr LISTENING >nul && goto open
set /a tries+=1
if %tries% geq 60 goto fail
ping -n 2 127.0.0.1 >nul
goto wait
:open
start "" "%APP%"
exit /b
:fail
echo El servidor web no arranco. Mira la otra ventana para ver por que.
pause
