#!/usr/bin/env python3
"""Contrôle d'un catalogue PDF contre un export ERP (xlsx).

Usage : python3 scripts/controle-catalogue.py catalogue.pdf export.xlsx [--ref COLONNE] [--prix COLONNE] [--sortie DOSSIER]
Sorties (dans /tmp/controle-catalogue par défaut, jamais dans le dépôt) :
  ecarts.csv        prix différent / référence absente du PDF / référence du PDF absente de l'export
  accroches.txt     phrases du PDF citant des « € », avec min/max réels de l'export
Principe : une référence de l'export est « trouvée » si elle figure dans une ligne du PDF ;
le prix du PDF est le(s) montant(s) € de cette ligne. Ne remplace pas le contrôle visuel
(pages sans texte, images). Aucun accès réseau, aucune donnée écrite dans le dépôt.
"""
import argparse, csv, os, re, sys
sys.path.insert(0, os.path.expanduser("~/Assistant/outils/pylibs-catalogue"))
import pdfplumber, openpyxl

PRIX_RE = re.compile(r"(\d{1,5}(?:[ . ]\d{3})*(?:[,.]\d{1,2})?)\s*(?:€|EUR)|(?:€)\s*(\d{1,5}(?:[,.]\d{1,2})?)")
REF_NOMS = ("ref", "réf", "reference", "référence", "article", "code art", "sku")
PRIX_NOMS = ("prix", "pvc", "pvp", "tarif", "ttc")

def nombre(s):
    s = re.sub(r"[\s ]", "", str(s)).replace(",", ".")
    try: return float(s)
    except ValueError: return None

def montants(texte):
    out = []
    for m in PRIX_RE.finditer(texte):
        v = nombre(m.group(1) or m.group(2))
        if v is not None: out.append(v)
    return out

def colonne(entetes, voulu, noms, defaut_msg):
    if voulu:
        for i, h in enumerate(entetes):
            if str(h or "").strip().lower() == voulu.lower(): return i
        sys.exit(f"Colonne « {voulu} » introuvable. En-têtes : {entetes}")
    for i, h in enumerate(entetes):
        if any(n in str(h or "").lower() for n in noms): return i
    sys.exit(f"{defaut_msg} Précise-la avec --ref / --prix. En-têtes : {entetes}")

def main():
    a = argparse.ArgumentParser()
    a.add_argument("pdf"); a.add_argument("xlsx")
    a.add_argument("--ref"); a.add_argument("--prix")
    a.add_argument("--sortie", default="/tmp/controle-catalogue")
    a = a.parse_args()
    os.makedirs(a.sortie, exist_ok=True)

    ws = openpyxl.load_workbook(a.xlsx, read_only=True, data_only=True).active
    lignes = list(ws.iter_rows(values_only=True))
    ent = lignes[0]
    ir = colonne(ent, a.ref, REF_NOMS, "Colonne référence non trouvée.")
    ip = colonne(ent, a.prix, PRIX_NOMS, "Colonne prix non trouvée.")
    export, doublons = {}, []
    for l in lignes[1:]:
        if l[ir] is None: continue
        r = str(l[ir]).strip()
        if r in export: doublons.append(r)
        export[r] = nombre(l[ip]) if l[ip] is not None else None

    pdf_lignes = []
    with pdfplumber.open(a.pdf) as pdf:
        for n, p in enumerate(pdf.pages, 1):
            t = p.extract_text() or ""
            if not t.strip(): pdf_lignes.append((n, None))
            for ligne in t.splitlines(): pdf_lignes.append((n, ligne))
    sans_texte = sorted({n for n, l in pdf_lignes if l is None})

    ecarts = []
    for r, prix in export.items():
        pat = re.compile(r"(?<![\w-])" + re.escape(r) + r"(?![\w-])")
        trouve = [(n, l) for n, l in pdf_lignes if l and pat.search(l)]
        if not trouve:
            ecarts.append((r, "absente du PDF", "", prix, "")); continue
        vus = [(n, v) for n, l in trouve for v in montants(pat.sub(" ", l))]
        if vus and prix is not None and not any(abs(v - prix) < 0.005 for _, v in vus):
            ecarts.append((r, "prix différent", ",".join(sorted({str(n) for n, _ in vus})), prix, "/".join(f"{v:g}" for _, v in vus)))
        elif not vus:
            ecarts.append((r, "prix non lu sur la ligne", ",".join(str(n) for n, _ in trouve), prix, ""))
    for r in doublons: ecarts.append((r, "doublon dans l'export", "", export[r], ""))

    with open(os.path.join(a.sortie, "ecarts.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, delimiter=";"); w.writerow(["reference", "ecart", "pages_pdf", "prix_export", "prix_pdf"]); w.writerows(ecarts)

    px = [v for v in export.values() if v is not None]
    with open(os.path.join(a.sortie, "accroches.txt"), "w", encoding="utf-8") as f:
        if px: f.write(f"Export : min {min(px):g} € — max {max(px):g} € ({len(px)} prix)\n\n")
        for n, l in pdf_lignes:
            if l and "€" in l and len(l.split()) > 4:
                f.write(f"p.{n} : {l}\n")

    print(f"{len(export)} références export, {len(ecarts)} écarts → {a.sortie}/ecarts.csv")
    if px: print(f"Min/max export : {min(px):g} € – {max(px):g} € (accroches : {a.sortie}/accroches.txt)")
    if sans_texte: print(f"Pages sans texte (à contrôler à l'œil) : {sans_texte}")

if __name__ == "__main__": main()
