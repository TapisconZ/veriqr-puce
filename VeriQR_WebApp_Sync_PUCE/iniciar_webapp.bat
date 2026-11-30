@echo off
cd /d "%~dp0"
title Servidor Sincronizado VeriQR - PUCE Ibarra
echo ==============================================================
echo   Iniciando VeriQR con sincronizacion PC + Telefono
echo   URL local: http://localhost:8000/index.html
echo   NO CIERRES esta ventana durante la presentacion.
echo ==============================================================
start "" "http://localhost:8000/index.html"
python server.py || py server.py
pause
