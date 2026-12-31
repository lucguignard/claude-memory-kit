#!/bin/sh
# Crée un code d'entrée au Centre, à usage unique, valable 1 heure, et affiche le lien.
r="$(cd "$(dirname "$0")/../.." && pwd)"
[ -f "$r/applis/centre/config.json" ] || { echo "Le Centre n'est pas réglé : copier applis/centre/config.exemple.json en config.json et le remplir."; exit 1; }
C=$(shuf -i 100000-999999 -n 1 --random-source=/dev/urandom)
umask 077
printf '{"code":"%s","expire":%s}\n' "$C" "$(( ($(date +%s) + 3600) * 1000 ))" > "$r/applis/centre/code-unique.json"
node -p 'const c=require(process.argv[1]); c.adresse.replace(/\/$/,"")+"/?c="+process.argv[2]' "$r/applis/centre/config.json" "$C"
