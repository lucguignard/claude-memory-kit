#!/bin/bash
# Lance une commande longue détachée de la session (survit à la fin de la session, évite le code 144), journal + PID dans ~/Assistant/detache/.
# Usage : scripts/detache.sh <nom> <commande…>   |   scripts/detache.sh --etat   |   scripts/detache.sh --stop <nom>
d="$HOME/Assistant/detache"; mkdir -p "$d"
case "$1" in
  --etat) for p in "$d"/*.pid; do [ -e "$p" ] || { echo "Rien en cours."; exit 0; }
            n=$(basename "$p" .pid); if kill -0 "$(cat "$p")" 2>/dev/null; then echo "$n : en cours (PID $(cat "$p")), journal $d/$n.log"; else echo "$n : terminé, journal $d/$n.log"; fi; done; exit 0;;
  --stop) [ -f "$d/$2.pid" ] || { echo "Inconnu : $2"; exit 1; }; kill -- "-$(cat "$d/$2.pid")" 2>/dev/null || kill "$(cat "$d/$2.pid")" 2>/dev/null; echo "Arrêté : $2"; exit 0;;
esac
nom="$1"; shift
[[ "$nom" =~ ^[A-Za-z0-9_-]+$ ]] && [ $# -gt 0 ] || { echo "Usage : $0 <nom> <commande…> | --etat | --stop <nom>"; exit 1; }
if [ -f "$d/$nom.pid" ] && kill -0 "$(cat "$d/$nom.pid")" 2>/dev/null; then echo "Déjà en cours : $nom"; exit 1; fi
setsid nohup "$@" >"$d/$nom.log" 2>&1 </dev/null &
echo $! >"$d/$nom.pid"
echo "Lancé : $nom (PID $!), journal $d/$nom.log"
