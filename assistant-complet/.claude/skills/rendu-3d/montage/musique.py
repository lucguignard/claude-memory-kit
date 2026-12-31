# Musique originale synthétisée (aucun échantillon externe), calée sur les coupes du montage.
# python3 musique.py <sortie.wav> <nb images> <cuts.json>     FPS=25 et TIC=1 (un tic par seconde) en variables d'environnement
import sys, os, wave, json, numpy as np
from scipy.signal import lfilter, fftconvolve
if len(sys.argv) < 4: sys.exit('usage : python3 musique.py <sortie.wav> <nb images> <cuts.json>')
OUT, NF = sys.argv[1], int(sys.argv[2]); SR = 48000; FPS = float(os.environ.get('FPS', 25))
D = NF / FPS + 0.5; N = int(D * SR); t = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)
def at(s): return int(s * SR)
def add(sig, s, pan=0.0, g=1.0):
    i = at(s); n = min(len(sig), N - i)
    if n <= 0: return
    L[i:i+n] += sig[:n] * g * (1 - pan) ; R[i:i+n] += sig[:n] * g * (1 + pan)
def env(n, a, r):
    e = np.ones(n); na, nr = int(a*SR), int(r*SR)
    e[:na] = np.linspace(0, 1, na) ** 2; e[n-nr:] *= np.linspace(1, 0, nr) ** 2; return e
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def lp(x, a):  # filtre passe-bas simple (une pôle), a petit = sombre
    return lfilter([a], [1, a - 1], x)
# coupes (secondes) : début de chaque plan, puis fin du film
cut = np.array(json.load(open(sys.argv[3])), float)
if len(cut) < 4: sys.exit('au moins 3 plans pour caler la musique')
# 1. nappe : Dm - Bb - F - C - Dm - Bb - Gm - A, accords tenus, montée progressive
prog = [[50,57,62,65],[46,53,58,62],[53,57,60,65],[48,55,60,64],[50,57,62,65],[46,53,58,62],[43,50,55,58],[45,52,57,61]]
seg = np.linspace(max(0, cut[1] - 0.5), cut[-1] - 1, len(prog) + 1)
for k, ch in enumerate(prog):
    s0, s1 = seg[k], seg[k+1] + 1.5; n = at(s1 - s0); tt = np.arange(n) / SR
    x = np.zeros(n)
    for m in ch:
        for d in (-0.08, 0.0, 0.07):
            f = hz(m) * 2 ** (d / 12)
            for h, ga in ((1, 1), (2, .35), (3, .18), (4, .08)):
                x += ga * np.sin(2 * np.pi * f * h * tt + rng.uniform(0, 6))
    x = lp(x, 0.05 + 0.04 * k / len(prog)) * env(n, min(1.4, n/SR/3), min(1.6, n/SR/3))
    add(x, s0, pan=(-.15 if k % 2 else .15), g=0.010 * (1 + 0.6 * k / len(prog)))
# 2. basse grave tenue sous chaque accord
for k, ch in enumerate(prog):
    s0, s1 = seg[k], seg[k+1] + 0.8; n = at(s1 - s0); tt = np.arange(n) / SR
    add(np.sin(2*np.pi*hz(ch[0]-12)*tt) * env(n, min(0.8, n/SR/3), min(1.0, n/SR/3)), s0, g=0.09)
# 3. tic discret, un par seconde (TIC=1)
def tic(n=at(0.03)):
    tt = np.arange(n)/SR; return (rng.standard_normal(n) * 0.4 + np.sin(2*np.pi*3200*tt)) * np.exp(-tt*260)
if os.environ.get('TIC') == '1':
    s = 0.5
    while s < cut[-1] - 1:
        add(tic(), s, pan=0.3 if int(s) % 2 else -0.3, g=0.10); s += 1.0
# 4. impacts : grave qui chute + souffle
def boum(g=1.0):
    n = at(2.5); tt = np.arange(n)/SR
    f = 55 * np.exp(-tt * 1.5) + 32; ph = 2*np.pi*np.cumsum(f)/SR
    b = np.sin(ph) * np.exp(-tt * 1.6)
    no = lp(rng.standard_normal(n), 0.08) * np.exp(-tt * 5) * 0.6
    return (b + no) * g
for s, g in ((cut[1], 0.8), (cut[len(cut)//2], 0.6), (cut[-2], 1.0)):   # premier, milieu, dernier plan
    add(boum(g), s, g=0.55)
# 5. montées de souffle avant les grands moments
def montee(d):
    n = at(d); tt = np.arange(n)/SR; x = rng.standard_normal(n)
    y = np.zeros(n); seg_ = 4800
    for i in range(0, n, seg_):  # filtre qui s'ouvre
        a = 0.01 + 0.25 * (i / n) ** 2
        y[i:i+seg_] = lfilter([a], [1, a-1], x[i:i+seg_])
    return y * (tt / d) ** 2
# 6. cloches (sinus à déclin) : motif rare, D A F E, aux temps forts
def cloche(m, d=3.5):
    n = at(d); tt = np.arange(n)/SR; f = hz(m)
    return (np.sin(2*np.pi*f*tt) + .4*np.sin(2*np.pi*f*2.76*tt)*np.exp(-tt*3) + .2*np.sin(2*np.pi*f*5.4*tt)*np.exp(-tt*6)) * np.exp(-tt*1.3)
notes = [74, 81, 77, 76, 74, 69, 72]
for k, s in enumerate(cut[1:-1]): add(cloche(notes[k % len(notes)]), s + 0.2, pan=(-.35 if k % 2 else .35), g=0.06)
for s, d, g in ((cut[1], 1.6, 0.25), (cut[-2], 2.5, 0.35)):
    d = min(d, s)
    if d > 0.3: add(montee(d), s - d, g=g)
# 7. réverbération (réponse impulsionnelle synthétique) et finitions
ir_n = at(2.2); ir_t = np.arange(ir_n)/SR
irL = rng.standard_normal(ir_n) * np.exp(-ir_t * 3.2); irR = rng.standard_normal(ir_n) * np.exp(-ir_t * 3.2)
wL = fftconvolve(L, irL)[:N] * 0.018; wR = fftconvolve(R, irR)[:N] * 0.018
L, R = L + wL, R + wR
fin = at(max(0, D - 3.0)); fade = np.ones(N); fade[fin:] = np.linspace(1, 0, N - fin) ** 1.5
fade[:at(0.3)] = np.linspace(0, 1, at(0.3))
L *= fade; R *= fade
pk = max(np.abs(L).max(), np.abs(R).max()); L, R = np.tanh(L / pk * 1.2) * 0.89, np.tanh(R / pk * 1.2) * 0.89
st = (np.stack([L, R], 1) * 32767).astype(np.int16)
w = wave.open(OUT, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes()); w.close()
print('musique', round(D, 2), 's')
