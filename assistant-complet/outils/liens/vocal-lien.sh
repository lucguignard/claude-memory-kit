#!/bin/sh
# Affiche le lien personnel de l'assistant vocal (à ouvrir une fois dans le navigateur du téléphone). Usage : vocal-lien.sh [port HTTPS, 8444 par défaut]
r="$(cd "$(dirname "$0")/../.." && pwd)"; . "$r/outils/reglages.env" || exit 1
echo "$ADRESSE_SERVEUR:${1:-8444}/?k=$(cat ~/.config/jarvis-vocal/token)"
