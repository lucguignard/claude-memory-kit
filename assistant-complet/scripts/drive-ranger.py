#!/usr/bin/env python3
"""Range les versions écartées d'un livrable dans « Anciennes versions ».

Usage : scripts/drive-ranger.py <id du dossier Drive> <fichier écarté>... [--faire]
Chemins relatifs au dossier, tels qu'affichés sur le Drive. Ids : Pro/drive.md.
Sans --faire : simulation (rclone --dry-run), rien ne bouge.
Déplacement seulement (lien du fichier conservé), rien n'est supprimé ni écrasé.
Sortie : 0 tout rangé (ou prévu), 1 au moins un fichier non rangé, 2 erreur.
"""
import argparse, json, subprocess, sys, unicodedata
from datetime import date

ARCHIVE = "Anciennes versions"


def nom(s):
    return unicodedata.normalize("NFC", s).casefold()


def rclone(dossier, *args):
    return subprocess.run(["rclone", *args, "--drive-root-folder-id", dossier],
                          capture_output=True, text=True, timeout=300, check=True).stdout


def libre(voulu, pris):
    """Nom encore absent de l'archive : « x.pdf », puis « x (date).pdf », « x (date 2).pdf »…"""
    if nom(voulu) not in pris:
        return voulu
    base, point, ext = voulu.rpartition(".")
    if not point:
        base, ext = voulu, ""
    n = 1
    while True:
        essai = f"{base} ({date.today()}{'' if n == 1 else f' {n}'}){point}{ext}"
        if nom(essai) not in pris:
            return essai
        n += 1


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("dossier")
    ap.add_argument("fichiers", nargs="+")
    ap.add_argument("--faire", action="store_true")
    a = ap.parse_args()
    if not a.dossier.strip():
        print("Id de dossier vide (sinon la racine du Drive serait visée).", file=sys.stderr)
        return 2
    try:
        contenu = json.loads(rclone(a.dossier, "lsjson", "-R", "gdrive:"))
        fichiers = [e["Path"] for e in contenu if not e["IsDir"]]
        # Dossier d'archive déjà là sous une autre casse : on le réutilise.
        archive = next((e["Path"] for e in contenu if e["IsDir"] and nom(e["Path"]) == nom(ARCHIVE)), ARCHIVE)
        pris = {nom(p.split("/", 1)[1]) for p in fichiers if "/" in p and nom(p.split("/", 1)[0]) == nom(ARCHIVE)}
        rate = 0
        for demande in a.fichiers:
            trouves = [p for p in fichiers if nom(p) == nom(demande)]
            if len(trouves) != 1 or nom(demande).startswith(nom(ARCHIVE) + "/"):
                pourquoi = ("déjà dans l'archive" if nom(demande).startswith(nom(ARCHIVE) + "/")
                            else "introuvable" if not trouves else "plusieurs fichiers portent ce nom")
                print(f"NON RANGÉ ({pourquoi}) : {demande}")
                rate += 1
                continue
            source = trouves[0]
            cible = libre(source.rsplit("/", 1)[-1], pris)
            pris.add(nom(cible))
            fichiers.remove(source)
            rclone(a.dossier, "moveto", f"gdrive:{source}", f"gdrive:{archive}/{cible}",
                   *([] if a.faire else ["--dry-run"]))
            print(f"{'Rangé' if a.faire else 'Prévu'} : {source} → {archive}/{cible}")
    except (subprocess.SubprocessError, ValueError, KeyError) as e:
        print("Erreur Drive : " + (getattr(e, "stderr", "") or str(e)).strip()[-300:], file=sys.stderr)
        return 2
    if not a.faire:
        print("Simulation : relancer avec --faire pour déplacer.")
    return 1 if rate else 0


if __name__ == "__main__":
    sys.exit(main())
