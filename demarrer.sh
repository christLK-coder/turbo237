#!/bin/bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Node.js n'est pas installé : https://nodejs.org"; exit 1; }
[ -d node_modules/ws ] || npm install --silent
(sleep 1; (xdg-open http://localhost:3000 || open http://localhost:3000) >/dev/null 2>&1) &
node server.js
