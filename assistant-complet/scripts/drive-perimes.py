#!/usr/bin/env python3
"""Liste les copies du Drive restées à une ancienne version. Lecture seule.

Usage : scripts/drive-perimes.py <dossier local du chantier> <id du dossier Drive> [--paire "local=chemin Drive"]...
Ids des dossiers : Pro/drive.md. « Anciennes versions » est ignoré.
Un fichier <dossier local>/drive-copies.tsv (chemin local <tab> chemin Drive) donne les paires aux noms différents.
Sortie : 0 rien de périmé constaté, 1 au moins une copie périmée, 2 erreur.
"""
import argparse, hashlib, json, subprocess, sys, tempfile, unicodedata, zipfile
from datetime import datetime
from pathlib import Path

EXT = {".pdf", ".pptx", ".xlsx", ".docx", ".mp4", ".png", ".jpg", ".html"}
MAX_TELECHARGE = 30 * 1024 * 1024


def nom(s):
    return unicodedata.normalize("NFC", s).casefold()


def md5(p):
    h = hashlib.md5()
    with open(p, "rb") as f:
        for bloc in iter(lambda: f.read(1 << 20), b""):
            h.update(bloc)
    return h.hexdigest()


def rclone(dossier, *args):
    return subprocess.run(["rclone", *args, "--drive-root-folder-id", dossier],
                          capture_output=True, text=True, timeout=300, check=True).stdout


def empreinte_contenu(p):
    """Ce que l'on voit : rendu des pages d'un PDF, contenu d'un fichier Office (hors propriétés)."""
    ext = p.suffix.lower()
    h = hashlib.md5()
    if ext == ".pdf":
        with tempfile.TemporaryDirectory() as t:
            subprocess.run(["pdftoppm", "-r", "50", str(p), f"{t}/p"], check=True, capture_output=True, timeout=180)
            pages = sorted(Path(t).iterdir())
            if not pages:
                return None
            for page in pages:
                h.update(page.read_bytes())
    elif ext in {".pptx", ".xlsx", ".docx"}:
        with zipfile.ZipFile(p) as z:
            for n in sorted(z.namelist()):
                if not n.startswith("docProps/"):
                    h.update(n.encode() + z.read(n))
    else:
        return None
    return h.hexdigest()


def telecharger(dossier, fichiers, cible):
    """Un seul appel rclone pour tous les fichiers à comparer (un par un : des minutes de plus)."""
    if not fichiers:
        return
    liste = Path(cible) / "liste.txt"
    liste.write_text("".join(f["Path"] + "\n" for f in fichiers))
    try:
        rclone(dossier, "copy", "gdrive:", f"{cible}/drive", "--files-from-raw", str(liste))
    except subprocess.SubprocessError:
        pass  # les fichiers absents seront signalés « contenu non comparé »


def meme_affichage(local, copie):
    """True / False, ou None si la comparaison est impossible."""
    if not copie.is_file():
        return None
    try:
        a, b = empreinte_contenu(local), empreinte_contenu(copie)
        return None if a is None or b is None else a == b
    except (subprocess.SubprocessError, OSError, zipfile.BadZipFile):
        return None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("local", type=Path)
    ap.add_argument("dossier")
    ap.add_argument("--paire", action="append", default=[])
    a = ap.parse_args()
    if not a.local.is_dir():
        print(f"Dossier local introuvable : {a.local}", file=sys.stderr)
        return 2
    paires = {}  # chemin Drive -> chemin local
    fiche = a.local / "drive-copies.tsv"
    lignes = [l.split("\t", 1) for l in fiche.read_text().splitlines() if "\t" in l] if fiche.exists() else []
    lignes += [p.split("=", 1) for p in a.paire if "=" in p]
    for loc, dist in lignes:
        paires[nom(dist.strip())] = a.local / loc.strip()
    try:
        distants = json.loads(rclone(a.dossier, "lsjson", "-R", "--files-only", "--hash", "gdrive:"))
    except (subprocess.SubprocessError, ValueError) as e:
        print("Drive illisible : " + (getattr(e, "stderr", "") or str(e)).strip()[-300:], file=sys.stderr)
        return 2
    # recus/ = documents reçus, pas des livrables produits
    locaux = [p for p in a.local.rglob("*") if p.is_file() and p.suffix.lower() in EXT and "recus" not in p.parts]
    sommes, tailles = {}, {p: p.stat().st_size for p in locaux}
    par_nom = {}
    for p in locaux:
        par_nom.setdefault(nom(p.name), []).append(p)
    somme = lambda p: sommes.setdefault(p, md5(p))

    perimes, douteux, inconnus, a_jour = [], [], [], 0
    a_comparer = []
    for d in sorted(distants, key=lambda x: x["Path"]):
        if nom(d["Path"]).startswith("anciennes versions/") or Path(d["Name"]).suffix.lower() not in EXT:
            continue
        distant_md5 = (d.get("Hashes") or {}).get("md5")
        impose = paires.get(nom(d["Path"]))
        candidats = [impose] if impose else par_nom.get(nom(d["Name"]), [])
        candidats = [p for p in candidats if p.is_file()]
        # Contenu identique à un fichier local (même renommé) : à jour. Avec une paire, seul ce fichier compte.
        meme_taille = candidats if impose else [p for p in locaux if tailles[p] == d["Size"]]
        if distant_md5 and any(somme(p) == distant_md5 for p in meme_taille):
            a_jour += 1
            continue
        suppose = ""
        if not candidats:
            proches = [p for p in locaux if p.suffix.lower() == Path(d["Name"]).suffix.lower()
                       and abs(tailles[p] - d["Size"]) <= d["Size"] * 0.001]
            if len(proches) != 1:
                inconnus.append(d["Path"])
                continue
            candidats, suppose = proches, " (rapprochement par la taille, à confirmer)"
        local = max(candidats, key=lambda p: p.stat().st_mtime)
        a_comparer.append((d, local, suppose))

    with tempfile.TemporaryDirectory() as tmp:
        telecharger(a.dossier, [d for d, _, _ in a_comparer if d["Size"] <= MAX_TELECHARGE], tmp)
        resultats = [meme_affichage(local, Path(tmp) / "drive" / d["Path"]) for d, local, _ in a_comparer]
    for (d, local, suppose), pareil in zip(a_comparer, resultats):
        date_drive = datetime.fromisoformat(d["ModTime"].replace("Z", "+00:00")).timestamp()
        if pareil:
            a_jour += 1
            continue
        jour = lambda t: datetime.fromtimestamp(t).strftime("%d/%m %H:%M")
        ligne = (f"{d['Path']}  ← {local.relative_to(a.local)}{suppose}\n"
                 f"    Drive {jour(date_drive)}, local {jour(local.stat().st_mtime)}")
        if local.stat().st_mtime > date_drive and pareil is False:
            perimes.append(ligne)
        else:
            douteux.append(ligne + (" ; contenu différent, Drive plus récent" if pareil is False else " ; contenu non comparé"))

    for titre, liste in (("PÉRIMÉES sur le Drive (à remplacer)", perimes), ("À vérifier", douteux),
                         ("Sans source locale reconnue (non contrôlées)", inconnus)):
        if liste:
            print(f"{titre} : {len(liste)}")
            for x in liste:
                print("  - " + x)
    print(f"À jour : {a_jour}")
    return 1 if perimes else 0


if __name__ == "__main__":
    sys.exit(main())
