#!/bin/bash
# Met en ligne le TOURNOI Live depuis le serveur : télécharge cloudflared, installe deux services
# (la page en local sur le port 8787, et le tunnel Cloudflare qui la rend joignable depuis Internet),
# les démarre, puis affiche l'adresse publique. À lancer une fois ; arreter.sh défait tout après le tournoi.
set -e
dir="$(cd "$(dirname "$0")" && pwd)"

if [ ! -x "$dir/bin/cloudflared" ]; then
  echo "Téléchargement de cloudflared (dépôt officiel Cloudflare sur GitHub)…"
  mkdir -p "$dir/bin"
  curl -fsSL -o "$dir/bin/cloudflared" https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
  chmod +x "$dir/bin/cloudflared"
fi
"$dir/bin/cloudflared" --version

[ -f "$dir/.codes.json" ] || node "$dir/codes.js"

mkdir -p ~/.config/systemd/user
cat > ~/.config/systemd/user/tournoi.service <<EOF
[Unit]
Description=TOURNOI Live (page + résultats, port 8787 en local)

[Service]
WorkingDirectory=$dir
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=3

[Install]
WantedBy=default.target
EOF
cat > ~/.config/systemd/user/tournoi-tunnel.service <<EOF
[Unit]
Description=TOURNOI Live : tunnel Cloudflare (adresse publique trycloudflare.com)
After=tournoi.service network-online.target
Wants=tournoi.service

[Service]
ExecStart=$dir/bin/cloudflared tunnel --no-autoupdate --url http://127.0.0.1:8787
Restart=always
RestartSec=10

[Install]
WantedBy=default.target
EOF

# Sans « linger », les services s'arrêtent quand plus personne n'est connecté au serveur.
loginctl enable-linger "$USER"
systemctl --user daemon-reload
systemctl --user enable --now tournoi tournoi-tunnel
echo "Attente de l'adresse publique…"
for i in $(seq 1 30); do
  "$dir/adresse.sh" | grep -q trycloudflare && break
  sleep 1
done
"$dir/adresse.sh"
