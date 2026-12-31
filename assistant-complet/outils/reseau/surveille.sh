#!/bin/bash
# Surveille la box et Internet sur la durée ; note seulement les pertes, les pings de plus de 80 ms et les coupures Wi-Fi du serveur.
# Usage : surveille.sh [heures, 48 par défaut] ; journal : incidents.log dans ce dossier.
cd "$(dirname "$0")" && . ../reglages.env || exit 1
fin=$(( $(date +%s) + ${1:-48}*3600 ))
while [ "$(date +%s)" -lt "$fin" ]; do
  for c in "box:$ADRESSE_BOX" internet:1.1.1.1; do
    n=${c%%:*}
    r=$(ping -c1 -W1 "${c#*:}" | grep -oP 'time=\K[0-9.]+')
    if [ -z "$r" ]; then echo "$(date '+%F %T') $n PERDU" >> incidents.log
    elif [ "${r%.*}" -gt 80 ]; then echo "$(date '+%F %T') $n $r ms" >> incidents.log; fi
  done
  [ "$(journalctl --since "-1s" -q 2>/dev/null | grep -c "Connection to AP")" -gt 0 ] && echo "$(date '+%F %T') wifi-serveur DECROCHE" >> incidents.log
  sleep 1
done
