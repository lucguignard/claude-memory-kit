# Accord

Un petit studio de musique dans le navigateur. Tu pars d'un modèle (pop, lo-fi, club, cinéma…), tu changes les accords, la mélodie, le tempo ou l'humeur, et tu exportes ton morceau.

Rien à installer : ouvre `index.html` dans Chrome, Edge ou Firefox.

- **Exports** : MP3, projet `.json` à rouvrir plus tard, et pack studio `.zip` (mixage et pistes en WAV, notes en MIDI).
- **Internet** : nécessaire pour l'export MP3 et les polices, chargés en ligne. Le morceau, lui, reste sur ton appareil.
- **Pour l'ouvrir depuis le téléphone** : `~/Assistant/scripts/lien-public.sh ~/Assistant/applis/accord` donne un lien temporaire. Il utilise `cloudflared`, attendu dans `applis/tournoi/bin/`.

Essayé dans Chromium : les trois exports et l'affichage à la largeur d'un téléphone. Firefox, Edge et Safari n'ont pas été essayés.
