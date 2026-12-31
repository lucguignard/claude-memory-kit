# Sauvegardes

Trois niveaux :

1. **git local** : `scripts/sauvegarde.sh` enregistre les fiches après chaque réponse. Protège d'une erreur, pas d'une panne du disque.
2. **Copie chiffrée hors de la maison**, chaque nuit : `outils/scripts/secours-drive.sh`.
3. **Essai de restauration** : sans lui, on ne sait pas si le reste sert à quelque chose.

## Mise en place

1. Installer rclone, puis `rclone config` : créer un stockage en ligne (Google Drive par exemple), puis un second de type **crypt** par-dessus, nommé `secours`. Le script refuse un stockage non chiffré.
2. **Ranger les deux mots de passe du crypt dans ton gestionnaire de mots de passe.** Serveur perdu sans eux, copie illisible.
3. Lancer une fois `outils/scripts/secours-drive.sh`, lire `logs/secours-drive.log`, puis ajouter la ligne cron.

Il garde 30 jours et n'efface l'ancien que si la copie du jour est bonne. `scripts/surveille-secours.sh` signale une copie en échec ou bloquée.

Le script écarte ce qui se retélécharge (dépendances, modèles, serveurs de jeu). Les identifiants de `~/.config` ne sont pas copiés non plus : garde-les dans ton gestionnaire.

## Essai de restauration, à faire une fois puis de temps en temps

```bash
mkdir ~/essai-restauration && cd ~/essai-restauration
rclone lsf secours: | grep assistant- | sort | tail -1       # la plus récente
rclone copy secours:assistant-AAAA-MM-JJ.tar.gz .
tar -xzf assistant-*.tar.gz && ls && git -C */ log --oneline | head -3
```

Ouvrir deux ou trois fiches, comparer avec l'original, puis supprimer le dossier d'essai.

## Appris à nos dépens

- L'identifiant Google fourni avec rclone est partagé par tous ses utilisateurs et sature. Créer le sien (guide de rclone) ou ralentir, ce que fait le script.
- Ne pas fabriquer l'archive dans `/tmp`, parfois en mémoire vive.
- Éteindre proprement (`sudo poweroff`). Une coupure en pleine écriture peut vider des fichiers de git. `git config core.fsync committed` réduit ce risque.

## Git abîmé après une coupure

1. Copier tout le dossier `.git` ailleurs avant de toucher à quoi que ce soit.
2. `git fsck` liste les dégâts. Retirer les objets vides : `find .git/objects -type f -empty -delete`.
3. Retrouver le dernier enregistrement sain dans `.git/logs/HEAD` et y ramener la branche : `git update-ref HEAD <identifiant>`.
4. `git read-tree HEAD`, puis `git status`. Les fichiers du dossier n'ont pas bougé : les enregistrer à nouveau.
