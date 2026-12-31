#!/bin/bash
# Nuit du mercredi au jeudi (2 h, cron) : promos de chaque magasin, nouveaux plats pour tous les profils, puis notification.
cd "$(dirname "$0")" || exit 1
date
p="$(python3 -I promos.py 2>&1 | tail -1)"; echo "$p"
m="$(node compose.js --tous 2>&1)"; etat=$?; echo "$m"
if [ "$etat" = 0 ]; then titre="Tes nouveaux plats sont la"; texte="Garde ceux qui te tentent, la liste de courses se fait toute seule."
else titre="Plats de la semaine : un souci"; texte="Au moins un menu n'est pas sorti cette nuit. Ouvre l'appli et touche Réessayer. $(echo "$m" | tail -1) $p"; fi
sujet="$(jq -r '.ntfy_sujet // empty' config.json 2>/dev/null)"
[ -z "$sujet" ] || curl -fsS -m 10 -H "Title: $titre" -H "Click: $(jq -r '.adresse // empty' config.json)" -d "$texte" "https://ntfy.sh/$sujet" > /dev/null
