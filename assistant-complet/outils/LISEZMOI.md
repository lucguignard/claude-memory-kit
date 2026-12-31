# Outils

Des scripts indépendants : prends seulement ceux qui te servent. La plupart lisent les réglages communs de `outils/reglages.env` :

```bash
cp outils/reglages.exemple.env outils/reglages.env   # puis remplir ; ce fichier est ignoré par git
```

Ceux marqués **sudo** modifient le système : lis-les avant de les lancer.

## Rendre une appli permanente
`outils/services/installe.sh <appli>` crée un service `assistant-<appli>`, sans sudo, relancé après un arrêt ou un redémarrage. `--retire <appli>` l'enlève. Autres mots acceptés : `acces`, `chrome-oublies`, `tailscale`.

## Accès à distance (`acces/`) : voir [methodes/acces-a-distance.md](../methodes/acces-a-distance.md)
| Fichier | Rôle |
|---|---|
| `c` | Ouvre Claude dans le dossier de l'assistant depuis un autre ordinateur |
| `config-ssh.exemple` | Raccourcis SSH à recopier dans `~/.ssh/config` |
| `ssh-reseau-local.sh` | **sudo** : autorise SSH depuis la maison seulement |
| `ts` | Commande Tailscale, avec ou sans droits administrateur |

## Liens personnels (`liens/`)
`centre-lien.sh` et `vocal-lien.sh` affichent le lien d'une appli. Il contient la clé : ne le partage pas. `centre-code.sh` crée un code à usage unique, valable une heure.

## PC et machine
| Fichier | Rôle |
|---|---|
| `pc/reveille-pc.py` | Allume un PC Windows à distance et attend qu'il réponde ([préparation](../methodes/reveil-du-pc.md)) |
| `energie/eco.sh`, `eco-annule.sh` | **sudo** : coupe ou remet le bureau, l'impression et le Bluetooth d'un serveur |
| `energie/turbo-off.sh`, `turbo-on.sh`, `turbo-essai.sh` | **sudo** : turbo du processeur Intel (TLP pour les deux premiers) |
| `ecran-partage/deskflow-*.sh` | Un clavier et une souris pour plusieurs ordinateurs (Linux : **sudo**) |

## Une équipe d'agents (`equipe/`)
Plusieurs Claude travaillent à la suite, chacun à son poste, et te rendent un seul bilan. Modèle à remplir : [equipe/LISEZMOI.md](equipe/LISEZMOI.md).

## Réseau (`reseau/`)
`lag.sh` note chaque seconde la réponse de la box et d'Internet, pour savoir d'où vient un ralentissement. `surveille.sh` tourne deux jours et ne note que les incidents.

## Sauvegardes et ménage (`scripts/`)
| Fichier | Rôle |
|---|---|
| `secours-drive.sh` | Copie chiffrée chaque nuit ([mise en place](../methodes/sauvegardes.md)) |
| `drive-complet.sh` | Relie rclone à ton Google Drive |
| `range-tmp.sh` | Déplace les brouillons des sessions inactives de `/tmp` vers le disque |
| `playwright-reaper.sh` | Ferme les navigateurs de test oubliés |
| `soffice.sh` | LibreOffice sans sudo, pour convertir en PDF |
| `transcrire.py` | Audio ou vidéo en texte daté mot à mot, en local (faster-whisper) |

`crontab.exemple` donne les horaires de toutes les tâches de nuit.

## Jeux
- `minecraft/installe.sh` : serveur Java (Paper) sans sudo. Le lancer vaut acceptation du [CLUF Minecraft](https://aka.ms/MinecraftEULA). `sauvegarde.sh` garde 7 archives.
- `minecraft/reseau-local.sh` : **sudo**, ouvre les ports des jeux au réseau local.
- `minecraft/arene/genere_arene.py` : écrit une arène de duel 1 contre 1 (datapack).
- `cs2/installe.sh` : serveur Counter-Strike 2, plusieurs dizaines de Go.
