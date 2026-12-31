# Courses

Menus de la semaine selon les goûts de chacun, promos du magasin, liste de courses rangée par rayon. Plusieurs personnes, chacune son code.

Il faut : Node 22, Python 3, jq, `claude` connecté.

```bash
cd ~/Assistant/applis/courses
cp config.exemple.json config.json
~/Assistant/outils/services/installe.sh courses
node ajoute.js moi          # crée la personne et affiche son code
./installe.sh               # met l'appli en ligne (public, port 443)
```

- `installe.sh` ouvre l'appli à tout internet, protégée par les codes. Pour la garder privée, remplacer `funnel` par `serve` dans ce fichier.
- `node ajoute.js <id> --retire` supprime le code et garde les données. Identifiant : minuscules, chiffres, tirets.
- Les menus se composent la nuit du mercredi au jeudi (`mercredi.sh`, voir `outils/crontab.exemple`), aux frais de ton abonnement Claude.

## Remplir le panier (coupé par défaut)

`panier.js` cherche ta liste sur le site d'Intermarché et la met au panier, dans un Chrome où tu t'es connecté toi-même. Il ne choisit pas de créneau, ne valide pas et ne paie jamais. Il s'arrête si le site demande une vérification.

À savoir avant de l'activer (`"panier": true`) : les conditions du site peuvent interdire l'automatisation, à toi de les lire ; c'est ton compte qui est en jeu ; le programme casse dès que le site change. Il faut `xvfb-run` et Google Chrome. La connexion se fait par le réseau privé, jamais par une adresse publique. Commencer par `node panier.js moi --essai`, qui n'ajoute rien.
