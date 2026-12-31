#!/bin/bash
# Hook PostToolUse (Edit|Write|Bash) : après la création/modification d'un .pptx, lance scripts/pptx-controle.py
# et renvoie les alertes à Claude (exit 2 + stderr). Silencieux dans tous les autres cas.
in=$(cat)
tool=$(jq -r '.tool_name // empty' <<<"$in" 2>/dev/null)
files=()
case "$tool" in
  Edit|Write)
    f=$(jq -r '.tool_input.file_path // empty' <<<"$in")
    [[ "$f" == *.pptx ]] && files+=("$f") ;;
  Bash)
    cmd=$(jq -r '.tool_input.command // empty' <<<"$in")
    [[ "$cmd" == *pptx* ]] || exit 0
    [[ "$cmd" == *pptx-controle* ]] && exit 0
    while IFS= read -r f; do files+=("$f"); done < <(find "$HOME/Assistant" /tmp -maxdepth 6 -name '*.pptx' -mmin -2 -not -path '*/node_modules/*' -not -name '~$*' 2>/dev/null | head -3) ;;
esac
[ ${#files[@]} -gt 0 ] || exit 0
out=""
for f in "${files[@]}"; do
  [ -f "$f" ] || continue
  r=$(python3 "${CLAUDE_PROJECT_DIR:-$HOME/Assistant}/scripts/pptx-controle.py" "$f" 2>&1)
  [ -n "$r" ] && out+="$(basename "$f") :"$'\n'"$r"$'\n'
done
[ -n "$out" ] || exit 0
echo "Contrôle pptx automatique — alertes à corriger avant de répondre à l’utilisateur :"$'\n'"$out" >&2
exit 2
