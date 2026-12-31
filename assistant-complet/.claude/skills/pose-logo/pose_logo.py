#!/usr/bin/env python3
"""Pose un vrai logo (PNG transparent) sur une zone quadrilatère d'un visuel.
Usage : pose_logo.py visuel logo sortie x1,y1 x2,y2 x3,y3 x4,y4 [--opacite 0.9] [--flou 0.6]
Coins dans l'ordre : haut-gauche, haut-droite, bas-droite, bas-gauche (pixels du visuel)."""
import argparse, sys
from PIL import Image, ImageFilter, ImageChops

def pt(s):
    x, y = s.split(","); return float(x), float(y)

def coeffs(dst, src):
    # coefficients PERSPECTIVE : pour chaque point de sortie (dst) -> point source (src)
    import itertools
    rows, vals = [], []
    for (x, y), (u, v) in zip(dst, src):
        rows.append([x, y, 1, 0, 0, 0, -u*x, -u*y]); vals.append(u)
        rows.append([0, 0, 0, x, y, 1, -v*x, -v*y]); vals.append(v)
    n = 8
    A = [r[:] + [b] for r, b in zip(rows, vals)]
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(A[r][i])); A[i], A[p] = A[p], A[i]
        if abs(A[i][i]) < 1e-12: sys.exit("Coins invalides (zone dégénérée)")
        for r in range(n):
            if r != i:
                f = A[r][i] / A[i][i]
                A[r] = [a - f*b for a, b in zip(A[r], A[i])]
    return [A[i][n] / A[i][i] for i in range(n)]

def main():
    a = argparse.ArgumentParser()
    a.add_argument("visuel"); a.add_argument("logo"); a.add_argument("sortie")
    a.add_argument("coins", nargs=4, type=pt)
    a.add_argument("--opacite", type=float, default=0.9)
    a.add_argument("--flou", type=float, default=0.6)
    o = a.parse_args()
    base = Image.open(o.visuel).convert("RGBA")
    logo = Image.open(o.logo).convert("RGBA")
    W, H = base.size; w, h = logo.size
    c = coeffs(o.coins, [(0, 0), (w, 0), (w, h), (0, h)])
    warped = logo.transform((W, H), Image.PERSPECTIVE, c, Image.BICUBIC)
    if o.flou > 0: warped = warped.filter(ImageFilter.GaussianBlur(o.flou))
    alpha = warped.getchannel("A").point(lambda p: int(p * o.opacite))
    warped.putalpha(alpha)
    out = Image.alpha_composite(base, warped)
    out.convert("RGB").save(o.sortie, quality=95)
    xs = [p[0] for p in o.coins]; ys = [p[1] for p in o.coins]
    m = 0.15 * max(max(xs) - min(xs), max(ys) - min(ys))
    box = (int(max(0, min(xs)-m)), int(max(0, min(ys)-m)), int(min(W, max(xs)+m)), int(min(H, max(ys)+m)))
    z = out.crop(box).convert("RGB"); z = z.resize((z.width*2, z.height*2), Image.LANCZOS)
    zp = o.sortie.rsplit(".", 1)[0] + "_zoom.png"; z.save(zp)
    print("OK", o.sortie, zp)

main()
