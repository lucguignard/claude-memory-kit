# Centre de contrôle

Une page pour téléphone et ordinateur : tâches en attente, projets, documents, agents lancés en arrière-plan. Tu tapes une demande, un agent Claude travaille sur le serveur et le résultat arrive dans la page.

Il faut : Node 22, git, jq, `claude` connecté.

```bash
cd ~/Assistant/applis/centre
cp config.exemple.json config.json        # remplir ; cle : openssl rand -hex 24
~/Assistant/outils/services/installe.sh centre
~/Assistant/outils/acces/ts serve --bg --https=8446 http://127.0.0.1:8792
~/Assistant/outils/liens/centre-lien.sh   # lien de première ouverture
```

- Le lien contient la clé. Il pose un cookie, ensuite l'adresse simple suffit. Pour un autre appareil, `outils/liens/centre-code.sh` donne un code à usage unique valable une heure.
- `agents_max` limite le nombre d'agents en même temps. Chacun consomme ton abonnement.
- Les agents utilisent le jeton de nuit (`methodes/taches-de-nuit.md`).
- À garder sur ton réseau privé (`serve`), jamais en public (`funnel`) : cette page donne des ordres à ton serveur.
