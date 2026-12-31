#!/bin/sh
# Affiche le lien personnel du Centre de contrôle (à ouvrir une fois par appareil et par navigateur). Il contient la clé : ne pas le partager.
r="$(cd "$(dirname "$0")/../.." && pwd)"
[ -f "$r/applis/centre/config.json" ] || { echo "Le Centre n'est pas réglé : copier applis/centre/config.exemple.json en config.json et le remplir."; exit 1; }
node -p 'const c=require(process.argv[1]); c.adresse.replace(/\/$/,"")+"/?k="+c.cle' "$r/applis/centre/config.json"
