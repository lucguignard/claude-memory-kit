<p align="center"><img src="assets/notebook.svg" alt="claude-memory-kit — l'assistant que je me suis fait, parce que j'en avais marre de me répéter" width="100%"></p>

<p align="center"><b>Claude repart de zéro à chaque session ? Ce kit lui donne une mémoire, dans des fichiers que tu peux lire et corriger.</b></p>

<p align="center">Je suis Luc. Je ne suis pas développeur, je bosse dans le marketing.<br>Je me suis fait cet assistant avec Claude Code, et je partage tout : la mémoire, les garde-fous et les outils.</p>

<p align="center"><a href="#commencer"><b>Par où commencer</b></a> · <a href="#claude"><b>Donner ce lien à ton Claude</b></a> · <a href="#outils"><b>Tous les outils</b></a></p>

<p align="center"><i>Licence MIT · bash, git, jq · <a href="README.md">English version</a> (détails techniques complets)</i></p>

---

## Ce que ça change

**Avant** : tu réexpliques ton ton, tes règles et tes projets à chaque nouvelle session.

**Après** : tu le dis une fois.

> « Arrête de me demander "tu veux que je…". Si c'est sans risque, fais-le. »

Claude l'écrit tout de suite dans un petit fichier de notes, avec la date, et te le dit en une ligne. À la session suivante, la règle est chargée avant même que tu tapes quoi que ce soit. S'il faut corriger deux fois la même chose, ça devient une règle permanente.

Marketing, opérations, conseil, recherche, indépendants… si tu passes tes journées à expliquer des choses à Claude, c'est pour toi.

Ce que tu récupères, concrètement :

- **Une mémoire** — Des notes simples : un index, tes préférences, ton profil, tes projets, un journal. Chargées à chaque démarrage, enregistrées après chaque réponse.
- **Des règles qui tiennent** — Chaque correction devient une règle datée. Deux fois la même erreur = règle permanente.
- **Une relecture de nuit** — Rattrape ce que tu n'as pas signalé, corrige les notes, construit ce qui manquait.
- **Un radar du matin** — 5 outils liés à ta vraie journée, une commande pour installer.
- **Des outils** — Un chef de projet qui prend en main toute création, et de quoi écrire, imprimer, filmer, compter, contrôler. [Tout est rangé plus bas](#outils).
- **Des garde-fous** — Filtre à secrets, protection contre les consignes cachées dans les pages web, alerte de coût.

<a id="commencer"></a>

## Par où commencer

| Tu veux… | Prends | Il te faut |
|---|---|---|
| **Ne plus te répéter** (mon conseil pour commencer) | [Le kit de base](#installer) : une mémoire et des garde-fous simples. Fichiers en anglais. | Linux ou Mac |
| **Juste un outil** | [Une pièce du catalogue](#outils), copiée dans ton projet | Selon l'outil |
| **Tout ce que j'utilise** | [L'assistant complet](#complet), en français : la mémoire, les outils, les applis, les tâches de nuit | Un ordinateur sous Linux qui reste allumé |

Le kit de base et l'assistant complet sont deux installations séparées : choisis l'un ou l'autre. Rien n'a été essayé sous Windows.

## Essayer

<a id="claude"></a>

### Le plus simple : donne ce lien à ton Claude

Tu n'as pas besoin de tout lire. Colle ceci dans Claude Code :

```text
Lis https://github.com/lucguignard/claude-memory-kit et son fichier CLAUDE.md.
Demande-moi ce que je veux faire, puis propose-moi les outils utiles.
N'installe rien sans mon accord.
```

<a id="installer"></a>

### Installer le kit de base

```bash
git clone https://github.com/lucguignard/claude-memory-kit.git
cd claude-memory-kit && ./install.sh ~/assistant
cd ~/assistant && claude
```

(L'installation n'écrase jamais un fichier existant.) Ensuite, présente-toi à Claude comme à un nouvel assistant : ce que tu fais, comment tu aimes les réponses, ce qui t'agace. Il remplit les notes pour toi.

La première fois, Claude Code demande d'approuver les hooks du dossier : lis `.claude/settings.json` (il n'appelle que les scripts de `scripts/`), puis accepte.

Il te faut Claude Code, bash, git et jq.

<a id="complet"></a>

### Installer l'assistant complet

Le dossier [`assistant-complet/`](assistant-complet/LISEZMOI.md) contient la copie nettoyée de tout ce que j'utilise, en français : les règles, 24 skills, les garde-fous, 9 applis (centre de contrôle, vocal, courses et menus, tournoi, studio de musique…), le réveil du PC à distance, les sauvegardes et les fiches qui expliquent comment on a fait.

```bash
git clone https://github.com/lucguignard/claude-memory-kit.git
bash claude-memory-kit/assistant-complet/installe.sh
```

## Tu peux avoir confiance ?

**Ce qui te protège**

- *Et si je colle une clé d'API par erreur ?* → un filtre bloque l'enregistrement si un mot de passe, une clé, un IBAN ou un numéro de carte passe, et je suis prévenu dès que j'en colle un.
- *Et si une page web demande à Claude d'envoyer mes fichiers quelque part ?* → dès qu'il a lu quelque chose d'extérieur, il doit me demander avant d'envoyer, publier ou supprimer quoi que ce soit.
- *Et si les tâches de nuit cassent tout pendant que je dors ?* → elles tournent avec une liste stricte d'outils autorisés, ne peuvent pas toucher à leurs propres règles, et tout ce qui touche aux réglages de Claude attend mon accord.
- *Et mes notes, elles vont où ?* → elles restent dans un dossier local, en Markdown, suivi par git : tu peux ouvrir n'importe quelle note, la modifier ou revenir en arrière. Pas de base de données, pas de compte. Seul sort ce que Claude Code envoie déjà, plus des alertes téléphone facultatives (via [ntfy](https://ntfy.sh)) au texte générique, jamais la conversation.

**Les limites, honnêtement**

- Je l'utilise tous les jours sous Linux. Le kit de base a été testé une fois sur un Mac (installation et hooks), pas les tâches de nuit. L'assistant complet n'a été essayé que sous Linux.
- Les tâches de nuit demandent un ordinateur allumé (et éveillé) la nuit, et consomment ton abonnement Claude comme une session normale. Elles tournent en Sonnet par défaut pour rester raisonnables, et tu peux t'en passer.
- Les garde-fous arrêtent des erreurs courantes, pas tout. Le filtre à secrets est un filet de sécurité, pas une garantie : garde tes vrais mots de passe dans un gestionnaire.
- C'est mon premier projet open source. Sois indulgent, mais honnête.

<a id="outils"></a>

## Les outils

**Cinq pour commencer**

| Outil | À quoi ça sert |
|---|---|
| [chef-de-projet](assistant-complet/.claude/skills/chef-de-projet/SKILL.md) | Prend en main toute création, de la commande à la livraison. |
| [interview-me](assistant-complet/.claude/skills/interview-me/SKILL.md) | Cadre une demande vague en posant une question à la fois. |
| [teste-mon-idee](assistant-complet/.claude/skills/teste-mon-idee/SKILL.md) | 10 à 12 clients fictifs réagissent à ton idée, avec un test réel à faire en 48 h. |
| [verifie-rendu](assistant-complet/.claude/skills/verifie-rendu/SKILL.md) | Regarde un PDF ou une page web écran par écran et liste les défauts. |
| [garde-injection.sh](assistant-complet/scripts/garde-injection.sh) | Après la lecture d'un contenu extérieur, demande ton accord avant d'envoyer ou de supprimer. |

**Tout le catalogue, par usage**

Du plus courant au plus spécialisé. Ouvre un thème pour voir ses outils ; chaque nom mène au fichier. Les deux derniers thèmes sont à part ; le reste vient de l'assistant complet, en français.

<a id="pole-memoire"></a>
<details>
<summary><b>Mémoire et suivi</b> (9) : Ce qui fait que l'assistant se souvient d'une session à l'autre.</summary>

| Outil | À quoi ça sert |
|---|---|
| [CLAUDE.md](assistant-complet/CLAUDE.md) | Toutes les règles que suit l'assistant. |
| [Pro/](assistant-complet/Pro), [Perso/](assistant-complet/Perso) | Les fiches de mémoire, vides : préférences, profil, projets, journal, chantiers longs. |
| [demarrage.sh](assistant-complet/scripts/demarrage.sh) | Charge la date, l'index et les préférences au début de chaque session. |
| [sauvegarde.sh](assistant-complet/scripts/sauvegarde.sh) | Enregistre les fiches dans git après chaque réponse, sur ta machine seulement. |
| [avant-compactage.sh](assistant-complet/scripts/avant-compactage.sh), [apres-compactage.sh](assistant-complet/scripts/apres-compactage.sh) | Quand la conversation est résumée : dit quoi garder, puis rappelle le chantier en cours. |
| [tableau-chantiers.py](assistant-complet/scripts/tableau-chantiers.py), [maj-tableau.sh](assistant-complet/scripts/maj-tableau.sh) | Tableau des projets longs en simple texte, refait dès qu'un plan change. |
| [alias-ssh.sh](assistant-complet/scripts/alias-ssh.sh) | Rappelle le nom de tes machines au démarrage. |
| [trace-session.sh](assistant-complet/scripts/trace-session.sh) | Note chaque fin de session, pour l'audit de nuit. |
| [sessions-cheres.py](assistant-complet/scripts/sessions-cheres.py) | Repère les conversations anormalement lourdes. |

</details>

<a id="pole-piloter"></a>
<details>
<summary><b>Piloter et décider</b> (5) : Lancer un travail, cadrer une idée floue, trancher, reprendre où on en était.</summary>

| Outil | À quoi ça sert |
|---|---|
| [chef-de-projet](assistant-complet/.claude/skills/chef-de-projet/SKILL.md) | Prend en main toute création, de la commande à la livraison : cadre, découpe, choisit les bons skills, contrôle, livre. |
| [interview-me](assistant-complet/.claude/skills/interview-me/SKILL.md) | Cadre une demande vague en posant une question à la fois. |
| [appelle-les-sages](assistant-complet/.claude/skills/appelle-les-sages/SKILL.md) | Plusieurs personnages (stratège, financier, client, avocat du diable…) réfléchissent chacun de leur côté, puis un président tranche. |
| [teste-mon-idee](assistant-complet/.claude/skills/teste-mon-idee/SKILL.md) | 10 à 12 clients fictifs réagissent à ton idée : verdict noté, point le plus fragile, test réel à faire en 48 h. |
| [reprise](assistant-complet/.claude/skills/reprise/SKILL.md), [reprise.sh](assistant-complet/scripts/reprise.sh) | Reprend un travail en cours sans relire toute la conversation. |

</details>

<a id="pole-textes"></a>
<details>
<summary><b>Textes et marque</b> (3) : Écrire juste, dans le bon ton, et se situer face aux autres.</summary>

| Outil | À quoi ça sert |
|---|---|
| [texte-naturel](assistant-complet/.claude/skills/texte-naturel/SKILL.md) | Dernière relecture d'un texte pour enlever le « style IA » (français). |
| [voix-de-marque](assistant-complet/.claude/skills/voix-de-marque/SKILL.md) | Tire le profil de voix d'une marque de ses vrais textes. |
| [benchmark-concurrents](assistant-complet/.claude/skills/benchmark-concurrents/SKILL.md) | Note les concurrents sur neuf critères, preuves à l'appui, et place chacun sur une carte. |

</details>

<a id="pole-image"></a>
<details>
<summary><b>Imprimé, présentations, images</b> (8) : Du flyer au catalogue, des diapos au visuel retouché.</summary>

| Outil | À quoi ça sert |
|---|---|
| [print-marketing](assistant-complet/.claude/skills/print-marketing/SKILL.md), [html2pdf.cjs](assistant-complet/.claude/skills/print-marketing/scripts/html2pdf.cjs) | Catalogues, flyers, affiches et supports de magasin en PDF, à partir d'une page web. |
| [imposer-livret.py](assistant-complet/scripts/imposer-livret.py) | Transforme un PDF A5 en livret A4 à plier. |
| [presentation-pro](assistant-complet/.claude/skills/presentation-pro/SKILL.md) | Méthode pour des présentations claires et belles. |
| [pptx-alleger.py](assistant-complet/scripts/pptx-alleger.py) | Allège un PowerPoint sans perte visible, l'original reste intact. |
| [prompts-image-serie](assistant-complet/.claude/skills/prompts-image-serie/SKILL.md) | Écrit une série de prompts d'image qui gardent le même style. |
| [pose-logo](assistant-complet/.claude/skills/pose-logo/SKILL.md), [pose_logo.py](assistant-complet/.claude/skills/pose-logo/pose_logo.py) | Pose le vrai logo sur un visuel fait par une IA, avec la bonne perspective. |
| [detourage](assistant-complet/.claude/skills/detourage/SKILL.md), [detourer.py](assistant-complet/scripts/detourer.py) | Retire le fond d'une photo, sur ta machine, sans compte. |
| [image-enhancer](assistant-complet/.claude/skills/image-enhancer/SKILL.md) | Contrôle et améliore la netteté et la résolution d'une image. |

</details>

<a id="pole-chiffres"></a>
<details>
<summary><b>Chiffres et documents</b> (6) : Contrôler un Excel, comparer deux fichiers, refaire le même rapport chaque mois.</summary>

| Outil | À quoi ça sert |
|---|---|
| [audit-xls](assistant-complet/.claude/skills/audit-xls/SKILL.md) | Contrôle un classeur Excel avant envoi, sans rien modifier. |
| [recalc-xlsx.py](assistant-complet/scripts/recalc-xlsx.py) | Recalcule un classeur et signale les cellules en erreur. |
| [reconciliation](assistant-complet/.claude/skills/reconciliation/SKILL.md) | Rapproche deux sources et classe chaque écart par cause. |
| [metrics-review](assistant-complet/.claude/skills/metrics-review/SKILL.md) | Transforme des chiffres en tableau : valeur, évolution, objectif, statut. |
| [report-builder](assistant-complet/.claude/skills/report-builder/SKILL.md) | Rend un rapport récurrent rejouable avec le nouvel export. |
| [lecture-catalogue](assistant-complet/.claude/skills/lecture-catalogue/SKILL.md) | Lit un catalogue PDF et en tire un tableau de références. |

</details>

<a id="pole-controles"></a>
<details>
<summary><b>Contrôles avant remise</b> (10) : Voir les défauts avant la personne qui reçoit le document.</summary>

| Outil | À quoi ça sert |
|---|---|
| [verifie-rendu](assistant-complet/.claude/skills/verifie-rendu/SKILL.md) | Regarde un PDF ou une page web écran par écran et liste les défauts. |
| [controle-pdf.sh](assistant-complet/scripts/controle-pdf.sh) | PDF : format, pages, poids, polices, images trop peu nettes. |
| [controle-page.cjs](assistant-complet/scripts/controle-page.cjs) | Page web : capture en trois largeurs, défauts probables. |
| [controle-liens.py](assistant-complet/scripts/controle-liens.py) | Teste chaque lien et QR code d'un document. |
| [controle-catalogue.py](assistant-complet/scripts/controle-catalogue.py) | Compare un catalogue PDF à l'export Excel des produits. |
| [pptx-controle.py](assistant-complet/scripts/pptx-controle.py) | PowerPoint : textes qui débordent ou se chevauchent. |
| [cotes-controle.py](assistant-complet/scripts/cotes-controle.py) | Vérifie les dimensions d'une scène Blender. |
| [superpose.py](assistant-complet/scripts/superpose.py) | Superpose un rendu 3D et sa photo pour comparer les formes. |
| [capture.sh](assistant-complet/scripts/capture.sh), [capture.cjs](assistant-complet/scripts/capture.cjs) | Photographie une page web en une commande. |
| [pw.sh](assistant-complet/scripts/pw.sh), [chromium.cjs](assistant-complet/scripts/chromium.cjs) | Lance un test de navigateur en trouvant tout seul le Chrome présent. |

</details>

<a id="pole-gardes"></a>
<details>
<summary><b>Garde-fous</b> (14) : Des petits scripts qui se déclenchent seuls pour arrêter une erreur. Ils n'arrêtent pas tout.</summary>

| Outil | À quoi ça sert |
|---|---|
| [settings.json](assistant-complet/.claude/settings.json) | Le branchement de tous les garde-fous. À lire avant d'accepter. |
| [garde-secret.sh](assistant-complet/scripts/garde-secret.sh) | Prévient quand tu colles un mot de passe ou une clé. |
| [filtre.sh](assistant-complet/scripts/filtre.sh), [filtre-autorises.txt](assistant-complet/scripts/filtre-autorises.txt), [pourquoi-bloque.sh](assistant-complet/scripts/pourquoi-bloque.sh) | Bloque l'enregistrement d'une info sensible et montre la ligne en cause. |
| [garde-injection.sh](assistant-complet/scripts/garde-injection.sh) | Après la lecture d'un contenu extérieur, demande ton accord avant d'envoyer ou de supprimer. |
| [garde-destructif.sh](assistant-complet/scripts/garde-destructif.sh), [lecture-seule.py](assistant-complet/scripts/lecture-seule.py) | Arrête les commandes irréversibles ou qui éteignent une machine. |
| [garde-artifact.sh](assistant-complet/scripts/garde-artifact.sh) | Empêche de publier un fichier interne. |
| [garde-session.sh](assistant-complet/scripts/garde-session.sh) | Prévient si une autre session travaille sur le même projet. |
| [garde-conso.sh](assistant-complet/scripts/garde-conso.sh) | Prévient quand reprendre une longue conversation va coûter cher. |
| [garde-reponse.sh](assistant-complet/scripts/garde-reponse.sh) | Relit la fin des réponses : pas de question inutile. |
| [garde-anglais.sh](assistant-complet/scripts/garde-anglais.sh), [garde-anglais.py](assistant-complet/scripts/garde-anglais.py), [garde-anglais-fin.sh](assistant-complet/scripts/garde-anglais-fin.sh) | Repère une phrase en anglais dans une conversation en français. |
| [garde-drive.sh](assistant-complet/scripts/garde-drive.sh) | Arrête l'envoi d'un fichier trop lourd vers Google Drive. |
| [garde-pptx.sh](assistant-complet/scripts/garde-pptx.sh) | Contrôle tout PowerPoint dès qu'il est créé ou modifié. |
| [garde-capture.sh](assistant-complet/scripts/garde-capture.sh), [garde-playwright.sh](assistant-complet/scripts/garde-playwright.sh), [garde-pkill.sh](assistant-complet/scripts/garde-pkill.sh) | Évitent trois erreurs techniques qui revenaient sans cesse. |
| [teste-gardes.py](assistant-complet/scripts/teste-gardes.py) | Rejoue 84 cas connus pour vérifier que les garde-fous marchent encore. |

</details>

<a id="pole-agents"></a>
<details>
<summary><b>Agents</b> (18) : Des Claude avec une mission et des outils limités : appelés à la demande, à heure fixe, à plusieurs, ou derrière une appli.</summary>

**À la demande, pendant une conversation.** Pour en prendre un seul : copie son fichier dans le dossier `.claude/agents/` de ton projet.

| Outil | À quoi ça sert |
|---|---|
| [lecteur](assistant-complet/.claude/agents/lecteur.md) | Lit les documents longs et n'en rend que l'essentiel. |
| [redacteur](assistant-complet/.claude/agents/redacteur.md) | Rédige un lot de texte à partir d'un brief complet. |
| [controleur](assistant-complet/.claude/agents/controleur.md) | Refait les totaux depuis les fichiers sources, sans voir le premier calcul. |

**À heure fixe, sans toi.** Facultatif, consomme ton abonnement.

| Outil | À quoi ça sert |
|---|---|
| [audit.sh](assistant-complet/scripts/audit.sh), [audit-prompt.md](assistant-complet/scripts/audit-prompt.md) | 5 h : relit les conversations de la veille et corrige ses notes. |
| [outillage.sh](assistant-complet/scripts/outillage.sh), [outillage-prompt.md](assistant-complet/scripts/outillage-prompt.md) | Construit l'outil qui manquait, le vérifie, annule tout si ça casse. |
| [veille.sh](assistant-complet/scripts/veille.sh), [veille-prompt.md](assistant-complet/scripts/veille-prompt.md) | 6 h : cherche ce qui t'aurait aidé la veille. |
| [veille-installe.sh](assistant-complet/scripts/veille-installe.sh), [veille-installe-prompt.md](assistant-complet/scripts/veille-installe-prompt.md) | Installe une proposition de la veille quand tu touches le bouton. |
| [point-du-matin.sh](assistant-complet/scripts/point-du-matin.sh), [point-du-matin-mail.py](assistant-complet/scripts/point-du-matin-mail.py), [point-du-matin-prompt.md](assistant-complet/scripts/point-du-matin-prompt.md) | 7 h 30, jours ouvrés : un mail avec l'état de tes dossiers et une idée. |
| [equipe](assistant-complet/outils/equipe/LISEZMOI.md), [equipe.sh](assistant-complet/outils/equipe/equipe.sh) | Une équipe à toi : un agent par poste, à la suite, chacun lit le travail du précédent, puis un seul bilan. Trois postes d'exemple à remplacer. |
| [crontab.exemple](assistant-complet/outils/crontab.exemple) | Les horaires de toutes ces tâches, à copier. |

**Lancés par un skill**, à plusieurs ou à part de la conversation. Ces skills sont aussi rangés dans leur thème.

| Outil | À quoi ça sert |
|---|---|
| [appelle-les-sages](assistant-complet/.claude/skills/appelle-les-sages/SKILL.md) | Un agent par personnage (stratège, financier, client, avocat du diable…), puis un président tranche. |
| [teste-mon-idee](assistant-complet/.claude/skills/teste-mon-idee/SKILL.md) | En mode complet, trois agents jouent les clients fictifs. En mode rapide, Claude joue tout le panel seul. |
| [lecture-catalogue](assistant-complet/.claude/skills/lecture-catalogue/SKILL.md) | Un agent à part lit le catalogue et ne rend que le tableau des références. |
| [verifie-rendu](assistant-complet/.claude/skills/verifie-rendu/SKILL.md) | Un agent à part regarde le document fini et liste les défauts. |

**Derrière une appli.** Détail dans le thème des applis.

| Outil | À quoi ça sert |
|---|---|
| [aujourdhui](assistant-complet/applis/aujourdhui/LISEZMOI.md) | Tu dictes une note, un agent la comprend, range l'information dans tes fiches et te rend compte. |
| [centre](assistant-complet/applis/centre/LISEZMOI.md) | Tu tapes une demande, un agent travaille sur le serveur. |
| [vocal](assistant-complet/applis/vocal/LISEZMOI.md) | Un Claude qui reste ouvert et répond à la voix. |

**En anglais, dans le kit de base.**

| Outil | À quoi ça sert |
|---|---|
| [reader](template/.claude/agents/reader.md), [writer](template/.claude/agents/writer.md), [checker](template/.claude/agents/checker.md), [nightly-audit.sh](template/scripts/nightly-audit.sh), [self-tooling.sh](template/scripts/self-tooling.sh), [radar.sh](template/scripts/radar.sh), [radar-install.sh](template/scripts/radar-install.sh) | Lire, rédiger, contrôler ; relecture de nuit, outillage, radar du matin. |

</details>

<a id="pole-methodes"></a>
<details>
<summary><b>Méthodes</b> (9) : Ce qu'on a appris, une fiche par sujet. Rien à installer.</summary>

| Outil | À quoi ça sert |
|---|---|
| [travailler-avec-claude](assistant-complet/methodes/travailler-avec-claude.md) | Les habitudes qui font gagner du temps. |
| [garde-fous](assistant-complet/methodes/garde-fous.md) | Comment sont faits les garde-fous et comment en écrire un. |
| [taches-de-nuit](assistant-complet/methodes/taches-de-nuit.md) | Faire travailler l'assistant la nuit. |
| [acces-a-distance](assistant-complet/methodes/acces-a-distance.md) | Joindre son serveur depuis le téléphone. |
| [reveil-du-pc](assistant-complet/methodes/reveil-du-pc.md) | Allumer un PC éteint à distance, réglages compris. |
| [publier-une-page](assistant-complet/methodes/publier-une-page.md) | Mettre une page en ligne depuis chez soi. |
| [sauvegardes](assistant-complet/methodes/sauvegardes.md) | Trois niveaux de sauvegarde. |
| [serveur-portable](assistant-complet/methodes/serveur-portable.md) | Transformer un vieux portable en serveur. |
| [outils-locaux](assistant-complet/methodes/outils-locaux.md) | Transcription, voix, images, vidéo et 3D sans compte. |

</details>

<a id="pole-video"></a>
<details>
<summary><b>Vidéo, 3D, musique</b> (8) : Faire un film produit, le caler sur sa musique, le publier.</summary>

| Outil | À quoi ça sert |
|---|---|
| [rendu-3d](assistant-complet/.claude/skills/rendu-3d/SKILL.md), [reference-video.md](assistant-complet/.claude/skills/rendu-3d/reference-video.md) | Modèle 3D, image ou film d'un produit dans Blender, d'après des photos. |
| [montage.py](assistant-complet/.claude/skills/rendu-3d/montage/montage.py), [plans.exemple.json](assistant-complet/.claude/skills/rendu-3d/montage/plans.exemple.json) | Monte les images rendues en film, avec transitions, titres et légendes. |
| [musique.py](assistant-complet/.claude/skills/rendu-3d/montage/musique.py) | Fabrique une musique originale calée sur les coupes du film. |
| [film.ps1](assistant-complet/.claude/skills/rendu-3d/windows/film.ps1), [lance.ps1](assistant-complet/.claude/skills/rendu-3d/windows/lance.ps1), [suivi.ps1](assistant-complet/.claude/skills/rendu-3d/windows/suivi.ps1) | Lance et suit un rendu sur un PC Windows depuis le serveur. |
| [biblio-blender.py](assistant-complet/scripts/biblio-blender.py) | Range les éléments d'une scène Blender pour les réutiliser. |
| [scene-plan.py](assistant-complet/scripts/scene-plan.py) | Lit un gros script Blender par morceaux. |
| [calage-musique](assistant-complet/.claude/skills/calage-musique/SKILL.md), [calage.py](assistant-complet/.claude/skills/calage-musique/calage.py) | Cale les coupes d'un film sur le rythme de la musique, puis vérifie. |
| [diffusion-video-courte](assistant-complet/.claude/skills/diffusion-video-courte/SKILL.md) | Prépare une vidéo finie pour Reels, TikTok, Shorts et LinkedIn. |

</details>

<a id="pole-applis"></a>
<details>
<summary><b>Applis pour le téléphone</b> (10) : Des pages web qui tournent chez toi. Une notice dans chaque dossier.</summary>

| Outil | À quoi ça sert |
|---|---|
| [centre](assistant-complet/applis/centre/LISEZMOI.md) | Centre de contrôle : tu tapes une demande, un agent travaille sur le serveur, le résultat arrive dans la page. À garder privé. |
| [vocal](assistant-complet/applis/vocal/LISEZMOI.md) | Parler à l'assistant et l'entendre répondre, en voiture ou en cuisine. |
| [aujourdhui](assistant-complet/applis/aujourdhui/LISEZMOI.md) | Carnet du jour : tu notes ou tu dictes, il range en tâches et rendez-vous. |
| [veille](assistant-complet/applis/veille/LISEZMOI.md) | Les propositions du matin, à installer ou ignorer d'un doigt. |
| [courses](assistant-complet/applis/courses/LISEZMOI.md), [navigateur/](assistant-complet/applis/courses/navigateur) | Menus de la semaine, promos, liste par rayon ; remplissage du panier Intermarché, coupé par défaut. |
| [immo](assistant-complet/applis/immo/LISEZMOI.md) | Annonces d'appartements comparées aux ventes réelles du quartier (France). |
| [cahier](assistant-complet/applis/cahier/LISEZMOI.md) | Questionnaire public et anonyme. |
| [tournoi](assistant-complet/applis/tournoi/LISEZMOI.md) | Tournoi entre amis à partir de 8 joueurs, avec cartes à imprimer. |
| [accord](assistant-complet/applis/accord/LISEZMOI.md) | Studio de musique dans le navigateur, à ouvrir directement : modèles, accords, mélodie, export MP3. |
| [installe.sh](assistant-complet/outils/services/installe.sh) | Fait démarrer une appli toute seule avec l'ordinateur. |

</details>

<a id="pole-distance"></a>
<details>
<summary><b>Accès à distance, téléphone, mail et Drive</b> (11) : Joindre l'assistant de partout, être prévenu, faire circuler les fichiers.</summary>

| Outil | À quoi ça sert |
|---|---|
| [c](assistant-complet/outils/acces/c) | Ouvre l'assistant du serveur depuis un autre ordinateur, en une lettre. |
| [config-ssh.exemple](assistant-complet/outils/acces/config-ssh.exemple), [ssh-reseau-local.sh](assistant-complet/outils/acces/ssh-reseau-local.sh) | Connexion à ses machines ; SSH limité au réseau de la maison (sudo). |
| [ts](assistant-complet/outils/acces/ts) | Commande Tailscale, le réseau privé entre tes appareils. |
| [centre-lien.sh](assistant-complet/outils/liens/centre-lien.sh), [centre-code.sh](assistant-complet/outils/liens/centre-code.sh), [vocal-lien.sh](assistant-complet/outils/liens/vocal-lien.sh) | Connecte le téléphone aux applis : lien, ou code à usage unique valable une heure. |
| [lien-public.sh](assistant-complet/scripts/lien-public.sh) | Montre un dossier ou une page à quelqu'un par un lien temporaire. |
| [notifier.sh](assistant-complet/scripts/notifier.sh), [alerte-attente.sh](assistant-complet/scripts/alerte-attente.sh), [alerte-echec.sh](assistant-complet/scripts/alerte-echec.sh) | Prévient sur le téléphone : message, réponse attendue, tâche de nuit en échec. |
| [pieces-jointes.sh](assistant-complet/scripts/pieces-jointes.sh) | Retrouve les fichiers envoyés dans la conversation. |
| [mail-jarvis.py](assistant-complet/scripts/mail-jarvis.py) | Envoie un mail depuis la boîte de l'assistant, essai obligatoire avant. |
| [mail-transfert.py](assistant-complet/scripts/mail-transfert.py) | Te transfère les mails écrits par de vraies personnes à l'assistant. |
| [drive-depot.sh](assistant-complet/scripts/drive-depot.sh), [drive-ranger.py](assistant-complet/scripts/drive-ranger.py), [drive-perimes.py](assistant-complet/scripts/drive-perimes.py) | Google Drive : prépare un envoi, range les anciennes versions, trouve les copies périmées. |
| [lire-x.sh](assistant-complet/scripts/lire-x.sh) | Lit un post X public depuis son lien. |

</details>

<a id="pole-machines"></a>
<details>
<summary><b>Machines, réseau, sauvegardes</b> (12) : Réveiller le PC, garder le serveur en forme, ne rien perdre.</summary>

| Outil | À quoi ça sert |
|---|---|
| [reveille-pc.py](assistant-complet/outils/pc/reveille-pc.py) | Réveille un PC éteint et attend qu'il réponde (câble Ethernet obligatoire). |
| [controle-machines.sh](assistant-complet/scripts/controle-machines.sh) | Dit si le PC et le Mac sont joignables, et peut les réveiller. |
| [deskflow-linux.sh](assistant-complet/outils/ecran-partage/deskflow-linux.sh), [deskflow-mac.sh](assistant-complet/outils/ecran-partage/deskflow-mac.sh) | Un seul clavier et une seule souris pour plusieurs ordinateurs (sudo sous Linux). |
| [eco.sh](assistant-complet/outils/energie/eco.sh), [eco-annule.sh](assistant-complet/outils/energie/eco-annule.sh), [turbo-off.sh](assistant-complet/outils/energie/turbo-off.sh), [turbo-on.sh](assistant-complet/outils/energie/turbo-on.sh), [turbo-essai.sh](assistant-complet/outils/energie/turbo-essai.sh) | Fait moins chauffer et consommer un vieux portable (sudo). |
| [lag.sh](assistant-complet/outils/reseau/lag.sh), [surveille.sh](assistant-complet/outils/reseau/surveille.sh) | Mesure les coupures et les ralentissements d'Internet. |
| [secours-drive.sh](assistant-complet/outils/scripts/secours-drive.sh), [drive-complet.sh](assistant-complet/outils/scripts/drive-complet.sh), [surveille-secours.sh](assistant-complet/scripts/surveille-secours.sh) | Copie chiffrée chaque nuit sur Google Drive, connexion au Drive, alerte si la copie échoue. |
| [range-tmp.sh](assistant-complet/outils/scripts/range-tmp.sh), [playwright-reaper.sh](assistant-complet/outils/scripts/playwright-reaper.sh) | Libère la mémoire : brouillons déplacés, navigateurs oubliés fermés. |
| [detache.sh](assistant-complet/scripts/detache.sh) | Lance une tâche longue qui continue après la session. |
| [soffice.sh](assistant-complet/outils/scripts/soffice.sh) | LibreOffice sans droits d'administrateur. |
| [transcrire.py](assistant-complet/outils/scripts/transcrire.py) | Transcrit un enregistrement sur ta machine, sans compte. |
| [outil-pilotable](assistant-complet/.claude/skills/outil-pilotable/SKILL.md) | Méthode pour rendre un logiciel utilisable par Claude en ligne de commande. |
| [reglages.exemple.env](assistant-complet/outils/reglages.exemple.env) | Les réglages à remplir : adresses, noms de machines. |

</details>

<a id="pole-jeux"></a>
<details>
<summary><b>Serveurs de jeu</b> (3) : Pour jouer entre amis sur l'ordinateur qui reste allumé.</summary>

| Outil | À quoi ça sert |
|---|---|
| [installe.sh](assistant-complet/outils/minecraft/installe.sh), [reseau-local.sh](assistant-complet/outils/minecraft/reseau-local.sh), [sauvegarde.sh](assistant-complet/outils/minecraft/sauvegarde.sh) | Serveur Minecraft, ouverture au réseau de la maison (sudo), sauvegardes. |
| [genere_arene.py](assistant-complet/outils/minecraft/arene/genere_arene.py), [decor_arene.py](assistant-complet/outils/minecraft/arene/decor_arene.py) | Construit une arène de duel et son décor. |
| [installe.sh](assistant-complet/outils/cs2/installe.sh) | Serveur Counter-Strike 2 (plusieurs dizaines de Go). |

</details>

<a id="pole-autres"></a>
<details>
<summary><b>Skills d'autres auteurs</b> (10) : Je m'en sers aussi, ils ne sont pas copiés ici : à installer depuis leur source.</summary>

| Outil | À quoi ça sert |
|---|---|
| [anthropics/skills](https://github.com/anthropics/skills) | Fichiers PDF, PowerPoint et Excel, affiches, thèmes, communication interne, design de pages web. |
| [anthropics/knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins) | Contenus et campagnes marketing, mails en séquence, concurrence, analyse de données, accessibilité, textes d'interface. |
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills), [vyralcontent/content-skills](https://github.com/vyralcontent/content-skills) | Pages qui vendent, salons, réseaux sociaux, force de vente, accroches de vidéos. |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable), [jakubkrehel/skills](https://github.com/jakubkrehel/skills), [hornyshepard/antialgorithm](https://github.com/hornyshepard/antialgorithm), [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design) | Finition d'interface, idées moins convenues, schémas. |
| [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills), [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Vitesse et qualité technique d'un site. |
| [emilkowalski/skills](https://github.com/emilkowalski/skills), [greensock/gsap-skills](https://github.com/greensock/gsap-skills), [NiazMorshed2007/reanimate](https://github.com/NiazMorshed2007/reanimate) | Animations web. |
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes), [GSFSSS/motionmaxxing](https://github.com/GSFSSS/motionmaxxing), [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar), [bradautomates/claude-video](https://github.com/bradautomates/claude-video) | Films faits en code, et lecture d'une vidéo image par image. |
| [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills) | Matières, textures et contrôle des modèles dans Blender. |
| [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify), [Context7](https://mcp.context7.com/mcp) | Carte des liens d'un dépôt de code ; documentation à jour des bibliothèques. |
| [CREDITS.md](assistant-complet/CREDITS.md) | La liste nom par nom, avec les licences et les auteurs des éléments adaptés dans ce dépôt. |

</details>

<a id="pole-kit"></a>
<details>
<summary><b>Kit de base (en anglais)</b> (9) : La version courte, installée à part avec <code>install.sh</code>.</summary>

Détail : [docs/tools.md](docs/tools.md).

| Outil | À quoi ça sert |
|---|---|
| [project-lead](template/.claude/skills/project-lead/SKILL.md), [interview-me](template/.claude/skills/interview-me/SKILL.md), [call-the-sages](template/.claude/skills/call-the-sages/SKILL.md), [test-my-idea](template/.claude/skills/test-my-idea/SKILL.md), [resume](template/.claude/skills/resume/SKILL.md) | Piloter, cadrer, décider, tester une idée, reprendre. |
| [print-pdf](template/.claude/skills/print-pdf/SKILL.md), [html2pdf.cjs](template/.claude/skills/print-pdf/scripts/html2pdf.cjs), [presentation-method](template/.claude/skills/presentation-method/SKILL.md), [check-render](template/.claude/skills/check-render/SKILL.md) | PDF à imprimer, présentations, contrôle visuel. |
| [image-enhancer](template/.claude/skills/image-enhancer/SKILL.md), [image-prompt-series](template/.claude/skills/image-prompt-series/SKILL.md), [place-logo](template/.claude/skills/place-logo/SKILL.md), [place_logo.py](template/.claude/skills/place-logo/place_logo.py) | Netteté, séries de prompts, pose de logo. |
| [reader](template/.claude/agents/reader.md), [writer](template/.claude/agents/writer.md), [checker](template/.claude/agents/checker.md) | Trois agents : lire, rédiger, contrôler. |
| [settings.json](template/.claude/settings.json), [CLAUDE.md](template/CLAUDE.md) | Branchements et règles du kit. |
| [startup.sh](template/scripts/startup.sh), [autosave.sh](template/scripts/autosave.sh), [pre-compact.sh](template/scripts/pre-compact.sh), [post-compact.sh](template/scripts/post-compact.sh), [resume.sh](template/scripts/resume.sh), [session-trace.sh](template/scripts/session-trace.sh), [ssh-hosts.sh](template/scripts/ssh-hosts.sh), [kit.sh](template/scripts/kit.sh) | Mémoire : chargement, enregistrement, reprise, réglages. |
| [filter.sh](template/scripts/filter.sh), [filter-allow.txt](template/scripts/filter-allow.txt), [filter-custom.txt](template/scripts/filter-custom.txt), [guard-secret.sh](template/scripts/guard-secret.sh), [guard-injection.sh](template/scripts/guard-injection.sh), [guard-reply.sh](template/scripts/guard-reply.sh), [guard-cost.sh](template/scripts/guard-cost.sh), [guard-artifact.sh](template/scripts/guard-artifact.sh), [guard-pptx.sh](template/scripts/guard-pptx.sh), [pptx-check.py](template/scripts/pptx-check.py) | Filtre à secrets et garde-fous. |
| [nightly-audit.sh](template/scripts/nightly-audit.sh), [audit-prompt.md](template/scripts/audit-prompt.md), [self-tooling.sh](template/scripts/self-tooling.sh), [self-tooling-prompt.md](template/scripts/self-tooling-prompt.md), [radar.sh](template/scripts/radar.sh), [radar-prompt.md](template/scripts/radar-prompt.md), [radar-install.sh](template/scripts/radar-install.sh), [radar-install-prompt.md](template/scripts/radar-install-prompt.md) | Relecture de nuit, outillage, radar du matin. |
| [notify.sh](template/scripts/notify.sh), [public-link.sh](template/scripts/public-link.sh), [detach.sh](template/scripts/detach.sh), [booklet.py](template/scripts/booklet.py) | Alertes, lien temporaire, tâche longue, livret. |

</details>

## Mon histoire

Il y a quelque temps, j'ai commencé à utiliser Claude Code comme assistant au quotidien, pour le boulot (gammes de produits, catalogues, réseaux sociaux, mails clients) et pour le perso. Et un truc me rendait fou : à chaque nouvelle session, il oubliait tout. Mon ton, mes règles, mes projets, les erreurs déjà corrigées la veille. Je passais mes journées à me répéter.

Alors je me suis fait un outil pour moi. Enfin, pour être honnête, c'est Claude qui a écrit le code. Moi j'expliquais ce que je voulais, je testais tout, et je râlais beaucoup quand ça ne marchait pas. On l'a construit petit à petit, une inquiétude après l'autre. Même les conversations trop longues : les reprendre après une pause coûte cher, alors je suis prévenu, avec la suggestion de repartir sur une conversation neuve.

Et la partie que je préfère :

- **À 5 h**, pendant que je dors, il relit les conversations de la veille. Un peu comme un entraîneur qui revoit le match : où je me suis agacé, ce que j'ai dû expliquer deux fois, ce qu'il m'a demandé pour rien. Il corrige ses notes, et s'il lui manquait un petit outil, il le construit, le vérifie, et annule tout si quelque chose casse.
- **À 6 h**, il cherche 5 skills, plugins ou astuces qui m'auraient aidé pour ce que j'ai *vraiment* fait la veille. Sources vérifiées uniquement. Si un me plaît, une commande l'installe.
- **Quand j'ouvre Claude le matin**, tout ça est déjà chargé. Je me mets au travail, c'est tout.

Ça tourne sur un vieux portable à la maison, allumé en permanence. La partie de nuit est facultative : le reste marche sans elle.

Ce dépôt, c'est la version nettoyée de ce montage. Rien de perso ni de pro dedans, juste la mécanique.

## On en parle ?

Tous les retours sont bienvenus, bons ou mauvais. Ouvre une « issue » si quelque chose ne marche pas, si tu l'as essayé sur Mac, ou si tu as une idée pour la relecture de nuit.

Si ça t'évite de te répéter, une étoile aide d'autres personnes à le trouver. Merci de m'avoir lu.

— Luc

## Licence

MIT
