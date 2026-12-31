---
name: presentation-pro
description: Méthode pour des présentations efficaces et belles — présentation de nouveaux modèles à la direction, bilan de gamme, plan marketing, salon, formation vendeurs. À utiliser avec le skill pptx (ou un type de deck d'artefact) dès qu'il faut un deck, des slides ou une présentation.
---

# Présentations pro

Ce skill donne le fond et la méthode ; la fabrication du fichier passe par le skill `pptx` (ou le type « slides » d'artefact s'il est proposé et que l’utilisateur n'a pas demandé de .pptx).

## 1. Cadrer en une minute

- Pour qui (direction, commerciaux, revendeurs, salon) et pour quelle décision ou action ?
- Lire dans `Pro/` : `preferences.md`, `preferences-creation.md`, la fiche de la marque `marques/<marque>/projets.md` et sa charte si elle existe (palette, ton, positionnement), et le chantier en cours s'il existe.
- Règles : allégations d'origine et de fabrication : seulement celles écrites dans la fiche de la marque ; **aucune donnée de marge** dans un deck ; ne jamais inventer une référence, un prix ou un chiffre. Un chiffre estimé est marqué comme estimation.

## 2. Structure qui convainc

1. **Une slide = un message.** Le titre est une phrase qui dit la conclusion (« La ligne femme progresse de [X] % sur 12 mois », avec le chiffre réel), pas un thème (« Ventes »).
2. Ordre : contexte → constat chiffré → proposition → ce que ça demande / prochaines étapes. Finir par la décision attendue.
3. 10–15 slides pour une réunion ; mettre le détail en annexe.
4. Présentation de nouveaux modèles : matrice caractéristiques × statistiques avec visuels (format habituel de l’utilisateur), une slide par famille, puis récap de la gamme.

## 3. Design

- 16:9, palette de la marque concernée (hex dans `marques/<marque>/projets.md` ou la charte), une ou deux polices, beaucoup de blanc.
- Visuels produit grands et nets ; pas de clip-art ni d'icônes décoratives.
- Graphiques : un seul message par graphique, la donnée importante mise en couleur, le reste en gris (voir le skill `dataviz`).
- Pas de murs de texte : 3 puces maximum, 6–8 mots chacune ; le discours va dans les notes du présentateur.
- Pour un thème hors marque, proposer `theme-factory`.

## 4. Vérifier avant de livrer

Convertir en PDF puis en images et regarder chaque slide (débordements, chevauchements, contraste, cohérence des titres). Corriger avant d'envoyer. **Jamais « prêt » sans cette relecture visuelle**, y compris pour un artefact de slides, un tableau de bord ou une page web : capture de chaque slide ou écran (PDF en images, ou navigateur Playwright / Chromium sans écran au format voulu), regardée avant de livrer. Proposer à l’utilisateur une version PDF pour l'envoi par mail.

## 5. Budget de caractères avant de remplir un gabarit
Avant de générer un pptx : donner le tableau zone / police / caractères max (titre, numéro, légende…), écrire les textes dans ce budget, puis mesurer avec `python3 scripts/pptx-controle.py <fichier.pptx>` avant de livrer.
