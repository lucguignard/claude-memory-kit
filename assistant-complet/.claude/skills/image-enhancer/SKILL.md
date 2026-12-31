---
name: image-enhancer
description: Contrôle et améliore la netteté et la résolution d'images (visuels IA reçus en .webp/.png, captures) avant mise en page ou PDF, avec Pillow. À utiliser avant d'intégrer des visuels dans un PDF, une présentation ou un post.
---

# Image enhancer

Procédure écrite pour l’utilisateur d'après l'idée de la veille (ComposioHQ/awesome-claude-skills, sans licence explicite : rien n'est copié). Pas d'outil d'upscaling IA : seulement Pillow (rééchantillonnage Lanczos + netteté légère). Gain modeste ; sur une photo produit floue, redemander le visuel vaut mieux.

## 1. Contrôler (toujours d'abord)
Pour chaque image : format, dimensions, mode, poids. Comparer à l'usage visé :
- écran / post : ≥ 1080 px de large ; PDF revendeur : ≥ 1600 px ; impression : ≈ 300 dpi à la taille finale.
- signaler tout visuel sous le seuil, flou, avec artefacts de compression ou texte déformé (cadran, logo).
```
python3 -I -c "from PIL import Image;import sys;[print(p,Image.open(p).size,Image.open(p).mode) for p in sys.argv[1:]]" *.webp
```

## 2. Améliorer (si utile)
Ne jamais écraser l'original : écrire `<nom>-net.png` à côté.
```
python3 -I - <<'PY'
from PIL import Image, ImageFilter
import sys
src, cible_largeur = "entree.webp", 1600
im = Image.open(src).convert("RGB")
if im.width < cible_largeur:
    h = round(im.height * cible_largeur / im.width)
    im = im.resize((cible_largeur, h), Image.LANCZOS)
im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=80, threshold=3))
im.save("entree-net.png")
PY
```
- Upscaling : ne pas dépasser ×2 (au-delà, l'image devient molle).
- Netteté : `percent` 60-100 ; si des halos ou du grain apparaissent, baisser.
- Convertir .webp en .png/.jpg si l'outil de mise en page ne lit pas le webp.

## 3. Vérifier
Regarder le résultat (capture ou crop à 100 % sur le cadran/logo, largeur ≤ 800 px pour l'aperçu) et dire ce qui a changé. Une image dont le texte du cadran est illisible : la signaler, ne pas la « réparer ».

## Règles
- Pas de retouche qui change le produit (couleurs du cadran, aiguilles, logo).
- Photos HD et exports lourds : sur le Drive, pas dans le dépôt (> 5 Mo écartés de la sauvegarde).
