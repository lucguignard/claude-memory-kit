---
name: print-marketing
description: Crée des supports print et PDF de qualité agence — catalogues produits, flyers A5, plaquettes, fiches produit, PLV, affiches, planches comparatives, cartes cadeau. À utiliser dès que l’utilisateur demande un PDF « beau », un catalogue, un flyer, une brochure, une PLV ou tout document destiné à l'impression ou à l'envoi aux revendeurs.
allowed-tools: Bash(node .claude/skills/print-marketing/scripts/html2pdf.cjs *)
---

# Print marketing — catalogues, flyers, PLV, plaquettes

Objectif : un PDF que l’utilisateur peut envoyer à un imprimeur ou à un revendeur sans retouche, qui ait l'air conçu par un studio et pas généré.

## 1. Avant de dessiner

- Lire dans `Pro/` : `preferences-creation.md` (goûts visuels, règles), `preferences.md` (rédaction), `marques/<marque>/projets.md` et la charte de la marque (palettes et positionnement de la marque concernée), `profil.md` si besoin. Ces fichiers sont la charte : palettes hex, ton, mots interdits.
- Règles non négociables :
  - Allégations d'origine et de fabrication : seulement la formulation exacte écrite dans la fiche de la marque.
  - Aucune donnée de marge, de prix d'achat ou de coefficient dans un support.
  - Catalogue ou produit fourni → le reproduire fidèlement. **Ne jamais inventer une référence, un prix, un nom de modèle ou une photo produit.** Une info manquante = un emplacement signalé `[À COMPLÉTER]`, pas une invention.
  - Itérations : n'appliquer que la modification demandée, ne pas toucher au reste validé.
- Goûts de l’utilisateur : premium, minimalisme maîtrisé, design industriel, typographie soignée, matériaux et finitions mis en valeur, cohérence de gamme. Vintage modernisé ou contemporain (références : Apple, cafés coréens). Rejette : rendu artificiel, déco superflue, fichiers pixelisés.
- Si la demande ne précise pas : format, nombre de pages, usage (impression pro, impression bureau, écran/e-mail) → choisir le plus probable et l'annoncer en une ligne plutôt que poser trois questions.

## 2. Méthode de fabrication : HTML → PDF

Construire la mise en page en HTML/CSS, puis la rendre en PDF avec Chromium :

```bash
node .claude/skills/print-marketing/scripts/html2pdf.cjs page.html sortie.pdf
```

Le script respecte `@page` (format exact, fond imprimé). Si `playwright` manque : `npm install` dans le dossier de ce skill, puis `npx playwright install chromium`.

Gabarit de page :

```css
@page { size: 210mm 297mm; margin: 0; }          /* A4. A5 = 148×210, A3 = 297×420, carré 210×210 */
html, body { margin: 0; }
.page { width: 210mm; height: 297mm; position: relative; overflow: hidden; break-after: page; }
.safe { position: absolute; inset: 10mm; }        /* zone de sécurité : aucun texte hors de cette zone */
```

- **Impression pro (imprimeur)** : ajouter 3 mm de fond perdu de chaque côté (page A4 = 216×303 mm), fonds et images qui débordent jusqu'au bord, texte à ≥ 3 mm + 5 mm du trait de coupe. Prévenir l’utilisateur que le PDF est en RVB : il le convertit en PDF/X (FOGRA39) avec le contrôle en amont d'Acrobat avant envoi.
- **Écran / e-mail / impression bureau** : pas de fond perdu, marges ≥ 10 mm.
- **Polices** : embarquer des polices libres en `@font-face` avec des fichiers locaux (ex. `.claude/skills/canvas-design/canvas-fonts/`), jamais de police système par défaut. Une ou deux familles maximum, échelle typographique nette.
- **Images** : uniquement celles fournies par l’utilisateur (photos produit, logos) ou des motifs/graphismes dessinés en CSS/SVG. Résolution ≥ 300 dpi à la taille d'impression ; signaler toute image trop faible.

## 3. Catalogue à partir de données

Quand les produits viennent d'un fichier (Excel, export d'ERP, liste collée) :
1. Lire le fichier, normaliser en une liste (réf, nom, PVC, caractéristiques, photo).
2. Générer le HTML par script (une carte produit par réf, grille régulière, pagination automatique), jamais à la main.
3. **Contrôle** : compter les réfs en entrée et dans le PDF, vérifier que chaque réf/prix du PDF correspond à la source. Annoncer le résultat du contrôle.

## 4. Vérifier avant de livrer

- Convertir chaque page en image et la regarder : `pdftoppm -png -r 60 sortie.pdf apercu` puis lire les PNG.
- Chercher : texte qui déborde ou se chevauche, éléments hors zone de sécurité, veuves/orphelines, contraste insuffisant, page vide.
- Corriger puis re-vérifier. Livrer le PDF (et le HTML source si l’utilisateur veut retoucher).

## 5. Bonnes pratiques de mise en page

- Une idée forte par page ou par double page ; laisser respirer (le blanc est un choix).
- Grille stricte (6 ou 12 colonnes), alignements cohérents, mêmes marges partout.
- Hiérarchie : visuel produit > nom de modèle > prix > caractéristiques.
- Prix toujours lisibles, format français (« 59 € », « 59,90 € »).
- Couverture et dos soignés pour un catalogue ; sommaire si > 12 pages.
