#!/bin/bash
# Hook PreToolUse (outil Bash) : bloque `pkill -f`, dont le motif touche aussi le shell qui lance la commande
# (le script se tue lui-même, revenu plusieurs fois). Silencieux dans tous les autres cas.
cmd=$(jq -r '.tool_input.command // empty' 2>/dev/null)
[[ "$cmd" == *pkill* ]] || exit 0
# On ne regarde que les vraies commandes : textes entre guillemets, commentaires et blocs <<EOF sont écartés.
printf '%s' "$cmd" | perl -0777 -ne '
  s/\\\n/ /g;
  s/(?<!<)<<-?[ \t]*(["\x27]?)(\w+)\1([^\n]*)\n.*?^[ \t]*\2[ \t]*$/ $3/msg;
  s/(\\.)|(\x27[^\x27]*\x27|"(?:\\.|[^"\\])*")|(?<![^\s;])#[^\n]*/defined $1 || defined $2 ? "Q" : ""/ges;
  while (/(?:^|[;&|(\x60\{\n]|\b(?:then|do|else)\s)[ \t]*(?:(?:sudo|nohup|setsid|exec|command|timeout[ \t]+\S+)[ \t]+)*(?:\S*\/)?pkill(?=[ \t])([^;&|\n)\x60]*)/g) {
    exit 1 if $1 =~ /(?:^|\s)(?:-[A-Za-z0-9]*f[A-Za-z]*|--full)(?=\s|$)/;
  }'
[ $? -eq 1 ] || exit 0
echo "Bloqué : « pkill -f » vise aussi le shell qui lance la commande (le motif figure dans sa propre ligne). À la place : processus lancé par scripts/detache.sh → scripts/detache.sh --stop <nom> ; serveur → « pgrep -x node » (ou python3), vérifier le dossier par « readlink /proc/<pid>/cwd », puis « kill <pid> » ; Chrome de test → « pkill -x chrome » ou viser /proc/<pid>/exe." >&2
exit 2
