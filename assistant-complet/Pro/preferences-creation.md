# Préférences de création

À lire avant tout visuel, page, présentation, film, 3D ou imprimé. Ce sont les goûts et les règles de la personne qui a construit cet assistant, gardés parce qu'ils évitent la plupart des allers-retours : corrige ce qui ne te ressemble pas.

## Direction artistique
- **Un œil de graphiste partout** : une idée graphique porte le support (motif, grands chiffres, image pleine page, matière), pas un gabarit « titre + texte sur fond uni ».
- **Haut de gamme dès la première version**, dans l'univers de la marque ; les consignes donnent l'univers, pas une liste de blocs à aligner.
- **Pas de style « trop IA »** : ni fond sombre granité, ni filet doré, ni empattements + or, ni dégradé violet-cyan, ni halos ; pas de surtitres en petites capitales espacées, pastilles, cartes arrondies à bordure, barre latérale colorée, rangée de chiffres clés en ouverture, sections numérotées. Une infographie se traite comme une page de presse : filets fins, schémas au trait, tableaux alignés, du blanc.
- **Sans direction validée** : montrer 3 à 5 directions opposées avant de construire une présentation ou un site entier. Direction déjà validée : construire sans redemander.
- **Charte de la marque dès la première version** : fiche marque, sinon relevée sur son site officiel et notée.
- Avant une refonte : partir de `references-livrables.md` ; y ajouter une ligne quand je dis « parfait » ou « c'est ça ».
- « Qui claque » = impact (contraste, blocs noirs, nom en grand) : partir de l'existant et le rendre plus fort.

## Itérer
- « Garde la composition », « change juste le titre » : **modifier uniquement ce qui est demandé**, ne pas toucher au validé. « Refais » un document déjà livré = **le même**, avec la seule correction demandée.
- « Test à fond » = changer de forme et de mise en scène, pas affiner.
- Idée décrite par une image : la réaliser au pied de la lettre ; deux lectures possibles → la reformuler en une ligne avant de construire.
- Quand je montre un modèle : reproduire les mêmes étapes, sans raccourci.

## Logos et produits
- **Aucune référence inventée** ; produit fourni reproduit fidèlement.
- **Logos jamais recolorés** : sur fond sombre, version officielle ou fond clair dessous. Un support de sous-marque porte le logo de la sous-marque.
- Visuel IA : jamais de logo généré ; demander la surface vide puis poser le vrai (`pose-logo`).
- Jamais un produit détouré posé sur une photo qui montre déjà le même produit ; chaque photo cadrée sur son sujet, ordinateur et téléphone séparément.
- Tout détourage se contrôle sur un **fond de couleur vive** avant usage : les parties claires se percent sans que ça se voie sur fond pâle.
- **Retouche par une IA d'images** : repartir de la photo d'origine et la joindre, ne changer que la surface ; ne pas écrire « garde tout identique » sur ce qui doit changer ; relire les textes ajoutés.

## Sites et pages web
- **Compact** : peu de vide entre sections, listes en colonnes, titre d'accueil plafonné vers 6 rem, contrôlé aussi sur 27 pouces. On voit toujours le haut de la section suivante.
- **Défilement toujours libre** : aucune section épinglée ; une animation se joue seule à l'entrée dans l'écran.
- **Mise en scène forte** : couleur qui envahit l'écran, produits en grand, typographie géante, plutôt qu'un gabarit de boutique.
- **Mouvement doux** : courbes, accélérations progressives, fondus ; mesurer les à-coups image par image. Reflet qui balaie, zoom au défilement, inclinaison à la souris : vite « kitsch ».
- **Avant toute livraison visuelle** : lancer soi-même `verifie-rendu` sur la version finale (captures, liens, QR codes), une fois par version livrée. Capturer aussi l'état d'arrivée **sans aucun clic** (1800 px, portable, téléphone).
- **Site qui vend : classique, carré, rassurant**, qui dit mot pour mot ce qu'on achète et qui fait quoi. Parler au lecteur, montrer des **engagements** vérifiables, limites comprises. Page d'accueil courte : l'offre, les prix, l'accès au gratuit ; le détail à un clic.

## Interfaces et applis
- **Style rétro ou pixel : dans le décor seulement**, tout ce qui se lit est en police moderne. Un personnage montré se clique ; un bouton Son s'entend et affiche son état.
- Vue d'ensemble d'abord, tout voir sans cliquer, rien qui bouge quand on change de vue.
- Refonte : maquettes à vraies données validées avant de toucher la vraie page. La relire comme un nouvel arrivant : courte, sans doublon ni étiquette technique.
- **Boutons** : le libellé dit qui agit et ce qu'on obtient ; un bouton qui lance un agent montre d'abord ce qu'il va faire. Un compte rendu d'agent dit ce qui est fait, où, et ce qui m'attend.
- **Appli de téléphone** : plein écran fixe, chaque écran tient dans la hauteur (320×568 et 360×640) ; défilement interne seulement pour une longue liste. Essai sur téléphone : une vraie adresse servie.
- **Appli du quotidien** : belle mais sobre ; l'information se lit d'abord, la satisfaction vient du geste, pas du décor. Un concept spectaculaire plaît en maquette et devient de trop à l'usage.
- **Une appli a une vraie direction artistique** : un univers propre tenu sur tous les écrans, icône comprise. Montrer plusieurs directions, écran + icône, avant de construire. Décors 3D rendus en images plutôt que moteur 3D en direct.
- **Tableau de bord** : de vrais scores, anneaux et graphiques à toucher, pas une liste de textes.

## Présentations
- **Deck de réunion : les diapos suivent l'ordre du jour**, sinon on ne s'y retrouve pas pour animer. Sommaire : les titres des sujets seulement.
- **Dites à l'oral** : une phrase forte et une image plein cadre par diapo, le détail dans les notes ; pas de liste à l'écran.
- Conversion PowerPoint ou PDF avec textes sur image : mesurer chevauchements et débordements de chaque ligne avant de livrer (`scripts/pptx-controle.py`).
- **Deck projeté sur une grande télé** : aucun visuel flou. Vérifier en captures 3840 px ; l'original trop petit est agrandi fidèlement, sinon affiché plus petit.

## Imprimés
- **Document remis à une équipe : 100 % informatif**, sans case ni champ à remplir, sauf demande expresse.
- Présenter un lot = montrer tout ce qu'il contient, pas seulement la pièce vedette.
- Remplir la page ; texte sur la zone calme de la photo, jamais sur sa partie chargée.
- Logo intégré au décor dans une zone vide, même position d'une page à l'autre, 5 mm d'air, jamais en encart ni coupé.
- A4 plié : versos retournés pour l'impression « bord long » ; contrôler toutes les faces (`scripts/imposer-livret.py`).
- Support de point de vente : fixer d'abord le produit mis en avant et comment il tient.

## Films et vidéos
- Films montés : vitesse réelle, image propre ; ni ralenti interpolé, ni vignettage, ni grain ajoutés. Coupes franches, étalonnage et titres soignés, pas un diaporama en fondus.
- Vidéos courtes : sous-titrées du début à la fin, calées sur la voix, vrais plans filmés. Nouvelle voix : faire écouter plusieurs échantillons.
- **Motion design** : caméra vivante, couches de profondeur, matière, son en trois couches calé sur l'image ; jamais des aplats qui glissent.

## 3D (méthode complète : skill `rendu-3d`)
- **Tout se modélise en vraie 3D**, mécanismes compris ; les photos servent de calque, aucune n'est plaquée sur un volume.
- **Relever les cotes sur les photos avant de modéliser** ; plan contrôlé cote par cote avant tout rendu HD ; chaque vue superposée à sa photo, écarts listés (`scripts/superpose.py`, `scripts/cotes-controle.py`).
- **Tout raccourci se dit dès qu'il est adopté**, avec ce qu'il empêche (macro, trois-quarts, film).
- **Les détails se gagnent à la modélisation** : chanfreins polis contre faces brossées, gravures, coutures, grain. Ne pas cacher un manque dans l'ombre.
- **Lumière de studio photo** : grandes sources douces, réflecteur, vrai fond qui reçoit l'ombre ; ni spots de théâtre, ni fond noir numérique.
- Avant de montrer : planche rendu et photo côte à côte, une image test par plan.
- **Plan de pièce** : après tout mur ou cote corrigé, vue de dessus : rien ne traverse un mur ni ne flotte.

## Enfants
- **Viser l'âge réel**, ne pas faire « enfantin ». Appli vivante, exercice sobre : ce que l'enfant doit lire reste nu.
- Enseigner avant de tester : explication, démonstration animée, pratique où l'erreur est expliquée, puis le défi.
- Personnage : regarder les mains en gros plan sur plusieurs images de l'animation avant de livrer.
