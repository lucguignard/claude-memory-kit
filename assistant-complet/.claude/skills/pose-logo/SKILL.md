---
name: pose-logo
description: Pose le VRAI logo (PNG transparent) sur un visuel IA (emballage, coffret, valise, façade de produit) à la bonne taille, avec fondu et perspective, puis produit un zoom de contrôle. À utiliser dès qu'un visuel généré par IA montre un logo (l'IA le redessine toujours) : demander d'abord la zone SANS logo ni texte, puis poser le logo avec ce skill.
---

# pose-logo

Règle : ChatGPT/Higgsfield redessinent toujours le logo. Le prompt demande donc une surface **sans logo ni texte** ; on pose ensuite le vrai logo.

## Marche à suivre
1. Logos : `Pro/marques/<marque>/` (une version blanche et une noire, en PNG transparent, rangées là une fois pour toutes). Blanc sur fond sombre, noir sur fond clair.
2. Repérer les 4 coins de la zone (pixels, dans l'ordre haut-gauche, haut-droite, bas-droite, bas-gauche). Ouvrir le visuel (Read) pour estimer ; au besoin tracer une grille avec Pillow. Respecter le ratio du logo.
3. Lancer :
   `python3 .claude/skills/pose-logo/pose_logo.py visuel.png logo.png sortie.png x1,y1 x2,y2 x3,y3 x4,y4 --opacite 0.9 --flou 0.6`
   Un visuel plat (vue de face) : 4 coins = rectangle. Un couvercle en perspective : coins du trapèze.
4. Ouvrir `sortie_zoom.png` (zoom ×2) et vérifier : logo net, bien centré, bon sens, pas de débord. Corriger les coins et relancer si besoin. Joindre le zoom comme preuve.
5. Si le fond sous le logo n'est pas uniforme (reflet, grain), baisser l'opacité (0,8) ou augmenter le flou (1,0).

Limite : le script ne recrée pas l'ombre/le relief gravé ; pour un effet embossé, dire à l’utilisateur que c'est un aplat posé.
