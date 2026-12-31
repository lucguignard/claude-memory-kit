#!/bin/bash
# Hook PreToolUse (Edit|Write|Bash|Drive create_file) : signale qu'une AUTRE session a touché le même
# chantier ou le même livrable dans les 15 dernières minutes (deux sessions sur un deck).
# Modification : simple avis. Envoi (rclone, drive-depot, Drive) : refusé une fois, le 2e essai passe.
# Silencieux sinon, jamais bloquant en cas d'erreur.
in=$(cat)
command -v jq >/dev/null 2>&1 || exit 0
{ IFS= read -r -d '' sid; IFS= read -r -d '' outil; IFS= read -r -d '' chemin; IFS= read -r -d '' cmd; } < <(
  jq -j '[.session_id // "", .tool_name // "", (.tool_input.file_path // .tool_input.title // .tool_input.name // ""), .tool_input.command // ""] | map(. + "\u0000") | add' <<<"$in" 2>/dev/null)
[ -n "$sid" ] || exit 0
envoi=0; cles=()
livrables() { grep -oiE "[^/\"'=;|&<>()]+\.(pptx|docx|xlsx|pdf)\b" <<<"$1" | sed 's/^ *//' | sort -u | head -5; }
case "$outil" in
  Edit|Write)
    [[ "$chemin" =~ /chantiers/([^/]+)/ ]] && cles+=("chantier ${BASH_REMATCH[1]}")
    while IFS= read -r f; do [ -n "$f" ] && cles+=("fichier $f"); done < <(livrables "$chemin") ;;
  Bash)
    if grep -qE '(rclone +([^;|&]* )?(copy|copyto|sync|move|moveto)\b|drive-depot\.sh)' <<<"$cmd"; then envoi=1
    elif ! grep -qiE '\.pptx\b' <<<"$cmd"; then exit 0; fi
    while IFS= read -r f; do [ -n "$f" ] && cles+=("fichier $f"); done < <(livrables "$cmd") ;;
  mcp__*Drive__create_file)
    envoi=1
    while IFS= read -r f; do [ -n "$f" ] && cles+=("fichier $f"); done < <(livrables "$chemin") ;;
esac
[ ${#cles[@]} -gt 0 ] || exit 0
dir="${VERROUS_DIR:-/tmp/verrous-session-$(id -u)}"
mkdir -p -m 700 "$dir" 2>/dev/null || exit 0
maintenant=$(date +%s); conflit=""
for c in "${cles[@]}"; do
  h=$(printf %s "${c,,}" | sha1sum | cut -c1-16)
  if read -r autre quand 2>/dev/null < "$dir/$h" && [ "$autre" != "$sid" ] && [ $((maintenant - quand)) -lt 900 ] 2>/dev/null; then
    # Un seul signalement par couple de sessions et par élément.
    vu="$dir/$h.vu-$(printf %s "$sid$autre" | sha1sum | cut -c1-12)"
    if [ ! -e "$vu" ]; then
      : > "$vu"
      conflit+="${c} (il y a $(( (maintenant - quand) / 60 )) min, session ${autre:0:8}) ; "
    fi
  fi
done
if [ -n "$conflit" ] && [ "$envoi" = 1 ]; then
  jq -n --arg m "Une autre session a travaillé sur : ${conflit}vérifier (ListAgents, rclone en cours, date du fichier) qu'elle n'écrit plus. Une seule session écrit. Si la voie est libre, relancer la même commande." \
    '{hookSpecificOutput:{hookEventName:"PreToolUse",permissionDecision:"deny",permissionDecisionReason:$m}}'
  exit 0   # envoi refusé : on ne prend pas la main sur l'élément
fi
for c in "${cles[@]}"; do
  printf '%s %s\n' "$sid" "$maintenant" > "$dir/$(printf %s "${c,,}" | sha1sum | cut -c1-16)" 2>/dev/null
done
[ -n "$conflit" ] && jq -n --arg m "Attention, une autre session travaille aussi sur : ${conflit}vérifier avec ListAgents avant de continuer ou d'envoyer. Une seule session écrit." \
  '{hookSpecificOutput:{hookEventName:"PreToolUse",additionalContext:$m}}'
exit 0
