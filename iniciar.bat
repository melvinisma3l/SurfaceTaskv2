@echo off
echo.
echo  ================================
echo   SurfaceTask — Servidor Local
echo  ================================
echo.

:: Intentar con Python 3
python --version >nul 2>&1
if %errorlevel% == 0 (
    echo  Abriendo en http://localhost:3000
    echo  Presiona Ctrl+C para detener.
    echo.
    start "" "http://localhost:3000/HTML/index.html"
    python -m http.server 3000
    goto :end
)

:: Intentar con Python 3 explícito
python3 --version >nul 2>&1
if %errorlevel% == 0 (
    echo  Abriendo en http://localhost:3000
    start "" "http://localhost:3000/HTML/index.html"
    python3 -m http.server 3000
    goto :end
)

:: Intentar con Node/npx
npx --version >nul 2>&1
if %errorlevel% == 0 (
    echo  Abriendo en http://localhost:3000
    start "" "http://localhost:3000/HTML/index.html"
    npx serve . -p 3000
    goto :end
)

echo  ERROR: Necesitas Python o Node.js instalado.
echo  Descarga Python en https://python.org (gratis)
echo.
pause

:end
