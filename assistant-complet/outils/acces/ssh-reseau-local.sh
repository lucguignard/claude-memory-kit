#!/bin/sh
# Autorise SSH depuis le réseau de la maison uniquement. À lancer : sudo sh ssh-reseau-local.sh
. "$(cd "$(dirname "$0")/.." && pwd)/reglages.env" || exit 1
ufw allow from "$RESEAU_LOCAL" to any port 22 proto tcp
ufw status
