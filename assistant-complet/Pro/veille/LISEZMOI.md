# Veille IA quotidienne

Chaque matin à 6 h, `scripts/veille.sh` (cron du serveur) analyse le dernier jour de travail de l’utilisateur (journaux pro et perso + demandes tapées dans les sessions Claude du serveur) et cherche les skills, plugins, MCP, fonctions de Claude ou techniques qui l'auraient rendu plus efficace. Consigne : `scripts/veille-prompt.md`.

- `AAAA-MM-JJ.md` : la veille pro du jour (les suggestions perso vont dans `Perso/veille/`).
- `installe.md` : ce qui est installé sur le serveur.
- `appliquees.md` : ce qui a été appliqué à partir d'une veille.
- `deja-proposes.md` : tout ce qui a déjà été proposé (pour ne pas le reproposer).

**Page téléphone** : à 7 h, `~/Assistant/applis/veille/notif.sh` envoie une notification ntfy qui ouvre la page « Veille du matin » (service `assistant-veille`, port 8788 en local, ouverte au téléphone par Tailscale en mode utilisateur). Boutons **Installer** (lance `scripts/veille-installe.sh`, le résultat revient en notification) et **Passer**. Les décisions sont notées dans `decisions.md`, et la veille suivante en tient compte. Clé d'accès et sujet ntfy dans `~/Assistant/applis/veille/config.json`, hors dépôt.

Chaque veille propose 2 ou 3 skills trouvés sur internet ; consigne dans `scripts/veille-prompt.md`.

Quand l’utilisateur dit « applique la N de la veille du JJ/MM » : on l'installe ensemble, puis on ajoute une ligne à `appliquees.md` et on met à jour `installe.md`.
