#!/bin/bash
# Copie de secours nocturne et chiffrée vers un stockage en ligne (cron 3 h 30). Mise en place : methodes/sauvegardes.md
#   assistant-DATE.tar.gz : tout le dossier de l'assistant, historique git compris, gardé 30 jours
#   miroir/systeme/ : crontab, services, configuration SSH (jamais les clés)
#   anciens/DATE/ : versions remplacées ou supprimées du miroir, gardées 30 jours
# Journal : logs/secours-drive.log (surveillé par scripts/surveille-secours.sh)
# Une copie jamais restaurée n'est pas une copie sûre : essai de restauration dans methodes/sauvegardes.md
export RCLONE_TPSLIMIT=4 RCLONE_RETRIES=6 RCLONE_LOW_LEVEL_RETRIES=20 RCLONE_RETRIES_SLEEP=30s  # l'identifiant Google partagé de rclone sature vite
set -o pipefail
racine="$(cd "$(dirname "$0")/../.." && pwd)"
. "$racine/outils/reglages.env" || exit 1
nom="${SECOURS:-secours}"; dest="$nom:"
log="$racine/logs/secours-drive.log"; mkdir -p "$racine/logs"
jour="$(date +%F)"; limite="$(date -d '30 days ago' +%F)"
# Une seule copie à la fois ; travail sur le disque et non dans /tmp, qui peut être en mémoire vive et déborder.
travail="$HOME/.cache/secours"; mkdir -p "$travail"
exec 9> "$travail/verrou"
flock -n 9 || { echo "== $(date '+%F %H:%M') : ÉCHEC, une copie précédente tourne encore" >> "$log"; exit 1; }
exec >> "$log" 2>&1
echo "== $(date '+%F %H:%M') : début"
# Refus net si le stockage n'est pas chiffré : l'archive contient les config.json et les données des applis.
if [ "$(rclone config show "$nom" 2>/dev/null | sed -n 's/^type = //p')" != crypt ]; then
  echo "ÉCHEC : le stockage rclone « $nom » n'existe pas ou n'est pas de type crypt"; exit 1
fi
tmp="$(mktemp -d "$travail/XXXXXX")" || { echo "ÉCHEC : pas de dossier de travail"; exit 1; }
trap 'rm -rf "${tmp:?}"' EXIT
ok=1

a="$tmp/assistant-$jour.tar.gz"
tar -czf "$a" --exclude=node_modules --exclude='*/logs' --exclude='*/outils/minecraft/runtime' --exclude='*/outils/cs2/server' --exclude='*/outils/cs2/steamcmd' --exclude='*-venv' --exclude='*-lib' \
  -C "$(dirname "$racine")" "$(basename "$racine")" && gzip -t "$a" && rclone copy "$a" "$dest" || ok=0

mkdir -p "$tmp/systeme"
crontab -l > "$tmp/systeme/crontab.txt" 2>/dev/null
[ -d "$HOME/.config/systemd/user" ] && cp -r "$HOME/.config/systemd/user" "$tmp/systeme/systemd-user"
[ -f "$HOME/.ssh/config" ] && cp "$HOME/.ssh/config" "$tmp/systeme/ssh-config"
rclone sync "$tmp/systeme" "${dest}miroir/systeme" --backup-dir "${dest}anciens/$jour/systeme" || ok=0

# Le ménage n'a lieu que si la copie du jour est bonne : on ne jette jamais l'ancien sans avoir le neuf.
if [ $ok = 1 ]; then
  rclone delete "$dest" --max-depth 1 --include 'assistant-*.tar.gz' --min-age 30d
  for d in $(rclone lsf --dirs-only "${dest}anciens" 2>/dev/null | tr -d /); do
    [[ "$d" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ && "$d" < "$limite" ]] && rclone purge "${dest}anciens/$d"
  done
  echo "OK : copie envoyée ($(du -h "$a" | cut -f1))"
else
  echo "ÉCHEC de la copie de secours"; exit 1
fi
