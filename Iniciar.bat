@echo off
title Buscador de Vagas
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js nao encontrado. Instale a versao LTS em https://nodejs.org e abra este arquivo de novo.
  echo.
  start "" https://nodejs.org
  pause
  exit /b
)
if not exist node_modules (
  echo Instalando dependencias pela primeira vez, pode levar 1 a 2 minutos...
  call npm install --omit=dev
)
start "" http://localhost:3210
echo.
echo  Buscador de Vagas rodando em http://localhost:3210
echo  Deixe esta janela aberta enquanto usa. Feche para encerrar.
echo.
node server.mjs
pause
