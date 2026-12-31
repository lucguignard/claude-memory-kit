<p align="center"><img src="assets/notebook.svg" alt="claude-memory-kit — the assistant I built for myself, because I was tired of repeating myself" width="100%"></p>

<p align="center"><b>Does Claude start from scratch every session? This kit gives it a memory, in files you can read and correct.</b></p>

<p align="center">I'm Luc. I'm not a developer, I work in marketing.<br>I built this assistant for myself with Claude Code, and I share all of it: the memory, the guards and the tools.</p>

<p align="center"><a href="#start"><b>Where to start</b></a> · <a href="#claude"><b>Give this link to your Claude</b></a> · <a href="#tools"><b>All the tools</b></a></p>

<p align="center"><i>MIT license · bash, git, jq · <a href="README.fr.md">version française</a></i></p>

---

## What it changes

**Before**: you explain your tone, your rules and your projects again in every new session.

**After**: you say it once.

> "Stop asking me 'do you want me to…'. If it's safe, just do it."

Claude writes it down right away in a small notes file, with the date, and tells you in one line. Next session, the rule is loaded before you even type. If the same thing has to be corrected twice, it becomes a permanent rule.

Marketing, operations, consulting, research, freelancing… if you spend your day explaining things to Claude, this is for you.

What you get, concretely:

- **A memory** — Simple notes: an index, your preferences, your profile, your projects, a daily journal. Loaded at every start, saved after every reply.
- **Rules that stick** — Every correction becomes a dated rule. Twice the same mistake = permanent rule.
- **A nightly review** — Catches what you didn't flag, fixes the notes, builds what was missing.
- **A morning radar** — 5 tools matched to your real day, one command to install.
- **Tools** — A project lead that takes over any creation, and what it needs to write, print, film, count and check. [All sorted further down](#tools).
- **Guardrails** — Secret filter, protection against instructions hidden in web pages, cost warning.

<a id="start"></a>

## Where to start

| You want… | Take | You need |
|---|---|---|
| **To stop repeating yourself** (where I'd start) | [The base kit](#install): a memory and simple guards, in English | Linux or a Mac |
| **Just one tool** | [A piece of the catalogue](#tools), copied into your project | Depends on the tool |
| **Everything I use** | [The complete assistant](#complete), in French: the memory, the tools, the apps, the night jobs | A Linux computer that stays on |

The base kit and the complete assistant are two separate installs: pick one or the other. Nothing has been tried on Windows.

## Try it

<a id="claude"></a>

### The easiest way: give this link to your Claude

You don't have to read it all. Paste this into Claude Code:

```text
Read https://github.com/lucguignard/claude-memory-kit and its CLAUDE.md file.
Ask me what I want to do, then suggest the tools that would help.
Don't install anything without my OK.
```

<a id="install"></a>

### Install the base kit

```bash
git clone https://github.com/lucguignard/claude-memory-kit.git
cd claude-memory-kit && ./install.sh ~/assistant
cd ~/assistant && claude
```

(The installer never overwrites an existing file.) Then introduce yourself to Claude, like you would to a new assistant: what you do, how you like answers, what annoys you. It fills in the notes for you.

The first time, Claude Code asks you to trust the folder's hooks: read `.claude/settings.json` (it only calls the scripts in `scripts/`), then accept.

You need Claude Code, bash, git and jq (`brew install jq` on a Mac).

<a id="complete"></a>

### Install the complete assistant (in French)

The [`assistant-complet/`](assistant-complet/LISEZMOI.md) folder is a cleaned copy of everything I run: the rules, 24 skills, the guards, 9 apps (control center, voice, groceries and menus, tournament, music studio…), waking the PC remotely, backups, and notes on how we built it.

```bash
git clone https://github.com/lucguignard/claude-memory-kit.git
bash claude-memory-kit/assistant-complet/installe.sh
```

## Can you trust it?

**What protects you**

- *What if I paste an API key by mistake?* → a filter blocks the save if a password, a key, an IBAN or a card number slips in, and I get a warning the moment I paste one.
- *What if a web page tells Claude to send my files somewhere?* → once it has read something from outside, it has to ask me before sending, publishing or deleting anything.
- *What if the night jobs break my setup while I sleep?* → they run with a strict list of allowed tools, can't touch their own rules, and anything touching Claude's settings waits for my OK.
- *And where do my notes go?* → they stay in a local folder, in plain Markdown, tracked by git: you can open any note, change it, or go back in time. No database, no account. Only what Claude Code already sends leaves your machine, plus optional phone alerts (through [ntfy](https://ntfy.sh)) with generic text, never the conversation.

**The limits, honestly**

- I use it every day on Linux. The base kit was tested once on a Mac (install and hooks), not the night jobs. The complete assistant has only been tried on Linux.
- The night jobs need a computer that is on (and awake) at night, and they use your Claude subscription like a normal session. They run on Sonnet by default to keep it reasonable, and you can skip them completely.
- The guards stop common mistakes, not everything. The secret filter is a safety net, not a guarantee: keep your real passwords in a password manager.
- It's my first open source project. Be kind, but be honest.

The full safety model is [further down](#under-the-hood).

<a id="tools"></a>

## The tools

**Five to start with** (in English, from the base kit)

| Tool | What it does |
|---|---|
| [project-lead](template/.claude/skills/project-lead/SKILL.md) | Takes over any creation, from the order to the delivery. |
| [interview-me](template/.claude/skills/interview-me/SKILL.md) | Frames a vague request, one question at a time. |
| [test-my-idea](template/.claude/skills/test-my-idea/SKILL.md) | 10 to 12 fictional customers react to your idea, with a real-world test to run within 48 h. |
| [check-render](template/.claude/skills/check-render/SKILL.md) | Looks at a PDF or a web page screen by screen and lists the flaws. |
| [guard-injection.sh](template/scripts/guard-injection.sh) | After reading outside content, asks for your OK before sending or deleting. |

**The whole catalogue, by use**

From the most common to the most specialised. Open a theme to see its tools; each name links to the file. The last two themes stand apart; the rest comes from the complete assistant, which is written in French (your Claude can translate it).

<a id="area-memoire"></a>
<details>
<summary><b>Memory and tracking</b> (9): What makes the assistant remember from one session to the next.</summary>

| Tool | What it does |
|---|---|
| [CLAUDE.md](assistant-complet/CLAUDE.md) | All the rules the assistant follows. |
| [Pro/](assistant-complet/Pro), [Perso/](assistant-complet/Perso) | The memory notes, empty: preferences, profile, projects, journal, long workstreams. |
| [demarrage.sh](assistant-complet/scripts/demarrage.sh) | Loads the date, the index and the preferences when a session starts. |
| [sauvegarde.sh](assistant-complet/scripts/sauvegarde.sh) | Saves the notes to git after every reply, on your machine only. |
| [avant-compactage.sh](assistant-complet/scripts/avant-compactage.sh), [apres-compactage.sh](assistant-complet/scripts/apres-compactage.sh) | When the conversation gets summarized: says what to keep, then points back to the current workstream. |
| [tableau-chantiers.py](assistant-complet/scripts/tableau-chantiers.py), [maj-tableau.sh](assistant-complet/scripts/maj-tableau.sh) | Board of long projects in plain text, rebuilt whenever a plan changes. |
| [alias-ssh.sh](assistant-complet/scripts/alias-ssh.sh) | Reminds the session of your machines' names. |
| [trace-session.sh](assistant-complet/scripts/trace-session.sh) | Logs each session end, for the nightly audit. |
| [sessions-cheres.py](assistant-complet/scripts/sessions-cheres.py) | Spots abnormally heavy conversations. |

</details>

<a id="area-piloter"></a>
<details>
<summary><b>Run and decide</b> (5): Start a job, frame a vague idea, make a call, pick up where you left off.</summary>

| Tool | What it does |
|---|---|
| [chef-de-projet](assistant-complet/.claude/skills/chef-de-projet/SKILL.md) | Takes over any creation from request to delivery: frames it, splits it, picks the right skills, checks, delivers. |
| [interview-me](assistant-complet/.claude/skills/interview-me/SKILL.md) | Frames a vague request, one question at a time. |
| [appelle-les-sages](assistant-complet/.claude/skills/appelle-les-sages/SKILL.md) | Several personas (strategist, finance, customer, devil's advocate…) think separately, then a chair decides. |
| [teste-mon-idee](assistant-complet/.claude/skills/teste-mon-idee/SKILL.md) | 10 to 12 fictional customers react to your idea: scored verdict, weakest assumption, a real test to run within 48 hours. |
| [reprise](assistant-complet/.claude/skills/reprise/SKILL.md), [reprise.sh](assistant-complet/scripts/reprise.sh) | Resumes ongoing work without re-reading the whole conversation. |

</details>

<a id="area-textes"></a>
<details>
<summary><b>Writing and brand</b> (3): Write well, in the right voice, and see where you stand.</summary>

| Tool | What it does |
|---|---|
| [texte-naturel](assistant-complet/.claude/skills/texte-naturel/SKILL.md) | Final pass on a text to remove the "AI style" (French). |
| [voix-de-marque](assistant-complet/.claude/skills/voix-de-marque/SKILL.md) | Builds a brand's voice profile from its real texts. |
| [benchmark-concurrents](assistant-complet/.claude/skills/benchmark-concurrents/SKILL.md) | Scores competitors on nine criteria, with evidence, and maps their positions. |

</details>

<a id="area-image"></a>
<details>
<summary><b>Print, slides, images</b> (8): From flyer to catalogue, from slides to a finished visual.</summary>

| Tool | What it does |
|---|---|
| [print-marketing](assistant-complet/.claude/skills/print-marketing/SKILL.md), [html2pdf.cjs](assistant-complet/.claude/skills/print-marketing/scripts/html2pdf.cjs) | Catalogues, flyers, posters and in-store displays as PDF, built from a web page. |
| [imposer-livret.py](assistant-complet/scripts/imposer-livret.py) | Turns an A5 PDF into a foldable A4 booklet. |
| [presentation-pro](assistant-complet/.claude/skills/presentation-pro/SKILL.md) | Method for clear, good-looking presentations. |
| [pptx-alleger.py](assistant-complet/scripts/pptx-alleger.py) | Shrinks a PowerPoint with no visible loss, original untouched. |
| [prompts-image-serie](assistant-complet/.claude/skills/prompts-image-serie/SKILL.md) | Writes a series of image prompts that keep one style. |
| [pose-logo](assistant-complet/.claude/skills/pose-logo/SKILL.md), [pose_logo.py](assistant-complet/.claude/skills/pose-logo/pose_logo.py) | Puts the real logo on an AI-made visual, in the right perspective. |
| [detourage](assistant-complet/.claude/skills/detourage/SKILL.md), [detourer.py](assistant-complet/scripts/detourer.py) | Removes a photo's background, on your machine, no account. |
| [image-enhancer](assistant-complet/.claude/skills/image-enhancer/SKILL.md) | Checks and improves an image's sharpness and resolution. |

</details>

<a id="area-chiffres"></a>
<details>
<summary><b>Numbers and documents</b> (6): Check a spreadsheet, compare two files, redo the same report every month.</summary>

| Tool | What it does |
|---|---|
| [audit-xls](assistant-complet/.claude/skills/audit-xls/SKILL.md) | Checks an Excel workbook before you send it, changing nothing. |
| [recalc-xlsx.py](assistant-complet/scripts/recalc-xlsx.py) | Recalculates a workbook and reports cells in error. |
| [reconciliation](assistant-complet/.claude/skills/reconciliation/SKILL.md) | Matches two sources and sorts every gap by cause. |
| [metrics-review](assistant-complet/.claude/skills/metrics-review/SKILL.md) | Turns figures into a table: value, change, target, status. |
| [report-builder](assistant-complet/.claude/skills/report-builder/SKILL.md) | Makes a recurring report replayable with the new export. |
| [lecture-catalogue](assistant-complet/.claude/skills/lecture-catalogue/SKILL.md) | Reads a PDF catalogue and extracts a table of references. |

</details>

<a id="area-controles"></a>
<details>
<summary><b>Checks before delivery</b> (10): See the flaws before the recipient does.</summary>

| Tool | What it does |
|---|---|
| [verifie-rendu](assistant-complet/.claude/skills/verifie-rendu/SKILL.md) | Looks at a PDF or web page screen by screen and lists the flaws. |
| [controle-pdf.sh](assistant-complet/scripts/controle-pdf.sh) | PDF: size, pages, weight, fonts, low-resolution images. |
| [controle-page.cjs](assistant-complet/scripts/controle-page.cjs) | Web page: captures at three widths, probable flaws. |
| [controle-liens.py](assistant-complet/scripts/controle-liens.py) | Tests every link and QR code in a document. |
| [controle-catalogue.py](assistant-complet/scripts/controle-catalogue.py) | Compares a PDF catalogue with the product Excel export. |
| [pptx-controle.py](assistant-complet/scripts/pptx-controle.py) | PowerPoint: overflowing or overlapping text. |
| [cotes-controle.py](assistant-complet/scripts/cotes-controle.py) | Checks the dimensions of a Blender scene. |
| [superpose.py](assistant-complet/scripts/superpose.py) | Overlays a 3D render on its photo to compare shapes. |
| [capture.sh](assistant-complet/scripts/capture.sh), [capture.cjs](assistant-complet/scripts/capture.cjs) | Takes a screenshot of a web page in one command. |
| [pw.sh](assistant-complet/scripts/pw.sh), [chromium.cjs](assistant-complet/scripts/chromium.cjs) | Runs a browser test, finding the installed Chrome by itself. |

</details>

<a id="area-gardes"></a>
<details>
<summary><b>Guards</b> (14): Small scripts that fire on their own to stop a mistake. They do not stop everything.</summary>

| Tool | What it does |
|---|---|
| [settings.json](assistant-complet/.claude/settings.json) | Where every guard is wired. Read it before accepting. |
| [garde-secret.sh](assistant-complet/scripts/garde-secret.sh) | Warns when you paste a password or a key. |
| [filtre.sh](assistant-complet/scripts/filtre.sh), [filtre-autorises.txt](assistant-complet/scripts/filtre-autorises.txt), [pourquoi-bloque.sh](assistant-complet/scripts/pourquoi-bloque.sh) | Blocks saving sensitive data and shows the line at fault. |
| [garde-injection.sh](assistant-complet/scripts/garde-injection.sh) | After reading outside content, asks before sending or deleting. |
| [garde-destructif.sh](assistant-complet/scripts/garde-destructif.sh), [lecture-seule.py](assistant-complet/scripts/lecture-seule.py) | Stops commands that are irreversible or shut a machine down. |
| [garde-artifact.sh](assistant-complet/scripts/garde-artifact.sh) | Prevents publishing an internal file. |
| [garde-session.sh](assistant-complet/scripts/garde-session.sh) | Warns if another session is working on the same project. |
| [garde-conso.sh](assistant-complet/scripts/garde-conso.sh) | Warns when resuming a long conversation will be expensive. |
| [garde-reponse.sh](assistant-complet/scripts/garde-reponse.sh) | Re-reads the end of replies: no needless question. |
| [garde-anglais.sh](assistant-complet/scripts/garde-anglais.sh), [garde-anglais.py](assistant-complet/scripts/garde-anglais.py), [garde-anglais-fin.sh](assistant-complet/scripts/garde-anglais-fin.sh) | Spots an English sentence in a French conversation. |
| [garde-drive.sh](assistant-complet/scripts/garde-drive.sh) | Stops uploading a file too heavy for the Google Drive connector. |
| [garde-pptx.sh](assistant-complet/scripts/garde-pptx.sh) | Checks any PowerPoint as soon as it is created or changed. |
| [garde-capture.sh](assistant-complet/scripts/garde-capture.sh), [garde-playwright.sh](assistant-complet/scripts/garde-playwright.sh), [garde-pkill.sh](assistant-complet/scripts/garde-pkill.sh) | Avoid three technical mistakes that kept coming back. |
| [teste-gardes.py](assistant-complet/scripts/teste-gardes.py) | Replays 84 known cases to check the guards still work. |

</details>

<a id="area-agents"></a>
<details>
<summary><b>Agents</b> (18): Claudes with one mission and limited tools: called on demand, on a schedule, several at once, or behind an app.</summary>

**On demand, during a conversation.** To take just one: copy its file into your project's `.claude/agents/` folder.

| Tool | What it does |
|---|---|
| [lecteur](assistant-complet/.claude/agents/lecteur.md) | Reads long documents and returns only what matters. |
| [redacteur](assistant-complet/.claude/agents/redacteur.md) | Writes one batch of text from a complete brief. |
| [controleur](assistant-complet/.claude/agents/controleur.md) | Redoes the totals from the source files, without seeing the first calculation. |

**On a schedule, without you.** Optional, uses your subscription.

| Tool | What it does |
|---|---|
| [audit.sh](assistant-complet/scripts/audit.sh), [audit-prompt.md](assistant-complet/scripts/audit-prompt.md) | 5 am: re-reads yesterday's conversations and fixes its notes. |
| [outillage.sh](assistant-complet/scripts/outillage.sh), [outillage-prompt.md](assistant-complet/scripts/outillage-prompt.md) | Builds the missing tool, checks it, undoes everything if it breaks. |
| [veille.sh](assistant-complet/scripts/veille.sh), [veille-prompt.md](assistant-complet/scripts/veille-prompt.md) | 6 am: looks for what would have helped you yesterday. |
| [veille-installe.sh](assistant-complet/scripts/veille-installe.sh), [veille-installe-prompt.md](assistant-complet/scripts/veille-installe-prompt.md) | Installs one of the suggestions when you tap the button. |
| [point-du-matin.sh](assistant-complet/scripts/point-du-matin.sh), [point-du-matin-mail.py](assistant-complet/scripts/point-du-matin-mail.py), [point-du-matin-prompt.md](assistant-complet/scripts/point-du-matin-prompt.md) | 7:30 am on workdays: an email with the state of your projects and one idea. |
| [equipe](assistant-complet/outils/equipe/LISEZMOI.md), [equipe.sh](assistant-complet/outils/equipe/equipe.sh) | A team of your own: one agent per role, in turn, each reading the previous one's work, then a single report. Three sample roles to replace (in French). |
| [crontab.exemple](assistant-complet/outils/crontab.exemple) | The schedule of all these jobs, ready to copy. |

**Started by a skill**, several at once or apart from the conversation. These skills are also listed under their own theme.

| Tool | What it does |
|---|---|
| [appelle-les-sages](assistant-complet/.claude/skills/appelle-les-sages/SKILL.md) | One agent per persona (strategist, finance, customer, devil's advocate…), then a chair decides. |
| [teste-mon-idee](assistant-complet/.claude/skills/teste-mon-idee/SKILL.md) | In full mode, three agents play the fictional customers. In quick mode, Claude plays the whole panel alone. |
| [lecture-catalogue](assistant-complet/.claude/skills/lecture-catalogue/SKILL.md) | A separate agent reads the catalogue and returns only the table of references. |
| [verifie-rendu](assistant-complet/.claude/skills/verifie-rendu/SKILL.md) | A separate agent looks at the finished document and lists the flaws. |

**Behind an app.** Details in the apps theme.

| Tool | What it does |
|---|---|
| [aujourdhui](assistant-complet/applis/aujourdhui/LISEZMOI.md) | You dictate a note, an agent works out what you mean, files it in your notes and reports back. |
| [centre](assistant-complet/applis/centre/LISEZMOI.md) | You type a request, an agent works on the server. |
| [vocal](assistant-complet/applis/vocal/LISEZMOI.md) | A Claude that stays open and answers by voice. |

**In English, in the base kit.**

| Tool | What it does |
|---|---|
| [reader](template/.claude/agents/reader.md), [writer](template/.claude/agents/writer.md), [checker](template/.claude/agents/checker.md), [nightly-audit.sh](template/scripts/nightly-audit.sh), [self-tooling.sh](template/scripts/self-tooling.sh), [radar.sh](template/scripts/radar.sh), [radar-install.sh](template/scripts/radar-install.sh) | Read, write, check; nightly review, self-tooling, morning radar. |

</details>

<a id="area-methodes"></a>
<details>
<summary><b>How-to notes</b> (9): What we learned, one note per topic, in French. Nothing to install.</summary>

| Tool | What it does |
|---|---|
| [travailler-avec-claude](assistant-complet/methodes/travailler-avec-claude.md) | The habits that save time. |
| [garde-fous](assistant-complet/methodes/garde-fous.md) | How the guards are built and how to write one. |
| [taches-de-nuit](assistant-complet/methodes/taches-de-nuit.md) | Make the assistant work at night. |
| [acces-a-distance](assistant-complet/methodes/acces-a-distance.md) | Reach your server from your phone. |
| [reveil-du-pc](assistant-complet/methodes/reveil-du-pc.md) | Power on a PC remotely, settings included. |
| [publier-une-page](assistant-complet/methodes/publier-une-page.md) | Put a page online from home. |
| [sauvegardes](assistant-complet/methodes/sauvegardes.md) | Three levels of backup. |
| [serveur-portable](assistant-complet/methodes/serveur-portable.md) | Turn an old laptop into a server. |
| [outils-locaux](assistant-complet/methodes/outils-locaux.md) | Transcription, voice, images, video and 3D without an account. |

</details>

<a id="area-video"></a>
<details>
<summary><b>Video, 3D, music</b> (8): Make a product film, cut it to music, publish it.</summary>

| Tool | What it does |
|---|---|
| [rendu-3d](assistant-complet/.claude/skills/rendu-3d/SKILL.md), [reference-video.md](assistant-complet/.claude/skills/rendu-3d/reference-video.md) | 3D model, image or film of a product in Blender, from photos. |
| [montage.py](assistant-complet/.claude/skills/rendu-3d/montage/montage.py), [plans.exemple.json](assistant-complet/.claude/skills/rendu-3d/montage/plans.exemple.json) | Edits rendered frames into a film, with transitions, titles and callouts. |
| [musique.py](assistant-complet/.claude/skills/rendu-3d/montage/musique.py) | Generates original music timed to the film's cuts. |
| [film.ps1](assistant-complet/.claude/skills/rendu-3d/windows/film.ps1), [lance.ps1](assistant-complet/.claude/skills/rendu-3d/windows/lance.ps1), [suivi.ps1](assistant-complet/.claude/skills/rendu-3d/windows/suivi.ps1) | Runs and follows a render on a Windows PC from the server. |
| [biblio-blender.py](assistant-complet/scripts/biblio-blender.py) | Turns parts of a Blender scene into a reusable library. |
| [scene-plan.py](assistant-complet/scripts/scene-plan.py) | Reads a large Blender script piece by piece. |
| [calage-musique](assistant-complet/.claude/skills/calage-musique/SKILL.md), [calage.py](assistant-complet/.claude/skills/calage-musique/calage.py) | Aligns a film's cuts to the beat, then checks. |
| [diffusion-video-courte](assistant-complet/.claude/skills/diffusion-video-courte/SKILL.md) | Prepares a finished video for Reels, TikTok, Shorts and LinkedIn. |

</details>

<a id="area-applis"></a>
<details>
<summary><b>Phone apps</b> (10): Web pages running at your place. Each folder has its own notes (in French).</summary>

| Tool | What it does |
|---|---|
| [centre](assistant-complet/applis/centre/LISEZMOI.md) | Control center: type a request, an agent works on the server, the result shows up in the page. Keep it private. |
| [vocal](assistant-complet/applis/vocal/LISEZMOI.md) | Talk to the assistant and hear it answer, in the car or the kitchen. |
| [aujourdhui](assistant-complet/applis/aujourdhui/LISEZMOI.md) | Day notebook: write or dictate, it sorts into tasks and appointments. |
| [veille](assistant-complet/applis/veille/LISEZMOI.md) | The morning suggestions, install or skip with one tap. |
| [courses](assistant-complet/applis/courses/LISEZMOI.md), [navigateur/](assistant-complet/applis/courses/navigateur) | Weekly menus, deals, list by aisle; fills an Intermarché (French supermarket) cart, off by default. |
| [immo](assistant-complet/applis/immo/LISEZMOI.md) | Flat listings compared with real sales in the area (France). |
| [cahier](assistant-complet/applis/cahier/LISEZMOI.md) | Public, anonymous questionnaire. |
| [tournoi](assistant-complet/applis/tournoi/LISEZMOI.md) | Tournament with friends, 8 players or more, with cards to print. |
| [accord](assistant-complet/applis/accord/LISEZMOI.md) | Music studio in the browser, just open the file: templates, chords, melody, MP3 export. |
| [installe.sh](assistant-complet/outils/services/installe.sh) | Makes an app start by itself with the computer. |

</details>

<a id="area-distance"></a>
<details>
<summary><b>Remote access, phone, mail and Drive</b> (11): Reach the assistant from anywhere, get notified, move files around.</summary>

| Tool | What it does |
|---|---|
| [c](assistant-complet/outils/acces/c) | Opens the server's assistant from another computer, with one letter. |
| [config-ssh.exemple](assistant-complet/outils/acces/config-ssh.exemple), [ssh-reseau-local.sh](assistant-complet/outils/acces/ssh-reseau-local.sh) | Connect to your machines; SSH limited to the home network (sudo). |
| [ts](assistant-complet/outils/acces/ts) | Command for Tailscale, the private network between your devices. |
| [centre-lien.sh](assistant-complet/outils/liens/centre-lien.sh), [centre-code.sh](assistant-complet/outils/liens/centre-code.sh), [vocal-lien.sh](assistant-complet/outils/liens/vocal-lien.sh) | Connects the phone to the apps: a link, or a one-time code valid for one hour. |
| [lien-public.sh](assistant-complet/scripts/lien-public.sh) | Shows a folder or page to someone through a temporary link. |
| [notifier.sh](assistant-complet/scripts/notifier.sh), [alerte-attente.sh](assistant-complet/scripts/alerte-attente.sh), [alerte-echec.sh](assistant-complet/scripts/alerte-echec.sh) | Phone alerts: a message, an answer needed, a failed night job. |
| [pieces-jointes.sh](assistant-complet/scripts/pieces-jointes.sh) | Finds the files you sent in the conversation. |
| [mail-jarvis.py](assistant-complet/scripts/mail-jarvis.py) | Sends an email from the assistant's mailbox, test required first. |
| [mail-transfert.py](assistant-complet/scripts/mail-transfert.py) | Forwards you the emails real people write to the assistant. |
| [drive-depot.sh](assistant-complet/scripts/drive-depot.sh), [drive-ranger.py](assistant-complet/scripts/drive-ranger.py), [drive-perimes.py](assistant-complet/scripts/drive-perimes.py) | Google Drive: prepares an upload, files old versions, finds outdated copies. |
| [lire-x.sh](assistant-complet/scripts/lire-x.sh) | Reads a public X post from its link. |

</details>

<a id="area-machines"></a>
<details>
<summary><b>Machines, network, backups</b> (12): Wake the PC, keep the server healthy, lose nothing.</summary>

| Tool | What it does |
|---|---|
| [reveille-pc.py](assistant-complet/outils/pc/reveille-pc.py) | Wakes a powered-off PC and waits for it to answer (Ethernet cable required). |
| [controle-machines.sh](assistant-complet/scripts/controle-machines.sh) | Tells whether the PC and the Mac are reachable, and can wake them. |
| [deskflow-linux.sh](assistant-complet/outils/ecran-partage/deskflow-linux.sh), [deskflow-mac.sh](assistant-complet/outils/ecran-partage/deskflow-mac.sh) | One keyboard and mouse for several computers (sudo on Linux). |
| [eco.sh](assistant-complet/outils/energie/eco.sh), [eco-annule.sh](assistant-complet/outils/energie/eco-annule.sh), [turbo-off.sh](assistant-complet/outils/energie/turbo-off.sh), [turbo-on.sh](assistant-complet/outils/energie/turbo-on.sh), [turbo-essai.sh](assistant-complet/outils/energie/turbo-essai.sh) | Makes an old laptop run cooler and use less power (sudo). |
| [lag.sh](assistant-complet/outils/reseau/lag.sh), [surveille.sh](assistant-complet/outils/reseau/surveille.sh) | Measures Internet drops and slowdowns. |
| [secours-drive.sh](assistant-complet/outils/scripts/secours-drive.sh), [drive-complet.sh](assistant-complet/outils/scripts/drive-complet.sh), [surveille-secours.sh](assistant-complet/scripts/surveille-secours.sh) | Encrypted nightly copy to Google Drive, Drive connection, alert if the copy fails. |
| [range-tmp.sh](assistant-complet/outils/scripts/range-tmp.sh), [playwright-reaper.sh](assistant-complet/outils/scripts/playwright-reaper.sh) | Frees memory: drafts moved away, forgotten browsers closed. |
| [detache.sh](assistant-complet/scripts/detache.sh) | Runs a long job that survives the session. |
| [soffice.sh](assistant-complet/outils/scripts/soffice.sh) | LibreOffice without admin rights. |
| [transcrire.py](assistant-complet/outils/scripts/transcrire.py) | Transcribes a recording on your machine, no account. |
| [outil-pilotable](assistant-complet/.claude/skills/outil-pilotable/SKILL.md) | Method for making software usable by Claude from the command line. |
| [reglages.exemple.env](assistant-complet/outils/reglages.exemple.env) | The settings to fill in: addresses, machine names. |

</details>

<a id="area-jeux"></a>
<details>
<summary><b>Game servers</b> (3): To play with friends on the computer that stays on.</summary>

| Tool | What it does |
|---|---|
| [installe.sh](assistant-complet/outils/minecraft/installe.sh), [reseau-local.sh](assistant-complet/outils/minecraft/reseau-local.sh), [sauvegarde.sh](assistant-complet/outils/minecraft/sauvegarde.sh) | Minecraft server, opening to the home network (sudo), backups. |
| [genere_arene.py](assistant-complet/outils/minecraft/arene/genere_arene.py), [decor_arene.py](assistant-complet/outils/minecraft/arene/decor_arene.py) | Builds a duel arena and its scenery. |
| [installe.sh](assistant-complet/outils/cs2/installe.sh) | Counter-Strike 2 server (tens of GB). |

</details>

<a id="area-autres"></a>
<details>
<summary><b>Skills by other authors</b> (10): I use them too, they are not copied here: install them from their source.</summary>

| Tool | What it does |
|---|---|
| [anthropics/skills](https://github.com/anthropics/skills) | PDF, PowerPoint and Excel files, posters, themes, internal communication, web page design. |
| [anthropics/knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins) | Marketing content and campaigns, email sequences, competition, data analysis, accessibility, interface copy. |
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills), [vyralcontent/content-skills](https://github.com/vyralcontent/content-skills) | Pages that sell, trade shows, social media, sales support, video hooks. |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable), [jakubkrehel/skills](https://github.com/jakubkrehel/skills), [hornyshepard/antialgorithm](https://github.com/hornyshepard/antialgorithm), [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design) | Interface polish, less predictable ideas, diagrams. |
| [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills), [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Speed and technical quality of a website. |
| [emilkowalski/skills](https://github.com/emilkowalski/skills), [greensock/gsap-skills](https://github.com/greensock/gsap-skills), [NiazMorshed2007/reanimate](https://github.com/NiazMorshed2007/reanimate) | Web animations. |
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes), [GSFSSS/motionmaxxing](https://github.com/GSFSSS/motionmaxxing), [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar), [bradautomates/claude-video](https://github.com/bradautomates/claude-video) | Films made in code, and frame-by-frame video reading. |
| [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills) | Materials, textures and model checks in Blender. |
| [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify), [Context7](https://mcp.context7.com/mcp) | Map of a code repository; up-to-date library documentation. |
| [CREDITS.md](assistant-complet/CREDITS.md) | The full list by name, with licenses and the authors of what was adapted in this repository. |

</details>

<a id="area-kit"></a>
<details>
<summary><b>Base kit</b> (9): The short version, installed separately with <code>install.sh</code>.</summary>

Details: [docs/tools.md](docs/tools.md).

| Tool | What it does |
|---|---|
| [project-lead](template/.claude/skills/project-lead/SKILL.md), [interview-me](template/.claude/skills/interview-me/SKILL.md), [call-the-sages](template/.claude/skills/call-the-sages/SKILL.md), [test-my-idea](template/.claude/skills/test-my-idea/SKILL.md), [resume](template/.claude/skills/resume/SKILL.md) | Lead, frame, decide, test an idea, resume. |
| [print-pdf](template/.claude/skills/print-pdf/SKILL.md), [html2pdf.cjs](template/.claude/skills/print-pdf/scripts/html2pdf.cjs), [presentation-method](template/.claude/skills/presentation-method/SKILL.md), [check-render](template/.claude/skills/check-render/SKILL.md) | Print PDFs, presentations, visual check. |
| [image-enhancer](template/.claude/skills/image-enhancer/SKILL.md), [image-prompt-series](template/.claude/skills/image-prompt-series/SKILL.md), [place-logo](template/.claude/skills/place-logo/SKILL.md), [place_logo.py](template/.claude/skills/place-logo/place_logo.py) | Sharpness, prompt series, logo placement. |
| [reader](template/.claude/agents/reader.md), [writer](template/.claude/agents/writer.md), [checker](template/.claude/agents/checker.md) | Three agents: read, write, check. |
| [settings.json](template/.claude/settings.json), [CLAUDE.md](template/CLAUDE.md) | Wiring and rules of the kit. |
| [startup.sh](template/scripts/startup.sh), [autosave.sh](template/scripts/autosave.sh), [pre-compact.sh](template/scripts/pre-compact.sh), [post-compact.sh](template/scripts/post-compact.sh), [resume.sh](template/scripts/resume.sh), [session-trace.sh](template/scripts/session-trace.sh), [ssh-hosts.sh](template/scripts/ssh-hosts.sh), [kit.sh](template/scripts/kit.sh) | Memory: loading, saving, resuming, settings. |
| [filter.sh](template/scripts/filter.sh), [filter-allow.txt](template/scripts/filter-allow.txt), [filter-custom.txt](template/scripts/filter-custom.txt), [guard-secret.sh](template/scripts/guard-secret.sh), [guard-injection.sh](template/scripts/guard-injection.sh), [guard-reply.sh](template/scripts/guard-reply.sh), [guard-cost.sh](template/scripts/guard-cost.sh), [guard-artifact.sh](template/scripts/guard-artifact.sh), [guard-pptx.sh](template/scripts/guard-pptx.sh), [pptx-check.py](template/scripts/pptx-check.py) | Secret filter and guards. |
| [nightly-audit.sh](template/scripts/nightly-audit.sh), [audit-prompt.md](template/scripts/audit-prompt.md), [self-tooling.sh](template/scripts/self-tooling.sh), [self-tooling-prompt.md](template/scripts/self-tooling-prompt.md), [radar.sh](template/scripts/radar.sh), [radar-prompt.md](template/scripts/radar-prompt.md), [radar-install.sh](template/scripts/radar-install.sh), [radar-install-prompt.md](template/scripts/radar-install-prompt.md) | Nightly review, self-tooling, morning radar. |
| [notify.sh](template/scripts/notify.sh), [public-link.sh](template/scripts/public-link.sh), [detach.sh](template/scripts/detach.sh), [booklet.py](template/scripts/booklet.py) | Alerts, temporary link, long job, booklet. |

</details>

## My story

A while ago I started using Claude Code as my daily assistant, for work (product ranges, catalogs, social media, customer emails) and for personal stuff. And one thing drove me crazy: every new session, it forgot everything. My tone, my rules, my projects, the mistakes I had already corrected the day before. I was repeating myself all day.

So I built something for myself. Well, to be honest, Claude wrote the code. I explained what I wanted, tested everything, and complained a lot when it didn't work. We built it step by step, one worry at a time. Even long conversations: coming back to one after a break costs a lot, so I get a warning and a suggestion to start fresh.

Then the part I like the most:

- **At 5am**, while I sleep, it re-reads the conversations of the day before. A bit like a coach watching the game replay: where I got annoyed, what I had to explain twice, what it asked me for nothing. It fixes its own notes, and if a small tool was missing, it builds it, checks it, and undoes everything if something breaks.
- **At 6am**, it looks for 5 skills, plugins or tricks that would have helped with what I *actually* did yesterday. Real sources only. If one looks good, one command installs it.
- **When I open Claude in the morning**, all of that is already loaded. I just start working.

It runs on an old laptop at home that stays on all the time. The night part is optional: the rest works without it.

This repo is the cleaned-up version of that setup. Nothing personal or work-related in it, just the mechanics. I'm French, so sorry for my English.

## Under the hood

<details>
<summary><b>What the start of a session looks like</b></summary>

```
Today: 2026-11-23
# Memory index
## Where to find what
| I am looking for… | Note |
| How to answer: tone, length, habits | preferences.md |
| Projects and deadlines              | projects.md    |
…
User preferences (apply from the first reply):
- Answers: short and precise; the result first, the explanation after.
- Never ask "do you want me to…" for a safe, reversible action: do it. (2026-11-20, audit)
Last audit (memory/audit/2026-11-22.md):
Summary: 2 rules · 1 fact · 1 tooling need — stop re-asking for info already in notes
Today's radar (memory/radar/2026-11-23.md):
Summary: 1. PDF table extraction skill · 2. Calendar MCP server · …
```
*(Real output of `scripts/startup.sh`; the preference, audit and radar lines are illustrative.)*

</details>

<details>
<summary><b>Everything in the kit</b></summary>

| Piece | What it does |
|---|---|
| `memory/` | Plain Markdown notes: `INDEX.md` (where to find what), `preferences.md`, `profile.md`, `projects.md`, a daily `journal/`, multi-session `workstreams/`. |
| `CLAUDE.md` | The rules Claude follows: read the index first, write every durable correction to `preferences.md` immediately, "a mistake corrected twice becomes a rule", invent nothing. |
| **startup** hook | Prints today's date, the index and the top of your preferences at each session start (kept under 9,000 characters so it is never truncated). |
| **autosave** hook | Commits `memory/` to local git after every reply. Files over 5 MB are skipped. |
| **filter** | Blocks the commit if the diff contains a password, an API key (Anthropic, OpenAI, GitHub, AWS, Google, Slack…), an IBAN, a card number, or a personal email / phone number. Add your own patterns in `filter-custom.txt`, allowed generic contacts in `filter-allow.txt`. |
| **guard-secret** | Warns when you paste a secret into a prompt (without repeating it). |
| **guard-injection** | Once a session has read outside content (web page, PDF, connector), any action that sends, publishes, pushes or deletes requires your confirmation. |
| **guard-reply** | Nudges Claude once when a reply ends with "do you want me to…?" for a safe action, or hands verification back to you. |
| **guard-cost** | Warns when you resume a very long conversation after the prompt cache has expired. |
| **pre/post-compact** | Tells the compaction summary what to keep, then points back to the active workstream. |
| **notify** | Optional phone alerts through [ntfy](https://ntfy.sh) when Claude waits for you or a night job fails. |
| **nightly audit** (optional) | Re-reads yesterday's conversations, writes missing rules and facts, and lists tooling needs. |
| **self-tooling** (optional) | Builds those tools (hooks, scripts), checks that everything still works, and rolls back otherwise. Changes to `.claude/` are only *staged*, for you to confirm. |
| **radar** (optional) | Every morning, 5 skills, plugins or techniques that would have helped with what you actually did yesterday — verified sources only. `radar-install.sh <date> <n>` installs one. |
| **skills & agents** | `project-lead` (takes over any "make me…" request), `interview-me`, `call-the-sages`, `test-my-idea`, `resume`, `check-render`, `print-pdf`, `presentation-method`, image helpers; agents `reader`, `writer`, `checker`. See [docs/tools.md](docs/tools.md). |
| **more guards** | `guard-artifact` (never publish an internal note), `guard-pptx` (automatic deck check), `ssh-hosts`, `session-trace`, plus `booklet.py`, `pptx-check.py`, `public-link.sh`. |

</details>

<details>
<summary><b>Setting up the night jobs</b></summary>

```bash
claude setup-token     # long-lived token for unattended runs
mkdir -p ~/.config/claude-memory-kit
echo 'export CLAUDE_CODE_OAUTH_TOKEN=…' > ~/.config/claude-memory-kit/token.env
chmod 600 ~/.config/claude-memory-kit/token.env
crontab -e             # paste the lines from cron.example
```

Settings live in `kit.conf`: time zone, ntfy topic, model for the night jobs (Sonnet by default, to keep costs down).

</details>

<details>
<summary><b>How it learns, step by step</b></summary>

1. You correct Claude ("shorter", "never say X").
2. Claude writes a dated bullet in `memory/preferences.md` right away and tells you in one line.
3. The Stop hook commits it; the next session loads it at startup.
4. At night, the audit catches what slipped through: repeated mistakes, useless questions, facts you had to explain twice.

</details>

<details>
<summary><b>Safety model</b></summary>

- Nothing leaves your machine except what Claude Code itself sends, and the optional ntfy alerts (generic text, no conversation content).
- Unattended runs use explicit `--allowedTools` lists, refuse everything else (`--permission-mode dontAsk`), ignore your personal settings (`--setting-sources project`, so they cannot widen the list) and load no MCP servers (`--strict-mcp-config`). `CLAUDE.md`, the autosave and the filter are off-limits to their editing tools. It is a permission list, not a sandbox: the two install jobs keep `cp`, `git clone` and the like.
- Claude Code protects `.claude/` from unattended edits; the kit respects that and stages changes in `staged/<date>/`. The next interactive session shows them and asks you before connecting anything.
- The filter is a safety net, not a guarantee: keep real secrets in a password manager.

</details>

<details>
<summary><b>Folder layout</b></summary>

```
your-folder/
├── CLAUDE.md
├── kit.conf
├── .claude/settings.json     hooks
├── .claude/skills/ agents/    skills and helper agents
├── scripts/                  hooks, night jobs and their prompts
└── memory/
    ├── INDEX.md  preferences.md  profile.md  projects.md
    ├── journal/  workstreams/  audit/  radar/
```

</details>

## Talk to me

Any feedback is welcome, good or bad. Open an issue if something doesn't work, if you tried it on a Mac, or if you have an idea for the nightly review. Changes are listed in [CHANGELOG.md](CHANGELOG.md).

If it saves you from repeating yourself, a star helps other people find it. Thanks for reading.

— Luc

## License

MIT
