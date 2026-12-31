#!/usr/bin/env python3
"""Recalcule les formules d'un classeur Excel (LibreOffice local, sans compte) et affiche les valeurs.
Usage : recalc-xlsx.py <classeur.xlsx> [sortie.xlsx]   (sortie par défaut : /tmp/recalc/<nom>)
Écrit le classeur recalculé et signale les cellules en erreur (#REF!, #DIV/0!…). Ne modifie pas l'original."""
import os, subprocess, sys, shutil
import openpyxl

def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = os.path.abspath(sys.argv[1])
    d = "/tmp/recalc"; os.makedirs(d, exist_ok=True)
    soffice = os.path.expanduser("~/Assistant/outils/scripts/soffice.sh")
    r = subprocess.run([soffice, "--headless", "--convert-to", "xlsx:Calc MS Excel 2007 XML",
                        "--outdir", d, src], capture_output=True, text=True, timeout=180)
    out = os.path.join(d, os.path.basename(src))
    if not os.path.exists(out):
        sys.exit("Recalcul impossible : " + (r.stderr or r.stdout)[:300])
    if len(sys.argv) > 2:
        shutil.copy(out, sys.argv[2]); out = sys.argv[2]
    wb = openpyxl.load_workbook(out, data_only=True)
    n = err = 0
    for ws in wb:
        for row in ws.iter_rows():
            for c in row:
                if c.value is None: continue
                n += 1
                if isinstance(c.value, str) and c.value.startswith("#"):
                    err += 1; print(f"ERREUR {ws.title}!{c.coordinate} : {c.value}")
    print(f"{out} : {n} cellules, {err} erreur(s)")

main()
