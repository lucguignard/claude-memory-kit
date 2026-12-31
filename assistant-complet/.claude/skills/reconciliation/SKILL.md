---
name: reconciliation
description: Rapprochement de deux sources (catalogue PDF et export ERP, liste de prix et fiche produit, deux exports) : classer chaque écart par cause et décider quoi corriger ou escalader. À utiliser pour comparer un document et un export, pas pour la compta.
argument-hint: "<document A> <document B>"
---

> Adapté de anthropics/knowledge-work-plugins, finance/skills/reconciliation (Apache-2.0). Version française, vocabulaire comptable retiré. À utiliser pour comparer un document (catalogue, tarif, fiche) à un export (ERP, Excel), pas pour la compta. Aucun prix négocié ni code client écrit dans le dépôt (filtre pro) : tableaux d'écarts dans /tmp ou dans la réponse. Marqueurs de fiabilité en note séparée.

# Rapprochement de deux sources

Méthode pour comparer deux sources censées dire la même chose et classer chaque écart.

## Méthode
1. Fixer la **source de référence** (en général l'export) et la source contrôlée (catalogue, PDF, fiche), à la même date.
2. Choisir la clé de comparaison (référence produit) et les champs comparés (prix, désignation, matière, etc.).
3. Comparer ligne à ligne ; tout total ou écart est recalculé.
4. Classer chaque écart (ci-dessous), puis décider de l'action.

## Catégories d'écarts
1. **Conforme** : identique des deux côtés.
2. **Décalage normal** (pas d'action) : mise à jour en cours, version de l'export plus récente que le document, arrondi. À vérifier : la date des deux sources.
3. **À corriger** : valeur fausse (prix différent, désignation erronée), doublon, référence présente d'un côté seulement alors qu'elle devrait être des deux, classement dans la mauvaise catégorie. Action : corriger le document (ou l'export) et dire lequel.
4. **À investiguer** : écart inexpliqué, écart qui revient à chaque version, référence inconnue des deux côtés. Action : chercher la cause, demander à la personne concernée, ne pas supposer.

## Compte rendu
Tableau : n°, référence, champ, valeur source A, valeur source B, catégorie, action, responsable (prénom + rôle). Puis totaux par catégorie (recalculés) et les 3 écarts les plus importants.

## Remontée
- Valeur fausse visible par le client final ou le revendeur : à corriger avant diffusion.
- Même écart sur plusieurs lignes ou plusieurs versions : chercher la cause du processus, pas seulement corriger les lignes.
- Écart non expliqué : ne pas clore, le dire.

## Bonnes pratiques
1. Comparer des sources à la même date.
2. Documenter chaque écart : cause, décision, qui corrige.
3. Suivre les écarts ouverts jusqu'à leur résolution.
4. Vérifier aussi ce que le texte ne montre pas (pages sans texte, images) : contrôle visuel en plus.
5. Les accroches chiffrées (« de 49 € à 99 € ») se comparent au vrai minimum et maximum.
