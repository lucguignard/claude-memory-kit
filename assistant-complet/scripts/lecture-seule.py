#!/usr/bin/env python3
"""Utilisé par garde-destructif.sh. Lit une commande sur l'entrée standard.
Code 0 seulement si elle ne fait que lire (cat, grep, head…), donc n'exécute rien de ce qu'elle cite.
Au moindre doute : code 1, et le garde-fou bloque comme avant."""
import sys

LECTURE = {"cat", "head", "tail", "grep", "wc", "ls", "cut", "echo", "cd"}


def lecture_seule(cmd):
    cmd = cmd.replace("2>/dev/null", " ")
    segments, courant, quote, echappe = [], "", "", False
    for c in cmd:
        if echappe:
            echappe = False
        elif quote == "'":
            if c == "'":
                quote = ""
        elif c == "\\":
            if not quote:
                return False
            echappe = True
        elif c in "$`":
            return False
        elif quote:
            if c == quote:
                quote = ""
        elif c in "'\"":
            quote = c
        elif c in "&<>(){}#":
            return False
        elif c in ";|\n":
            segments.append(courant)
            courant = ""
            continue
        courant += c
    if quote or echappe:
        return False
    segments.append(courant)
    mots = [s.split() for s in segments if s.strip()]
    return bool(mots) and all(m[0] in LECTURE for m in mots)


sys.exit(0 if lecture_seule(sys.stdin.read()) else 1)
