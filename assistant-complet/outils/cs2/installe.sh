#!/bin/sh
# Installe un serveur dédié Counter-Strike 2 dans outils/cs2 (téléchargement de plusieurs dizaines de Go).
# Le mot de passe sudo sert uniquement à installer la bibliothèque 32 bits dont SteamCMD a besoin.
# Le téléchargement continue si la connexion SSH est coupée. Le serveur ne démarre pas tout seul au boot.
set -e
export XDG_RUNTIME_DIR="/run/user/$(id -u)"
D="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$D/steamcmd" "$D/server" "$HOME/.config/systemd/user"

echo "1/3 Bibliotheque 32 bits pour SteamCMD..."
sudo apt-get install -y lib32gcc-s1 >/dev/null

echo "2/3 SteamCMD (source : Valve)..."
curl -fsSL https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz | tar xz -C "$D/steamcmd"

cat > "$D/telecharge.sh" <<'EOF'
#!/bin/sh
D="$(cd "$(dirname "$0")" && pwd)"
i=0
while [ $i -lt 6 ]; do
  "$D/steamcmd/steamcmd.sh" +force_install_dir "$D/server" +login anonymous +app_update 730 validate +quit > "$D/telechargement.log" 2>&1
  grep -q "Success! App '730' fully installed" "$D/telechargement.log" && break
  i=$((i+1)); sleep 30
done
grep -q "Success! App '730' fully installed" "$D/telechargement.log" || { echo ECHEC > "$D/etat"; exit 1; }
mkdir -p "$HOME/.steam/sdk64"
ln -sf "$D/steamcmd/linux64/steamclient.so" "$HOME/.steam/sdk64/steamclient.so"
cat > "$D/server/game/csgo/cfg/duel.cfg" <<'CFG'
// Duel : AK-47 seule, gilet + casque, pas de grenades, premier a 10 kills
hostname "Duel - CS2"
sv_lan 0
bot_quota 0
mp_teammates_are_enemies 1
mp_warmuptime 0
mp_buytime 0
mp_free_armor 2
mp_ct_default_primary "weapon_ak47"
mp_t_default_primary "weapon_ak47"
mp_ct_default_secondary ""
mp_t_default_secondary ""
mp_ct_default_grenades ""
mp_t_default_grenades ""
mp_timelimit 0
mp_fraglimit 10
sv_hibernate_when_empty 1
CFG
echo PRET > "$D/etat"
EOF

cat > "$HOME/.config/systemd/user/cs2.service" <<EOF
[Unit]
Description=Serveur Counter-Strike 2

[Service]
WorkingDirectory=$D/server/game
ExecStart=$D/server/game/cs2.sh -dedicated -port 27015 -maxplayers 12 +game_type 1 +game_mode 2 +map de_dust2 +exec duel.cfg
Restart=no
Nice=5
MemoryMax=5G
EOF

echo "3/3 Lancement du telechargement en arriere-plan..."
systemctl --user daemon-reload
systemctl --user reset-failed cs2-telechargement 2>/dev/null || true
systemd-run --user --unit=cs2-telechargement sh "$D/telecharge.sh"
echo "OK : tu peux fermer cette fenetre. Avancement : outils/cs2/etat affiche PRET a la fin."
