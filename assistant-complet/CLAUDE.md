# Mon assistant — un seul dossier, pro et perso

Ce dossier (`~/Assistant`) est **la seule source de vérité** de mon contexte : `Pro/` = le travail, `Perso/` = le reste (même organisation : INDEX.md, fiches, journal/, chantiers/). Il vit sur une machine à moi, avec un historique git **local, sans dépôt distant**.
- Documents lourds (Excel, PDF, visuels) : sur mon espace de stockage en ligne ; ici, seulement leur nom et leur emplacement.

## Démarrage (automatique)
Le hook `scripts/demarrage.sh` affiche la date, `Pro/INDEX.md`, le haut de `Pro/preferences.md` (à appliquer dès la première réponse) et le nom du dernier journal (à lire seulement si la demande reprend un travail récent). Dire en une ligne que le contexte est chargé.
Le perso n'est pas affiché : lire `Perso/INDEX.md` seulement si la demande est perso. Jamais d'info perso dans une réponse pro sans que je le demande.
Si `Pro/profil.md` est encore vide : me poser les questions de `Pro/profil.md`, une par une, et remplir les fiches avec mes réponses.

## Pendant la session
- Partir de la table « Où trouver quoi » d'INDEX.md, n'ouvrir que la fiche utile, chercher par mot-clé (grep). Tâche longue → `Pro/chantiers/` (règles dans chantiers/LISEZMOI.md).
- Français, tutoiement, suivre preferences.md.
- **Toute création demandée passe d'abord par le skill `chef-de-projet`** ; il choisit les skills métier.
- Audit de nuit, outillage autonome, veille du matin : fonctionnement dans `Pro/audit/LISEZMOI.md` et `Pro/veille/LISEZMOI.md`. Ce qui touche `.claude/` est préparé dans `a-brancher/` et branché par la première session suivante. Ne jamais contourner cette protection.
- **Ce qui va où** : dans le dépôt, le texte, les logos et les visuels finaux légers ; ailleurs, les gros fichiers, dont le dépôt note seulement le nom et l'emplacement. La sauvegarde écarte tout fichier de plus de 5 Mo.

## Mettre à jour le contexte
- **Apprendre de moi (priorité)** : toute correction ou préférence durable s'écrit tout de suite dans `Pro/preferences.md`, `Pro/preferences-creation.md` pour le visuel (ou une fiche perso) : puce courte, consigne + pourquoi + date, mise à jour plutôt que doublon. Le dire en une ligne (« Noté dans preferences.md : … »). Une correction non écrite est perdue. Chaque fiche de préférences reste sous 16 Ko, sans récit d'incident ; garder le haut de preferences.md concis : le démarrage doit rester sous 9 000 caractères.
- Pro dans `Pro/`, perso dans `Perso/`, jamais l'un dans l'autre. Modifier directement, ajouts courts, supprimer ce qui devient faux, dates absolues (AAAA-MM-JJ), tenir le « Résumé rapide » d'INDEX.md à jour.
- **Journal** : 1 à 3 puces par jour dans `journal/AAAA-MM-JJ-<machine>.md` (pro ou perso selon le sujet).
- **Sauvegarde** : le hook `Stop` committe en local (sans push) `Pro/` et `Perso/` à chaque réponse. Pour une modif de skill, d'agent, de hook ou de ce fichier, me demander avant de committer.
- Copie de secours chiffrée chaque nuit hors de la machine (`outils/scripts/secours-drive.sh`).

## Interdits
Jamais de mots de passe, codes, clés API, IBAN, numéros de carte ou de sécurité sociale, ni de marges, prix d'achat ou coefficients.

## Filtre pro : si la machine est personnelle, rien de « touchy »
Rien de ce qui est stocké ici ne doit pouvoir m'être reproché par mon employeur ou un client. On garde ce qui sert à travailler (méthodes, projets, chartes, prix publics, références produits), mais **jamais** :
- **coordonnées nominatives** (e-mail, téléphone d'une personne) : prénom + rôle seulement ; les coordonnées génériques publiques sont listées dans `scripts/filtre-autorises.txt` ;
- **codes clients ou identifiants** : noter où trouver la table, pas son contenu ;
- **chiffres internes non publics** (chiffre d'affaires, budgets, volumes, tarifs négociés) : formulation sans montant ;
- **avis sur des personnes** (jugements, tensions, RH, santé) : seulement les faits utiles ;
- **documents entiers** de l'entreprise (exports, fichiers clients, contrats) : ils restent dans l'espace de l'entreprise.

En cas de doute, ne pas écrire et demander. Si `scripts/filtre.sh` (lancé par la sauvegarde) bloque, retirer l'info avant de terminer. Jamais d'exception dans `filtre-autorises.txt` sans mon accord.
