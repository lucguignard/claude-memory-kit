#!/bin/bash
# Prévient l’utilisateur sur son téléphone (ntfy) quand un script de nuit échoue. Usage : alerte-echec.sh "Titre" "Message générique"
# Message sans contenu de la conversation. Jamais bloquant (exit 0).
config="$HOME/Assistant/applis/veille/config.json"
[ -f "$config" ] || exit 0
sujet="$(jq -r .ntfy_sujet "$config" 2>/dev/null)"
[ -n "$sujet" ] && [ "$sujet" != "null" ] || exit 0
curl -fsS -m 10 -H "Title: ${1:-Échec}" -H "Priority: high" -d "${2:-Un script de nuit a échoué.}" "https://ntfy.sh/$sujet" > /dev/null 2>&1
exit 0
