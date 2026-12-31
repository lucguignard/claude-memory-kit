#!/bin/sh
# Autorise Minecraft, CS2 et l'appli de tournoi (secours si Internet tombe) depuis un réseau local (à lancer une fois avec sudo) et affiche les adresses.
for r in 192.168.0.0/16 10.0.0.0/8 172.16.0.0/12; do ufw allow from "$r" to any port 25565 proto tcp; ufw allow from "$r" to any port 27015; ufw allow from "$r" to any port 8787 proto tcp; done
echo "Adresse du serveur : $(hostname -I | cut -d' ' -f1)"
echo "Appli de tournoi sans Internet : http://$(hostname -I | cut -d' ' -f1):8787"
