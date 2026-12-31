#!/bin/bash
# Hook PreToolUse (outil Bash) : bloque `node script.cjs` sans NODE_PATH quand le script utilise playwright
# (erreur « Cannot find module playwright » revenue 3 jours de suite). Silencieux dans tous les autres cas.
cmd=$(jq -r '.tool_input.command // empty' 2>/dev/null)
[[ "$cmd" =~ (^|[[:space:]\;\&\|])node[[:space:]]+([^[:space:]]*\.(cjs|js|mjs)) ]] || exit 0
[[ "$cmd" == *NODE_PATH=* ]] && exit 0
# NODE_PATH déjà posé par les réglages (clé env) : rien à bloquer.
[ -n "$NODE_PATH" ] && [ -d "${NODE_PATH%%:*}/playwright" ] && exit 0
f="${BASH_REMATCH[2]}"
[[ "$f" != /* ]] && f="$PWD/$f"
[ -f "$f" ] || exit 0
grep -qE "require\(.playwright|from .playwright" "$f" 2>/dev/null || exit 0
# Lien ~/.node_modules/playwright : Node y résout require() sans NODE_PATH. Pas les « import » (ESM), toujours bloqués.
if [ -f "$HOME/.node_modules/playwright/package.json" ]; then
  grep -qE "from .playwright|import\(.playwright" "$f" 2>/dev/null || exit 0
  # Un node_modules/playwright au-dessus du script suffit aussi aux « import ».
  p=$(dirname "$f"); while [ "$p" != / ] && [ "$p" != . ]; do [ -d "$p/node_modules/playwright" ] && exit 0; p=$(dirname "$p"); done
  echo "Bloqué : « import ... from 'playwright' » ne se résout pas hors du dépôt (même avec NODE_PATH). Écris le script en .cjs avec require('playwright'), qui marche partout. Pour une simple capture : node $HOME/Assistant/scripts/capture.cjs <url|fichier.html> sortie.png." >&2
  exit 2
fi
echo "Bloqué : ce script utilise playwright, qui ne se résout pas sans NODE_PATH. Relance avec : NODE_PATH=$HOME/Assistant/.claude/skills/print-marketing/node_modules node $(basename "$f") (ou passe par scripts/html2pdf.cjs du skill). Pour une simple capture, sans écrire de script : node $HOME/Assistant/scripts/capture.cjs <url|fichier.html> sortie.png [--largeur 800] [--page-entiere]." >&2
exit 2
