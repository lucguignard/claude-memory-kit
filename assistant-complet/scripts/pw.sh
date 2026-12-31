#!/bin/bash
# Lanceur Playwright pour tests avec clics et défilement : fixe NODE_PATH, trouve le Chromium présent,
# lance le script avec timeout. Le script reçoit l'exécutable dans la variable d'environnement PW_CHROMIUM :
#   const b = await chromium.launch({executablePath: process.env.PW_CHROMIUM, args:['--no-sandbox','--disable-dev-shm-usage']});
# Usage : pw.sh <script.cjs|.js> [arguments du script]   (délai : PW_TIMEOUT, 120 s par défaut)
# Un script .cjs doit utiliser require('playwright') ; « import » (ESM) ne se résout pas.
f="$1"
[ -z "$f" ] || [ ! -f "$f" ] && { echo "Usage : pw.sh <script.cjs> [arguments]" >&2; exit 1; }
shift
bin=""
for c in "$HOME"/.cache/ms-playwright/chromium-*/chrome-linux*/chrome \
         "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell \
         "$(command -v chromium)" "$(command -v chromium-browser)" "$(command -v google-chrome)"; do
  [ -n "$c" ] && [ -x "$c" ] && bin="$c"
done
[ -z "$bin" ] && { echo "Aucun Chromium trouvé : voir scripts/capture.sh" >&2; exit 2; }
export PW_CHROMIUM="$bin"
export NODE_PATH="$HOME/.node_modules:$HOME/Assistant/.claude/skills/print-marketing/node_modules${NODE_PATH:+:$NODE_PATH}"
timeout "${PW_TIMEOUT:-120}" node "$f" "$@"
rc=$?
# Ferme tout Chromium orphelin laissé par un plantage du script (ciblé sur l'exécutable choisi).
for p in $(pgrep -x "$(basename "$bin")" 2>/dev/null); do
  [ "$(readlink "/proc/$p/exe" 2>/dev/null)" = "$(readlink -f "$bin")" ] && [ "$(ps -o ppid= -p "$p" | tr -d ' ')" = "1" ] && kill "$p" 2>/dev/null
done
[ $rc -eq 124 ] && echo "Délai dépassé (${PW_TIMEOUT:-120} s)" >&2
exit $rc
