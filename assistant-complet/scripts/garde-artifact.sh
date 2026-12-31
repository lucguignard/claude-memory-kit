#!/bin/bash
# Hook PreToolUse (outil Artifact) : empêche de publier en artefact claude.ai un fichier interne du serveur
# (scripts, réglages, CLAUDE.md, fiches, journal, audit). Les livrables des chantiers restent publiables.
chemins=$(jq -r '.tool_input | [.file_path?, (.file_paths? // [])[], ((.files? // {}) | if type == "object" then .[] | (.from? // .) else empty end)] | map(select(type == "string")) | .[]' 2>/dev/null)
interdit='(^|/)(scripts|\.claude)/|(^|/)CLAUDE\.md$|(^|/)(Pro|Perso)/[^/]+\.md$|(^|/)(Pro|Perso)/(journal|audit)/'
if grep -qE "$interdit" <<< "$chemins"; then
  echo "Bloqué : ce fichier est interne au serveur (scripts, réglages, fiches, journal) et ne doit pas être publié en artefact. Livrer sur le Drive si l’utilisateur veut un fichier." >&2
  exit 2
fi
exit 0
