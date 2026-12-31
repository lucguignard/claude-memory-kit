# Chantiers

Un chantier = une tâche qui dure plus d'une session (analyse de chiffres, refonte de site, préparation de salon…). Les chantiers pro vont ici pour pouvoir être repris depuis n'importe quelle session.
Chaque chantier a son dossier `chantiers/<nom-court>/` avec trois fichiers :

- **plan.md** : l'objectif en une phrase, puis les étapes à cocher (`- [ ]` / `- [x]`), avec la date de création.
- **trouvailles.md** : ce qu'on a appris en chemin (chiffres, sources, décisions), daté.
- **avancement.md** : journal court, une puce par session : ce qui a été fait, où on s'est arrêté, prochaine étape.

Règles pour Claude :
- Au début d'une tâche qui ressemble à un chantier en cours, lire ses trois fichiers avant d'agir.
- Mettre à jour plan.md et avancement.md au fil de l'eau (pas seulement à la fin), pour pouvoir reprendre après une compaction ou un /clear.
- **Une étape = un résultat + un contrôle** (repris d'ICM) : sous chaque étape non triviale de plan.md, une ligne `Contrôle :` avec un geste concret (« totaux refaits depuis l'export », « page ouverte sur téléphone »), jamais « vérifier que c'est bon ». On ne coche qu'après l'avoir fait.
- **Étape lourde ou reprise par une autre session** : ajouter dessous `Entrées :` (fichiers exacts à lire), `Ne pas charger :` (ce qu'on ouvrirait à tort : anciennes versions, autres chantiers) et `Sortie :` (fichier produit). Entrée absente ou vide : s'arrêter et le dire.
- **Test de la session neuve** : avant de s'arrêter, se demander si une session qui n'ouvre que les trois fichiers saurait où on en est, quoi faire ensuite et avec quels fichiers. Sinon, compléter avancement.md.
- Chantier terminé : le noter en tête de plan.md (« Terminé le AAAA-MM-JJ »), reporter la décision durable dans projets.md, puis déplacer le dossier dans `chantiers/_termines/`.

## Tableau de suivi (inspiré de PlainBoard)
- [TABLEAU.md](TABLEAU.md) = kanban (« qui doit agir » : en cours / attend moi / attend un tiers / en pause) + vue Flow (cadrage → production → contrôle → livraison → retours, avec alerte ⚠️ après 7 jours sans activité). Généré, jamais modifié à la main.
- Chaque plan.md commence par un bloc `## Suivi` : `Statut :`, `Étape :`, `Prochaine étape :`, `Échéance :` (valeurs ci-dessus). Le tenir à jour à chaque session, avec une puce datée dans avancement.md (c'est elle qui donne la dernière activité).
- Après toute modif d'un chantier (ouverture, changement de statut, clôture) : `python3 scripts/tableau-chantiers.py`.
- Chantier ⚠️ dormant : le signaler à l’utilisateur en une ligne (relancer, mettre en pause ou terminer).

Source des trois règles ICM : dépôt GitHub `RinDig/icm-architect` (licence MIT), idées reprises, skill non installé (ferait doublon avec cette organisation).
