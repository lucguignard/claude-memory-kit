#!/bin/bash
# Hook PreToolUse (create_file du connecteur Drive) : bloque l'envoi d'un fichier trop lourd, avant l'échec
# « payload size exceeds the limit: 10000000 bytes ». Silencieux dans tous les autres cas, y compris au moindre doute.
ref=$(jq -r '.tool_input.base64Content // empty | if startswith("sha256:") then .[0:4200] else "taille:\(length)" end' 2>/dev/null)
[ -n "$ref" ] || exit 0
# Limite du connecteur : environ 7 Mo de fichier (le contenu encodé pèse un tiers de plus, 10 000 000 octets au plus).
limite=$((7*1024*1024))
if [[ "$ref" == taille:* ]]; then
  taille=$(( ${ref#taille:} * 3 / 4 ))
  f=""
else
  f="${ref#sha256:}"; f="${f#*:}"
  [ -f "$f" ] || exit 0
  taille=$(stat -Lc %s "$f" 2>/dev/null) || exit 0
fi
[ "$taille" -gt "$limite" ] || exit 0
mo=$(( (taille + 524288) / 1048576 ))
case "${f,,}" in
  *.pdf) conseil="Lance scripts/drive-depot.sh \"$f\" (allège et donne la nouvelle référence)." ;;
  *.pptx|*.docx|*.xlsx) conseil="Recompresse les images du document en JPEG, puis remesure." ;;
  *.mp4|*.mov|*.webm) conseil="Film : livre la HD (1080p, CRF 18) d'emblée par rclone, en tâche de fond (envoi lent, ~160 Ko/s) : scripts/detache.sh film-hd rclone copyto \"$f\" \"drive,root_folder_id=<id du dossier>:<nom>\", puis donne le lien privé drive.google.com/file/d/<id>/view à la fin, sans lien de partage. Une copie recompressée sous 7 Mo n'est qu'un aperçu, à annoncer comme tel." ;;
  *) conseil="Allège le fichier (images en JPEG), puis remesure ; ou, s'il doit rester intact, envoie-le par rclone (rclone copyto \"$f\" \"drive,root_folder_id=<id du dossier>:<nom>\", en tâche de fond via scripts/detache.sh <nom> …)." ;;
esac
echo "Bloqué : environ $mo Mo, au-delà de la limite d'envoi du connecteur Drive (environ 7 Mo). $conseil Sinon, passe par le dossier Google Drive synchronisé du Mac." >&2
exit 2
