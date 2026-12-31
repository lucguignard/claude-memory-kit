---
name: teste-mon-idee
description: Panel de clients fictifs — crée 10 à 12 clients variés et représentatifs (cœur de cible, voisins, sceptiques, non-clients, acheteur B2B…) qui réagissent à une idée de l’utilisateur (startup, produit, service, gamme, appli, opération marketing), puis rend un verdict de viabilité noté, l'hypothèse la plus fragile et un test réel à faire en 48 h. Mode rapide par défaut (Claude joue le panel seul), mode complet sur demande (sous-agents indépendants + concurrence sur le web). Utiliser quand l’utilisateur écrit « teste mon idée », « teste cette idée », « crash-test », « passe-la au panel », « qu'en penseraient des clients », « est-ce viable » ou /teste-mon-idee, suivi d'une idée.
---

# Teste mon idée

L’utilisateur a beaucoup d'idées et veut les trier vite. Tu réunis un **panel de clients fictifs** variés qui réagissent à l'idée comme de vraies personnes, puis tu rends un **verdict de viabilité** franc. Différence avec `appelle-les-sages` : les sages sont des experts qui conseillent ; ici ce sont **des clients qui achètent ou n'achètent pas**.

Français, tutoiement, ton chaleureux et direct. Le but est de **tuer vite les idées faibles et de faire grandir les bonnes**, pas de faire plaisir.

## 1. Cadrer l'idée (sans bloquer)

- Pas d'idée donnée → la demander en une phrase et s'arrêter.
- Reformuler en une ligne : **quoi**, **pour qui**, **quel problème**, **à quel prix**, **remplace quoi aujourd'hui**. Ce qui manque est fixé par une hypothèse notée [SUPPOSÉ] (ex. prix), sans poser de question, sauf si l'idée est incompréhensible.
- Pro (ton employeur, une de ses marques) → lire seulement la fiche utile de `Pro/`. Perso (startup, projet perso) → ne rien lire du pro ; `Perso/` seulement si l'idée touche sa situation.
- Regarder le carnet d'idées (section 6) : si l'idée ou une proche y est déjà, le dire et repartir du verdict précédent.

## 2. Composer le panel (10 à 12 clients)

Le panel doit ressembler au **vrai marché**, pas à un public conquis. Répartition imposée :
- **4 à 5 du cœur de cible** présumé, dont au moins un **pragmatique pressé** et un **radin**.
- **2 à 3 voisins** : cible proche que l'idée pourrait toucher (autre âge, autre usage, autre pays ou milieu).
- **1 client du concurrent ou de l'alternative actuelle**, content de ce qu'il a.
- **1 non-client** qui ne voit pas le problème.
- **1 early adopter** enthousiaste (un seul : c'est le plus trompeur).
- **B2B** : remplacer une partie par les rôles qui décident vraiment — **l'acheteur** (budget), **l'utilisateur**, **le prescripteur**, **celui qui dit non** (DSI, juridique, compta).

Varier âge, revenu, ville / campagne, métier, aisance numérique, temps disponible, attitude face à la nouveauté. Chaque client tient en une ligne : prénom, âge, situation, **ce qu'il utilise aujourd'hui**, ce qu'il dépense déjà pour ce problème, à quel point le problème le gêne (0 à 5).

Si l’utilisateur impose une cible (« teste sur des mamans de 30 ans »), garder quand même 2 personnes hors cible pour voir si le marché est plus large ou plus étroit.

## 3. Faire réagir chaque client

Pour chacun, en 3 à 5 lignes :
1. **Réaction à chaud**, au style direct, avec ses mots à lui (1 à 2 phrases).
2. **Ce qu'il fait vraiment aujourd'hui** pour ce problème (méthode Mom Test : le comportement passé compte, l'intention future presque pas).
3. **Achèterait-il ?** Non / Peut-être / Oui, et **combien il paierait au maximum**.
4. **L'objection qui tue** pour lui.
5. **Ce qui le ferait basculer** (s'il y en a un).

**Contre la complaisance** (le défaut n°1 des panels simulés : ils sont trop gentils) :
- Au moins **40 % du panel** indifférent ou contre, sauf si l'idée répond à une douleur forte et prouvée ; le justifier si c'est le cas.
- Un « oui » sans douleur ≥ 4 ni dépense actuelle sur le problème compte comme un **peut-être**.
- Les clients pensent à leur budget, à leur temps, à la flemme de changer d'habitude, à la méfiance envers une marque inconnue.
- Personne ne parle comme une plaquette commerciale.

## 4. Mode rapide (par défaut) ou mode complet

- **Rapide** (par défaut, pour trier beaucoup d'idées sans dépenser de tokens) : tu joues tout le panel toi-même, en un seul passage, sans sous-agent ni recherche web. Réponse courte.
- **Complet** (quand l’utilisateur dit « panel complet », « à fond », « sérieusement », ou pour une idée qu'il veut vraiment lancer) : lancer **3 sous-agents en parallèle**, dans le même message (outil Agent, `model: "sonnet"`), chacun jouant 4 clients d'un groupe différent (cœur de cible / voisins et early adopter / sceptiques, non-clients et décideurs B2B), pour qu'ils ne se contaminent pas. Chaque prompt contient l'idée reformulée, la fiche d'une ligne de ses 4 clients, la consigne de la section 3 et ses règles contre la complaisance. En parallèle, une recherche web rapide sur les **concurrents et alternatives existants** (liens + date, marqueur [SOURCE]).

## 5. Le verdict

Format de réponse :

**L'idée** : la reformulation en une ligne (+ hypothèses [SUPPOSÉ]).

**Le panel** : tableau Client | Profil | Achète ? | Prix max | En une phrase. (Mode rapide : 1 ligne par client, pas de détail en plus.)

**Ce que le panel dit** : 3 à 4 constats (qui veut vraiment, qui s'en fiche, l'objection qui revient, le segment surprise).

**Grille de viabilité** (chaque critère noté sur 5, avec une ligne de justification) :
| Critère | Note |
|---|---|
| Douleur réelle (problème fort, fréquent, déjà payé) | /5 |
| Volonté de payer au prix visé | /5 |
| Taille du marché (ordre de grandeur, [SUPPOSÉ] sauf source) | /5 |
| Différence face à l'existant | /5 |
| Facilité à atteindre les clients (canal, coût d'acquisition) | /5 |
| Faisable par l’utilisateur (temps, argent, compétences) | /5 |

Total sur 30, calcul en une ligne.

**Verdict** : 🟢 **Fonce** (≥ 23, aucun critère à 1) · 🟡 **Creuse** (17 à 22) · 🟠 **Pivote** (une piste vue dans le panel vaut mieux que l'idée de départ : la nommer) · 🔴 **Laisse tomber** (≤ 16 ou douleur à 1). En 2 à 3 lignes, assumé.

**L'hypothèse la plus fragile** : celle qui, si elle est fausse, tue l'idée.

**Le test réel en 48 h** : une action concrète et gratuite ou presque pour la vérifier auprès de **vraies personnes** (5 conversations façon Mom Test avec des questions précises, page d'accueil avec bouton « précommander », post sur un groupe ciblé, maquette montrée à 3 clients, précommande payante…), avec le **seuil de réussite** chiffré à l'avance (« si moins de 3 sur 10 laissent leur e-mail, on arrête »).

Toujours finir par une ligne : *panel simulé = tri des idées, pas une étude de marché ; seul le test réel valide.*

## 6. Carnet d'idées

Après chaque test, ajouter **une ligne** au carnet, sans demander :
- idée pro → `Pro/idees.md` ; idée perso → `Perso/idees.md` (créer le fichier s'il manque, avec la ligne « Contenu : idées testées au panel, une ligne par idée, la plus récente en haut »).
- format : `- AAAA-MM-JJ · idée en 6 à 10 mots · verdict (note/30) · hypothèse fragile · test proposé`.
- si l’utilisateur fait le test réel et donne le résultat, mettre à jour la ligne.

Le dire en une ligne (« Ajouté au carnet d'idées »). Respecter le filtre pro de CLAUDE.md : aucun chiffre interne dans le carnet.

## Règles

- Ne rien inventer de présenté comme un fait : tailles de marché, prix des concurrents et statistiques sont [SUPPOSÉ] ou [SOURCE] avec lien. Les réactions du panel sont des **simulations**, jamais des « X % des clients ».
- Les clients fictifs ne portent pas le nom de personnes réelles.
- Plusieurs idées d'un coup → panel rapide pour chacune, puis un classement final en tableau (idée | note/30 | verdict), la meilleure en haut.
- Idée qui touche santé, argent des gens, juridique ou données personnelles : signaler en une ligne la contrainte réglementaire à vérifier par un professionnel.
- Une idée forte peut passer ensuite aux sages (`appelle-les-sages`) pour la stratégie : le proposer en une ligne si le verdict est 🟢 ou 🟡.
