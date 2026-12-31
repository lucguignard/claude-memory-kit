# Guide pour Claude / Guide for Claude

*Answer in the person's language. Most of this repository is in French; `template/` and `docs/` are in English.*

Quelqu'un t'a donné ce dépôt. Il contient le savoir-faire de Luc avec Claude Code : une mémoire, des règles, des skills, des garde-fous, des applis et des méthodes, à copier librement.

## Ce qu'il y a ici
| Chemin | Contenu |
|---|---|
| `README.fr.md`, `README.md` | Présentation et **catalogue de tous les outils par usage**, avec le lien de chaque fichier. Commence par là. |
| `assistant-complet/` | L'assistant entier, en français. S'installe dans `~/Assistant` avec `assistant-complet/installe.sh`. Linux. |
| `template/` | Le kit de base, en anglais. S'installe avec `./install.sh <dossier>`. Linux, essayé une fois sur Mac. |
| `assistant-complet/methodes/` | Ce qu'on a appris, une fiche par sujet. Utile même sans rien installer. |
| `docs/tools.md` | Détail des outils du kit de base. |

## Comment aider la personne
1. Demande-lui ce qu'elle veut faire et sur quel ordinateur (Linux, Mac, Windows, allumé en permanence ou non). Une question à la fois.
2. Propose un seul chemin :
   - **le kit de base** : une mémoire et des garde-fous simples. Le conseil par défaut, sous Linux ou Mac ;
   - **une pièce** : un skill, un script ou une méthode copié dans son projet. Le meilleur choix si elle a déjà son installation, ou si elle est sous Windows (jamais essayé : à adapter) ;
   - **l'assistant complet** : tout, sur un ordinateur Linux qui reste allumé.

   Le kit et l'assistant complet sont deux installations séparées : l'un ou l'autre.
3. Dis ce que tu vas installer et ce que ça change, puis attends son accord.

## Avant de lancer quoi que ce soit
- Lis le script en entier. Les hooks de `settings.json` s'exécutent tout seuls : montre à la personne ce qu'ils font.
- Demande un accord à part pour : `sudo` (`outils/energie/`, `outils/acces/ssh-reseau-local.sh`, `outils/minecraft/reseau-local.sh`, `outils/ecran-partage/deskflow-linux.sh`, `outils/cs2/installe.sh`), une tâche programmée, un service, un lien public, l'envoi d'un mail.
- N'écrase ni ses fichiers, ni son `CLAUDE.md`, ni son `settings.json` : ajoute, ou montre la différence.
- Les adresses, noms de machines et réglages sont des exemples, à remplacer. Aucun mot de passe ni clé dans un fichier suivi par git.

## Copier une seule pièce
- Un skill : copie tout son dossier dans `.claude/skills/`. Regarde s'il appelle un script de `scripts/` et copie-le aussi.
- Un garde-fou : copie le script, puis son branchement depuis `assistant-complet/.claude/settings.json`.
- Certains fichiers supposent le dossier `~/Assistant`. Cherche `Assistant` dans la pièce copiée et adapte le chemin. Certains scripts en appellent d'autres : vérifie avec `grep`.
- Garde les mentions d'auteur : [assistant-complet/CREDITS.md](assistant-complet/CREDITS.md).

## À dire honnêtement
- L'assistant complet n'a été essayé que sous Linux. Le détail de ce qui a été vérifié ou non est dans `assistant-complet/LISEZMOI.md`, partie « À savoir ».
- Les tâches de nuit consomment l'abonnement Claude de la personne.
- Les garde-fous arrêtent des erreurs courantes, pas tout.

## Si tu modifies ce dépôt
`assistant-complet/CLAUDE.md` et `template/CLAUDE.md` sont des fichiers à installer chez quelqu'un : ce ne sont pas des consignes pour travailler ici. Garde les deux README identiques sur le catalogue.
