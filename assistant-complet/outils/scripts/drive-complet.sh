#!/bin/bash
# Crée le stockage rclone « gdrive » : accès complet à ton Google Drive (lecture et écriture).
rclone listremotes | grep -q '^gdrive:$' && { echo "gdrive existe déjà"; exit 0; }
echo ">>> Ouvre le lien http://127.0.0.1:53682/... affiché ci-dessous, puis accepte avec ton compte Google."
echo ">>> Serveur sans écran : connecte-toi d'abord avec « ssh -L 53682:localhost:53682 moi@mon-serveur »."
rclone config create gdrive drive scope=drive
rclone lsf gdrive: --max-depth 1 | head
