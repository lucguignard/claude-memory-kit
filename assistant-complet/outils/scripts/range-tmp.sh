#!/bin/bash
# Range les brouillons des sessions Claude inactives : /tmp (mémoire vive, quota) -> disque.
# Rien n'est supprimé : copie, comparaison, puis lien symbolique à l'ancien emplacement.
# Ne touche pas une session modifiée depuis moins de N heures ou dont un fichier est ouvert.
# Usage : range-tmp.sh [--essai] [heures]     (24 h par défaut)
# Rangé dans ~/.cache/tmp-sessions/<session>/ ; journal : ~/Assistant/logs/range-tmp.log
essai=0; [ "$1" = "--essai" ] && { essai=1; shift; }
heures="${1:-24}"
base="/tmp/claude-$(id -u)"
dest="$HOME/.cache/tmp-sessions"
log="$HOME/Assistant/logs/range-tmp.log"
mkdir -p "$dest" "$(dirname "$log")"; chmod 700 "$dest"
exec 9>"$dest/.verrou"; flock -n 9 || exit 0

occupee() {  # fichier ouvert ou processus travaillant dans le dossier
  [ -n "$(find /proc/[0-9]*/fd /proc/[0-9]*/cwd /proc/[0-9]*/exe -maxdepth 1 -type l \
      \( -lname "$1" -o -lname "$1/*" \) -print -quit 2>/dev/null)" ] && return 0
  grep -qsF "$1/" /proc/[0-9]*/maps
}

{
  echo "== $(date '+%F %H:%M') : début (inactives depuis ${heures} h, essai=$essai)"
  for sp in "$base"/*/*/scratchpad; do
    [ -d "$sp" ] && [ ! -L "$sp" ] || continue
    sess="$(dirname "$sp")"; id="$(basename "$sess")"
    [ "$(du -xsm "$sp" | cut -f1)" -ge 5 ] || continue
    [ -n "$(find "$sess" -xdev -mmin "-$((heures * 60))" -print -quit)" ] && continue
    occupee "$sess" && { echo "occupée : $id"; continue; }
    for e in "$sp"/* "$sp"/.[!.]*; do
      [ -e "$e" ] && [ ! -L "$e" ] || continue
      mo="$(du -xsm "$e" | cut -f1)"; [ "$mo" -ge 2 ] || continue
      cible="$dest/$id/$(basename "$e")"
      [ -e "$cible" ] && { echo "déjà présent, laissé : $cible"; continue; }
      [ $essai = 1 ] && { echo "à ranger : $mo Mo $e"; continue; }
      mkdir -p "$dest/$id"
      if cp -a "$e" "$cible" && diff -r --no-dereference "$e" "$cible" >/dev/null; then
        mv "$e" "$e.range" && ln -s "$cible" "$e" && rm -rf "$e.range" && echo "rangé : $mo Mo $e"
      else
        echo "ÉCHEC, original gardé : $e"; mv "$cible" "$cible.incomplet-$(date +%s)" 2>/dev/null
      fi
    done
  done
  echo "fin : $(df -h --output=used,avail /tmp | tail -1) (utilisé, libre)"
} >> "$log" 2>&1
