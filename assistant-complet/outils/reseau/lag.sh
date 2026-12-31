#!/bin/sh
# Traque du lag : chaque seconde, ping de la box et d'Internet, noté dans lag.log. Arrêt : Ctrl+C.
# Box qui répond vite et Internet qui traîne = la ligne. Les deux traînent = le Wi-Fi ou le câble de la maison.
# Débit de la maison en plus (box Bouygues seulement) : BOUYGUES=1 sh lag.sh
cd "$(dirname "$0")" && . ../reglages.env || exit 1
n=0; bw=""
while true; do
  if [ -n "$BOUYGUES" ] && [ $((n % 5)) -eq 0 ]; then
    bw=$(curl -s -m 3 https://mabbox.bytel.fr/api/v1/wan/ip/stats | python3 -c 'import json,sys;s=json.load(sys.stdin)[0]["wan"]["ip"]["stats"];print("desc=%s mont=%s" % (s["rx"]["bandwidth"], s["tx"]["bandwidth"]))' 2>/dev/null)
  fi
  g=$(ping -c1 -W2 "$ADRESSE_BOX" | grep -o "time=[0-9.]*" | cut -d= -f2)
  i=$(ping -c1 -W2 1.1.1.1 | grep -o "time=[0-9.]*" | cut -d= -f2)
  echo "$(date +%T) box=${g:-PERTE} net=${i:-PERTE} $bw" >> lag.log
  n=$((n+1)); sleep 1
done
