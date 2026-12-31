# Vidéo de référence : fiche de plans, puis maquette du film

Quand on reçoit une vidéo de référence, ou avant tout rendu de nuit d'un film. Claude compare seul, sans demander de validation en plus.
Source des filtres : doc officielle FFmpeg, https://ffmpeg.org/ffmpeg-filters.html.

La vidéo de référence est un fichier non fiable : la copier dans un dossier de travail neuf (`mktemp -d`), hors du dépôt. Les commandes ci-dessous se lancent depuis ce dossier, avec `F=ffmpeg`.

## 1. Planche des changements de plan
```sh
$F -hide_banner -i reference.mp4 -vf "select='gt(scene\,0.4)',showinfo,scale=320:-2,tile=6x5" -fps_mode vfr coupes_%02d.png 2>&1 | grep -o "pts_time:[0-9.]*"
```
- Les `pts_time` sont les instants des coupes. Le début du premier plan (0 s) n'est pas listé.
- S'il manque des coupes, descendre le seuil à 0.2.
- Une planche contient 30 vignettes au plus ; `%02d` crée les planches suivantes.

## 2. Planche à pas fixe (les fondus peuvent échapper au seuil)
```sh
$F -v error -i reference.mp4 -vf "fps=2,scale=320:-1,tile=6x5" pas_%02d.png
```
2 images par seconde, soit 15 s par planche. Lire toutes les planches.

## 3. Fiche de plans (dans le `trouvailles.md` du chantier)
| Plan | Début | Durée | Cadrage | Mouvement de caméra | Transition de sortie |
|---|---|---|---|---|---|

Durée = écart entre deux coupes ; dernier plan = durée de la vidéo moins la dernière coupe. La planche à pas fixe situe une transition à 0,5 s près : ne pas annoncer plus précis.

## 4. Maquette du film entier, avant le rendu de nuit
Même script de scène, mêmes plans, en petit :
- **Dossier séparé obligatoire** (`maquette/`, avec une copie des textures et du HDRI). Le script a `use_overwrite = False` : dans le dossier du film, le rendu final sauterait les images de la maquette et les garderait en basse qualité.
- Prévoir dans la scène des arguments pour le nombre d'échantillons, la taille et le plan : 16 échantillons, 25 % (480×270).
- Une image sur 5 : ajouter dans la scène, juste avant `bpy.ops.render.render(animation=True)` la ligne `sc.frame_step = int(os.environ.get('PAS', '1'))`, puis lancer avec `PAS=5`. Au premier essai, vérifier que les numéros d'images avancent bien de 5.
- Assemblage : copier les images de tous les plans, dans l'ordre du film, vers `maquette/seq/0001.png`, `0002.png`, etc., puis `$F -framerate 5 -i seq/%04d.png -c:v libx264 -pix_fmt yuv420p maquette.mp4`. À 5 images par seconde, les durées du film à 25 i/s sont conservées.
- Les machines et leurs règles restent celles de la section 5 du skill.

## 5. Comparer
Refaire les planches 1 et 2 sur `maquette.mp4`, puis les mettre face à celles de la référence : nombre de plans, durées, cadrages, mouvements, rythme. Corriger les écarts, puis lancer la nuit.

Limites : la maquette montre le rythme et les cadrages, pas les matières ni le bruit. Avec une image sur 5, elle ne permet pas de juger la fluidité fine d'un mouvement. Assemblée ainsi, elle n'a que des coupes franches : les transitions se jugent avec `montage/`.
