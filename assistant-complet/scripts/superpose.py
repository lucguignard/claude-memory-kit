#!/usr/bin/env python3
"""Contrôle de forme d'un rendu 3D contre sa photo : une commande par vue.

python3 scripts/superpose.py photo.png rendu.png planche.png --cote "u1,v1 u2,v2 MM"
    [--reperes "u,v=u',v' u,v=u',v' ..."]  [--seuil 28]  [--tolerance 0.3]  [--masques]

- photo, rendu : détourés (PNG transparent) ou sur fond uni.
- --cote : deux points de la PHOTO et leur distance réelle en mm (ex. les deux bords de la lunette).
  Sans --cote, les écarts sont donnés en pixels.
- --reperes : au moins 2 points « photo=rendu » (pixels de chaque image). Le rendu est alors recalé en 2D
  (échelle, rotation, translation) et l'erreur restante de chaque repère est affichée. Sans repères, les deux
  images doivent avoir le même cadrage (même rapport largeur/hauteur) : le rendu est mis à la taille de la photo.
  Ce recalage 2D ne remplace pas le calage de la caméra 3D (pose_points.py, pose_lunette.py du chantier
  modelisateur-3d) : un repère qui reste loin signale une pose, une focale ou une forme fausse.
- Planche : à gauche la superposition à 50 %, à droite les contours (vert = photo, magenta = rendu),
  les zones les plus écartées entourées et numérotées. --masques ajoute les silhouettes détectées (à regarder
  si les chiffres surprennent).
Seules les silhouettes (contour extérieur et ajours sur le fond) sont mesurées, pas les arêtes internes.
"""
import argparse, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage


def ouvrir(chemin):
    return Image.open(chemin).convert('RGBA')


def silhouette(im, seuil):
    a = np.asarray(im).astype(float)
    if (a[..., 3] < 128).mean() > 0.01:          # image détourée
        m = a[..., 3] >= 128
    else:                                         # fond uni : couleur médiane du bord, relié au bord
        bord = np.concatenate([a[0, :, :3], a[-1, :, :3], a[:, 0, :3], a[:, -1, :3]])
        fond = np.median(bord, axis=0)
        proche = np.sqrt(((a[..., :3] - fond) ** 2).sum(-1)) <= seuil
        et, _ = ndimage.label(proche)
        au_bord = np.unique(np.concatenate([et[0], et[-1], et[:, 0], et[:, -1]]))
        m = ~np.isin(et, au_bord[au_bord > 0])
    m = ndimage.binary_opening(m)
    et, n = ndimage.label(m)
    if n:                                         # poussières écartées (< 2 % de la plus grande pièce)
        tailles = np.bincount(et.ravel()); tailles[0] = 0
        m = np.isin(et, np.nonzero(tailles >= 0.02 * tailles.max())[0])
    return m


def contour(m):
    c = m & ~ndimage.binary_erosion(m, border_value=1)
    return c                                      # les coupes par le bord de l'image ne comptent pas


def similitude(src, dst):
    """Transformation dst ≈ a*src + b en nombres complexes (échelle + rotation + translation)."""
    s = src[:, 0] + 1j * src[:, 1]; d = dst[:, 0] + 1j * dst[:, 1]
    A = np.c_[s, np.ones_like(s)]
    return np.linalg.lstsq(A, d, rcond=None)[0]


def sur_blanc(im):
    f = Image.new('RGBA', im.size, (255, 255, 255, 255)); f.alpha_composite(im)
    return f.convert('RGB')


def main():
    p = argparse.ArgumentParser(description='Superpose un rendu à sa photo et mesure les écarts de silhouette.')
    p.add_argument('photo'); p.add_argument('rendu'); p.add_argument('sortie')
    p.add_argument('--cote'); p.add_argument('--reperes')
    p.add_argument('--seuil', type=float, default=28, help='écart de couleur au fond uni (défaut 28)')
    p.add_argument('--tolerance', type=float, default=0.3, help='tolérance en mm (en px sans --cote, défaut 3)')
    p.add_argument('--masques', action='store_true')
    o = p.parse_args()

    photo, rendu = ouvrir(o.photo), ouvrir(o.rendu)
    mp = silhouette(photo, o.seuil)
    mr0 = silhouette(rendu, o.seuil)

    pxmm = None
    if o.cote:
        try:
            a, b, mm = o.cote.split()
            a = np.array(a.split(','), float); b = np.array(b.split(','), float)
            pxmm = np.linalg.norm(a - b) / float(mm)
            assert pxmm > 0
        except Exception:
            sys.exit('--cote attend "u1,v1 u2,v2 MM" (deux points différents de la photo).')

    if o.reperes:
        paires = [t.split('=') for t in o.reperes.split()]
        try:
            P = np.array([x[0].split(',') for x in paires], float)
            R = np.array([x[1].split(',') for x in paires], float)
        except Exception:
            sys.exit('--reperes attend "u,v=u2,v2 ..." (photo=rendu).')
        if len(P) < 2:
            sys.exit('Il faut au moins 2 repères.')
        a, b = similitude(R, P)                    # rendu -> photo
        reste = np.abs(a * (R[:, 0] + 1j * R[:, 1]) + b - (P[:, 0] + 1j * P[:, 1]))
        ia = 1 / a; ib = -b / a                    # photo -> rendu (attendu par PIL)
        coeffs = (ia.real, -ia.imag, ib.real, ia.imag, ia.real, ib.imag)
        print('Recalage 2D : échelle %.4f, rotation %.2f°' % (abs(a), np.degrees(np.angle(a))))
        if len(P) == 2:
            print('  2 repères seulement : ajustement exact, aucune erreur de repère ne peut apparaître (en donner 3 ou plus).')
        else:
            u = 'mm' if pxmm else 'px'
            print('  reste par repère (%s) : %s' % (u, ' '.join('%.2f' % (x / (pxmm or 1)) for x in reste)))
        rendu = rendu.transform(photo.size, Image.AFFINE, coeffs, Image.BICUBIC, fillcolor=(0, 0, 0, 0))
        mr = np.asarray(Image.fromarray(mr0.astype(np.uint8) * 255).transform(
            photo.size, Image.AFFINE, coeffs, Image.NEAREST, fillcolor=0)) > 127
    else:
        if abs(rendu.width / rendu.height - photo.width / photo.height) > 0.01:
            sys.exit('Cadrages différents (rapport largeur/hauteur) : donner --reperes.')
        rendu = rendu.resize(photo.size, Image.LANCZOS)
        mr = np.asarray(Image.fromarray(mr0.astype(np.uint8) * 255).resize(photo.size, Image.NEAREST)) > 127
        print('Sans repères : même cadrage supposé, les écarts incluent toute erreur de caméra.')

    for nom, m in (('photo', mp), ('rendu', mr)):
        part = m.mean()
        if part < 0.02 or part > 0.97:
            sys.exit('Silhouette illisible sur %s (%.0f %% de l\'image) : détourer l\'image ou changer --seuil.' % (nom, 100 * part))

    cp, cr = contour(mp), contour(mr)
    if not cp.any() or not cr.any():
        sys.exit('Aucun contour trouvé : détourer les images.')
    vers_p = ndimage.distance_transform_edt(~cp)
    vers_r = ndimage.distance_transform_edt(~cr)
    unite = pxmm or 1.0; u = 'mm' if pxmm else 'px'
    tol = o.tolerance if pxmm else (o.tolerance if o.tolerance != 0.3 else 3.0)
    union = (mp | mr).sum()
    print('Recouvrement des silhouettes : %.1f %%' % (100 * (mp & mr).sum() / union))
    for nom, d in (('contour du rendu → photo', vers_p[cr] / unite), ('contour de la photo → rendu', vers_r[cp] / unite)):
        print('  %-28s médiane %.2f %s · 95 %% sous %.2f %s · maximum %.2f %s · hors tolérance (%.2f) : %.0f %%'
              % (nom, np.median(d), u, np.percentile(d, 95), u, d.max(), u, tol, 100 * (d > tol).mean()))

    # zones hors tolérance, des plus écartées aux moins écartées
    ecart = np.zeros(mp.shape)
    ecart[cr] = vers_p[cr] / unite
    ecart[cp] = np.maximum(ecart[cp], vers_r[cp] / unite)
    et, n = ndimage.label(ndimage.binary_dilation(ecart > tol, iterations=6))
    zones = []
    for i, boite in enumerate(ndimage.find_objects(et), 1):
        zone = np.where(et[boite] == i, ecart[boite], 0)
        y, x = np.unravel_index(zone.argmax(), zone.shape)
        zones.append((zone.max(), x + boite[1].start, y + boite[0].start))
    zones.sort(reverse=True)
    for k, (v, x, y) in enumerate(zones[:6], 1):
        cote = 'rendu en trop' if cr[y, x] and not mp[y, x] else ('rendu en retrait' if cr[y, x] else 'forme de la photo non suivie')
        print('  zone %d : %.2f %s au pixel photo (%d, %d), %s' % (k, v, u, x, y, cote))
    if len(zones) > 6:
        print('  … et %d autres zones hors tolérance' % (len(zones) - 6))
    if not zones:
        print('  aucune zone de silhouette hors tolérance (les arêtes internes restent à vérifier à l\'œil)')

    fp, fr = sur_blanc(photo), sur_blanc(rendu)
    melange = Image.blend(fp, fr, 0.5)
    gris = np.asarray(Image.blend(fp.convert('L').convert('RGB'), Image.new('RGB', fp.size, 'white'), 0.55)).copy()
    ep = max(1, round(photo.width / 600))          # traits visibles après réduction
    gris[ndimage.binary_dilation(cp, iterations=ep)] = (0, 150, 60)
    gris[ndimage.binary_dilation(cr, iterations=ep)] = (220, 0, 160)
    traits = Image.fromarray(gris); dess = ImageDraw.Draw(traits)
    r = max(10, photo.width // 50)
    for k, (v, x, y) in enumerate(zones[:6], 1):
        dess.ellipse([x - r, y - r, x + r, y + r], outline=(230, 110, 0), width=ep + 1)
        dess.text((x + r, y - r), str(k), fill=(0, 0, 0), font_size=r + 4)
    vues = [melange, traits]
    if o.masques:
        vues += [Image.fromarray((~m).astype(np.uint8) * 255).convert('RGB') for m in (mp, mr)]
    larg = min(600 if len(vues) == 2 else 400, photo.width)
    haut = round(photo.height * larg / photo.width)
    planche = Image.new('RGB', (len(vues) * larg + (len(vues) - 1) * 8, haut), (120, 120, 120))
    for i, v in enumerate(vues):
        planche.paste(v.resize((larg, haut), Image.LANCZOS), (i * (larg + 8), 0))
    planche.save(o.sortie)
    print('Planche : ' + o.sortie)


if __name__ == '__main__':
    main()
