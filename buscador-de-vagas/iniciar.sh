#!/usr/bin/env sh
# Buscador de Vagas — macOS / Linux
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js não encontrado. Instale a versão LTS em https://nodejs.org e rode de novo."
  exit 1
fi
[ -d node_modules ] || npm install --omit=dev
( sleep 2; (command -v open >/dev/null && open http://localhost:3210) || (command -v xdg-open >/dev/null && xdg-open http://localhost:3210) ) &
echo "Buscador de Vagas rodando em http://localhost:3210 (Ctrl+C para encerrar)"
node server.mjs
