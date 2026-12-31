# Un portable en serveur

Un vieux portable suffit : il consomme peu et sa batterie couvre les coupures. Celui-ci est un ThinkPad W540 sous Ubuntu, allumé en permanence.

- **Capot fermé** : dans `/etc/systemd/logind.conf`, `HandleLidSwitch=ignore` et `HandleLidSwitchExternalPower=ignore`, puis redémarrer.
- **Batterie** : avec TLP, charge entre 60 et 80 % (`START_CHARGE_THRESH_BAT0=60`, `STOP_CHARGE_THRESH_BAT0=80` dans `/etc/tlp.d/`, si ton portable accepte ce réglage). Une batterie toujours pleine et chaude s'use vite et peut gonfler : regarder de temps en temps.
- **Turbo du processeur coupé** : chez nous, environ 10 % de fréquence en plus coûtait 10 °C. 72 à 74 °C sans, jusqu'à 83 °C avec. `outils/energie/turbo-off.sh`, `turbo-on.sh`, et `turbo-essai.sh` pour mesurer chez toi.
- **Carte graphique dédiée** : coupée dans le BIOS si elle ne sert pas.
- **Bureau** : l'indexeur de fichiers GNOME tournait pour rien, coupé.
- `outils/energie/eco.sh` met en mode économe, `eco-annule.sh` revient en arrière.

## Réseau

- Câble de préférence. En Wi-Fi, couper l'économie d'énergie de la carte : elle ajoute des à-coups.
- `outils/reseau/surveille.sh` interroge chaque seconde la box, le DNS du fournisseur et un serveur extérieur. Pics sur la box et sur internet en même temps : le Wi-Fi de la maison. Internet seul : le fournisseur.

## Ménage

- `outils/scripts/range-tmp.sh` vide les vieux fichiers temporaires.
- `outils/services/installe.sh chrome-oublies` ferme les navigateurs de test abandonnés, qui finissent par remplir la mémoire.
