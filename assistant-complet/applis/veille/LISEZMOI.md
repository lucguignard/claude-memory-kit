# Veille du matin

Chaque nuit, l'assistant cherche ce qui a changé dans ses outils, puis te propose quelques améliorations. Tu lis au réveil et tu touches **Installer** ou **Ignorer**.

Il faut : Node 22, git, jq, `claude` connecté, le jeton de nuit.

```bash
cd ~/Assistant/applis/veille
cp config.exemple.json config.json        # deux valeurs au hasard à créer
~/Assistant/outils/services/installe.sh veille
~/Assistant/outils/acces/ts serve --bg --https=8445 http://127.0.0.1:8788
```

Décommenter ensuite les lignes « Veille » de `outils/crontab.exemple`. Règles de la recherche : `Pro/veille/LISEZMOI.md`.

- La notification passe par ntfy.sh, un service public : qui connaît le nom du sujet lit les messages, et le lien contient la clé de la page. D'où un sujet impossible à deviner et une page gardée sur le réseau privé.
- Le bouton **Installer** laisse Claude modifier ton dossier. Lis la fiche avant de toucher.
- Centre et Aujourd'hui utilisent le même sujet ntfy, lu dans ce `config.json`.
- La page peut aussi montrer les appartements trouvés par `applis/immo`.
