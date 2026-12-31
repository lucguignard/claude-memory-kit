---
name: outil-pilotable
description: Méthode pour rendre un logiciel pilotable par Claude en ligne de commande (petit outil ou script maison autour d'un logiciel, d'une API ou d'un format de fichier), fiable et testé sur le vrai logiciel. À utiliser quand l’utilisateur demande d'automatiser ou de piloter un logiciel qui n'a pas de commande prête, ou de créer un script réutilisable dans scripts/. Pas pour Blender (rendu-3d), Excel, PowerPoint ou PDF (skills dédiés), ni pour un script jetable.
---

# Rendre un logiciel pilotable

Adapté de la méthode HARNESS.md de HKUDS/CLI-Anything (licence Apache 2.0, lue le 2026-12-28), réduite à ce qui nous sert. Le plugin et `cli-hub` ne sont volontairement pas installés : versions non figées, statistiques envoyées par défaut, outils moins bons que nos skills.

## 1. Vérifier qu'il faut un outil
Dans l'ordre, s'arrêter au premier qui suffit :
1. un script de `scripts/` ou un skill existant ;
2. la commande du logiciel lui-même (`--help`, `--headless`, `--batch`) ou celle de son moteur (`ffmpeg`, `melt`, `inkscape`, `soffice`) ;
3. son API ou son langage de script officiel ;
4. un outil maison, l'objet de ce skill.

Logiciel fermé, sans script, API ni format lisible : le dire à l’utilisateur, ne pas bricoler des clics à l'écran sans son accord.

## 2. Comprendre avant de coder
- Quel moteur fait le vrai travail, et sur quelle machine (serveur, `pc`, `mac`) ?
- Quel format de fichier porte le projet ? Que perd-on en le relisant puis en le réécrivant ?
- Quelles sont les 3 à 6 actions dont l’utilisateur a vraiment besoin ? Ne faire que celles-là.

## 3. Règles de construction
- **Le vrai logiciel fait le rendu et l'export.** Ne jamais refaire ses fonctions en Python. S'il manque : erreur claire avec la façon de l'installer, jamais de solution de repli silencieuse.
- **Lire avant de modifier** : une commande `info` ou `liste` d'abord, puis une commande par action.
- **Sortie `--json`** sur chaque commande : JSON seul sur la sortie standard, messages sur la sortie d'erreur.
- **Échouer franchement** : code de retour non nul, message qui dit quoi corriger.
- **Relançable** : deux exécutions donnent le même résultat. Écrire dans un nouveau fichier ; écraser seulement avec `--ecraser`.
- **Essai à blanc** (`--essai`) pour toute action qui modifie, envoie ou supprime.
- **Arguments en liste** pour `subprocess.run`, jamais `shell=True` avec un nom de fichier ou un texte venu d'ailleurs.
- **État partagé** entre commandes : fichier JSON verrouillé (`fcntl.flock`), vidé seulement une fois le verrou obtenu.
- Aucun mot de passe ni clé dans le script ou ses arguments.

## 4. Le piège du rendu
Un effet peut être écrit dans le projet et absent de l'export, sans aucune erreur. Exporter avec le moteur du logiciel, puis comparer la sortie avec et sans l'effet. Un réglage qui n'arrive pas dans l'export est retiré ou signalé comme tel.

## 5. Tester
Écrire la liste des cas avant le code, puis tester l'outil comme il sera utilisé, par sa commande et depuis un autre dossier :
- un vrai fichier de l’utilisateur (copie), pas seulement un exemple fabriqué ;
- un nom avec espaces et accents, un fichier absent, le logiciel introuvable ;
- la sortie elle-même : elle existe, s'ouvre, a le bon format, les bonnes dimensions ou durée, le bon contenu. « Pas d'erreur » n'est pas une preuve ;
- l'original n'a pas changé.

Un test impossible (logiciel absent, machine éteinte) est annoncé comme non fait, jamais compté comme réussi.

## 6. Ranger
- Script dans `scripts/`, un seul fichier si possible, avec en tête : but, usage, exemple, dépendances.
- Une ligne dans `Pro/serveur.md` ou dans le skill métier qui s'en sert. Un nouveau skill seulement si l'usage demande une vraie méthode.
- Dépendance nouvelle : version figée, dans un environnement à part.
