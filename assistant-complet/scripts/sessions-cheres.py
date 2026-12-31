#!/usr/bin/env python3
"""Repère les conversations Claude anormalement lourdes. Lecture seule, tout reste en local.

Méthode reprise de Ruflo (ruvnet/ruflo, MIT, « cost-anomaly »), réécrite : une conversation est signalée quand elle
s'écarte nettement de la médiane des autres (écart médian absolu, seuil 3,5). Une moyenne serait faussée par
les grosses conversations qu'on cherche justement.

Le poids est un ordre de grandeur, pas une facture : tout est ramené en « tokens d'entrée »
(écriture de cache ×1,25 ou ×2, relecture ×0,1, réponse ×5), sans tenir compte du modèle.

Usage : scripts/sessions-cheres.py [jours, 14 par défaut] [--seuil 3.5]
"""
import argparse
import json
import re
import statistics
import time
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

RACINE = Path.home() / ".claude/projects"
MINIMUM = 200_000  # en dessous, ce n'est qu'un essai ou une question rapide : écarté de la comparaison


def lire(chemin):
    """Renvoie les messages d'un journal {identifiant: (heure, écriture, relecture, réponse, poids)}, le 1er message et les compactages."""
    messages, titre, compactages = {}, "", set()
    with open(chemin, errors="replace") as f:
        for ligne in f:
            if '"compact_boundary"' in ligne:
                try:
                    d = json.loads(ligne)
                except ValueError:
                    continue
                if d.get("subtype") == "compact_boundary":
                    compactages.add(d.get("uuid"))
                    continue
            if '"usage"' not in ligne and (titre or '"user"' not in ligne):
                continue
            try:
                d = json.loads(ligne)
            except ValueError:
                continue
            m = d.get("message")
            if not isinstance(m, dict):
                continue
            if d.get("type") == "user" and not titre and not d.get("isSidechain") and not d.get("isMeta"):
                c = m.get("content")
                if isinstance(c, list):
                    c = " ".join(b.get("text", "") for b in c if isinstance(b, dict) and b.get("type") == "text")
                c = re.sub(r"<([a-z-]+)[^>]*>.*?</\1>", " ", c or "", flags=re.S)
                titre = " ".join(c.split())[:70]
            u = m.get("usage")
            if d.get("type") != "assistant" or not u or not m.get("id"):
                continue
            detail = u.get("cache_creation") or {}
            ecrit = u.get("cache_creation_input_tokens") or 0
            heure1 = detail.get("ephemeral_1h_input_tokens") or 0
            relu, sortie = u.get("cache_read_input_tokens") or 0, u.get("output_tokens") or 0
            e, r, s = (ecrit - heure1) * 1.25 + heure1 * 2, relu * 0.1, sortie * 5
            poids = (u.get("input_tokens") or 0) + e + r + s
            # Un message est écrit sur plusieurs lignes : garder la plus complète.
            if m["id"] not in messages or poids > messages[m["id"]][4]:
                messages[m["id"]] = (d.get("timestamp", ""), e, r, s, poids)
    return messages, titre, compactages


def main():
    a = argparse.ArgumentParser()
    a.add_argument("jours", nargs="?", type=int, default=14)
    a.add_argument("--seuil", type=float, default=3.5)
    a = a.parse_args()
    limite = time.time() - a.jours * 86400
    fichiers = [f for f in RACINE.rglob("*.jsonl") if f.stat().st_mtime > limite]
    with ProcessPoolExecutor(4) as p:
        lus = list(p.map(lire, fichiers, chunksize=4))

    vus, sessions = set(), defaultdict(lambda: {"titre": "", "agents": set(), "compactages": set(), "m": []})
    # Fichiers principaux d'abord : une conversation reprise recopie ses anciens messages, comptés une seule fois.
    for f, (messages, titre, compactages) in sorted(zip(fichiers, lus), key=lambda x: ("subagents" in x[0].parts, x[0].stat().st_mtime)):
        parties = f.relative_to(RACINE).parts
        s = sessions[(parties[0], parties[1].removesuffix(".jsonl"))]
        if "subagents" in parties:
            s["agents"].add(f.name)
        elif titre and not s["titre"]:
            s["titre"] = titre
        s["compactages"] |= compactages
        for i, m in messages.items():
            if i not in vus:
                vus.add(i)
                s["m"].append((*m, "subagents" in parties))

    lignes = []
    for (_, ident), s in sessions.items():
        total = sum(m[4] for m in s["m"])
        if total >= MINIMUM:
            lignes.append((total, ident, s))
    if len(lignes) < 5:
        print(f"Seulement {len(lignes)} conversations notables sur {a.jours} jours : trop peu pour comparer.")
        return
    mediane = statistics.median(t for t, _, _ in lignes)
    ecart = statistics.median(abs(t - mediane) for t, _, _ in lignes)
    if not ecart:
        print("Conversations toutes de même poids : rien à signaler.")
        return
    hors = sorted((l for l in lignes if 0.6745 * (l[0] - mediane) / ecart > a.seuil), key=lambda l: -l[0])
    somme = sum(t for t, _, _ in lignes)
    print(f"{len(lignes)} conversations sur {a.jours} jours, médiane {mediane / 1e6:.1f} M (équivalent tokens d'entrée).")
    if not hors:
        print("Aucune conversation anormalement lourde.")
        return
    print(f"{len(hors)} anormalement lourdes, {100 * sum(l[0] for l in hors) / somme:.0f} % du total :")
    for total, ident, s in hors[:10]:
        n = len(s["m"])
        parts = {"relecture de l'historique": sum(m[2] for m in s["m"]), "mise en cache": sum(m[1] for m in s["m"]),
                 "réponses": sum(m[3] for m in s["m"])}
        detail = ", ".join(f"{k} {100 * v / total:.0f} %" for k, v in sorted(parts.items(), key=lambda x: -x[1]))
        agents = 100 * sum(m[4] for m in s["m"] if m[5]) / total
        dates = sorted(m[0][:10] for m in s["m"] if m[0])
        print(f"- {total / 1e6:.1f} M ({total / mediane:.0f}× la médiane), {dates[0]} au {dates[-1]}, {n} messages, {len(s['compactages'])} compactages"
              + (f", {len(s['agents'])} sous-agents ({agents:.0f} %)" if s["agents"] else "")
              + f" : {detail}\n  « {s['titre'] or 'sans titre'} » [{ident[:8]}]")


if __name__ == "__main__":
    main()
