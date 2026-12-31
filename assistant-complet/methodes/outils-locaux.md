# Outils locaux, sans compte

Tout tourne sur tes machines, sauf mention contraire. Les scripts s'attendent à trouver les outils à ces endroits.

| Besoin | Outil | Installation |
|---|---|---|
| Transcrire un audio | faster-whisper, `outils/scripts/transcrire.py` | `python3 -m venv outils/whisper-venv && outils/whisper-venv/bin/pip install faster-whisper` |
| Détourer un produit | rembg, `scripts/detourer.py` | `pip install --target outils/rembg-lib "rembg[cpu]"` |
| Lire un catalogue PDF | pdfplumber, skill `lecture-catalogue` | `pip install --target outils/pylibs-catalogue pdfplumber openpyxl` |
| Contrôler les liens et QR codes | `scripts/controle-liens.py` | `uv` (docs.astral.sh/uv), le reste se télécharge seul |
| Convertir un document, recalculer un tableur | LibreOffice, `outils/scripts/soffice.sh` | AppImage extraite dans `outils/libreoffice/` ; le script appelle `opt/libreoffice26.8/program/soffice` dans ce dossier : adapter la version, ou mettre `soffice` si LibreOffice vient de ton système |
| Capturer et contrôler une page | Playwright, `scripts/capture.sh` | dans `.claude/skills/print-marketing/`, où les scripts le cherchent : `npm install playwright` puis `npx playwright install chromium` |
| Voix de synthèse | edge-tts (le texte part chez Microsoft) | `pip install --user --break-system-packages edge-tts` |
| Monter une vidéo | FFmpeg | paquet du système, ou version BtbN sans droits administrateur |
| Vidéo écrite en HTML | HyperFrames | `npx hyperframes` |
| 3D | Blender, skill `rendu-3d` | blender.org |
| Agrandir une image | Real-ESRGAN ou Swin2SR, sur carte graphique | dépôts d'origine |

- `python3 -m venv` échoue faute d'ensurepip : `uv venv` le remplace.
- Photos d'iPhone (HEIC) : `uv run --no-project --with pillow --with pillow-heif python script.py`.
- AppImage qui réclame FUSE : `./fichier.AppImage --appimage-extract`.

## Répartir le travail

Le serveur pilote, la machine qui a la carte graphique calcule. Le PC et le Mac servent aux rendus 3D, aux voix et à l'agrandissement : [acces-a-distance](acces-a-distance.md), [reveil-du-pc](reveil-du-pc.md). `scripts/detache.sh` lance un calcul long qui survit à la fin de la conversation.

## Images et films

- Le vrai logo se pose après coup, depuis son fichier (skill `pose-logo`). Une IA le redessine toujours un peu faux.
- Agrandir n'invente pas une information absente : vérifier les textes et les cadrans.
- Film : caler les coupes sur la musique (skill `calage-musique`), puis regarder des images extraites du film rendu.
- 3D : partir de photos cotées, comparer au même cadrage, rendre une image avant le film entier.

## Jeux

- `outils/minecraft/installe.sh` : serveur Paper sans droits administrateur. Il accepte pour toi le contrat de Mojang (`eula=true`) : lis-le avant. `pause-when-empty-seconds=60` évite de chauffer quand personne ne joue. L'arène de `outils/minecraft/arene/` va avec le tournoi.
- `outils/cs2/installe.sh` : serveur Counter-Strike 2.
- `outils/ecran-partage/` : un clavier et une souris pour le PC sous Linux et le Mac, avec Deskflow : `sudo sh deskflow-linux.sh` sur le PC, `deskflow-mac.sh` sur le Mac.
