---
name: report-builder
description: Transforme la description d'un rapport récurrent (« refais le même rapport avec le nouvel export », « suis ça chaque mois ») en rapport rejouable à partir d'un fichier CSV ou XLSX : définit les métriques, calcule, livre un résumé et un classeur Excel, et enregistre la définition pour la prochaine fois. À utiliser pour les bilans de points de vente, de ventes par marque ou de gamme, refaits à chaque export.
---

# Constructeur de rapport rejouable

Adapté de anthropics/knowledge-work-plugins (small-business/skills/report-builder, Apache-2.0, commit 7c79abd du 2026-12-01). Traduit et réduit : plus de connecteurs comptables, seule la voie « à partir d'un fichier » est gardée.

L’utilisateur décrit un rapport une fois. Tu le construis, tu le calcules, tu enregistres sa définition pour qu'il n'ait plus à le décrire.

## Règles chez l’utilisateur
- Aucun chiffre interne ne va dans les fiches du dépôt (CLAUDE.md, filtre pro). La **définition** enregistrée ne contient que : nom, colonnes utilisées, formules, regroupement, période, comparaison, notes de méthode. **Jamais de valeurs**.
- Classeur et exports : sur le Drive (lien), pas dans le dépôt. Image/donnée interne : artefact privé à bouton « Télécharger ».
- Marqueurs de fiabilité ([DOC], [DIT], [DÉDUIT]) dans le résumé ; aucun chiffre inventé.

## Étapes
1. **Définition existante ?** Lire `Pro/rapports/definitions.md` (le créer au premier usage). Si l’utilisateur dit « même rapport que la dernière fois » ou nomme un rapport connu, passer directement à l'étape 4. Ne jamais réinterroger sur un rapport déjà défini.
2. **Spec.** Résoudre la demande en : nom, cadence (ponctuel / hebdo / mensuel / trimestriel), période couverte, comparaison (période précédente, même période N-1, objectif), regroupement (marque, famille, département, point de vente), métriques (chacune avec formule écrite et colonne source). Déduire ce qui peut l'être ; poser en un seul lot ce qui est vraiment ambigu (période ? dénominateur d'un pourcentage ?).
3. **Confirmer une fois**, en bloc compact. Une correction s'applique sans seconde confirmation.
4. **Lire le fichier** (CSV/XLSX fourni par l’utilisateur, ex. via Drive). Construire le même rapport qu'avec n'importe quelle source. Si une colonne manque, la métrique devient « n/a (colonne absente) ».
5. **Calculer puis contrôler** avant de montrer :
   - période partielle comparée à une période complète : comparer à iso-période ou l'étiqueter ;
   - doublons de lignes entre deux exports (même clé comptée deux fois) ;
   - groupe sans données : afficher 0, ne pas supprimer la ligne ;
   - les lignes ne totalisent pas le total : le dire et expliquer l'écart ;
   - résultat surprenant = d'abord suspect, recalculer.
6. **Livrer**, dans cet ordre : (a) résumé en conversation : une phrase clé, 3 métriques avec leur comparaison, 3 constats maximum (le groupe qui sort du lot, avec le chiffre), un point à décider ; (b) classeur XLSX produit par script (onglet Résumé d'abord, un onglet par groupe de métriques, données brutes en dernier, en-têtes figés, formats monétaires/pourcentages, écarts dans leur colonne) ; (c) éventuellement une page/visuel si l’utilisateur le veut (voir `data-visualization`).
7. **Enregistrer la définition** dans `Pro/rapports/definitions.md` (entrée datée, jamais écrasée ; en cas de changement, ajouter une ligne de révision). Dire en une ligne où elle est et la cadence.

## Format d'une définition
```
### <Nom>
Créé : AAAA-MM-JJ · Dernier passage : AAAA-MM-JJ · Cadence : …
Période : … · Comparaison : … · Regroupement : …
Métriques : <nom> = <formule> [colonne source]
Source : export <nom du fichier type> (emplacement sur le Drive)
Notes : <précisions de l’utilisateur, dates>
```

## À ne pas faire
- Inventer, arrondir vers une estimation ou reporter silencieusement le chiffre de la période précédente : écrire « n/a » et la cause.
- Ouvrir par un tableau : le résumé d'abord, le classeur en annexe.
- Réinterroger l’utilisateur sur un rapport enregistré.
