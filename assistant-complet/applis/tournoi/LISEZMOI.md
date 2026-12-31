# Tournoi entre amis

Tableau de tournoi en direct sur les téléphones : codes par joueur, scores, classement, cartes à imprimer.

Il faut : Node 22. Au moins 8 joueurs.

```bash
cd ~/Assistant/applis/tournoi
node codes.js             # un code par joueur ; --refaire pour en changer
./installe.sh             # installe et démarre
./adresse.sh              # affiche l'adresse à partager ; ./arreter.sh arrête tout
```

- **Mettre tes joueurs** : les mêmes noms à quatre endroits, `PLAYERS` et `COLORS` dans `public/logic.js`, `HEX` dans `cartes/fabrique.js`, `JOUEURS` dans l'arène Minecraft si tu l'utilises.
- L'adresse vient d'un tunnel Cloudflare gratuit et **change à chaque redémarrage**. Pour une adresse fixe : `~/Assistant/outils/acces/ts funnel --bg --https=8443 http://127.0.0.1:8787`.
- Ces tunnels retiennent les flux continus (SSE). La page interroge donc le serveur par requêtes longues.
- `installe.sh` télécharge cloudflared pour PC 64 bits (amd64). Autre processeur : changer le fichier téléchargé.
- `cartes/fabrique.js` demande `npm install playwright-core` et un Chrome. Il charge ses polices chez Google.
- `public/qrcode.min.js` : bibliothèque d'un tiers, voir `CREDITS.md`.
