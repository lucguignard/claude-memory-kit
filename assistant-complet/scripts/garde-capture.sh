#!/bin/bash
# Hook PreToolUse (outils Playwright) : un chemin hors du projet est refusé par le serveur Playwright.
# Donne tout de suite la bonne forme. Silencieux dans tous les autres cas (nom simple, chemin dans le projet).
f=$(jq -r '.tool_input.filename // empty | strings' 2>/dev/null)
[ -n "$f" ] || exit 0
projet="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
if [[ "$f" == /* ]]; then
  reel=$(realpath -m -- "$f" 2>/dev/null) || exit 0
  [[ "$reel" == "$(realpath -m -- "$projet")"/* ]] && exit 0
else
  [[ "/$f/" == */../* ]] || exit 0
fi
nom=$(basename -- "$f")
echo "Bloqué : Playwright n'écrit pas hors de ses dossiers autorisés. Relance avec un simple nom : filename \"$nom\". Le fichier sera dans $projet/.playwright-mcp/ ; le copier ailleurs ensuite si besoin, puis le supprimer de là." >&2
exit 2
