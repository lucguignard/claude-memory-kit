#!/bin/bash
# Lance un agent du Centre de contrôle depuis le serveur (utilisé par Jarvis quand l’utilisateur le demande).
# Usage : agent.sh <pro|perso> <chantier|-> "<mission>" [opus|sonnet]
ici="$(cd "$(dirname "$0")" && pwd)"
[ $# -ge 3 ] || { echo "Usage : agent.sh <pro|perso> <chantier|-> \"<mission>\" [opus|sonnet]" >&2; exit 1; }
port="$(jq -r .port "$ici/config.json")"; cle="$(jq -r .cle "$ici/config.json")"
corps="$(jq -n --arg p "$1" --arg c "$2" --arg m "$3" --arg mo "${4:-opus}" '{portee:$p, chantier:$c, mission:$m, modele:$mo}')"
curl -fsS -m 10 -H "x-centre-cle: $cle" -H 'Content-Type: application/json' -d "$corps" "http://127.0.0.1:$port/api/agent" | jq -r '.message'
