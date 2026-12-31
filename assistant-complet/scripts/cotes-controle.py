"""Contrôle des cotes d'un modèle Blender avant le rendu HD.

Usage (Blender, sur le PC ou le Mac ; lecture seule sur la scène) :
  blender -b scene.blend -P cotes-controle.py -- cotes.json [rapport.md]
  blender -b -P scene.py -P cotes-controle.py -- cotes.json [rapport.md]
Code de sortie : 0 tout conforme ; 1 écart, manque ou finition non faite ; 2 fiche illisible.

cotes.json :
{
  "repere": "Produit",           objet dont le repère local est en mm (conseillé : suit l'inclinaison)
  "mm_par_unite": 1000,          utilisé seulement sans "repere" (scène en mètres)
  "cotes": [
    {"nom": "Diamètre boîtier", "valeur_mm": 42, "tolerance_mm": 0.2,
     "objet": "Boîtier", "mesure": "diametre"}
  ],
  "finitions": [
    {"nom": "Maillons centraux brossés", "etat": "fait", "objet": "Maillon*", "matiere": "Brossé"}
  ]
}
"objet" : nom, liste de noms, ou motif avec * (les objets trouvés sont mesurés ensemble) ; null si non modélisé.
"mesure" : x, y, z (encombrement sur l'axe) ou diametre (autour de Z, centré sur l'encombrement).
"etat" d'une finition : fait, non fait, à vérifier. Le script ne juge pas l'aspect : il vérifie
seulement que l'objet existe et porte la matière indiquée.
"""
import fnmatch
import json
import math
import sys

import bpy
from mathutils import Matrix


def objets(motif):
    motifs = motif if isinstance(motif, list) else [motif]
    trouves, manquants = [], []
    for m in motifs:
        if '*' in m:
            lot = [o for o in bpy.context.scene.objects if fnmatch.fnmatchcase(o.name, m)]
        else:
            o = bpy.context.scene.objects.get(m)
            lot = [o] if o else []
        if not lot:
            manquants.append(m)
        trouves += lot
    return trouves, manquants


def sommets(obs, inverse, echelle):
    """Sommets en mm, modificateurs appliqués (courbes et textes compris)."""
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for ob in obs:
        ev = ob.evaluated_get(dg)
        try:
            me = ev.to_mesh()
        except RuntimeError:      # objet vide, lampe, caméra
            continue
        if me is None:
            continue
        m = inverse @ ev.matrix_world
        pts += [(m @ v.co) * echelle for v in me.vertices]
        ev.to_mesh_clear()
    return pts


def mesurer(pts, mesure):
    bas = [min(p[i] for p in pts) for i in range(3)]
    haut = [max(p[i] for p in pts) for i in range(3)]
    if mesure == 'diametre':
        cx, cy = (bas[0] + haut[0]) / 2, (bas[1] + haut[1]) / 2
        return 2 * max(math.hypot(p[0] - cx, p[1] - cy) for p in pts)
    i = 'xyz'.index(mesure)
    return haut[i] - bas[i]


def controler(fiche):
    bpy.context.view_layer.update()
    if fiche.get('repere'):
        rep = bpy.context.scene.objects[fiche['repere']]
        inverse, echelle = rep.matrix_world.inverted(), 1.0
    else:
        inverse = Matrix.Identity(4)
        echelle = float(fiche.get('mm_par_unite', 1000))

    lignes = ['| Cote | Plan (mm) | Modèle (mm) | Écart (mm) | Verdict |', '|---|---|---|---|---|']
    defauts = 0
    for c in fiche['cotes']:
        voulu, tol = float(c['valeur_mm']), float(c['tolerance_mm'])
        obtenu = ecart = '—'
        if not c.get('objet'):
            verdict = 'NON MODÉLISÉ'
        else:
            obs, manquants = objets(c['objet'])
            pts = [] if manquants else sommets(obs, inverse, echelle)
            if not pts:
                verdict = 'NON MODÉLISÉ' + (f" ({', '.join(manquants)} introuvable)" if manquants else ' (aucune géométrie)')
            else:
                v = mesurer(pts, c['mesure'])
                obtenu, ecart = f'{v:.2f}', f'{v - voulu:+.2f}'
                verdict = 'conforme' if abs(v - voulu) <= tol + 1e-6 else 'ÉCART'
        defauts += verdict != 'conforme'
        lignes.append(f"| {c['nom']} | {voulu:g} ± {tol:g} | {obtenu} | {ecart} | {verdict} |")

    lignes += ['', '| Finition | Verdict |', '|---|---|']
    for f in fiche['finitions']:
        verdict = {'fait': 'déclarée faite', 'non fait': 'NON FAITE'}.get(f.get('etat'), 'À VÉRIFIER')
        if f.get('objet'):
            obs, manquants = objets(f['objet'])
            if manquants:
                verdict = f"NON MODÉLISÉ ({', '.join(manquants)} introuvable)"
            elif f.get('matiere'):
                sans = [o.name for o in obs
                        if f['matiere'] not in [s.material.name for s in o.material_slots if s.material]]
                if sans:
                    verdict = f"ÉCART (matière « {f['matiere']} » absente : {', '.join(sans[:3])})"
        defauts += verdict != 'déclarée faite'
        lignes.append(f"| {f['nom']} | {verdict} |")

    if not fiche['cotes']:
        defauts += 1
        lignes += ['', 'Aucune cote dans la fiche : rien n\'a été mesuré.']
    bilan = 'TOUT CONFORME' if not defauts else f'{defauts} point(s) à signaler avant de montrer'
    return '\n'.join(lignes + ['', f'Bilan : {bilan}']) + '\n', defauts


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    try:
        with open(args[0], encoding='utf-8-sig') as fh:
            texte, defauts = controler(json.load(fh))
        if len(args) > 1:
            with open(args[1], 'w', encoding='utf-8') as fh:
                fh.write(texte)
    except Exception as e:  # sans cela, Blender sort avec le code 0
        print(f'FICHE ILLISIBLE : {type(e).__name__} : {e}', file=sys.stderr, flush=True)
        sys.exit(2)
    sys.stdout.buffer.write(texte.encode('utf-8'))
    sys.stdout.flush()
    sys.exit(1 if defauts else 0)


main()
