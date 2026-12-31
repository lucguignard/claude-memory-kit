# Tâches de nuit

Trois rendez-vous, tous facultatifs, lancés par cron (`outils/crontab.exemple`) :

- **Audit, 5 h** : relit les conversations de la veille, repère ce qui a été corrigé ou raté et propose des règles. Voir `Pro/audit/LISEZMOI.md`.
- **Veille, 6 h** : cherche les nouveautés utiles. Voir `applis/veille/LISEZMOI.md`.
- **Point du matin, 7 h 30** : un mail avec la journée et quelques idées. Voir `Pro/point-du-matin/LISEZMOI.md`.

Tu peux aussi monter ta propre équipe d'agents, avec un poste chacun : voir [outils/equipe](../outils/equipe/LISEZMOI.md).

## Le jeton

Une tâche cron n'a pas ta session ouverte. Lance `claude setup-token` (jeton valable un an), puis :

```bash
mkdir -p ~/.config/claude-nuit
(umask 077; read -rsp "Jeton : " j; echo "export CLAUDE_CODE_OAUTH_TOKEN=$j" > ~/.config/claude-nuit/jeton.env)
```

Le jeton ne va jamais dans le dossier de l'assistant. Note sa date de fin.

## Règles apprises

- Chaque tâche a un verrou, une durée maximale, un journal dans `logs/` et une alerte sur le téléphone en cas d'échec (`scripts/alerte-echec.sh`). Une tâche muette qui échoue passe inaperçue des semaines.
- Un modèle plus léger suffit la nuit. Ces tâches consomment ton abonnement.
- La nuit, l'assistant prépare ; ce qui touche `.claude/` attend dans `a-brancher/` et se branche en ta présence.
- Une conversation à ne pas faire relire par l'audit ni la veille : mettre son identifiant, un par ligne, dans `~/.config/claude-nuit/sessions-privees.txt`.
- Installer une nouveauté : copie d'abord, essai ensuite, retour arrière automatique si l'essai échoue.
- `~/.claude-machine` contient le nom de la machine, repris dans le nom des journaux.

## Mails de l'assistant

`scripts/mail-jarvis.py` envoie depuis une boîte réservée à l'assistant (`~/.config/jarvis-mail/adresse`, `mdp-app`, `test`). Aperçu par défaut, puis `--test` vers toi seul, puis `--envoyer`, refusé si ce mail précis n'a pas été testé.

## Notifications muettes sur iPhone

ntfy peut cesser d'afficher ses notifications sur iOS alors que le message est bien parti. Vérifier l'historique du sujet, couper puis remettre l'actualisation en arrière-plan et les notifications, redémarrer le téléphone. Sinon, une page ajoutée à l'écran d'accueil avec ses propres notifications (`applis/aujourdhui`) est plus fiable.
