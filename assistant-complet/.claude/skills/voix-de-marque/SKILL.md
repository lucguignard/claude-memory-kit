---
name: voix-de-marque
description: Construit le profil de voix d'une marque à partir de ses vrais textes (site, posts, fiches produit, newsletters, mails qui ont marché), puis le réutilise pour tout texte de cette marque. À utiliser quand un texte doit « sonner comme la marque », quand l’utilisateur dit « ça ne fait pas nous », ou avant content-creation, social, diffusion-video-courte et texte-naturel si la marque n'a pas encore de fichier voix.md. Si la marque a une charte écrite, la charte l'emporte.
---

# Voix de marque

Adapté du skill « brand-voice » d'ECC (affaan-m/ECC, MIT, repris le 2026-12-12).

Le but : un profil court et réutilisable, tiré de textes réels, pour ne plus réinventer le ton à chaque post ni retomber dans le style IA générique.

## 1. Le profil existe-t-il ?
`Pro/marques/<marque>/voix.md`. S'il existe et date de moins de 6 mois, l'appliquer tel quel. Sinon, le construire (étapes 2 à 4).

## 2. Rassembler 5 à 20 textes réels, dans cet ordre de priorité
1. Textes publiés par la marque et validés par l’utilisateur (posts, newsletters, site actuel, fiches produit).
2. Textes que l’utilisateur a écrits ou validés sans retouche (voir `livrables.md`, journaux).
3. Packaging, notices, catalogues.
Récents d'abord. Jamais de textes d'une autre marque ni d'exemples génériques. Séparer si besoin la voix « grand public » (réseaux, site) de la voix « revendeurs » (mails, plaquettes B2B).

## 3. Ce qu'on relève
Longueur et rythme des phrases · tutoiement ou vouvoiement · niveau de détail technique (mouvement, étanchéité, matériaux) · place des chiffres et des preuves · usage des émojis, majuscules, points d'exclamation · façon d'ouvrir et de conclure · mots signatures · **ce que la marque ne fait jamais**.

## 4. Écrire `voix.md` (40 lignes au plus)
```
# Voix <marque> — profil du AAAA-MM-JJ (sources : …)
Public : …
En une phrase : …
Rythme : …
Adresse : tu / vous
Vocabulaire à garder : …
Vocabulaire interdit : …
Preuves : … (ex. « assemblé en France » et « conçu en France » ne disent pas la même chose : noter la formulation exacte permise, et celles qui sont interdites)
Émojis / ponctuation : …
Grand public vs revendeurs : …
Exemple type (réel, cité mot pour mot) : « … »
```
Montrer le profil à l’utilisateur avant de l'enregistrer la première fois ; ensuite, mise à jour directe et datée.

## 5. Interdits (à réécrire si on les trouve)
Fausse question d'accroche · « Ce n'est pas X, c'est Y » · « Découvrez… » en ouverture systématique · « Nous sommes ravis de… » · superlatifs sans preuve · cadence de « leader d'opinion » LinkedIn · émojis en rafale · tout chiffre inventé.

## 6. Ensuite
Le profil passe en entrée de content-creation, social, social-content-engine, diffusion-video-courte, email-sequence ; texte-naturel reste la dernière relecture. Filtre pro de CLAUDE.md : un profil de voix ne contient ni nom de client, ni chiffre interne.
