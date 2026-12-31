#!/usr/bin/env python3
"""Impose un PDF A5 (ou tout format) en livret A4 paysage, 2 pages par face, à plier.
Usage : imposer-livret.py entree.pdf sortie.pdf [--retourner-versos] [--controle]
 --retourner-versos : tourne les versos de 180° (impression recto-verso « bord long » sur
                      feuille paysage ; sans l'option : bord court).
 --controle : écrit aussi sortie.controle.txt (ordre des pages sur chaque face).
Pages ajoutées en blanc pour atteindre un multiple de 4. Dépend de pypdf."""
import sys
from pypdf import PdfReader, PdfWriter, PageObject, Transformation

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    opts = {a for a in sys.argv[1:] if a.startswith("--")}
    if len(args) != 2:
        sys.exit(__doc__)
    src, dst = args
    r = PdfReader(src)
    pages = list(r.pages)
    w0, h0 = float(pages[0].mediabox.width), float(pages[0].mediabox.height)
    n = -(-len(pages) // 4) * 4
    order = []  # (gauche, droite, verso?) ; indices base 0
    for i in range(n // 4):
        order.append((n - 1 - 2 * i, 2 * i, False))
        order.append((2 * i + 1, n - 2 - 2 * i, True))
    out = PdfWriter()
    ctrl = []
    for g, d, verso in order:
        sheet = PageObject.create_blank_page(width=2 * w0, height=h0)
        for k, idx in enumerate((g, d)):
            if idx < len(pages):
                sheet.merge_transformed_page(pages[idx], Transformation().translate(k * w0, 0))
        if verso and "--retourner-versos" in opts:
            sheet.add_transformation(Transformation().rotate(180).translate(2 * w0, h0))
        out.add_page(sheet)
        ctrl.append(f"{'verso' if verso else 'recto'} : p.{g+1 if g < len(pages) else 'blanc'} | p.{d+1 if d < len(pages) else 'blanc'}")
    out.write(dst)
    if "--controle" in opts:
        open(dst.rsplit(".", 1)[0] + ".controle.txt", "w").write("\n".join(ctrl) + "\n")
    print(f"{len(pages)} pages -> {len(order)} faces ({n // 4} feuilles)")

main()
