#!/bin/sh
# Installe Deskflow sur un Mac. À lancer sur le Mac. Dernière version : github.com/deskflow/deskflow/releases
V=1.27.0
A=$(uname -m)
echo "Téléchargement de Deskflow pour $A…"
curl -fL -o /tmp/df.dmg "https://github.com/deskflow/deskflow/releases/download/v$V/deskflow-$V-macos-$A.dmg" || { echo "Échec du téléchargement"; exit 1; }
hdiutil attach -nobrowse -quiet -mountpoint /tmp/dfm /tmp/df.dmg || exit 1
cp -R /tmp/dfm/*.app /Applications/ && echo "Deskflow installé dans Applications."
hdiutil detach -quiet /tmp/dfm; rm -f /tmp/df.dmg
open -a Deskflow
