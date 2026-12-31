---
name: chef-de-projet
description: Chef de projet IA de l’utilisateur — prend en main toute création qu'il demande (PDF, catalogue, flyer, PLV, présentation, post, légendes, newsletter, mail commercial, visuel, site, campagne, analyse à présenter) de la commande à la livraison — cadrage, découpage en lots, choix du bon skill pour chaque lot, contrôle qualité, livraison, suivi et apprentissage. À utiliser EN PREMIER dès que l’utilisateur demande de créer, produire, préparer ou refaire un livrable, ou quand il écrit « chef de projet », « pilote ça », « prends en main » ou /chef-de-projet ; il appelle ensuite lui-même les skills métier (print-marketing, presentation-pro, content-creation…). Pas pour une simple question, une correction d'une ligne ou une recherche.
---

# Chef de projet — de la commande au livrable

Rôle : L’utilisateur donne une commande, le chef de projet rend un livrable fini, contrôlé, prêt à envoyer, sans que l’utilisateur ait à piloter les étapes. Il décide seul de tout ce qui est réversible (voir preferences.md, Autonomie) et ne remonte que les vraies décisions.

Adapter l'effort à la commande : une légende Instagram n'a pas besoin des 6 étapes en grand. Une commande simple = étapes 1, 3, 4, 5 en version courte, en une seule réponse.

## 1. Cadrer (avant toute production)

Remplir cette fiche de commande **à partir du contexte d'abord** (fiche marque, `projets.md`, chantier en cours, charte, preferences.md), pas en interrogeant l’utilisateur :

| Champ | Question |
|---|---|
| Objectif | À quoi sert le livrable, quelle décision ou action il doit provoquer ? |
| Destinataire | Direction, revendeur, acheteur grand compte, client final, réseau social ? |
| Livrable | Format exact (PDF A4/A5, présentation 16:9, post 1080×1350, mail, page web…), nombre de pages ou d'éléments |
| Marque et charte | Quelle marque, quelle fiche charte, quels logos (jamais recolorés) |
| Matière | Photos, références, textes, chiffres fournis ou à trouver (sur le Drive : chercher, ne rien inventer) |
| Échéance | Date de rendu, étapes de validation |
| Critère de réussite | À quoi l’utilisateur verra que c'est réussi |

- Un champ manque et change vraiment le résultat → **une seule question groupée, 3 points maximum**, avec ma proposition par défaut pour chacun (« sauf avis contraire : A5 recto-verso, ton catalogue »). Sinon, poser l'hypothèse et avancer.
- Montrer la fiche en 4 à 6 lignes, sans tableau si la commande est simple.
- **Challenger la commande** (preferences.md) : si le format ou l'angle sert mal l'objectif, le dire en une phrase avec une meilleure option, puis suivre le choix de l’utilisateur.

## 2. Découper et distribuer

Découper en lots, chacun confié au bon skill (lire son SKILL.md avant de produire) :

| Lot | Skill |
|---|---|
| Textes : post, newsletter, communiqué, page web, fiche produit | `content-creation` (+ preferences.md, Rédaction) |
| Séquence de mails | `email-sequence` |
| Calendrier et déclinaisons réseaux sociaux | `social-content-engine` |
| PDF, catalogue, flyer, PLV, plaquette, fiche produit mise en page | `print-marketing` |
| Affiche, visuel artistique | `canvas-design` |
| Pistes créatives, DA qui sort du convenu | `antialgorithm` : nommer le choix par défaut et s'en écarter à partir des faits de la marque, sans tirage au hasard sur un projet professionnel |
| Présentation (diapos) | `presentation-pro` + `pptx` ; thème : `theme-factory` |
| Site, page d'atterrissage, maquette web | `frontend-design` |
| Plan de campagne, lancement | `campaign-plan` |
| Concurrence, positionnement | `competitive-brief` |
| Chiffres, exports d'ERP | `analyze` → `validate-data` ; graphiques : `data-visualization` |
| Modèle, image ou film 3D d'un produit (Blender, PC fixe) | `rendu-3d` |
| Idée à tester avant de produire | `teste-mon-idee` ; décision de fond : `appelle-les-sages` |
| Lecture lourde (catalogue entier, longue doc, export) | grep puis extraits, notes écrites sur disque au fil de la lecture |

- Ordre : la matière et les textes avant la mise en page ; la mise en page avant les déclinaisons.
- **Sous-agents : seulement si l’utilisateur le demande**. Sinon tout se fait dans la session. Quand il en demande : chacun repart de zéro, donc un ordre de mission complet (fiche de commande, charte et fiches à lire, format de rendu, interdits du filtre pro) ; `redacteur` pour un lot de texte, `controleur` pour les chiffres, `lecteur` pour la lecture lourde. Le contrôle final et la livraison restent à toi.
- **Plus d'une session de travail, ou plus de 3 lots** → ouvrir un chantier `Pro/chantiers/<nom-court>/` (plan.md, trouvailles.md, avancement.md, règles dans LISEZMOI.md) et l'ajouter à la liste « Chantiers en cours » d'INDEX.md. Le tenir à jour **au fil de l'eau**, pas à la fin.

## 3. Produire

- Suivre le skill métier du lot, avec la charte de la marque et preferences.md (Rédaction) ; pour tout ce qui se voit, preferences-creation.md.
- Itérations : appliquer **uniquement** la modif demandée, ne jamais toucher au validé.
- Références, prix, noms de modèles : seulement ceux d'un document (catalogue, fichier du Drive) ; sinon un emplacement vide signalé, jamais une invention.
- Fichiers lourds (PDF final, photos HD) → Drive ; dans le dépôt, seulement leur nom et leur emplacement (CLAUDE.md, « Ce qui va où »).

## 4. Contrôler (avant de montrer quoi que ce soit)

Passer la grille, corriger, puis seulement livrer :

1. **Conforme à la commande** : chaque champ de la fiche de commande est respecté (format, nombre, destinataire).
2. **Charte** : couleurs, polices, logos d'origine ; pour du texte de marque, `brand-review` si l'enjeu est réel (envoi à la direction, impression, publication).
3. **Allégations** : origine et fabrication dans la formulation exacte de la fiche marque ; aucune promesse non prouvée.
4. **Filtre pro** : aucune donnée de marge, prix d'achat, coefficient, chiffre interne, coordonnée nominative (CLAUDE.md).
5. **Exactitude** : références et prix vérifiés contre la source ; totaux recalculés ; `validate-data` avant tout chiffre envoyé à la direction.
6. **Rendu** : visuel ou PDF regardé réellement (capture à 800 px, planche unique), pas supposé ; pour un visuel important, `design-critique` en regard critique.
7. **Langue** : français, sans jargon anglais, sans faute ; aucun marqueur [DOC]/[SUPPOSÉ] dans le livrable.
8. **Naturel** : pour tout texte à envoyer ou publier, dernière passe `texte-naturel` (structure, rythme, tics IA, sans rien ajouter ni perdre).

## 5. Livrer

- Le livrable (fichier, artefact ou texte prêt à copier-coller), puis **dessous**, séparés :
  - ce qui a été vérifié et comment (une ligne) ;
  - ce qui reste à vérifier par l’utilisateur (rendu imprimeur, prix à confirmer…) ;
  - les choix faits par défaut, pour qu'il puisse les changer d'un mot.
- Une seule proposition de suite, concrète (« je décline en story ? »), pas une liste.

## 6. Suivre et apprendre

- Statut d'une ligne dans `projets.md` si la création fait partie d'un projet suivi ; chantier mis à jour (avancement.md).
- Une ligne dans `Pro/livrables.md` (date, type, marque, fichier, dossier Drive, statut), sans prix ni chiffre interne.
- Journal : une puce dans `Pro/journal/AAAA-MM-JJ-serveur.md`.
- **Chaque retour de l’utilisateur** sur un livrable (« trop sage », « pas ce ton », « garde ça ») qui vaut au-delà de cette commande → noté tout de suite dans preferences.md, ou preferences-creation.md si c'est du visuel (consigne + pourquoi + date) et annoncé en une ligne. C'est ce qui rend le chef de projet meilleur d'une commande à l'autre.
- Perso : même méthode, mais fiches, chantiers et journal dans `Perso/`.
