# Point du matin (mail de Jarvis, jours ouvrés)
Chaque matin ouvré, un mail avec ce qui doit avancer dans la journée et une idée concrète pour le métier.

- `scripts/point-du-matin.sh` (cron 7 h 30, lundi à vendredi ; jours fériés sautés) lit projets.md, le tableau des chantiers, les journaux pro de la semaine et les réponses de l’utilisateur, lance Claude (Opus) avec `scripts/point-du-matin-prompt.md`, passe le filtre pro, puis envoie depuis la boîte Gmail de Jarvis (`scripts/point-du-matin-mail.py`, adresse de l’utilisateur dans `~/.config/jarvis-mail/point-du-matin`, hors dépôt).
- `AAAA-MM-JJ.html` : le mail du jour. `idees.md` : idées envoyées et avis de l’utilisateur (pas de doublon).
- **Répondre au mail** (« idée OK », « bof », une consigne) : la réponse est lue le lendemain et prise en compte.
- **Congés** : écrire la date de reprise moins un jour dans `pause-jusqu-au` (AAAA-MM-JJ) ; ou le dire à Jarvis.
- Échec ou filtre bloquant : notification ntfy sur le téléphone, rien ne part. Journal : `logs/point-du-matin.log`.
- Essai sans envoi : `scripts/point-du-matin.sh --sans-envoi --forcer`.
- **Longueur** : viser environ 400 mots dès la rédaction ; chaque passe de coupe coûte du temps.
