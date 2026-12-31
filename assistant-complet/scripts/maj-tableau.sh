#!/bin/bash
# Hook PostToolUse (Edit|Write) : si plan.md ou avancement.md d'un chantier change,
# régénère TABLEAU.md (Pro ou Perso) avec scripts/tableau-chantiers.py. Silencieux et jamais bloquant.
in=$(cat)
f=$(jq -r '.tool_input.file_path // empty' <<<"$in" 2>/dev/null)
case "$f" in
  */chantiers/*/plan.md|*/chantiers/*/avancement.md) ;;
  *) exit 0 ;;
esac
dossier="${f%%/chantiers/*}/chantiers"
[ -d "$dossier" ] || exit 0
python3 "${CLAUDE_PROJECT_DIR:-$HOME/Assistant}/scripts/tableau-chantiers.py" "$dossier" >/dev/null 2>&1
exit 0
