#!/bin/bash
# Retrouve les pièces jointes envoyées par l’utilisateur en conversation (Remote Control) : elles sont rangées dans ~/.claude/uploads/<session>/.
# Usage : scripts/pieces-jointes.sh [minutes]   (défaut 120 : fichiers reçus depuis N minutes, du plus récent au plus ancien)
#         scripts/pieces-jointes.sh --lien <fichier>   (rend le fichier récupérable : copie dans un dossier temporaire + lien public sur le téléphone de l’utilisateur)
d="$HOME/.claude/uploads"
if [ "$1" = "--lien" ]; then
  f="$2"; [ -f "$f" ] || { echo "Fichier introuvable : $f"; exit 1; }
  t=$(mktemp -d /tmp/lien-XXXXXX); cp "$f" "$t/"
  echo "Lien public (reste actif tant que la commande tourne, Ctrl+C ou kill pour l'arrêter) :"
  exec "$(dirname "$0")/lien-public.sh" "$t"
fi
min="${1:-120}"
[[ "$min" =~ ^[0-9]+$ ]] || { echo "Usage : $0 [minutes] | --lien <fichier>"; exit 1; }
[ -d "$d" ] || { echo "Aucune pièce jointe (dossier absent)"; exit 0; }
r=$(find "$d" -type f -mmin "-$min" -printf '%T@ %s %p\n' 2>/dev/null | sort -rn | awk '{t=$1; s=$2; $1="";$2=""; sub(/^ +/,""); printf "%s (%d Ko)\n", $0, s/1024}')
[ -n "$r" ] && echo "$r" || echo "Aucune pièce jointe reçue depuis $min min"
