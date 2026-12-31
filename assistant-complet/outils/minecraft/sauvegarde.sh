#!/bin/sh
# Sauvegarde locale du serveur Minecraft : arrêt propre, archive, redémarrage ; garde 7 archives.
export XDG_RUNTIME_DIR="/run/user/$(id -u)"
D="$(cd "$(dirname "$0")" && pwd)"
B="$D/sauvegardes"
mkdir -p "$B"
systemctl --user stop minecraft
tar czf "$B/minecraft-$(date +%F).tar.gz" -C "$D" \
  --exclude=server/logs --exclude=server/cache --exclude=server/libraries \
  --exclude=server/versions --exclude=server/paper.jar server
R=$?
systemctl --user start minecraft
ls -1t "$B"/minecraft-*.tar.gz | tail -n +8 | xargs -r rm -f
exit $R
