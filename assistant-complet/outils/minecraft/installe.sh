#!/bin/sh
# Installe le serveur Minecraft Java (Paper) sans sudo, dans outils/minecraft.
# Lancer ce script vaut acceptation du CLUF Minecraft : https://aka.ms/MinecraftEULA
# Peut être relancé sans danger : le monde et les réglages existants sont conservés.
set -e
export XDG_RUNTIME_DIR="/run/user/$(id -u)"
D="$(cd "$(dirname "$0")" && pwd)"
VERSION=26.3
UA='serveur-minecraft-maison/1.0'
T=$(mktemp -d)
trap 'rm -rf "${T:?}"' EXIT
mkdir -p "$D/runtime" "$D/server" "$HOME/.config/systemd/user"
cd "$T"

echo "1/4 Téléchargement de Paper $VERSION..."
curl -fsS -A "$UA" "https://fill.papermc.io/v3/projects/paper/versions/$VERSION/builds" -o builds.json
python3 -I -c "
import json
b=json.load(open('builds.json'))
s=[x for x in b if x['channel']=='STABLE'] or b
x=max(s,key=lambda i:i['id']); d=x['downloads']['server:default']
print(x['id'],x['channel'],d['checksums']['sha256'],d['url'])
" > paper.txt
read -r pid pch psha purl < paper.txt
echo "    build $pid ($pch)"
curl -fsSL -A "$UA" "$purl" -o paper.jar
echo "$psha  paper.jar" | sha256sum -c --quiet

echo "2/4 Téléchargement de Java 25..."
curl -fsS "https://api.adoptium.net/v3/assets/latest/25/hotspot?architecture=x64&image_type=jre&os=linux&vendor=eclipse" -o jre.json
python3 -I -c "
import json
p=json.load(open('jre.json'))[0]['binary']['package']
print(p['checksum'],p['link'])
" > jre.txt
read -r jsha jurl < jre.txt
curl -fsSL "$jurl" -o jre.tgz
echo "$jsha  jre.tgz" | sha256sum -c --quiet

echo "3/4 Installation..."
systemctl --user stop minecraft 2>/dev/null || true
rm -rf "${D:?}/runtime"; mkdir -p "$D/runtime"
tar xzf jre.tgz -C "$D/runtime" --strip-components=1
cp paper.jar "$D/server/paper.jar"
echo "eula=true" > "$D/server/eula.txt"
if [ ! -f "$D/server/server.properties" ]; then
  cat > "$D/server/server.properties" <<'EOF'
server-port=25565
online-mode=true
white-list=true
enforce-whitelist=true
max-players=10
view-distance=8
simulation-distance=6
motd=Serveur maison
EOF
fi
cat > "$HOME/.config/systemd/user/minecraft.service" <<EOF
[Unit]
Description=Serveur Minecraft Paper
After=network-online.target

[Service]
WorkingDirectory=$D/server
ExecStart=$D/runtime/bin/java -Xms2G -Xmx4G -XX:+UseG1GC -jar paper.jar --nogui
Restart=on-failure
RestartSec=30
SuccessExitStatus=143
TimeoutStopSec=90
Nice=5
MemoryMax=5G

[Install]
WantedBy=default.target
EOF

echo "4/4 Démarrage (premier lancement : 1 à 3 minutes)..."
rm -f "$D/server/logs/latest.log"
systemctl --user daemon-reload
systemctl --user enable minecraft >/dev/null 2>&1
systemctl --user restart minecraft
i=0
while [ $i -lt 60 ]; do
  if grep -q 'Done (' "$D/server/logs/latest.log" 2>/dev/null; then
    echo "OK : le serveur Minecraft tourne."
    exit 0
  fi
  sleep 5; i=$((i+1))
done
echo "PROBLEME : le serveur n'a pas démarré en 5 minutes. Voir server/logs/latest.log, ou demande à Claude."
exit 1
