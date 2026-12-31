#!/bin/bash
# Met le cahier en ligne (Tailscale Funnel, port 10000) et affiche son adresse. Le serveur doit déjà tourner : node server.js
ts="$(cd "$(dirname "$0")/../.." && pwd)/outils/acces/ts"
"$ts" funnel --bg --https=10000 http://127.0.0.1:8789 && "$ts" funnel status
