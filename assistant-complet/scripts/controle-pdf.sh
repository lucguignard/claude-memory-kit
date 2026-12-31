#!/bin/bash
# Contrôle technique d'un PDF avant remise : format, pages, poids, polices non incorporées,
# images sous 150 ppp. Usage : controle-pdf.sh fichier.pdf [ppp_mini=150] [poids_max_Mo=20]
# Outils : poppler (pdfinfo, pdffonts, pdfimages). Ne modifie rien.
f="$1"; mini="${2:-150}"; maxmo="${3:-20}"
[ -f "$f" ] || { sed -n '2,3p' "$0"; exit 1; }
alerte=0
echo "== $(basename "$f")"
pdfinfo "$f" 2>/dev/null | grep -E '^(Pages|Page size|Title|PDF version)' || { echo "ERREUR : PDF illisible"; exit 1; }
mo=$(( $(stat -c %s "$f") / 1048576 )); ko=$(( $(stat -c %s "$f") / 1024 ))
echo "Poids : ${ko} Ko"
[ "$mo" -ge "$maxmo" ] && { echo "ALERTE : poids ≥ ${maxmo} Mo (lourd à envoyer ou ouvrir sur téléphone)"; alerte=1; }
echo "-- Polices"
nonemb=$(pdffonts "$f" 2>/dev/null | awk 'NR>2 && $(NF-4)=="no"{print $1}')
if [ -n "$nonemb" ]; then echo "ALERTE : polices non incorporées :"; echo "$nonemb" | sed 's/^/  /'; alerte=1
else echo "OK : toutes les polices sont incorporées"; fi
echo "-- Images (seuil ${mini} ppp)"
pdfimages -list "$f" 2>/dev/null | awk -v m="$mini" 'NR>2 && $3=="image"{n++; x=$13+0; y=$14+0; p=(x<y?x:y); if(p<m){b++; print "  page " $1 " : " $4 "x" $5 " px, " p " ppp"}} END{print n+0 " image(s), " b+0 " sous le seuil"; exit (b>0)}'
[ $? -ne 0 ] && alerte=1
echo "-- Résultat : $([ $alerte -eq 0 ] && echo OK || echo "À CORRIGER (voir ALERTE)")"
exit $alerte
