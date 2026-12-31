#!/usr/bin/env python3
# Allège un .pptx : images réduites à leur taille d'affichage, netteté contrôlée image par image.
# Usage : python3 scripts/pptx-alleger.py deck.pptx [--dpi 200]  ->  deck-leger.pptx (l'original n'est pas touché)
import argparse, io, math, os, sys
from PIL import Image, ImageChops, ImageStat
from pptx import Presentation
from pptx.opc.packuri import PackURI
from pptx.oxml.ns import qn

SEUIL = 36.0  # PSNR minimal (dB) entre l'image réduite et sa version réenregistrée

def netteté(ref, octets):
    autre = Image.open(io.BytesIO(octets)).convert("RGB")
    rms = ImageStat.Stat(ImageChops.difference(ref.convert("RGB"), autre)).rms
    mse = sum(x * x for x in rms) / len(rms)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)

def besoin(blip, W, H, dpi):
    """Pixels nécessaires (l, h) pour cet usage ; diapo entière si la taille n'est pas sûre."""
    fill = blip.getparent()
    pic = fill.getparent()
    cx, cy = W, H
    if pic is not None and pic.tag == qn("p:pic") and not any(a.tag == qn("p:grpSp") for a in pic.iterancestors()):
        ext = pic.find(qn("p:spPr") + "/" + qn("a:xfrm") + "/" + qn("a:ext"))
        if ext is not None:
            cx, cy = int(ext.get("cx")), int(ext.get("cy"))
    src = fill.find(qn("a:srcRect"))
    v = lambda k: int(src.get(k, 0)) / 100000 if src is not None else 0
    visible_l, visible_h = max(0.05, 1 - v("l") - v("r")), max(0.05, 1 - v("t") - v("b"))
    return cx / 914400 * dpi / visible_l, cy / 914400 * dpi / visible_h

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("fichier")
    ap.add_argument("--dpi", type=int, default=200)
    a = ap.parse_args()
    sortie = os.path.splitext(a.fichier)[0] + "-leger.pptx"
    prs = Presentation(a.fichier)
    W, H = prs.slide_width, prs.slide_height
    parts = list(prs.part.package.iter_parts())
    usages = {}
    for part in parts:
        el = getattr(part, "_element", None)
        if el is None:
            continue
        for blip in el.iter(qn("a:blip")):
            rid = blip.get(qn("r:embed"))
            if rid:
                img = part.related_part(rid)
                l, h = besoin(blip, W, H, a.dpi)
                u = usages.setdefault(img, [0, 0])
                u[0], u[1] = max(u[0], l), max(u[1], h)
    noms = {str(p.partname) for p in parts}
    n = gardees = 0
    for part, (bl, bh) in usages.items():
        data = part.blob
        try:
            im = Image.open(io.BytesIO(data))
            fmt = im.format
            if fmt not in ("PNG", "JPEG") or im.mode == "CMYK" or getattr(im, "is_animated", False):
                continue
            garde = {k: im.info[k] for k in ("icc_profile", "exif") if im.info.get(k)}
            if im.mode == "P":
                im = im.convert("RGBA")
            f = min(1.0, max(bl / im.width, bh / im.height))  # jamais d'agrandissement
            if f < 1:
                im = im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.LANCZOS)
            essais = []
            opaque = im.mode in ("RGB", "L") or (im.mode == "RGBA" and im.getchannel("A").getextrema()[0] == 255)
            if fmt == "PNG":
                b = io.BytesIO(); im.save(b, "PNG", optimize=True, **garde); essais.append(("png", b.getvalue()))
            if opaque:
                b = io.BytesIO()
                j = im.convert("RGB") if im.mode == "RGBA" else im
                j.save(b, "JPEG", quality=90, subsampling=0, **garde)
                # PNG -> JPEG seulement si le gain est net et la netteté conservée.
                if netteté(im, b.getvalue()) >= SEUIL and (fmt == "JPEG" or len(b.getvalue()) < 0.6 * len(essais[0][1])):
                    essais.append(("jpg", b.getvalue()))
            if not essais:
                gardees += 1
                continue
            ext, nouveau = min(essais, key=lambda e: len(e[1]))
            if len(nouveau) > 0.9 * len(data):
                continue
            part._blob = nouveau
            if fmt == "PNG" and ext == "jpg":
                base = os.path.splitext(str(part.partname))[0]
                nom, i = base + ".jpg", 1
                while nom in noms:
                    nom, i = f"{base}-{i}.jpg", i + 1
                noms.add(nom)
                part.partname = PackURI(nom)
                part._content_type = "image/jpeg"
            n += 1
        except Exception as e:
            print(f"image laissée telle quelle ({part.partname}) : {e}", file=sys.stderr)
    if not n:
        print("Rien à alléger : les images sont déjà à la bonne taille.")
        return
    prs.save(sortie)
    Presentation(sortie)  # relecture de contrôle
    avant, apres = os.path.getsize(a.fichier) / 1e6, os.path.getsize(sortie) / 1e6
    print(f"{n} image(s) allégée(s) : {avant:.1f} Mo -> {apres:.1f} Mo, {sortie}")
    print("Avant envoi : convertir en PDF et regarder les diapos (netteté, fonds, recadrages).")

if __name__ == "__main__":
    main()
