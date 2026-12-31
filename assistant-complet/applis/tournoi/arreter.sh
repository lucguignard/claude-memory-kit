#!/bin/bash
# Après le tournoi : coupe le tunnel et la page, et les retire du démarrage automatique.
# Les résultats restent dans data/state.json (et l'historique dans data/historique.log).
systemctl --user disable --now tournoi-tunnel tournoi
rm -f ~/.config/systemd/user/tournoi.service ~/.config/systemd/user/tournoi-tunnel.service
systemctl --user daemon-reload
echo "TOURNOI Live arrêté. Plus rien n'est exposé sur Internet."
