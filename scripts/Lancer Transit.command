#!/bin/zsh
cd "$(dirname "$0")/.."
if [[ -s "$HOME/.nvm/nvm.sh" ]]; then source "$HOME/.nvm/nvm.sh"; fi
if ! command -v node >/dev/null; then echo "Installer Node 26"; exit 1; fi
[[ -d node_modules/@fontsource-variable/manrope && -f node_modules/pdf-lib/dist/pdf-lib.min.js && -d node_modules/@tesseract.js-data/ara && -d node_modules/@tesseract.js-data/fra ]] || npm ci || exit 1
if curl -sf http://localhost:3847/ >/dev/null; then
node -p "'Code bureau '+require('./private/data.json').pwd"
open http://localhost:3847
else
(sleep 2; open http://localhost:3847) &
node server.js
fi
