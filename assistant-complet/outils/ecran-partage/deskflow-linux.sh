#!/bin/sh
# Un seul clavier et une seule souris pour plusieurs ordinateurs (Deskflow, logiciel libre). À lancer : sudo sh deskflow-linux.sh
set -e
. "$(cd "$(dirname "$0")/.." && pwd)/reglages.env"
apt-get update -q
apt-get install -y deskflow
ufw allow from "$RESEAU_LOCAL" to any port 24800 proto tcp comment 'Deskflow, maison seulement'
echo "OK : $(dpkg-query -W -f='${Version}' deskflow)"
