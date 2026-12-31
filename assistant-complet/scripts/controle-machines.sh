#!/bin/bash
# Contrôle du PC fixe et du Mac avant un travail qui en dépend. Lecture seule, sans sudo.
# Usage : scripts/controle-machines.sh [pc|mac] [--reveiller]   (sans nom : les deux)
# --reveiller : si le PC ne répond pas, lance outils/pc/reveille-pc.py (3 min max) puis refait le diagnostic.
# Ne prédit pas si le réveil marchera : vérifie ce qui se voit du serveur et dit quoi regarder sur place.
# Code de sortie : 0 = contrôle fait (l'état se lit dans le texte : une machine éteinte n'est pas une panne) ;
# 1 = réveil demandé (--reveiller) resté sans réponse ; 2 = usage incorrect.
export TZ=Europe/Paris
racine="$(cd "$(dirname "$0")/.." && pwd)"
reglages="$racine/outils/reglages.env"
[ -r "$reglages" ] && . "$reglages"
RESEAU="${RESEAU:-${RESEAU_LOCAL%.*}}"; RESEAU="${RESEAU:-192.168.1}"; RESEAU="${RESEAU%.}."
ts="${TAILSCALE:-$(command -v tailscale || echo "$HOME/.local/bin/tailscale")}"
# Tailscale lancé sans droits root : sa prise est dans le dossier personnel.
sock="$HOME/.local/share/tailscale/tailscaled.sock"
[ -S "$sock" ] || sock=/var/run/tailscale/tailscaled.sock
reveil="${REVEIL:-$racine/outils/pc/reveille-pc.py}"
cibles=""; reveiller=0
for a in "$@"; do
  case "$a" in
    pc|mac) cibles="$cibles $a" ;;
    --reveiller) reveiller=1 ;;
    *) echo "Usage : $0 [pc|mac] [--reveiller]"; exit 2 ;;
  esac
done
[ -n "$cibles" ] || cibles="pc mac"

repond() { timeout 12 ssh -o ConnectTimeout=8 -o BatchMode=yes "$1" "echo ok" </dev/null 2>/dev/null | grep -q ok; }

# Dernière fois que Tailscale a vu la machine (adresse lue dans la config ssh).
vu() {
  ip=$(ssh -G "$1" 2>/dev/null | awk '$1=="hostname"{print $2}')
  date_vue=$(timeout 8 "$ts" --socket="$sock" status --json 2>/dev/null |
    jq -r --arg ip "$ip" '.Peer[] | select(.TailscaleIPs[0]==$ip) | .LastSeen')
  case "$date_vue" in
    ""|0001-*) echo "  Dernière connexion Tailscale : inconnue." ;;
    *) echo "  Dernière connexion Tailscale : $(date -d "$date_vue" '+%d/%m à %H:%M')." ;;
  esac
}

# La carte réseau du PC répond-elle sur le réseau de la maison ? (résolution ARP, même si le pare-feu ignore le ping)
sur_le_reseau() {
  mac=$(tr 'A-F' 'a-f' <<< "${PC_MAC:-}")
  [ -n "$mac" ] || return 2
  adr=$(ip -4 neigh show | awk -v m="$mac" 'tolower($0) ~ m {print $1; exit}')
  [ -n "$adr" ] || adr="${PC_ADRESSE:-${RESEAU}50}"
  ping -c1 -W1 "$adr" >/dev/null 2>&1 && return 0
  sleep 9  # laisse le noyau revérifier une entrée ancienne
  ip -4 neigh show "$adr" | grep -i "$mac" | grep -q REACHABLE
}

diagnostic_pc() {
  vu pc
  ok_serveur=1
  timeout 8 "$ts" --socket="$sock" status >/dev/null 2>&1 || { ok_serveur=0; echo "  CÔTÉ SERVEUR : Tailscale ne tourne pas ici, ssh ne peut pas passer."; }
  ip -4 -o addr show 2>/dev/null | grep -qF "inet $RESEAU" || { ok_serveur=0; echo "  CÔTÉ SERVEUR : le serveur n'est pas sur le réseau $RESEAUx, le paquet de réveil n'atteindra pas le PC."; }
  [ -r "$reveil" ] || { ok_serveur=0; echo "  CÔTÉ SERVEUR : script de réveil introuvable ($reveil)."; }
  [ "$ok_serveur" = 1 ] && echo "  Côté serveur : Tailscale, réseau et script de réveil en place."
  if sur_le_reseau; then
    echo "  La carte réseau du PC répond sur le réseau : PC allumé ou en train de démarrer."
    echo "  À vérifier sur place : Windows arrivé à l'écran de connexion, Tailscale connecté, service OpenSSH (sshd) démarré."
  else
    echo "  Aucune réponse du PC sur le réseau : éteint, en veille ou coupé (normal pour un PC éteint, ne dit pas si le réveil marchera)."
    echo "  Si le réveil échoue, à vérifier sur place : 1) multiprise et alimentation du PC ; 2) les deux boîtiers CPL allumés ;"
    echo "  3) voyant de la prise réseau du PC allumé même PC éteint ; 4) BIOS : ErP désactivé, Resume By PCI-E activé"
    echo "  (une coupure de courant ou une mise à jour du BIOS peut les remettre d'origine)."
  fi
}

code=0
for c in $cibles; do
  nom="PC fixe"; [ "$c" = mac ] && nom="Mac"
  if repond "$c"; then echo "$nom : répond en SSH."; continue; fi
  echo "$nom : ne répond pas en SSH."
  if [ "$c" = mac ]; then
    vu mac
    echo "  Aucun réveil possible depuis le serveur : demander à l’utilisateur d'ouvrir le Mac (capot ouvert, sur secteur, Tailscale actif)."
    continue
  fi
  if [ "$reveiller" = 1 ]; then
    if "$reveil"; then continue; fi
    echo "Réveil sans réponse. Diagnostic :"
    code=1
  else
    echo "  Réveil à tenter : scripts/controle-machines.sh pc --reveiller"
  fi
  diagnostic_pc
done
exit "$code"
