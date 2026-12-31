#!/bin/bash
# Signale une copie de secours restée bloquée ou en échec. Lecture seule : n'arrête ni ne modifie rien.
# Usage : surveille-secours.sh            écrit une ligne s'il y a un problème, rien sinon
#         surveille-secours.sh --alerter  envoie en plus une alerte sur le téléphone (audit de nuit)
# Seuils : copie en cours depuis plus de SECOURS_MAX_H heures (20), ou aucune copie réussie depuis 3 jours.
ici="$(cd "$(dirname "$0")" && pwd)"
log="${SECOURS_LOG:-$HOME/Assistant/logs/secours-drive.log}"
max=$(( ${SECOURS_MAX_H:-20} * 3600 ))
msg=""

# Durée de la plus ancienne copie en cours, en secondes. SECOURS_AGE sert aux essais.
age="${SECOURS_AGE:-$(ps -eo etimes=,args= | awk '$2 ~ /(^|\/)bash$/ && $3 ~ /\/secours-drive\.sh$/ && $1+0 > m {m=$1+0} END {print m+0}')}"
[ "$age" -gt "$max" ] 2>/dev/null && msg="une copie tourne depuis $(( age / 3600 )) h."

# Dernière réussite : ligne « OK : » du journal, datée par le « == AAAA-MM-JJ … : début » qui la précède.
if [ -r "$log" ]; then
  # Une nuit chevauchée par une autre copie peut dater la réussite d'un jour trop tard : sans conséquence à 3 jours.
  dernier=$(tail -n 20000 "$log" | awk '/^== .* : début/ {d=$2} /^OK : / && d {ok=d} END {print ok}')
  premier=$(tail -n 20000 "$log" | awk '/^== .* : début/ {print $2; exit}')
  seuil=$(date -d '3 days ago' +%F)
  if [ -n "$dernier" ]; then
    [[ "$dernier" < "$seuil" ]] && msg="${msg:+$msg }Dernière copie réussie : $dernier."
  elif [ -n "$premier" ] && [[ "$premier" < "$seuil" ]]; then
    msg="${msg:+$msg }Aucune copie réussie depuis le $premier."
  fi
fi

[ -n "$msg" ] || exit 0
echo "Copie de secours à vérifier : $msg Journal : ~/Assistant/logs/secours-drive.log ; ne rien arrêter sans l'accord de l’utilisateur."
[ "$1" = "--alerter" ] && "$ici/alerte-echec.sh" "Copie de secours" "$msg"
exit 0
