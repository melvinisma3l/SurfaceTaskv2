#!/bin/bash
echo ""
echo " ================================"
echo "  SurfaceTask — Servidor Local"
echo " ================================"
echo ""
echo " Abriendo en http://localhost:3000"
echo " Presiona Ctrl+C para detener."
echo ""

# Abrir el browser
if command -v open &>/dev/null; then
    open "http://localhost:3000/HTML/index.html"
elif command -v xdg-open &>/dev/null; then
    xdg-open "http://localhost:3000/HTML/index.html"
fi

# Iniciar servidor
if command -v python3 &>/dev/null; then
    python3 -m http.server 3000
elif command -v python &>/dev/null; then
    python -m http.server 3000
else
    npx serve . -p 3000
fi
