# Travailler avec Claude

## La mémoire tient dans des fichiers

- Un seul dossier fait foi. Deux copies finissent par se contredire.
- `INDEX.md` est une table « je cherche… → fiche ». L'assistant lit l'index, puis la seule fiche utile.
- **Une correction non écrite est perdue.** Chaque correction devient une ligne dans `preferences.md` : consigne, raison, date. La raison compte : elle permet d'appliquer la règle à un cas nouveau.
- On met à jour la ligne existante, on n'en ajoute pas une deuxième. On supprime ce qui est devenu faux.
- Les fiches restent courtes. Un CLAUDE.md au-delà de 200 lignes est moins bien suivi ; `/doctor prompt-audit` aide à le tailler.
- Dates complètes (2026-03-14), jamais « hier » ni « la semaine prochaine ».

## Les demandes

- Dire à quoi ça sert, pour qui, et à quoi on verra que c'est réussi.
- Demander à l'assistant de contredire. Un avis qui approuve tout ne sert à rien.
- Demande floue : `interview-me` pose une question à la fois. Idée à tester : `teste-mon-idee`. Décision de fond : `appelle-les-sages`.
- Toute création passe par `chef-de-projet`, qui cadre, découpe, contrôle et livre.
- Mode plan (Maj+Tab) avant un gros dossier : on corrige un plan plus vite qu'un résultat.

## La fiabilité

- Marqueurs dans les réponses : [DOC] lu dans un document, [SOURCE] sur le web, [DIT] par toi, [DÉDUIT], [SUPPOSÉ]. On voit tout de suite ce qui est à vérifier.
- « Je ne sais pas, voici comment vérifier » est une bonne réponse.
- Un total se recalcule depuis la source, par l'agent `controleur`, qui n'a pas vu le premier raisonnement.
- Un visuel se regarde vraiment, en capture (`verifie-rendu`). Le code peut être juste et la page illisible.
- Graphique : axe qui part de zéro pour des barres, période entière, et la même donnée montrée de deux façons quand le choix change la lecture.
- Un essai qui n'a pas été fait se dit.
- Deux échecs avec la même méthode : on arrête et on revoit le diagnostic.

## Les tâches longues

Un chantier = un dossier avec `plan.md`, `trouvailles.md`, `avancement.md`, tenus au fil de l'eau. La conversation peut être résumée ou coupée, le travail reprend depuis les fichiers (skill `reprise`).

## La consommation

- Chercher par mot-clé, lire des extraits, éviter d'ouvrir un gros fichier entier.
- Sous-agents seulement quand on les demande : chacun repart de zéro.
- Reprendre une très longue conversation après une heure relit tout. Mieux vaut en ouvrir une nouvelle et reprendre le chantier.
- `includeGitInstructions: false` retire un texte inutile quand on ne code pas.
- La barre d'état affiche la place occupée et la part de la fenêtre de 5 heures déjà utilisée.

## Commandes pratiques

`/copy` copie la dernière réponse (`/copy 2` l'avant-dernière), `/insights` résume tes habitudes d'usage, `/verify` fait contrôler un changement en conditions réelles, `/loop` répète une demande. Deux skills peuvent s'enchaîner dans la même phrase.
