#!/bin/bash
# Hook SessionEnd : une ligne de trace par session (date, id, motif, dossier), hors dépôt, pour l'audit de nuit.
# Limite du hook : 1,5 s, aucun appel à Claude. Toujours exit 0.
input=$(cat)
log="$HOME/Assistant/logs/session-ends.log"
printf '%s session=%s reason=%s cwd=%s\n' \
  "$(date -Iseconds)" \
  "$(jq -r '.session_id // "?"' <<<"$input" 2>/dev/null)" \
  "$(jq -r '.reason // "unknown"' <<<"$input" 2>/dev/null)" \
  "$(jq -r '.cwd // "?"' <<<"$input" 2>/dev/null)" >> "$log" 2>/dev/null
exit 0
