#!/usr/bin/env python3
"""Génère Pro/chantiers/TABLEAU.md (ou Perso/chantiers/) : kanban + vue Flow.

Inspiré de PlainBoard (kanban de tickets + « Flow » des branches), sans rien installer.
Lit dans chaque chantier le bloc « Suivi » en tête de plan.md :
    Statut : en cours | attend moi | attend un tiers | en pause
    Étape : cadrage | production | contrôle | livraison | retours
    Prochaine étape : …
    Échéance : AAAA-MM-JJ (facultatif)
La dernière activité = la date la plus récente de avancement.md.
Usage : python3 scripts/tableau-chantiers.py [dossier-chantiers]
"""
import re
import sys
from datetime import date
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
DOSSIER = Path(sys.argv[1]) if len(sys.argv) > 1 else RACINE / "Pro" / "chantiers"
COLONNES = ["en cours", "attend moi", "attend un tiers", "en pause"]
ETAPES = ["cadrage", "production", "contrôle", "livraison", "retours"]
DORMANT = 7  # jours sans activité avant alerte
DATE = re.compile(r"\b(20\d\d-\d\d-\d\d)\b")


def champ(texte, nom):
    m = re.search(rf"^\s*[-*]?\s*\**{nom}\**\s*:\s*(.+)$", texte, re.M | re.I)
    return m.group(1).strip() if m else ""


def lire(dossier):
    plan = dossier / "plan.md"
    texte = plan.read_text(encoding="utf-8") if plan.exists() else ""
    titre = next((l[2:].strip() for l in texte.splitlines() if l.startswith("# ")), dossier.name)
    av = dossier / "avancement.md"
    dates = DATE.findall(av.read_text(encoding="utf-8")) if av.exists() else []
    derniere = max(dates) if dates else ""
    faits, total = texte.count("- [x]"), texte.count("- [x]") + texte.count("- [ ]")
    statut = champ(texte, "Statut").lower()
    etape = champ(texte, "Étape").lower()
    return {
        "nom": dossier.name,
        "titre": titre,
        "statut": statut if statut in COLONNES else "à classer",
        "etape": etape if etape in ETAPES else "",
        "suite": champ(texte, "Prochaine étape") or "à préciser dans plan.md",
        "echeance": champ(texte, "Échéance").strip("— -"),
        "derniere": derniere,
        "jours": (date.today() - date.fromisoformat(derniere)).days if derniere else None,
        "coches": f"{faits}/{total}" if total else "",
    }


def carte(c):
    alerte = " ⚠️ dormant" if c["jours"] is not None and c["jours"] > DORMANT else ""
    infos = [f"[{c['titre']}]({c['nom']}/plan.md)"]
    infos.append(f"  - Prochaine étape : {c['suite']}")
    detail = []
    if c["echeance"]:
        detail.append(f"échéance {c['echeance']}")
    if c["coches"]:
        detail.append(f"étapes cochées {c['coches']}")
    if c["derniere"]:
        detail.append(f"dernière activité {c['derniere']} (il y a {c['jours']} j){alerte}")
    else:
        detail.append("pas d'avancement.md daté ⚠️")
    infos.append("  - " + " · ".join(detail))
    return "- " + "\n".join(infos)


def main():
    chantiers = [lire(d) for d in sorted(DOSSIER.iterdir()) if d.is_dir() and not d.name.startswith(("_", "."))]
    termines = sorted((DOSSIER / "_termines").glob("*/")) if (DOSSIER / "_termines").exists() else []
    out = [
        "# Tableau des chantiers",
        "",
        f"Généré le {date.today().isoformat()} par `scripts/tableau-chantiers.py` : ne pas modifier à la main, "
        "changer le bloc « Suivi » de chaque plan.md puis relancer.",
        "",
        "## Kanban : qui doit agir",
    ]
    for col in COLONNES + ["à classer"]:
        cartes = [c for c in chantiers if c["statut"] == col]
        if col == "à classer" and not cartes:
            continue
        out += ["", f"### {col[0].upper() + col[1:]} ({len(cartes)})", ""]
        out += [carte(c) for c in cartes] or ["_(vide)_"]
    out += ["", "## Flow : où en est chaque chantier", "",
            "| Chantier | " + " | ".join(e.capitalize() for e in ETAPES) + " | Dernière activité |",
            "|---|" + "---|" * (len(ETAPES) + 1)]
    for c in chantiers:
        i = ETAPES.index(c["etape"]) if c["etape"] else -1
        cases = ["✓" if k < i else ("●" if k == i else "") for k in range(len(ETAPES))]
        jours = f"il y a {c['jours']} j" + (" ⚠️" if c["jours"] > DORMANT else "") if c["jours"] is not None else "?"
        out.append(f"| {c['nom']} | " + " | ".join(cases) + f" | {jours} |")
    out += ["", "✓ = étape passée · ● = étape actuelle · ⚠️ = plus de "
            f"{DORMANT} jours sans activité (relancer, mettre en pause ou terminer).", ""]
    if termines:
        out += ["## Terminés", ""] + [f"- [{d.name}](_termines/{d.name}/plan.md)" for d in termines] + [""]
    (DOSSIER / "TABLEAU.md").write_text("\n".join(out), encoding="utf-8")
    print(f"TABLEAU.md : {len(chantiers)} chantiers, {sum(c['jours'] is not None and c['jours'] > DORMANT for c in chantiers)} dormant(s)")


if __name__ == "__main__":
    main()
