---
name: metrics-review
description: Lecture d'un reporting chiffré (réseaux sociaux, e-commerce, newsletter, campagne, ventes) en tableau de bord valeur / évolution / objectif / statut, puis points forts, vigilance et actions. À utiliser pour un bilan hebdo, mensuel ou trimestriel, une hausse ou une baisse soudaine, ou pour transformer des chiffres bruts en tableau de bord avec actions. Source Anthropic. Review and analyze metrics with trend analysis and actionable insights.
argument-hint: "<période ou indicateur à examiner>"
---

> Adapté de anthropics/knowledge-work-plugins, product-management/skills/metrics-review (Apache-2.0). Version condensée et traduite. Le vocabulaire « produit logiciel » (MRR, rétention, activation) est remplacé par celui du marketing et de la vente. Pas de connecteur d'analyse : les chiffres viennent d'un export, d'un tableau ou d'une capture que l’utilisateur fournit. Aucun chiffre interne non public de l'entreprise (filtre pro) dans les fiches : le bilan se rend dans la réponse. Marqueurs de fiabilité en note séparée sous le bilan. Avant d'analyser un reporting d'agence, vérifier sa cohérence (bases, taux, totaux recalculés).

# /metrics-review

Transformer des chiffres bruts en bilan lisible en 30 secondes, qui mène à au moins une décision.

## 1. Rassembler
Demander seulement ce qui manque : période, indicateurs, période de comparaison (précédente, même période l'an dernier), objectifs, événements connus (lancement, campagne, saisonnalité, panne, changement d'algorithme). Une question à la fois.

## 2. Organiser
- **Indicateur phare** : le seul chiffre qui dit si ça marche (ventes, commandes, demandes de revendeurs, portée utile).
- **Indicateurs de santé (5 à 7)** : audience/portée, engagement (interactions, enregistrements, partages), trafic (visites, source), conversion (visite → panier → commande ; abonnement newsletter ; clic), ventes (chiffres publics ou fournis par l’utilisateur, panier moyen), fidélité (réachat, désabonnements), satisfaction (avis, retours).
- **Diagnostic** : étapes de l'entonnoir, par canal, par format, par produit ou marque, par appareil.

## 3. Analyser chaque indicateur
Valeur actuelle · tendance (période et sens) · écart à l'objectif · vitesse (accélère ou ralentit) · anomalies. Chercher les corrélations (un indicateur qui en précède un autre) et vérifier si un total plat cache un segment qui monte et un autre qui baisse.

## 4. Rendre le bilan
1. **Résumé** : 2-3 phrases, la chose la plus importante d'abord.
2. **Tableau de bord** :

| Indicateur | Actuel | Précédent | Évolution | Objectif | Statut |
|---|---|---|---|---|---|
| … | … | … | +/- % | … | Tenu / À surveiller / Manqué |

3. **Analyse** : pour chaque indicateur notable, ce qui s'est passé, pourquoi probablement (événements connus, segments), ponctuel ou durable.
4. **Points forts** : à poursuivre.
5. **Points de vigilance** : objectifs manqués, signaux faibles, indicateurs qu'on ne voit pas.
6. **Actions recommandées** : enquêtes à mener, tests à lancer, ce qu'on renforce, alertes à poser.
7. **Limites** : données douteuses, événements qui faussent la comparaison, indicateurs à suivre mais absents.

Statuts : vert tenu ou en hausse, jaune à surveiller ou stable, rouge manqué ou en baisse.

## 5. Suite
Proposer le suivi : approfondir un indicateur, un tableau de bord récurrent (skill report-builder), un test pour un point de vigilance.

## Règles
- Toujours une comparaison (période, objectif ou référence) : un chiffre seul ne dit rien.
- Corrélation n'est pas cause : dire l'incertitude sur le pourquoi.
- Les petites variations sont du bruit ; ne commenter que ce qui compte.
- Un objectif manqué se rend avec une recommandation, pas seulement un constat.
- Recalculer tout total et tout taux ; un résultat surprenant est d'abord suspect.
- Pas d'objectif ni de repère inventé : « je ne sais pas » + comment le vérifier.
- Mêmes périodes pour tous les indicateurs d'un même tableau.
- Pas d'indicateur de vanité (total cumulé qui ne fait que monter) comme preuve de santé.
- Si le bilan ne mène à aucune action, il n'a servi à rien.

## Repères de méthode
- **Entonnoir** : mesurer chaque étape, chercher la plus grosse perte, segmenter par source.
- **Objectifs** : partir d'une base fiable, regarder la tendance actuelle (viser 6 % quand la hausse est déjà de 5 % par mois n'est pas ambitieux), fixer un « engagement » et un « ambitieux ».
- **Rythmes** : hebdo (15-30 min : indicateur phare, anomalies, tests en cours) ; mensuel (tous les indicateurs, objectifs, segments, lancements récents) ; trimestriel (bilan des objectifs, comparaison à l'an passé, contexte concurrent, décisions du trimestre suivant).
- **Tableau de bord** : partir de la décision à prendre ; indicateur phare en haut ; 5 à 10 indicateurs ; chacun avec valeur, comparaison et tendance ; un public par tableau.
