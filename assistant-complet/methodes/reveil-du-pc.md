# Réveiller un PC éteint

Un signal envoyé sur le réseau de la maison allume le PC. On l'envoie depuis le serveur, donc de n'importe où. Vérifié sur notre installation : PC complètement éteint, joignable en 40 secondes environ.

**Conditions** : PC branché en Ethernet, sur le même réseau que le serveur. Le Wi-Fi ne convient pas.

## Windows 11

1. Gestionnaire de périphériques > Cartes réseau > ta carte Ethernet > Propriétés.
   - *Avancé* : « Wake on Magic Packet » activé, « Wake on LAN après arrêt » activé (noms variables selon la carte).
   - *Gestion de l'alimentation* : autoriser ce périphérique à sortir l'ordinateur du mode veille, seulement par paquet magique.
2. Panneau de configuration > Options d'alimentation > Choisir l'action des boutons d'alimentation : décocher **Activer le démarrage rapide**.

## BIOS (noms chez MSI, proches ailleurs)

- **ErP Ready** : désactivé, sinon la carte réseau n'est plus alimentée PC éteint.
- **Resume By PCI-E Device** : activé.

Repère : PC éteint, le voyant de la prise Ethernet reste allumé. S'il s'éteint, revoir le BIOS.

## Serveur

1. Adresse matérielle : `getmac /v` sur le PC.
2. La mettre dans `outils/reglages.env` (`PC_MAC`), avec `DIFFUSION_LOCALE` et `PC_SSH`.
3. `outils/pc/reveille-pc.py`

Le programme envoie le signal, puis attend jusqu'à 3 minutes que le PC réponde en SSH ([acces-a-distance](acces-a-distance.md)). Sans SSH : `--sans-attente`.

## Si ça ne marche pas

- Essayer d'abord PC en veille, puis éteint. Veille seule qui marche : démarrage rapide ou ErP.
- Après une coupure de courant, certains PC doivent être démarrés une fois à la main.
- Box ou répéteur qui isole les appareils : brancher PC et serveur sur la même box.
- L'adresse doit être celle de la carte Ethernet, pas du Wi-Fi.
