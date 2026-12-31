---
name: lecture-catalogue
description: Lit un catalogue PDF (ou export) page par page dans un sous-agent isolé et rend seulement un tableau référence / statut / catégorie. Appel manuel : /lecture-catalogue chemin.pdf
disable-model-invocation: true
context: fork
agent: lecteur
background: false
---

Lis le document « $ARGUMENTS » page par page (Read, par tranches de pages pour un PDF). Repère les références, leur statut (restant, barré / arrêté, nouveau) et leur catégorie.

Rends uniquement, en français :
1. un tableau : référence | désignation | statut | catégorie | page ;
2. les totaux par statut et par catégorie (recalcule-les) ;
3. les trous de gamme visibles (catégories ou segments sans référence restante).

Ne recopie rien d'autre. Si une page est illisible ou ambiguë, écris « non lisible » avec le numéro de page ; n'invente aucune référence.
