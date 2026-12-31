#!/bin/bash
# Hook UserPromptSubmit : reprise d'une longue conversation après plus d'une heure = cache expiré, tout est réécrit.
# Silencieux sinon. La compaction d'inactivité ne couvre pas Remote Control, d'où ce garde-fou.
chemin=$(jq -r '.transcript_path // ""' 2>/dev/null)
[ -f "$chemin" ] || exit 0
derniere=$(tail -n 200 "$chemin" | jq -c 'select(.message.usage? and .message.model != "<synthetic>") | [.timestamp, .message.usage.input_tokens + (.message.usage.cache_creation_input_tokens // 0) + (.message.usage.cache_read_input_tokens // 0)]' 2>/dev/null | tail -1)
[ -z "$derniere" ] && exit 0
heure=$(jq -r '.[0]' <<< "$derniere"); taille=$(jq -r '.[1]' <<< "$derniere")
pause=$(( ($(date +%s) - $(date -d "$heure" +%s)) / 60 ))
if [ "$pause" -ge 60 ] && [ "$taille" -ge 100000 ]; then
  echo "Reprise après $pause min d'une conversation de $taille tokens : ce message coûte cher (cache expiré). Dis-le à l’utilisateur en une ligne en tête de réponse et conseille d'ouvrir une nouvelle conversation à partir du chantier, sauf si la tâche en cours est presque finie."
fi
exit 0
