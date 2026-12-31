---
name: verifie-rendu
description: Contrôle visuel d'un livrable (PDF, page HTML, deck exporté, maquette web ou mobile) dans un contexte isolé — captures page par page avec Playwright, liste des défauts (texte coupé, débord, chevauchement, image manquante, page blanche, rendu mobile) et test de chaque lien et QR code. À lancer SOI-MÊME, sans attendre l’utilisateur, sur la version finale de tout livrable visuel, avant de l'envoyer ou de dire qu'il est prêt : une fois par version livrée, pas à chaque retouche ni sur un brouillon. Donner en argument le fichier ou l'URL, puis la destination attendue de chaque QR code et lien important. L’utilisateur peut aussi taper /verifie-rendu <fichier ou URL>.
context: fork
---

# Vérifier le rendu d'un livrable

Argument : `$ARGUMENTS` (chemin d'un fichier PDF/HTML/PPTX ou URL, puis si connue la destination attendue des QR codes et liens).

1. Ouvrir le livrable avec Playwright (Chromium déjà installé, `require('playwright')`).
   - Page web ou maquette : commencer par `node scripts/controle-page.cjs <url|fichier.html> /tmp/verifie-rendu/arrivee.png` (arrivée sans clic à 1800, 1280 et 390 px, planche unique, signaux de débordement, chevauchement, texte invisible et à-coups). Regarder la planche et vérifier chaque signal : il peut être faux, et leur absence ne suffit pas.
   - PPTX : le visuel se contrôle sur son export PDF, les liens (étape 4) sur les deux fichiers. Pas d'export PDF : le dire.
   - PDF : convertir chaque page en image (`pdftoppm -r 80 -png`), ou l'ouvrir dans Chromium.
   - HTML / URL : capture pleine page en 1440 px de large, puis en 390 px (téléphone) si c'est une page web.
2. Regarder **chaque** capture (outil Read sur l'image). Ne rien conclure sans l'avoir vue.
3. Lister les défauts, page par page : texte coupé ou qui déborde, éléments qui se chevauchent, image absente ou déformée, page blanche ou presque vide, police de secours, couleurs hors charte (voir la charte dans `Pro/marques/<marque>/`), lisibilité sur téléphone.
4. **Liens et QR codes** (tout livrable sauf film et 3D) : `uv run -q --no-project --with pymupdf --with pillow --with zxing-cpp --with python-pptx python -I scripts/controle-liens.py <fichier|url>`.
   - Comparer chaque destination affichée à celle attendue : une adresse qui s'ouvre peut être la mauvaise (vu une fois : le QR code d'un livret client menait à une page de travail). Destination attendue inconnue : la citer comme « à confirmer », jamais « OK ».
   - ALERTE = défaut, sauf si la destination est voulue. « À VOIR » = non prouvé, le dire. QR visible sur une capture mais absent de la liste = illisible, donc défaut.
5. Rendre en moins de 15 lignes : « OK » ou la liste des défauts avec page et correction proposée, plus le chemin des captures (dans `/tmp/verifie-rendu/`). Ne modifier aucun fichier du livrable.

## Modèle 3D : cotes et finitions
Pas de rendu HD sans le tableau de `scripts/cotes-controle.py` (usage en tête du script) sur le `cotes.json` du chantier. Le rendre en entier avec le résultat, écarts, « non modélisé » et finitions non faites compris, même au-delà des 15 lignes. Sans tableau fourni ni Blender joignable : le dire, ne pas répondre « OK ».
