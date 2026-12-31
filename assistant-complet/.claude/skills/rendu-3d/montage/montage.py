# Montage d'un film : plans rendus image par image, transitions, légendes à trait et titres.
# TRAVAIL=<dossier> python3 montage.py <sortie>
# <dossier>/plans.json décrit le film (modèle : plans.exemple.json, à côté de ce script).
# <dossier>/frames/<plan>/f_0001.png... : les images ; <dossier>/pts/pts_<plan>.json : positions 2D des
# points légendés, {"<image>": {"<point>": [u, v]}}, écrites par la scène avec world_to_camera_view.
# Écrit <sortie>/0001.png... et <dossier>/cuts.json (coupes en secondes), à donner à musique.py.
import sys, os, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops, ImageEnhance

T = os.environ.get('TRAVAIL', '.')
if len(sys.argv) < 2: sys.exit("usage : TRAVAIL=<dossier> python3 montage.py <sortie>")
OUTD = sys.argv[1]; os.makedirs(OUTD, exist_ok=True)
if any(x.endswith('.png') for x in os.listdir(OUTD)):
    sys.exit(f"{OUTD} contient déjà des images : choisir un dossier vide")
R = json.load(open(os.path.join(T, 'plans.json')))
FPS = R.get('fps', 25); W, H = R.get('taille', [1920, 1080])
PLANS = R['plans']
POL = R.get('polices', '/usr/share/fonts/truetype/lato/')
K = min(W, H) / 1080
def police(nom, taille): return ImageFont.truetype(os.path.join(POL, nom), round(taille * K))
F_CAP = police(R.get('police_texte', 'Lato-Regular.ttf'), 30)
F_TIT = police(R.get('police_titre', 'Lato-Light.ttf'), 112)
F_SUB = police(R.get('police_titre', 'Lato-Light.ttf'), 34)

def ease(t):
    t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)

def texte(d, xy, s, f, a, ancre='la', esp=0):
    x, y = xy
    if esp:
        # lettres espacées à la main
        tot = sum(d.textlength(c, font=f) + esp for c in s) - esp
        if ancre[0] == 'm': x -= tot / 2
        for c in s:
            d.text((x, y), c, font=f, fill=(255, 255, 255, int(255 * a)), anchor='l' + ancre[1])
            x += d.textlength(c, font=f) + esp
    else:
        d.text((x, y), s, font=f, fill=(255, 255, 255, int(255 * a)), anchor=ancre)

def legende(ov, d, p, s, f, f0, f1, off):
    if f < f0 or f > f1: return
    px, py = p[0] * W, (1 - p[1]) * H
    tx, ty = px + off[0], py + off[1]
    out = 1 - ease((f - (f1 - 12)) / 12)
    a_pt = ease((f - f0) / 6) * out
    a_ln = ease((f - f0 - 3) / 12)
    a_tx = ease((f - f0 - 14) / 10) * out
    # point
    r = 6
    d.ellipse([px - r, py - r, px + r, py + r], outline=(255, 255, 255, int(255 * a_pt)), width=2)
    d.ellipse([px - 2, py - 2, px + 2, py + 2], fill=(255, 255, 255, int(255 * a_pt)))
    # trait qui se dessine du point vers le texte
    if a_ln > 0:
        ex, ey = px + (tx - px) * a_ln, py + (ty - py) * a_ln
        d.line([(px, py), (ex, ey)], fill=(255, 255, 255, int(200 * out)), width=2)
    # texte posé au bout du trait, petit trait horizontal dessous
    if a_tx > 0:
        cote = 1 if off[0] >= 0 else -1
        tw = d.textlength(s, font=F_CAP) + 1.5 * (len(s) - 1)
        x0 = tx + 14 if cote > 0 else tx - 14 - tw
        d.line([(tx, ty), (tx + cote * (tw + 14), ty)], fill=(255, 255, 255, int(160 * a_tx)), width=1)
        texte(d, (x0, ty - 10), s, F_CAP, a_tx, 'ls', esp=1.5)

def titre(d, f, t, s, f0, f1, tenu=False):
    if f < f0: return
    a = ease((f - f0) / 18) * (1 - ease((f - (f1 - 14)) / 14)) if not tenu else ease((f - f0) / 18)
    y = H * 0.80
    texte(d, (W / 2, y - 40), t, F_TIT, a, 'ms', esp=18)
    texte(d, (W / 2, y + 30), s, F_SUB, a * 0.85, 'ms', esp=3)

def lueur(im):  # halo des plans sombres
    g = im.convert('L').point(lambda v: 255 if v > 150 else v * 0.0)
    m = Image.merge('RGB', [ImageChops.multiply(c, g) for c in im.split()])
    b1 = m.filter(ImageFilter.GaussianBlur(10)); b2 = m.filter(ImageFilter.GaussianBlur(38))
    b = ImageChops.add(ImageEnhance.Brightness(b1).enhance(0.55), ImageEnhance.Brightness(b2).enhance(0.45))
    return ImageChops.add(im, b)

def _ech(c, k):
    w, h = round(W * k), round(H * k); g = c.resize((w, h), Image.BICUBIC)
    if k > 1: return g.crop(((w - W) // 2, (h - H) // 2, (w - W) // 2 + W, (h - H) // 2 + H))
    o = c.copy(); o.paste(g, ((W - w) // 2, (H - h) // 2)); return o
def objectif(im):  # légère aberration et halo des hautes lumières ; ni grain ni vignettage
    r, g, b = im.split()
    im = Image.merge('RGB', (_ech(r, 1.0015), g, _ech(b, 0.9985)))
    a = np.asarray(im, dtype=np.float32)
    hl = Image.fromarray(np.clip((a - 170) * 2, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(22))
    return Image.fromarray(np.clip(a + np.asarray(hl, dtype=np.float32) * 0.10, 0, 255).astype(np.uint8))

PTS = {}
def image(p, f):
    nom = p['nom']
    im = Image.open(os.path.join(T, 'frames', nom, 'f_%04d.png' % f)).convert('RGB')
    if im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
    if p.get('brut'): return im          # logo animé, carton : aucune retouche
    if p.get('sombre'): im = lueur(im)
    fo = p.get('fondu_entree', 0)
    if fo and f < fo: im = ImageEnhance.Brightness(im).enhance(ease(f / fo))
    im = objectif(im)
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    if p.get('legendes') and nom not in PTS:
        PTS[nom] = json.load(open(os.path.join(T, 'pts', 'pts_%s.json' % nom)))
    for g in p.get('legendes', []):
        legende(ov, d, PTS[nom][str(f)][g['point']], g['texte'], f, g['debut'], g['fin'], g['decalage'])
    for g in p.get('titres', []):
        titre(d, f, g['texte'], g.get('sous_titre', ''), g['debut'], g['fin'], g.get('tenu', False))
    return Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB')

A = lambda im: np.asarray(im, dtype=np.float32)
def flou(im, r): return im.filter(ImageFilter.GaussianBlur(r)) if r > 0.5 else im
def echelle(im, s):
    if abs(s - 1) < 1e-3: return im
    w, h = int(W * s), int(H * s); g = im.resize((w, h), Image.BILINEAR)
    if s > 1: return g.crop(((w - W) // 2, (h - H) // 2, (w - W) // 2 + W, (h - H) // 2 + H))
    c = Image.new('RGB', (W, H)); c.paste(g, ((W - w) // 2, (H - h) // 2)); return c
def filé(a, k, dx):
    k = int(k)
    if k > 1:
        c = np.cumsum(np.pad(a, ((0, 0), (k, 0), (0, 0)), mode='edge'), axis=1)
        a = (c[:, k:] - c[:, :-k]) / k
    return np.roll(a, int(dx), axis=1)

def trans(kind, a, b, t):
    e = ease(t); pic = math.sin(math.pi * t)
    if kind == 'fondu': o = A(a) * (1 - e) + A(b) * e
    elif kind == 'flou':
        r = 26 * pic; o = A(flou(a, r)) * (1 - e) + A(flou(b, r)) * e
    elif kind == 'zoom':
        aa = flou(echelle(a, 1 + 0.45 * e * e), 14 * t); bb = flou(echelle(b, 1 + 0.25 * (1 - e) ** 2), 14 * (1 - t))
        o = A(aa) * (1 - e) + A(bb) * e
    elif kind == 'file':
        k = 90 * pic
        o = filé(A(a), k, -W * 0.35 * e * e) * (1 - e) + filé(A(b), k, W * 0.35 * (1 - e) ** 2) * e
    elif kind == 'lumiere':
        m = A(a) * (1 - e) + A(b) * e
        g = A(flou(Image.fromarray(m.clip(0, 255).astype(np.uint8)), 40))
        o = m + g * 0.9 * pic
    elif kind == 'noir':
        o = A(a) * max(0, 1 - 1.7 * t) + A(b) * ease(max(0, (t - 0.45) / 0.55))
    elif kind == 'blanc':
        o = A(a) + (255 - A(a)) * ease(t / 0.55) if t < 0.55 else 255 + (A(b) - 255) * ease((t - 0.55) / 0.45)
    else: sys.exit(f"transition inconnue : {kind}")
    return Image.fromarray(np.clip(o, 0, 255).astype(np.uint8))

# Contrôle avant de calculer : aucune image manquante ni vide
manque = [f"{p['nom']}/f_{f:04d}.png" for p in PLANS for f in range(p.get('de', 1), p['a'] + 1)
          if not os.path.exists(q := os.path.join(T, 'frames', p['nom'], 'f_%04d.png' % f)) or os.path.getsize(q) < 1024]
if manque: sys.exit(f"{len(manque)} image(s) manquante(s) ou vide(s) : {', '.join(manque[:5])}...")

n = 0; cuts = []; skip = 0
def ecrit(im):
    global n; n += 1; im.save(os.path.join(OUTD, '%04d.png' % n), compress_level=1)
for i, p in enumerate(PLANS):
    cuts.append((n - skip / 2) / FPS if i else 0)   # milieu de la transition d'entrée
    fr = list(range(p.get('de', 1), p['a'] + 1))
    dernier = i == len(PLANS) - 1
    D = 0 if dernier else p.get('duree', 12 if p.get('transition') else 0)
    if skip + D > len(fr): sys.exit(f"plan {p['nom']} : transitions plus longues que le plan")
    for f in fr[skip:len(fr) - D]: ecrit(image(p, f))
    if D:
        s = PLANS[i + 1]; de = s.get('de', 1)
        for j in range(D):
            ecrit(trans(p['transition'], image(p, fr[len(fr) - D + j]), image(s, de + j), (j + 0.5) / D))
    skip = D
    print(p['nom'], n, flush=True)
cuts.append(n / FPS)
json.dump(cuts, open(os.path.join(T, 'cuts.json'), 'w'))
print('images', n, 'coupes', [round(c, 2) for c in cuts])
