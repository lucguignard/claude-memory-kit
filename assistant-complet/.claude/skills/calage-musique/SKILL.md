---
name: calage-musique
description: Cale les coupes et les animations d'un film sur sa musique (tempo, grille des temps, grands accents), puis recontrôle le film rendu à 3 images près. À utiliser dès qu'un film (HyperFrames, FFmpeg, rendu Blender) reçoit une musique, ou quand l’utilisateur demande de caler, rythmer ou « mettre les coupes sur la musique ».
---
# Caler un film sur sa musique
Adapté et résumé en français de `references/music-beat-sync.md` de Vincentwei1021/video-shotcraft (Apache-2.0, fichier LICENSE joint, commit e1d15d9) ; Remotion remplacé par FFmpeg et HyperFrames, script `calage.py` écrit ici.

## 0. Le morceau d'abord
- Droits clairs avant tout (licence ou origine notée dans le chantier). Ne rien prendre dans le dépôt source.
- Morceau choisi **avant** de fixer le montage. Si les durées ne collent pas, changer les temps du montage, jamais le texte validé.

## 1. Analyser
`uv run --no-project .claude/skills/calage-musique/calage.py analyse musique.mp3 -o beat_data.json --fps 30`
(le 1er lancement télécharge librosa et scipy ; ranger `beat_data.json` avec les sources du film)
- **GRILLE FIABLE** (batterie régulière) : couper sur des temps entiers, `temps = t0 + n × T`.
- **GRILLE NON FIABLE** (orchestral, Noël, rubato) : ignorer le tempo, poser les coupes sur les `accents` ou les `attaques`, et confirmer à l'oreille les 2 ou 3 principaux.
- Vérifier le demi ou double tempo (BPM annoncé 2 fois trop haut ou trop bas) : les accents forts doivent tomber sur des temps.
- La liste des accents propose, elle n'oblige pas.

## 2. Monter
- Garder les instants en secondes ; convertir en images seulement à la fin (`round(t × fps)`).
- Durée d'un plan comptée en temps (4 ou 8) ; demi-temps réservés à une accélération.
- 2 ou 3 grands accents (ouverture, sommet, fin) : eux seuls portent un effet plein écran (zoom, flash, secousse), 3 au plus par film, espacés d'au moins 16 temps. Le reste anime le sujet (produit, titre), pas toute l'image.
- Accent isolé ou image finale : se caler sur l'attaque réelle, pas sur la grille.
- Bruitage ou plan vidéo : aligner son pic, pas son début (`début = temps visé − position du pic`).
- HyperFrames : mêmes instants en secondes dans les débuts de séquence. FFmpeg : dans les durées de `trim` / `-t` (avec `xfade`, c'est le milieu du fondu qui tombe sur le temps).

## 3. Recontrôler le film rendu (obligatoire)
`uv run --no-project .claude/skills/calage-musique/calage.py verifie film.mp4 --coupes 4.27,8.27 --fps 30`
- Sans `--coupes`, seules les coupes franches sont détectées : pour des fondus ou des animations, donner les instants prévus.
- `--division 2` si des coupes tombent volontairement sur des demi-temps.
- Seuil : **3 images au plus** (idéal 1,5). Corriger, rendre à nouveau, recontrôler.
- Même décalage sur toutes les coupes : suspecter la piste son exportée (encodage), corriger par un seul décalage global, pas coupe par coupe.
- Limite : le contrôle compare au temps le plus proche ; il ne dit pas si c'est le bon temps (revoir le film avec le son).
