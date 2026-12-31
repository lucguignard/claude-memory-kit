#!/bin/bash
# Affiche l'état du TOURNOI Live, son adresse publique (tunnel Cloudflare rapide) et les codes.
# L'adresse change à chaque redémarrage du tunnel. Adresse fixe possible avec Tailscale Funnel : voir LISEZMOI.md.
dir="$(cd "$(dirname "$0")" && pwd)"
url="$(journalctl --user -u tournoi-tunnel --no-pager 2>/dev/null | grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' | tail -1)"
echo "Serveur : $(systemctl --user is-active tournoi) · Tunnel : $(systemctl --user is-active tournoi-tunnel)"
echo "Adresse : ${url:-pas encore connue, réessaie dans quelques secondes}"
echo "Codes (à envoyer en privé à chacun) :"
node -e 'const c = require(process.argv[1]); console.log("  Arbitre : " + c.arb); for (const [p, k] of Object.entries(c.players)) console.log("  " + p.padEnd(8) + ": " + k);' "$dir/.codes.json"
