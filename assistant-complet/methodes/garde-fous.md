# Garde-fous

Une règle écrite est suivie la plupart du temps. Un hook, lui, s'exécute à chaque fois. Quand une erreur revient deux fois, on écrit la règle ; quand elle revient encore, on écrit un hook. Réglage : `.claude/settings.json`.

| Script | Ce qu'il fait |
|---|---|
| `garde-destructif` | Bloque ce qui supprime sans retour, écrase un historique git, pousse en ligne ou éteint une machine |
| `garde-injection` | Voir plus bas |
| `garde-secret` | Prévient si un mot de passe ou une clé vient d'être collé dans un message, sans le répéter |
| `filtre` + `filtre-autorises.txt` | À la sauvegarde, refuse coordonnées, codes clients et chiffres internes |
| `garde-artifact`, `garde-drive` | Empêchent de publier une fiche interne ou d'envoyer un fichier trop lourd |
| `garde-session` | Signale qu'une autre session travaille sur le même chantier |
| `garde-conso` | Prévient quand on reprend une longue conversation refroidie |
| `garde-reponse`, `garde-anglais` | Relisent la réponse : style, langue |
| `garde-pkill`, `garde-playwright`, `garde-capture`, `garde-pptx` | Évitent des pannes déjà rencontrées |
| `alerte-attente` | Envoie une notification quand l'assistant attend ta réponse |

`scripts/teste-gardes.py` rejoue une série de cas. À lancer après toute modification d'un garde.

## Textes piégés

Une page web, un mail ou un PDF peut contenir une phrase cachée qui donne des ordres à l'assistant. Dès qu'un contenu extérieur a été lu, `garde-injection` marque la session comme exposée : tout ce qui envoie, publie ou détruit demande alors ton accord. Le dossier `~/Rendu-tmp`, prévu pour les fichiers temporaires de rendu, reste libre.

Ce sont des filets. Ils reconnaissent des formes de commandes connues et n'arrêtent pas une attaque inventive.

## Droits

- L'assistant n'a pas le mot de passe administrateur. Quand il en faut un, il prépare un script court que tu lis et lances : `ssh -t mon-serveur sudo sh /home/moi/script.sh`.
- Un refus ne se contourne pas : un seul essai, puis il demande.
- Aucune liste d'autorisations n'est livrée dans ce dossier. Claude Code te demandera donc souvent ton accord au début ; accorde au fil de l'eau ce que tu comprends. Les autorisations de fichiers s'écrivent en chemins absolus.
- Le mode auto se règle dans `~/.claude/settings.json`, pas dans le projet.
- Les identifiants vivent hors du dossier, dans `~/.config/…`, en `chmod 600`.
