# Une équipe d'agents

Plusieurs Claude travaillent l'un après l'autre, chacun à son poste, puis tu lis un seul bilan. Ils se transmettent leur travail par des fichiers : le deuxième lit ce que le premier vient d'écrire.

Ce modèle est livré avec trois postes d'exemple : recherche, rédaction, relecture. Garde-les, change-les ou écris les tiens.

## Démarrer
Il faut Linux et Claude Code. Le reste de l'assistant n'est pas nécessaire.

1. Copie le dossier hors de l'assistant, pour que l'équipe garde ses propres règles. Depuis le dossier qui contient ce fichier : `cp -r . ~/Equipe`
2. Remplis `~/Equipe/objectif.md`. L'équipe refuse de démarrer tant qu'il reste « À REMPLIR ».
3. Lance `~/Equipe/equipe.sh`, puis lis `~/Equipe/bilans/<date>.md`.
4. Réponds dans `consignes.md`, avec la date. L'équipe en tient compte au passage suivant.

Lance-la à la main quelques jours avant de la programmer. Ensuite, la ligne est dans [crontab.exemple](../crontab.exemple), et le jeton à créer dans [taches-de-nuit.md](../../methodes/taches-de-nuit.md).

## Les fichiers
| Fichier | Qui l'écrit |
|---|---|
| `objectif.md`, `consignes.md`, `regles.md`, `postes/` | Toi. Les agents les lisent sans pouvoir les modifier. |
| `travaux/<poste>/`, `comptes-rendus/` | Les agents, chacun à sa place. |
| `bilans/` | Le script, un par jour. |

## Changer les postes
Un fichier dans `postes/` = un agent. Ils passent dans l'ordre des noms, d'où les numéros. Nom sans accent ni espace. La ligne `Web : oui` donne accès au web ; sans elle, l'agent n'y va pas.

## Ce qu'ils peuvent faire
Lire ce dossier, écrire dans leur coin, chercher sur le web si leur fiche le permet. Ils ne lancent aucune commande et n'ont accès ni à tes mails ni à tes autres services. N'y mets quand même rien de confidentiel : un agent qui va sur le web lit aussi ce dossier.

## Ce qu'on a appris
- **Essaie les limites pour de vrai.** Les réglages personnels de Claude Code peuvent tout autoriser et passer avant la liste du script. C'est pour ça qu'il les écarte (`--setting-sources project`).
- **Commence par un but qui se constate dehors.** Sans lui, l'équipe produit des documents, pas des résultats.
- **Une chose finie par jour** vaut mieux que trois ébauches.
- **Donne-leur le droit de rater.** Une rubrique « Raté ou incertain » évite les bilans trop beaux.
- **Une seule question par agent.** Sinon c'est toi qui travailles pour eux.
- **Chaque poste consomme ton abonnement** à chaque passage. Deux postes utiles valent mieux que cinq.
