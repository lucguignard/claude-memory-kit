#!/bin/bash
# Rend une appli permanente : service utilisateur, sans sudo, relancé tout seul après un arrêt ou un redémarrage.
#   installe.sh centre            installe et démarre l'appli applis/centre
#   installe.sh --retire centre   l'arrête et la retire du démarrage (les données restent)
#   installe.sh acces             l'accès à distance (claude remote-control)
#   installe.sh chrome-oublies    le ménage des navigateurs de test oubliés
#   installe.sh tailscale         Tailscale sans droits administrateur (binaires dans ~/.local/bin)
set -e
racine="$(cd "$(dirname "$0")/../.." && pwd)"
u="$HOME/.config/systemd/user"; mkdir -p "$u"
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
retire=0; [ "$1" = "--retire" ] && { retire=1; shift; }
nom="$1"
[[ "$nom" =~ ^[a-z-]+$ ]] || { sed -n '2,7p' "$0"; exit 1; }
s="assistant-$nom"

if [ $retire = 1 ]; then
  systemctl --user disable --now "$s.timer" 2>/dev/null || true
  systemctl --user disable --now "$s.service" 2>/dev/null || true
  rm -f "${u:?}/${s:?}.service" "${u:?}/${s:?}.timer"
  systemctl --user daemon-reload
  echo "$nom : retiré, données gardées."; exit 0
fi

ecris() { # $1 description, $2 dossier, $3 commande
  cat > "$u/$s.service" <<EOF
[Unit]
Description=$1
After=network-online.target

[Service]
WorkingDirectory=$2
Environment=PATH=%h/.local/bin:/usr/local/bin:/usr/bin:/bin
ExecStart=$3
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
EOF
}

case "$nom" in
  acces)
    . "$racine/outils/reglages.env"
    ecris "Accès à distance à Claude Code" "$racine" "%h/.local/bin/claude remote-control --name $NOM_SERVEUR" ;;
  tailscale)
    mkdir -p "$HOME/.local/share/tailscale"
    ecris "Tailscale sans droits administrateur" "%h" "%h/.local/bin/tailscaled --tun=userspace-networking --statedir=%h/.local/share/tailscale --socket=%h/.local/share/tailscale/tailscaled.sock" ;;
  chrome-oublies)
    printf '[Unit]\nDescription=Ferme les navigateurs Playwright oubliés\n\n[Service]\nType=oneshot\nExecStart="%s"\n' "$racine/outils/scripts/playwright-reaper.sh" > "$u/$s.service"
    printf '[Unit]\nDescription=Ferme les navigateurs Playwright oubliés, toutes les 30 s\n\n[Timer]\nOnBootSec=1min\nOnUnitActiveSec=30s\nAccuracySec=5s\n\n[Install]\nWantedBy=timers.target\n' > "$u/$s.timer"
    systemctl --user daemon-reload; systemctl --user enable --now "$s.timer"
    echo "$nom : actif."; exit 0 ;;
  *)
    d="$racine/applis/$nom"
    [ -f "$d/server.js" ] || { echo "Appli inconnue : $nom"; exit 1; }
    if [ -f "$d/config.exemple.json" ] && [ ! -f "$d/config.json" ]; then
      echo "Copier d'abord $d/config.exemple.json en config.json, puis le remplir."; exit 1
    fi
    ecris "Assistant : $nom" "$d" "$(command -v node) server.js" ;;
esac
# Sans « linger », les services s'arrêtent quand plus personne n'est connecté.
loginctl enable-linger "$USER" || echo "À lancer une fois : sudo loginctl enable-linger $USER"
systemctl --user daemon-reload
systemctl --user enable "$s" 2>/dev/null
systemctl --user restart "$s"
sleep 2
if systemctl --user is-active --quiet "$s"; then echo "$nom : actif."
else echo "$nom : ne démarre pas. Voir : journalctl --user -u $s -n 30"; exit 1; fi
