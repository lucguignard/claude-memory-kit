"""Décor de l'arène DUEL, version 3 : le colisée des dix royaumes.

Tout est d'abord dessiné dans une grille de blocs (dictionnaire V), puis converti en commandes « fill ».
Le terrain de combat est symétrique par construction (tout dépend de |x| et |z|).
Règle de sécurité : hors de l'arène, rien sur quoi se poser entre y=85 et la hauteur du terrain."""
import math

VERSION = 3                 # à augmenter si le décor change : l'ancien est alors effacé avant construction
ZONE = 72                   # demi-côté de la zone construite et gardée en mémoire
F5 = {"D":["11110","10001","10001","10001","10001","10001","11110"],
      "U":["10001","10001","10001","10001","10001","10001","01110"],
      "E":["11111","10000","10000","11110","10000","10000","11111"],
      "L":["10000","10000","10000","10000","10000","10000","11111"]}
# nom, couleur, royaume choisi dans l'appli (définitif)
JOUEURS = [("Alix","red","lol"),("Camille","blue","smash"),("Sacha","green","mc"),("Noa","orange","dart"),
           ("Charlie","purple","bo2"),("Eden","cyan","cs2"),("Lou","magenta","cr"),("Robin","brown","lol"),
           ("Maxime","lime","rl"),("Andréa","gray","cs2")]
# emblèmes 11x11 : # clair, o or, x sombre, . fond
EMBLEMES = {
"mc":   ["...........",".##.....##.",".##.....##.",".##.....##.","....###....","....###....","..#######..","..#######..","..##...##..","..##...##..","..........."],
"bo2":  ["..#######..",".#########.",".#########.",".#xx###xx#.",".#xx###xx#.",".####x####.","..#######..","...#x#x#...","...#x#x#...","...#####...","..........."],
"smash":["...#####...","..###x###..",".####x####.","#####x#####","#####x#####","xxxxxxxxxxx","#####x#####",".####x####.","..###x###..","...##x##...","..........."],
"cs2":  [".....#.....",".....#.....","...#####...","..#..#..#..","..#.....#..","####.o.####","..#.....#..","..#..#..#..","...#####...",".....#.....",".....#....."],
"lol":  [".........##","........###",".......###.","......###..",".....###...",".o..###....",".oo###.....","..ooo......","..ooo......",".oo.oo.....","oo........."],
"dart": ["...#####...","..#xxxxx#..",".#x#####x#.","#x##xxx##x#","#x#x###x#x#","#x#x#o#x#x#","#x#x###x#x#","#x##xxx##x#",".#x#####x#.","..#xxxxx#..","...#####..."],
"cr":   ["...........",".....o.....","o...ooo...o","oo..ooo..oo","ooo.ooo.ooo","ooooooooooo","ooooooooooo","oo#ooxoo#oo","ooooooooooo","ooooooooooo","..........."],
"rl":   ["...#####...","..##xxx##..",".###xxx###.","#x###x###x#","xx###x###xx","xx#xx#xx#xx","x###.#.###x","#x#######x#",".#xx###xx#.","..#xx#xx#..","...#####..."],
}
COURONNE = ["o...o...o","oo..o..oo","oo.ooo.oo","ooooooooo","ooooooooo","o#oo#oo#o","ooooooooo"]

V = {}          # (x, y, z) -> bloc
FRAGILES = {}   # posés en dernier (lanternes)
def p(x, y, z, b): V[(int(x), int(y), int(z))] = b
def boite(x0, y0, z0, x1, y1, z1, b):
    for x in range(min(x0,x1), max(x0,x1)+1):
        for y in range(min(y0,y1), max(y0,y1)+1):
            for z in range(min(z0,z1), max(z0,z1)+1): p(x, y, z, b)
def alea(*n):
    h = 2166136261
    for v in n: h = ((h ^ (int(v) & 0xffffffff)) * 16777619) & 0xffffffff
    h ^= h >> 13; h = (h * 0x5bd1e995) & 0xffffffff; h ^= h >> 15
    return h / 0xffffffff
def lisse(a, n, g):         # bruit doux et périodique, pour les roches
    a = a * n; i = math.floor(a); f = a - i; f = f*f*(3-2*f)
    return alea(i % n, g)*(1-f) + alea((i+1) % n, g)*f

def roche(cx, cz, haut, r, prof, graine, dessus="grass_block"):
    """Île flottante : cône rocheux renversé, qui rentre vers le centre dès le dessous."""
    n = int(r) + 1
    for x in range(-n, n+1):
        for z in range(-n, n+1):
            d = math.hypot(x, z); a = (math.atan2(z, x)/(2*math.pi)) % 1
            if d > r: continue
            k = 1 - d/r
            h = prof * (0.12 + 0.88*k**0.8) * (0.62 + 0.6*lisse(a, 9, graine)) * (0.8 + 0.4*alea(x//2, z//2, graine))
            if k < .12: h = min(h, 3 + 3*alea(x, z, graine))
            for i in range(int(h) + 1):
                y = haut - i
                if i == 0: b = dessus
                elif i < 3: b = "dirt" if dessus == "grass_block" else "stone"
                else:
                    t = i/prof + (alea(x, y, z)-.5)*.16
                    b = "stone" if t < .3 else ("andesite" if t < .45 else ("tuff" if t < .7 else "deepslate"))
                p(cx+x, y, cz+z, b)

# ---------- terrain de combat ----------
R = 23.4
def terrain():
    roche(0, 0, 97, 22.4, 44, 7, "stone")
    for x in range(-24, 25):
        for z in range(-24, 25):
            ax, az, d = abs(x), abs(z), math.hypot(x, z)
            if d > R: continue
            for y in (98, 99): p(x, y, z, "polished_diorite" if d > R-1.2 and y == 99 else "tuff_bricks")
            a = math.degrees(math.atan2(ax, az))            # 0 = nord/sud, 90 = départs
            b = "tuff_bricks" if (int(d) + (a > 45)) % 2 else "polished_tuff"
            if d > 21.6: b = "smooth_quartz"
            elif 19.9 < d <= 20.9: b = "waxed_oxidized_cut_copper"
            if 7.6 < d <= 9.6:                               # anneau aux dix couleurs
                k = int(((math.degrees(math.atan2(z, x)) - 18) % 360 + 18) // 36) % 10
                b = JOUEURS[k][1] + "_concrete"
            elif 9.6 < d <= 10.5: b = "gold_block"
            ds = math.hypot(ax-17, az)                       # éventails des départs
            if ds <= 4.6:
                cote = "red" if x < 0 else "blue"
                b = "smooth_quartz" if 3.4 < ds else f"{cote}_concrete"
                if ds < 1.2: b = "gold_block"
            if 13.4 <= d <= 17.4 and a < 29 and ax > 1: b = "lava"
            p(x, 100, z, b)
            if d <= 6.5: p(x, 101, z, "green_concrete" if d <= 5.7 else "gold_block")
            elif d <= 7.6: p(x, 101, z, "smooth_quartz_slab[type=bottom]")
    for i, l in enumerate(COURONNE):                         # couronne lue depuis les spectateurs et le salon
        for j, c in enumerate(l):
            if c != ".": p(4-j, 101, 3-i, "gold_block" if c == "o" else "white_concrete")
    # abris, tous en quatre exemplaires
    for sx in (-1, 1):
        boite(sx*12, 101, -2, sx*12, 102, 2, "polished_diorite")
        for z in (-2, 2): boite(sx*12, 101, z, sx*12, 102, z, "chiseled_quartz_block")
        boite(sx*12, 101, -1, sx*12, 101, 1, ("red" if sx < 0 else "blue") + "_concrete")
        p(sx*12, 102, 0, "gold_block")
        for sz in (-1, 1):
            boite(sx*9, 101, sz*10, sx*10, 101, sz*11, "gold_block")
            boite(sx*9, 102, sz*10, sx*10, 108, sz*11, "quartz_pillar")
            boite(sx*9, 109, sz*10, sx*10, 109, sz*11, "gold_block")
            boite(sx*9, 110, sz*10, sx*10, 110, sz*11, "shroomlight")
            boite(sx*16, 101, sz*9, sx*16, 102, sz*10, "polished_diorite")
            p(sx*15, 101, sz*10, "polished_diorite"); p(sx*15, 101, sz*9, "smooth_quartz_slab[type=bottom]")
            p(sx*5, 101, sz*13, "chiseled_quartz_block")
    for x in range(-24, 25):                                 # créneaux du bord : trouées régulières
        for z in range(-24, 25):
            ax, az, d = abs(x), abs(z), math.hypot(x, z)
            a = math.degrees(math.atan2(ax, az))
            if R-1 < d <= R and a > 32 and int((a-32)//7.25) % 2 == 0: p(x, 101, z, "chiseled_quartz_block")

# ---------- rois géants ----------
def segment(q, a, b):
    ab = [b[i]-a[i] for i in range(3)]; l = sum(c*c for c in ab) or 1
    t = max(0, min(1, sum((q[i]-a[i])*ab[i] for i in range(3))/l))
    return math.dist(q, [a[i]+ab[i]*t for i in range(3)]), t

def roi(cote):
    """cote -1 = rouge (x négatif), +1 = bleu. Repère : u vers le centre, h hauteur, v largeur."""
    s, base = cote, 83
    coul = "red" if s < 0 else "blue"
    roche(s*50, 0, base-1, 15.5, 34, 21, "grass_block")
    def q(u, h, v, b): p(s*(50-u), base+h, v, b)
    for u in range(-6, 13):                                  # socle
        for v in range(-10, 11):
            q(u, 0, v, "polished_tuff")
    cuivre = lambda u,h,v: "waxed_oxidized_copper" if alea(u,h,v) > .16 else "waxed_weathered_copper"
    for h in range(1, 47):
        for u in range(-6, 13):
            for av in range(0, 17):
                pt = (u, h, av); b = None
                # bottes et jambes
                d, t = segment(pt, (0, 1, 4.6), (0, 17, 4))
                if d < 2.9 + .8*t: b = "gold_block" if 9 <= h <= 10 else cuivre(u,h,av)
                if h <= 3 and -3 <= u <= 5 and 2 <= av <= 7: b = "waxed_oxidized_cut_copper"
                # jupe d'armure, torse, épaules
                if 14 <= h <= 21:
                    e = (21-h)/7
                    if (u/(4.2+1.4*e))**2 + (av/(6.4+2.2*e))**2 < 1:
                        b = "gold_block" if h == 14 else ("waxed_oxidized_cut_copper" if av % 3 else "waxed_weathered_cut_copper")
                if 21 <= h <= 23 and (u/4.6)**2 + (av/6.7)**2 < 1: b = "gold_block"
                if 23 < h <= 35:
                    e = (h-23)/12
                    if (u/(4.3+.8*math.sin(e*3)))**2 + (av/(6.4+2.6*e))**2 < 1: b = cuivre(u,h,av)
                if math.dist(pt, (0, 33.5, 10)) < 4.5: b = "gold_block" if h <= 31 else "waxed_oxidized_cut_copper"
                # bras repliés sur la garde de l'épée
                d1, _ = segment(pt, (0, 32, 11), (3, 24, 11.5)); d2, _ = segment(pt, (3, 24, 11.5), (8.6, 25.5, 1.5))
                if d1 < 2.5 or d2 < 2.2: b = cuivre(u,h,av)
                if math.dist(pt, (3, 24, 11.5)) < 2.7 : b = "gold_block"
                if math.dist(pt, (9, 26, 1)) < 2.5: b = "waxed_weathered_cut_copper"
                # tête et heaume
                if 35 <= h <= 37 and math.hypot(u, av) < 3: b = "gold_block"
                if 37 <= h <= 45 and abs(u) <= 4 and av <= 4 and not (abs(u) == 4 and av == 4): b = cuivre(u,h,av)
                if b:
                    q(u, h, av, b); q(u, h, -av, b)
    for h in (41, 42):                                       # regard lumineux dans la fente du heaume
        for v in range(-3, 4): q(4, h, v, "black_concrete")
    for v in (-2, 2): q(4, 41, v, "shroomlight"); q(4, 42, v, "shroomlight")
    for h in range(37, 41): q(4, h, 0, "black_concrete"); q(5, h, 0, "air")
    for h in range(37, 46): q(5, h, 0, "gold_block" if h > 42 else "air")
    for u in range(-6, 7):                                   # couronne
        for v in range(-6, 7):
            d = math.hypot(u, v)
            if 4.4 < d <= 5.7:
                k = round(math.degrees(math.atan2(v, u))/45) % 8
                ecart = abs(((math.degrees(math.atan2(v, u)) - k*45 + 180) % 360) - 180)
                for h in range(45, 48): q(u, h, v, "gold_block")
                if ecart < 14: q(u, 48, v, "gold_block"); q(u, 49, v, "gold_block")
                if ecart < 6: q(u, 50, v, coul + "_concrete"); q(u, 46, v, "emerald_block")
    for h in range(1, 23):                                   # épée plantée
        for v in range(-1, 2):
            q(10, h, v, "smooth_quartz" if v else "gold_block")
        q(9, h, 0, "smooth_quartz"); q(11, h, 0, "smooth_quartz")
    boite(s*41, base+23, -6, s*39, base+24, 6, "gold_block")
    for v in (-6, 6): boite(s*41, base+22, v, s*39, base+25, v, "gold_block")
    boite(s*40, base+25, 0, s*40, base+29, 0, "gold_block"); boite(s*41, base+29, -1, s*39, base+30, 1, "emerald_block")
    for h in range(1, 37):                                   # cape à plis
        e = 1 - h/36; larg = 7.5 + 5.5*e
        for v in range(-13, 14):
            if abs(v) > larg: continue
            u = -5 - round(3.2*e**1.3 + 1.1*math.sin(v*1.25))
            bord = abs(v) > larg-1 or h == 1
            q(u, h, v, "gold_block" if bord else f"{coul}_{'concrete' if v % 3 else 'wool'}")
            q(u+1, h, v, f"{coul}_wool")

# ---------- stèles des dix royaumes ----------
STELES = [(-36,40),(-18,45),(0,48),(18,45),(36,40)]
def place(i):               # cinq au nord, cinq au sud
    x, z = STELES[i % 5]
    return (x, -z, 1) if i < 5 else (-x, z, -1)
def steles():
    for i, (nom, coul, jeu) in enumerate(JOUEURS):
        cx, cz, s = place(i)                                 # s : direction de la face (vers le centre)
        roche(cx, cz, 82, 9.4, 24, 40+i, "grass_block")
        boite(cx-7, 83, cz-3, cx+7, 83, cz+3, "polished_tuff")
        for x in range(-7, 8):
            for y in range(84, 122):
                ogive = 121 - max(0, abs(x)-0)*1.05 if abs(x) < 6 else 115
                if y > ogive: continue
                bord = abs(x) >= 6 or y > ogive-1.6
                for z in (-1, 0, 1):
                    b = "smooth_quartz" if bord else f"{coul}_concrete"
                    if abs(x) == 7 and y > 113: b = "gold_block"
                    if abs(x) == 7 and y < 113 and y % 6 == 0: b = "gold_block"
                    if not bord and y in (97, 98) : b = "gold_block" if y == 98 else b
                    p(cx+x, y, cz+z, b)
        for j, l in enumerate(EMBLEMES[jeu]):                # emblème en relief d'un bloc
            for k, c in enumerate(l):
                if c == ".": continue
                b = {"#":"white_concrete","o":"gold_block","x":"black_concrete"}[c]
                p(cx + s*(k-5), 114-j, cz + s*2, b)
        for k in (-1, 0, 1):                                 # rayon de lumière au sommet
            for z in (-1, 0, 1): p(cx+k, 121, cz+z, "iron_block")
        for y in range(122, 124): 
            for k in (-1, 1): p(cx+k, y, cz, "gold_block")
        p(cx, 122, cz, "beacon"); p(cx, 123, cz, f"{coul}_stained_glass")
        for x in (-4, 0, 4):
            for y in (87, 95, 105, 114): lum(cx+x, y, cz+s*4)
        for x in (-6, 6): p(cx+x, 84, cz+s*3, "shroomlight")

# ---------- nom géant ----------
def lettres():
    for s in (-1, 1):
        for i, c in enumerate("DUEL"):
            for j, l in enumerate(F5[c]):
                for k, v in enumerate(l):
                    if v == "0": continue
                    u = -47 + i*12 + k*2                     # de gauche à droite, vu du centre
                    for a in (0, 1):
                        for h in (0, 1):
                            x = (u+a) * (-s); y = 144 - j*2 - h
                            p(x, y, s*60, "gold_block"); p(x, y, s*61, "gold_block"); p(x, y, s*62, "green_concrete")
        for x in range(-46, 47, 6):
            for y in (132, 138, 144): lum(x, y, s*57)

# ---------- salon dans la couronne ----------
def salon():
    for x in range(-14, 15):
        for z in range(-14, 15):
            d = math.hypot(x, z); an = math.degrees(math.atan2(z, x)) % 360
            k = int(an // 36); ecart = abs(an - 18 - 36*k)   # dix pointes, à 18, 54, 90...
            if 10.6 < d <= 13.2:
                for y in range(124, 131):
                    b = "gold_block"
                    if y == 124 or y == 130: b = "smooth_quartz"
                    if y in (126, 127, 128) and ecart < 5: b = JOUEURS[k][1] + "_concrete"
                    if y == 127 and ecart > 14: b = "emerald_block"
                    p(x, y, z, b)
            if 11.3 < d <= 12.7:
                for y in range(131, 140):
                    if ecart*math.pi/180*12 < 3.3*(1-(y-131)/8.5): p(x, y, z, "gold_block")
            if d <= 10.6 and max(abs(x), abs(z)) > 5:
                p(x, 130, z, "gold_block" if ecart < 3 else "green_stained_glass")
    for k in range(10):
        a = math.radians(18+36*k); x, z = round(12*math.cos(a)), round(12*math.sin(a))
        boite(x-1, 140, z-1, x+1, 142, z+1, JOUEURS[k][1] + "_concrete")
        for dx in (-1, 1):
            for dz in (-1, 1): 
                for y in (140, 142): V.pop((x+dx, y, z+dz), None)
        for r, y in ((15, 127), (15, 134), (9, 133)): lum(round(r*math.cos(a)), y, round(r*math.sin(a)))
    boite(-5, 130, -5, 5, 135, 5, "barrier")
    boite(-4, 131, -4, 4, 134, 4, "air")
    boite(-4, 130, -4, 4, 130, 4, "glass")
    boite(-3, 130, -1, -2, 130, 1, "red_concrete"); boite(2, 130, -1, 3, 130, 1, "blue_concrete")
    p(0, 130, 3, "gold_block"); FRAGILES[(0, 131, 3)] = "stone_button[face=floor]"

def lum(x, y, z):
    if (x, y, z) not in V: V[(x, y, z)] = "light[level=15]"
def eclairage():
    for s in (-1, 1):
        for h in range(4, 52, 7):
            for v in (-12, 0, 12): lum(s*35, 83+h, v)
            for v in (-15, 15): lum(s*50, 83+h, v)
            lum(s*62, 83+h, 0)
    for k in range(12):
        a = math.radians(30*k+15)
        for r, y in ((19, 105), (11, 106), (24, 90)): lum(round(r*math.cos(a)), y, round(r*math.sin(a)))

def textes():
    """Noms et consignes : textes flottants, refaits à chaque construction."""
    c = ["kill @e[type=text_display,tag=ch_decor]"]
    def t(x, y, z, ang, taille, txt, coul, pivote="fixed"):
        c.append(f'summon text_display {x} {y} {z} {{Tags:["ch_decor"],billboard:"{pivote}",Rotation:[{ang}f,0f],view_range:6f,'
                 f'brightness:{{sky:15,block:15}},background:0,shadow:1b,text:{{text:"{txt}",color:"{coul}",bold:true}},'
                 f'transformation:{{translation:[0f,0f,0f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],scale:[{taille}f,{taille}f,{taille}f]}}}}')
    for i, (nom, coul, jeu) in enumerate(JOUEURS):
        cx, cz, s = place(i)
        t(cx+.5, 100.4, cz+.5+s*1.6, 0 if s > 0 else 180, 8 if len(nom) < 6 else 6.4, nom.upper(), "white")
    t(-2, 133.2, .5, 0, 1.2, "ROUGE", "red", "center"); t(3, 133.2, .5, 0, 1.2, "BLEU", "blue", "center")
    t(.5, 132.2, 3.5, 0, .8, "LANCER LE DUEL", "gold", "center")
    return c

def commandes(blocs):
    """Regroupe les blocs identiques en pavés (« fill »)."""
    reste, c = dict(blocs), []
    for (x, y, z) in sorted(blocs, key=lambda k: (k[1], k[2], k[0])):
        if (x, y, z) not in reste: continue
        b = reste[(x, y, z)]
        X = x
        while reste.get((X+1, y, z)) == b: X += 1
        Z = z
        while all(reste.get((i, y, Z+1)) == b for i in range(x, X+1)): Z += 1
        Y = y
        while all(reste.get((i, Y+1, j)) == b for i in range(x, X+1) for j in range(z, Z+1)): Y += 1
        for i in range(x, X+1):
            for h in range(y, Y+1):
                for j in range(z, Z+1): del reste[(i, h, j)]
        c.append(f"setblock {x} {y} {z} {b}" if (x,y,z) == (X,Y,Z) else f"fill {x} {y} {z} {X} {Y} {Z} {b}")
    return c

def dessiner():
    V.clear(); FRAGILES.clear()
    terrain(); roi(-1); roi(1); steles(); lettres(); salon(); eclairage()
    for k in [k for k, b in V.items() if b == "air"]: del V[k]
    return V

def fonctions():
    """Renvoie {nom de fonction: texte} : effacement de l'ancien décor, puis construction en étapes."""
    dessiner()
    efface = []
    for y in range(40, 160, 8):
        for x in range(-ZONE, ZONE, 48):
            for z in range(-ZONE, ZONE, 48):
                efface.append(f"fill {x} {y} {z} {x+47} {y+7} {z+47} air")
    solides = {k: b for k, b in V.items() if b not in ("lava", "beacon")}
    c = commandes(solides) + commandes({k: b for k, b in V.items() if b in ("lava", "beacon")})
    c += [f"setblock {x} {y} {z} {b}" for (x, y, z), b in FRAGILES.items()]
    pas = 2500; blocs = [c[i:i+pas] for i in range(0, len(c), pas)]
    f = {"efface": "\n".join(efface)}
    for i, b in enumerate(blocs):
        suite = f"schedule function duel:build_{i+1} 1t" if i+1 < len(blocs) else "function duel:build_fin"
        f[f"build_{i}"] = "\n".join(b + [suite])
    f["build"] = f"""execute unless score #decor ch_var matches {VERSION} run function duel:efface
schedule function duel:build_0 1t"""
    f["build_fin"] = "\n".join(textes() + ["setworldspawn 0 131 0", "time set midnight", "weather clear",
                                            f"scoreboard players set #decor ch_var {VERSION}"])
    return f
