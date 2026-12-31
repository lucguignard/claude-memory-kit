---
name: rendu-3d
description: Modèle 3D, image ou film « cinéma » d'un produit d'après des photos, dans Blender piloté en ligne de commande depuis le serveur et rendu sur la machine la plus puissante (Mac, PC avec carte graphique). À utiliser dès qu'on demande un produit en 3D, un packshot 3D, une vidéo ou un film 3D, une orbite, un rendu Blender. Contient la méthode, les contrôles avant de montrer, les pièges déjà payés et la copie conforme d'après photos.
---

# Rendu 3D produit : bon dès la première image

La matière vient de vrais films de produits, avec leurs ratés. Les scènes elles-mêmes ne sont pas fournies (elles modélisaient les produits d'une marque) : garder les tiennes dans un dossier à part et **repartir de la plus proche**, jamais de zéro.

Reprendre une grosse scène sans tout relire : `python3 scripts/scene-plan.py <scene.py>` (sommaire), puis `--bloc <mot>` ou `--fonction <nom>` ; `--compare <autre.py>` dit quelles fonctions sont identiques.

Vidéo de référence à imiter, ou film à maquetter avant une nuit de rendu : lire [reference-video.md](reference-video.md).

## 1. Cadrer en une fois
- **Question n° 1 : copie conforme ou interprétation ?** Publicité, fiche produit, réseaux = copie conforme, donc section 6 dès le départ. Une journée de modélisation « à l'œil » a déjà été jetée faute d'avoir posé la question.
- Défauts proposés : 16:9, 1080p, 25 images/s, 15 à 20 s en 3 plans (macro, orbite, vue basse trois-quarts) ; image fixe en 4K pour un packshot. Réseaux : prévoir aussi le 9:16.
- Une seule cote sûre suffit pour commencer ; le reste se mesure à l'échelle sur la photo de face.
- À demander en un seul message : photo de face bien droite, profil, dos, matières de près, logo **vectoriel**, nom et référence exacts, plan ou CAO (STEP) s'il existe.
- Quand une fiche marchande contredit les photos, ce sont les photos qui l'emportent.

## 2. Relevé avant de modéliser
Écrire une **fiche de relevé**, pièce par pièce, en regardant chaque photo à 100 % (recadrages zoomés, pas la photo réduite) :
- **Forme de chaque pièce** : pleine ou ajourée, arrondie ou vive, nombre, position. Une forme mal lue ne se voit qu'après trois rendus.
- **Couleur mesurée en RGB** : médiane des pixels entre les centiles 20 et 60 de luminance, sur une zone propre. Une couleur choisie à l'œil est sortie beige au lieu d'olive.
- **Échelle des textures en mm** (maille, grain, stries), mesurée sur la photo.
- Appliquer l'orientation EXIF avant de mesurer. Une photo prise de trop près déforme : mesurer les proportions sur la plus lointaine.
- Logo : le fichier vectoriel, jamais un découpage de photo.

## 3. Réglages d'office
- **Échelle** : modèle en mm sous un empty à 0,001 ; caméra 100 mm, `clip_start = 0.004` (sinon un plan macro coupe l'objet).
- **Matières mates** (toile, impression, cuir) : Specular IOR Level 0,1 à 0,15 ; à 0,5 elles blanchissent.
- **Verre** : Mix Shader « Is Shadow Ray » vers un Transparent BSDF, sinon ce qui est dessous est voilé et sans ombre.
- **Couleurs** : viser le RGB de la photo **au rendu**, pas dans la texture. Khronos PBR Neutral pour une couleur fidèle à la marque, AgX pour l'ambiance d'un film : comparer les deux sur la planche.
- **Textures jamais régulières** : bruit basse fréquence, variation par fil et par cellule, creux sombres. Sinon, effet carrelage.
- **Éclairage naturel par défaut** : grandes sources douces, vraies ombres portées, vrai fond. À éviter : spots de théâtre, bandes fines, light linking, fond noir numérique. Garder la caméra hors de l'angle miroir de la lumière principale.
- **Arêtes** : un biseau minuscule sur chacune (0,05 à 0,1 mm, 2 segments). Micro-rayures seulement dans la rugosité, très discrètes.
- **Profondeur de champ** : à 100 mm, environ f/11 pour l'objet entier, f/5,6 à f/14 en macro selon la netteté voulue.
- **Film** :
  - `cycles.use_animated_seed = True`, minimum 64 échantillons, seuil de bruit 0,005 ou moins, débruitage OIDN avec les passes Albedo et Normale (le scintillement vient surtout de l'échantillonnage adaptatif) ;
  - `use_overwrite = False` et `use_placeholder = True`, pour reprendre après une coupure ;
  - `render.use_persistent_data = True`, sinon le processeur reprépare toute la scène à chaque image et la carte graphique attend ;
  - flou de mouvement 0,5 ; départs et arrêts en douceur, jamais de translation à vitesse constante ; une idée par plan.

**Matières qui marchent** : métal noir = Metallic 1, base presque noire mais pas 0, rugosité 0,2 à 0,35, anisotropie 0,5 à 0,8 sur le brossé. Métal qui sort « vide » = il reflète un monde noir : ajouter un HDRI pour les reflets, invisible à la caméra. Cartons noirs près de l'objet pour dessiner les bords, cartons blancs pour déboucher. Verre antireflet : Thin Film de 100 à 150 nm, IOR 1,38 ; à couper en vue de dessus s'il fait une tache bleue. Rayons soleillés : rayures radiales branchées sur l'anisotropie.

**Outils libres** : [fSpy](https://fspy.io) (caler la caméra sur une photo), [Poly Haven](https://polyhaven.com) (HDRI et textures, CC0).

## 4. Contrôler avant de montrer
1. **Planche côte à côte rendu / photo**, même cadrage, puis recadrages à 100 %.
2. **RGB du rendu contre photo**, mêmes zones : un écart de plus de 15 % se corrige avant de montrer.
3. **Liste écrite des écarts de forme**, pièce par pièce, contre la fiche de relevé. Aucun écart connu passé sous silence.
4. **Une image test par plan** (milieu du plan) avant de lancer l'animation.
5. **Ce qui saute aux yeux** : pièces qui flottent ou se touchent mal (vue de profil et de trois-quarts), mécanisme qui bouge autrement que le vrai, boîtier en primitives lissées, surface en aplat sans matière.
6. **Silhouette mesurée**, par vue : `python3 scripts/superpose.py photo.png rendu.png planche.png --cote "u1,v1 u2,v2 MM"`.
7. **Cotes** : `cotes.json` dans le dossier du chantier, puis `scripts/cotes-controle.py` lancé dans Blender. Donner le tableau sans attendre qu'on le demande.

Pièges déjà payés :
- un grain fait avec un nœud de bruit est effacé par le débruiteur : l'imprimer dans la texture ;
- une tache claire sur le verre vu de face est le reflet d'une lampe : `visible_glossy = False` sur cette lampe pour ce plan ;
- Blender 5 n'a plus `Action.fcurves` : passer par layers, strips, channelbags.

## 5. Machines de rendu
Le serveur prépare et contrôle, la machine puissante calcule (`ssh mac` ou `ssh pc`, voir `methodes/`). **Demander avant d'occuper une machine dont quelqu'un se sert.**

- **Mac** : bloquer la veille avant un rendu long (`nohup caffeinate -dimsu -t 21600 >/dev/null 2>&1 &`). Capot fermé, il dort quand même. Le shell est zsh, qui ne découpe pas `set -- $a` : écrire les scripts en `sh`. La première image attend la compilation des noyaux Metal (environ 5 min).
- **Windows** : passer les commandes par `powershell -EncodedCommand $(iconv -t UTF-16LE x.ps1 | base64 -w0)`. Un rendu lancé directement meurt avec la session SSH : [windows/lance.ps1](windows/lance.ps1) le crée par Win32_Process, [windows/film.ps1](windows/film.ps1) enchaîne les plans, [windows/suivi.ps1](windows/suivi.ps1) compte les images. Lire la mise en veille avant de la couper, puis la remettre.
- **La nuit, en silence** : un seul Blender, priorité basse, cycles de 20 s de rendu et 12 s de pause.
- **Deux machines** : répartir par plans entiers.
- **Transferts** : `timeout` sur chaque ssh et scp ; PNG 8 bits ou JPG (un PNG 16 bits a bloqué scp) ; comparer les tailles. Une image de moins de 1 ko est un marqueur vide : monter seulement quand toutes les images sont là.
- Repère : 12 à 14 s par image en 1080p à 96 échantillons, sur un Mac M4 comme sur une RTX 3060 Ti.

## 6. Copie conforme d'après photos
On repère tout de suite une pièce simplement plaquée en photo. La méthode :

**Photos à demander** (téléphone, sans flash, objet à plat) : 3 de face bien d'aplomb, en déplaçant entre chaque ce qui cache une zone ; 4 de biais à environ 30°, une par côté ; 1 macro, 1 profil, 1 dos.

1. **Un seul repère** : vue de dessus à échelle fixe (60 px/mm par exemple). Chaque photo est calée par homographie sur des points connus ; chaque élément est redressé **à sa propre profondeur**, sinon l'image glisse.
2. **Profondeurs mesurées par parallaxe** entre les vues de biais, jamais devinées. Une valeur aberrante désigne en général une autre couche.
3. **Texture tirée de la photo, en une chaîne lancée en entier** : fusion (la meilleure vue, les autres ne comblent que ses trous), neutralisation de l'éclairage, retrait de ce qui appartient à une autre couche, mesure. Jamais la médiane de toutes les vues. L'inpainting seulement pour de petits restes : au-delà, c'est de l'invention.
4. **Relief obligatoire** pour toute pièce en volume texturée par photo : profondeurs ramenées à 3 niveaux, relief modéré autour du plan principal, ajours creusés, léger flou. Rejetés : relief lissé en « terrain », marches pleine hauteur, relief tiré de la luminance.
5. **Avant de déclarer une erreur**, vérifier l'effet de perspective sur plusieurs photos.

**Avant toute 4K**, sur des aperçus à 60 % : face, trois-quarts (c'est là qu'on voit si le relief tient), macro (doublons, raccords), chiffres (luminance et contraste par zone). La 4K part après ces quatre contrôles.

**Organisation** : tout script qui produit un élément gardé est rangé tout de suite, jamais laissé en ligne de commande ; les données vont dans un dossier durable, pas dans le dossier temporaire de la session ; le réglage par défaut est la dernière version validée.

## 7. Montage et musique (`montage/`)
- Dossier de travail `T` : `frames/<plan>/f_0001.png`…, et `plans.json` (exemple : [montage/plans.exemple.json](montage/plans.exemple.json)).
- `TRAVAIL=T python3 montage/montage.py T/seq` : images numérotées et `T/cuts.json`. Transitions : fondu, flou, zoom, filé, lumière, noir, blanc.
- `python3 montage/musique.py T/musique.wav <nb images> T/cuts.json` : musique calculée, sans aucun échantillon externe, calée sur les coupes. Pour caler sur un morceau existant : skill `calage-musique`.
- Légendes à trait : la scène écrit les points 3D projetés en 2D (`world_to_camera_view`), le montage dessine le trait et le texte.
- Ni grain ni vignettage par défaut.

**Livrer** : une image fixe d'abord, puis la vidéo en CRF 18. Jamais seulement la version compressée. Trop grosse pour le connecteur : `rclone copyto`, puis lien privé ; jamais `rclone link`, qui crée un lien public sans expiration.
