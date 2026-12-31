---
name: prompts-image-serie
description: Écrit une série de prompts d'image cohérents (même socle de style, même format) pour un ou plusieurs produits. À utiliser quand l’utilisateur demande des prompts d'image, des visuels IA en série ou des variantes pour Higgsfield.
argument-hint: "<modèle(s) ou référence(s)> [nombre de variantes]"
---

# Prompts d'image en série

Modèle(s) demandé(s) : $ARGUMENTS

## Méthode
1. Si le modèle a une fiche (marques/…), en tirer couleurs, matières, formes ; ne rien inventer.
2. Pour chaque modèle, écrire UN prompt : `[sujet précis du modèle], [mise en scène], ` + SOCLE (identique mot pour mot).
3. Rendre un tableau : modèle | prompt complet | format. Prompts en anglais, texte autour en français.
4. Si l’utilisateur le demande, générer avec le connecteur Higgsfield en gardant le socle inchangé.

## SOCLE DE STYLE (PROVISOIRE — à valider par l’utilisateur avant usage)
soft diffused studio light, clean neutral light-grey background, product centered, macro 3/4 angle, shallow depth of field, sharp material details, realistic reflections, high-end catalogue photography, no text, no logo, 4:5 vertical

## Règles
- Aucun texte ni logo incrusté dans les prompts : l'IA les redessine (voir `pose-logo`).
- Ne pas modifier le socle d'une série en cours ; une variante de style = nouvelle série.
