#!/bin/bash
# Lance le Chrome « courses » (session Intermarché du propriétaire) à part de l'appli, s'il ne tourne pas déjà.
# PORT, PROFIL et UNITE ne servent qu'aux essais. La dernière session est reprise pour garder la connexion.
ICI=$(cd "$(dirname "$0")" && pwd)
P=${PORT:-9334}; F=${PROFIL:-$ICI/profil}; U=${UNITE:-courses-chrome}
repond() { curl -fs -m 2 -o /dev/null "http://127.0.0.1:$P/json/version"; }
repond && { echo "déjà lancé"; exit 0; }
systemd-run --user --collect --quiet --unit="$U" /usr/bin/xvfb-run -a -s "-screen 0 1280x900x24" \
  ${CHROME:-/usr/bin/google-chrome} --user-data-dir="$F" \
  --remote-debugging-port="$P" --remote-debugging-address=127.0.0.1 --no-first-run --no-default-browser-check \
  --restore-last-session --window-size=1280,900 --lang=fr-FR || exit 1
for i in $(seq 1 40); do repond && { echo "lancé"; exit 0; }; sleep 0.5; done
echo "Chrome ne répond pas"; exit 1
