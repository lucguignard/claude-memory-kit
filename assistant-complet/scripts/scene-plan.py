#!/usr/bin/env python3
"""Lire un gros script de scène Blender par morceaux, sans le relire en entier.

  python3 scripts/scene-plan.py scene.py                    sommaire : sections, lignes, fonctions
  python3 scripts/scene-plan.py scene.py --bloc studio      sections dont le titre contient le mot
  python3 scripts/scene-plan.py scene.py --fonction softbox une fonction seule
  python3 scripts/scene-plan.py a.py --compare b.py         fonctions identiques, différentes, propres à l'un

Lecture seule : le script analysé n'est jamais exécuté (analyse de texte et d'arbre syntaxique).
"""
import argparse
import ast
import re
import sys

TITRE = re.compile(r'^# -{4,}\s*(.*?)\s*-{4,}\s*$')


def lire(chemin):
    with open(chemin, encoding='utf-8') as f:
        source = f.read()
    arbre = ast.parse(source, chemin)
    fonctions = {}
    for n in arbre.body:
        if isinstance(n, (ast.FunctionDef, ast.ClassDef)):
            debut = min([n.lineno] + [d.lineno for d in n.decorator_list])
            fonctions[n.name] = (debut, n.end_lineno, ast.dump(n))
    return source.split('\n'), fonctions


def sections(lignes):
    reperes = [(1, '(en-tête)')]
    for i, ligne in enumerate(lignes, 1):
        m = TITRE.match(ligne)
        if m:
            reperes.append((i, m.group(1)))
    total = len(lignes) - (1 if lignes[-1] == '' else 0)
    fins = [d - 1 for d, _ in reperes[1:]] + [total]
    return [(d, f, t) for (d, t), f in zip(reperes, fins) if f >= d]


def montrer(lignes, debut, fin):
    for i in range(debut, fin + 1):
        print(f'{i:5d}  {lignes[i - 1]}')


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('scene')
    g = p.add_mutually_exclusive_group()
    g.add_argument('--bloc', metavar='MOT')
    g.add_argument('--fonction', metavar='NOM')
    g.add_argument('--compare', metavar='AUTRE')
    a = p.parse_args()
    try:
        lignes, fonctions = lire(a.scene)
        autre = lire(a.compare)[1] if a.compare else None
    except (OSError, SyntaxError, UnicodeDecodeError) as e:
        sys.exit(f'Illisible : {e}')

    if a.bloc:
        trouves = [s for s in sections(lignes) if a.bloc.lower() in s[2].lower()]
        if not trouves:
            sys.exit(f'Aucune section dont le titre contient « {a.bloc} ».')
        for debut, fin, _ in trouves:
            montrer(lignes, debut, fin)
    elif a.fonction:
        if a.fonction not in fonctions:
            sys.exit(f'Pas de fonction « {a.fonction} » au premier niveau (essaie --bloc).')
        montrer(lignes, *fonctions[a.fonction][:2])
    elif autre is not None:
        communes = [n for n in fonctions if n in autre]
        groupes = [
            ('Identiques', [n for n in communes if fonctions[n][2] == autre[n][2]]),
            ('Différentes', [n for n in communes if fonctions[n][2] != autre[n][2]]),
            (f'Seulement dans {a.scene}', [n for n in fonctions if n not in autre]),
            (f'Seulement dans {a.compare}', [n for n in autre if n not in fonctions]),
        ]
        for titre, noms in groupes:
            print(f'{titre} ({len(noms)}) : {", ".join(noms) or "aucune"}')
        print('Seules les fonctions sont comparées, pas le code hors fonction (studio, plans, rendu).')
    else:
        for debut, fin, titre in sections(lignes):
            dedans = [n for n, (d, _, _) in fonctions.items() if debut <= d <= fin]
            print(f'{debut:5d}-{fin:<5d} {titre}' + (f'  [{", ".join(dedans)}]' if dedans else ''))


if __name__ == '__main__':
    main()
