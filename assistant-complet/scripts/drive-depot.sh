#!/bin/bash
# Prépare le dépôt d'un PDF sur le Drive via le connecteur : allège si > 7 Mo, calcule l'empreinte, affiche l'appel prêt.
# Usage : scripts/drive-depot.sh <fichier.pdf>
# Sortie : ligne « base64Content » à coller dans create_file (contentMimeType application/pdf). Ne dépose rien lui-même.
f="$1"
[ -f "$f" ] || { echo "Usage : $0 <fichier.pdf>  (fichier introuvable)"; exit 1; }
case "${f,,}" in *.pdf) ;; *) echo "Pas un PDF : $f"; exit 1;; esac
limite=$((7*1024*1024))
taille=$(stat -c %s "$f")
if [ "$taille" -gt "$limite" ]; then
  out="/tmp/depot-$(basename "${f%.*}")-leger.pdf"
  for niveau in /printer /ebook; do
    gs -q -dNOPAUSE -dBATCH -sDEVICE=pdfwrite -dPDFSETTINGS=$niveau -sOutputFile="$out" "$f" 2>/dev/null
    [ -s "$out" ] && [ "$(stat -c %s "$out")" -le "$limite" ] && break
  done
  [ -s "$out" ] || { echo "Allègement raté (gs) : $f"; exit 1; }
  nt=$(stat -c %s "$out")
  echo "Allégé : $((taille/1024)) Ko -> $((nt/1024)) Ko ($niveau)"
  [ "$nt" -le $((10*1024*1024)) ] || echo "ATTENTION : encore > 10 Mo, limite d'envoi dépassée (passer les visuels en JPEG)"
  f="$out"
fi
h=$(sha256sum "$f" | cut -d' ' -f1)
echo "base64Content: \"sha256:$h:$f\""
echo "contentMimeType: \"application/pdf\"   (jamais « content » : crée un Google Doc vide)"
