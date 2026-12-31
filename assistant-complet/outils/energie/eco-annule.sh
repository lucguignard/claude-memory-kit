#!/bin/sh
systemctl set-default graphical.target
systemctl enable --now cups cups-browsed bluetooth avahi-daemon 2>/dev/null
systemctl start gdm
echo "✅ Réglages d'origine remis"
