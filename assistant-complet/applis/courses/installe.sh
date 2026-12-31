#!/bin/sh
# Ouvre l'appli Courses sur Internet (Tailscale Funnel, port 443) : toute personne qui a l'adresse voit la page, le code d'accès protège le reste.
# Pour rester dans ton réseau privé, remplace « funnel » par « serve ».
ts="$(cd "$(dirname "$0")/../.." && pwd)/outils/acces/ts"
"$ts" funnel --bg --https=443 http://127.0.0.1:8790 && "$ts" funnel status
