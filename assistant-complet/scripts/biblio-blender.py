"""Bibliothèque Blender commune à un type de produit (exemple : des montres) : matières, monde, studio, caméra, bracelet.

Construire (depuis la scène la plus aboutie, enregistrée en .blend avec le mode `save`) :
  blender -b --factory-startup scene.blend -P biblio-blender.py -- construire biblio.blend
Lister le contenu :
  blender -b --factory-startup -P biblio-blender.py -- lister biblio.blend
Dans le script d’une scène :
  import importlib.util
  s = importlib.util.spec_from_file_location('biblio', '<chemin>/biblio-blender.py')
  biblio = importlib.util.module_from_spec(s); s.loader.exec_module(biblio)
  biblio.charger('biblio.blend', collections=['BIB Studio', 'BIB Camera'], matieres=[...])

La bibliothèque est un gros fichier : la garder hors du dépôt, avec les fichiers 3D.
ÉTAT au 2026-12-03 : écrit sans essai dans Blender.
"""
import re
import sys

import bpy

# Noms relevés dans scene_a8.py ; à ajuster pour une autre scène source.
MOTIF_BRACELET = re.compile(r'^(Bracelet|Goupilles|Trajet bracelet|Barrette)')
MOTIF_DECOR = re.compile(r'^(Sol|Fond|Cyclo|Carton|Réflecteur)\b')
MOTIF_CAMERA = re.compile(r'^(Caméra|Orbite|Mise au point)')


def construire(sortie):
    scene = bpy.context.scene
    groupes = {
        'BIB Studio': lambda o: o.type == 'LIGHT' or MOTIF_DECOR.match(o.name),
        'BIB Camera': lambda o: o.type == 'CAMERA' or MOTIF_CAMERA.match(o.name),
        'BIB Bracelet': lambda o: MOTIF_BRACELET.match(o.name),
    }
    for nom, garde in groupes.items():
        objets = [o for o in scene.objects if garde(o)]
        if not objets:
            print(f'ATTENTION : {nom} vide, rien de marqué')
            continue
        col = bpy.data.collections.new(nom)
        scene.collection.children.link(col)
        for o in objets:
            col.objects.link(o)
        col.asset_mark()
        print(f'{nom} : {", ".join(o.name for o in objets)}')
    for mat in bpy.data.materials:
        if mat.users:
            mat.asset_mark()
    if scene.world:
        scene.world.asset_mark()
    bpy.ops.file.pack_all()  # textures embarquées : la bibliothèque reste utilisable seule
    bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath(sortie), copy=True)
    print('Bibliothèque écrite :', sortie)


def lister(chemin):
    with bpy.data.libraries.load(chemin, link=False, assets_only=True) as (src, _):
        contenu = {t: list(getattr(src, t)) for t in ('collections', 'materials', 'worlds')}
    for genre, noms in contenu.items():
        print(f'{genre} ({len(noms)}) : {", ".join(noms) or "aucun"}')
    return contenu


def charger(chemin, collections=(), matieres=(), monde=None):
    """Ajoute (copie) les éléments demandés à la scène courante ; erreur si l'un manque."""
    voulu = {'collections': list(collections), 'materials': list(matieres),
             'worlds': [monde] if monde else []}
    with bpy.data.libraries.load(chemin, link=False, assets_only=True) as (src, dst):
        for genre, noms in voulu.items():
            absents = [n for n in noms if n not in getattr(src, genre)]
            if absents:
                raise KeyError(f'Absent de la bibliothèque ({genre}) : {", ".join(absents)}')
            setattr(dst, genre, list(noms))
    scene = bpy.context.scene
    for col in dst.collections:
        scene.collection.children.link(col)
    # un parent (empty d'échelle en mm, rig) arrive comme dépendance, hors de la scène
    for col in dst.collections:
        for o in col.all_objects:
            p = o.parent
            while p and p.name not in scene.objects:
                scene.collection.objects.link(p)
                p = p.parent
            if o.type == 'CAMERA':
                scene.camera = o
    if monde:
        scene.world = dst.worlds[0]
    return {'collections': dst.collections, 'materials': dst.materials}


if __name__ == '__main__' and '--' in sys.argv:
    args = sys.argv[sys.argv.index('--') + 1:]
    actions = {'construire': construire, 'lister': lister}
    if len(args) != 2 or args[0] not in actions:
        sys.exit('Usage : -- construire|lister <biblio.blend>')
    actions[args[0]](args[1])
