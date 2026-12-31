# L'assistant complet

C'est la copie de l'assistant que j'utilise tous les jours : ses règles, sa mémoire (vide), ses garde-fous, ses skills, ses applis, ses outils et ce qu'on a appris en le construisant. Mes données personnelles et professionnelles ont été retirées ; les noms, adresses et réglages que tu verras sont des exemples.

Tout est en français. Pour une version courte en anglais, voir le [kit de base](../README.md).

## Installer

Il te faut un ordinateur sous Linux qui reste allumé (le mien est un vieux portable sous Ubuntu), [Claude Code](https://code.claude.com/docs) avec un abonnement, `git`, `jq` et `python3`. Ajoute `node` pour les applis.

```bash
git clone https://github.com/lucguignard/claude-memory-kit
bash claude-memory-kit/assistant-complet/installe.sh
cd ~/Assistant && claude
```

Le dossier doit s'appeler `~/Assistant` : des scripts en dépendent. L'installation n'écrase aucun fichier existant. Au premier démarrage, l'assistant te pose quelques questions et remplit tes fiches.

**Avant d'accepter**, lis `.claude/settings.json` : il lance des scripts de `scripts/` à chaque étape. L'un d'eux enregistre `Pro/` et `Perso/` dans git après chaque réponse, sur ta machine seulement.

## Ce qu'il y a dedans

| Dossier | Contenu |
|---|---|
| `CLAUDE.md` | Les règles que l'assistant suit |
| `Pro/`, `Perso/` | Sa mémoire : préférences, profil, journal, projets longs |
| `.claude/skills/` | 24 méthodes de travail : chef de projet, conseil des sages, impression, présentation, 3D, relecture… |
| `.claude/agents/` | 3 assistants spécialisés : contrôle des chiffres, lecture, rédaction |
| `scripts/` | Garde-fous, contrôles avant remise, audit et veille de nuit |
| [`applis/`](applis/) | 9 applis, une notice dans chaque dossier |
| [`outils/`](outils/LISEZMOI.md) | Réveil du PC, accès à distance, sauvegardes, serveurs de jeu… |
| [`methodes/`](methodes/LISEZMOI.md) | Ce qu'on a appris, une fiche par sujet |

Les applis : centre de contrôle, assistant vocal, carnet du jour, veille du matin, courses et menus, recherche d'appartement, questionnaire anonyme, tournoi entre amis, studio de musique.

La liste de tous les outils, rangés par usage : [page du dépôt](https://github.com/lucguignard/claude-memory-kit/blob/main/README.fr.md#outils).

## Par où commencer

1. Utilise l'assistant une semaine, sans rien d'autre. Corrige-le : il note chaque correction dans `Pro/preferences.md`. C'est ce qui le rend utile.
2. Installe l'accès depuis le téléphone : [methodes/acces-a-distance.md](methodes/acces-a-distance.md).
3. Ajoute une appli ou une tâche de nuit à la fois. Les tâches de nuit consomment ton abonnement.

Tu peux aussi demander à l'assistant : « lis methodes/reveil-du-pc.md et aide-moi à le mettre en place ».

## À savoir

- **Permissions** : les miennes ne sont pas dans la copie. Claude Code te demandera donc plus souvent ton accord ; à toi de choisir ce que tu autorises.
- **Garde-fous** : ils arrêtent des erreurs courantes, pas tout. Garde des sauvegardes.
- **« Jarvis »** est le nom que je lui ai donné. Change-le si tu veux.
- **Clés et mots de passe** : jamais dans ces dossiers. Les applis lisent un `config.json` que git ignore, à créer depuis `config.exemple.json`.
- **Ce qui a été essayé** : l'installation dans un dossier vide et le démarrage des neuf applis. Les scripts nettoyés n'ont pas tous été relancés un par un, notamment les installateurs de jeux, la copie de secours et le réveil du PC dans cette version. Rien n'a été essayé avec le serveur sous Windows ou Mac.
- **Relevé d'annonces et panier de courses** : vérifie les conditions d'utilisation des sites avant de t'en servir. Le panier est coupé par défaut.

## Licence

MIT, sauf les éléments repris d'autres auteurs, listés dans [CREDITS.md](CREDITS.md). Utilise, modifie, partage.
