#!/bin/bash
# Hook Notification : prévient l’utilisateur sur son téléphone (ntfy) quand Claude attend une permission ou une réponse.
# Message générique, sans contenu de la conversation. Jamais bloquant (exit 0).
# Ignore les sessions automatiques (audit, veille…) qui ne peuvent pas répondre.
entree="$(cat)"
type="$(printf '%s' "$entree" | jq -r '.notification_type // empty' 2>/dev/null)"
case "$type" in
  permission_prompt) msg="Claude attend ton accord pour continuer." ;;
  idle_prompt) msg="Claude a fini et attend ta réponse." ;;
  *) exit 0 ;;
esac
config="$HOME/Assistant/applis/veille/config.json"
[ -f "$config" ] || exit 0
sujet="$(jq -r .ntfy_sujet "$config" 2>/dev/null)"
[ -n "$sujet" ] && [ "$sujet" != "null" ] || exit 0
curl -fsS -m 10 -H "Title: Claude attend" -d "$msg" "https://ntfy.sh/$sujet" > /dev/null 2>&1
exit 0
