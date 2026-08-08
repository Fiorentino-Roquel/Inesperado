@echo off
cd /d "%~dp0"
echo.
echo  Abriendo Carta Uno en el navegador...
echo  (Deja esta ventana abierta mientras la ves)
echo.

start "" "http://127.0.0.1:5500/index.html"

where py >nul 2>nul
if %errorlevel%==0 (
  py -m http.server 5500
  goto :eof
)

where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server 5500
  goto :eof
)

echo No se encontro Python.
echo Abre la carpeta con Live Server en VS Code/Cursor, o instala Python.
pause
