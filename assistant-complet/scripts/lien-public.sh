#!/bin/bash
# Lien public en une commande : sert un dossier (ou un port déjà ouvert), ouvre un tunnel trycloudflare et envoie l'adresse sur le téléphone de l’utilisateur (ntfy).
# Usage : scripts/lien-public.sh <dossier|port>   (Ctrl+C ou kill pour tout arrêter ; l'adresse change à chaque lancement)
cible="$1"
[ -n "$cible" ] || { echo "Usage : $0 <dossier|port>"; exit 1; }
cf="$HOME/Assistant/applis/tournoi/bin/cloudflared"
[ -x "$cf" ] || { echo "cloudflared introuvable : $cf"; exit 1; }
tmp=$(mktemp -d); pids=()
trap 'kill "${pids[@]}" 2>/dev/null; rm -rf "$tmp"' EXIT
if [[ "$cible" =~ ^[0-9]+$ ]]; then port="$cible"
else
  [ -d "$cible" ] || { echo "Dossier introuvable : $cible"; exit 1; }
  port=$((20000 + RANDOM % 10000))
  python3 -m http.server "$port" --bind 127.0.0.1 --directory "$cible" > "$tmp/serveur.log" 2>&1 & pids+=($!)
  sleep 1
fi
"$cf" tunnel --no-autoupdate --url "http://127.0.0.1:$port" > "$tmp/tunnel.log" 2>&1 & pids+=($!)
for i in $(seq 1 24); do
  url=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$tmp/tunnel.log" | tail -1)
  [ -n "$url" ] && break; sleep 2
done
[ -n "$url" ] || { echo "Pas d'adresse obtenue"; exit 1; }
sujet=$(jq -r .ntfy_sujet "$HOME/Assistant/applis/veille/config.json")
curl -fsS -m 20 -H "Title: Lien public prêt" -H "Click: $url" -d "$url" "https://ntfy.sh/$sujet" > /dev/null
echo "$url"
wait "${pids[-1]}"
