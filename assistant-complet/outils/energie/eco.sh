#!/bin/sh
# Économies d'énergie du serveur (annuler : sudo sh eco-annule.sh)
systemctl set-default multi-user.target          # plus de bureau GNOME au démarrage
systemctl disable --now cups cups-browsed bluetooth avahi-daemon 2>/dev/null
systemctl stop gdm                               # coupe le bureau tout de suite
echo "✅ Économies appliquées"
