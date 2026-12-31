# Aujourd'hui

Carnet du jour sur le téléphone : tu notes ou tu dictes, l'assistant range en tâches et rendez-vous, puis te prévient.

Il faut : Node 22, `claude` connecté, faster-whisper pour les notes vocales (transcrites sur ton serveur).

```bash
cd ~/Assistant/applis/aujourdhui && npm install
cp config.exemple.json config.json
python3 -m venv ~/Assistant/outils/whisper-venv && ~/Assistant/outils/whisper-venv/bin/pip install faster-whisper
~/Assistant/outils/services/installe.sh aujourdhui
~/Assistant/outils/acces/ts serve --bg --https=8447 http://127.0.0.1:8799
```

- `appareil` : adresse Tailscale (100.x.x.x) du seul téléphone autorisé. Tout autre appareil reçoit une erreur 403.
- `adresse` se termine par `/`.
- Notifications sur iPhone (iOS 16.4 ou plus récent) : ajouter la page à l'écran d'accueil, l'ouvrir depuis l'icône, puis accepter les notifications.
- Les clés de notification se créent seules dans `~/.config/app-aujourdhui`.

La lumière de la scène suit le soleil de Paris : pour ta ville, change `LAT` et `LON` dans `public/scene.js`.
