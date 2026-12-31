# /// script
# requires-python = ">=3.11,<3.13"
# dependencies = ["librosa", "scipy", "numpy"]
# ///
"""Calage d'un film sur sa musique. Méthode adaptée de video-shotcraft (Apache-2.0, voir LICENSE).

  uv run --no-project calage.py analyse musique.mp3 [-o beat_data.json] [--fps 30]
  uv run --no-project calage.py verifie film.mp4 --coupes 2.0,4.0,6.5 [--fps 30] [--division 1]
  (sans --coupes : les coupes franches sont détectées dans l'image par FFmpeg)
"""
import argparse, json, re, subprocess, sys, tempfile
from pathlib import Path

import librosa
import numpy as np

SR, HOP = 22050, 256


def son(fichier):
    """Piste son en mono, décodée par FFmpeg (audio ou vidéo)."""
    with tempfile.TemporaryDirectory() as d:
        wav = str(Path(d) / "son.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-i", str(Path(fichier).resolve()), "-vn",
                        "-ac", "1", "-ar", str(SR), wav], check=True)
        return librosa.load(wav, sr=SR)[0]


def mesure(y):
    perc = librosa.effects.percussive(y)
    env = librosa.onset.onset_strength(y=perc, sr=SR, hop_length=HOP)
    attaques = librosa.onset.onset_detect(onset_envelope=env, sr=SR, hop_length=HOP, units="time")
    _, temps = librosa.beat.beat_track(onset_envelope=env, sr=SR, hop_length=HOP,
                                       tightness=400, units="time")
    forces = env[np.minimum(librosa.time_to_frames(attaques, sr=SR, hop_length=HOP), len(env) - 1)]
    res = {"attaques": attaques, "forces": forces, "grille": None}
    if len(temps) < 8:
        return res
    # Droite t = t0 + i*T ; l'indice tient compte des temps sautés par le détecteur.
    pas = np.median(np.diff(temps))
    i = np.concatenate([[0], np.cumsum(np.maximum(1, np.round(np.diff(temps) / pas)))])
    T, t0 = np.polyfit(i, temps, 1)
    t0 %= T
    grille = np.arange(t0, len(y) / SR, T)
    ecarts = np.array([np.abs(attaques - g).min() for g in grille]) if len(attaques) else np.array([1.0])
    touche = ecarts <= 0.035
    residu = temps - np.polyval(np.polyfit(i, temps, 1), i)
    res["grille"] = {
        "bpm": 60 / T, "t0": float(t0), "T": float(T), "temps": grille,
        "residu_max_ms": float(np.abs(residu).max() * 1000),
        "part_sur_attaque": float(touche.mean()),
        "ecart_moyen_ms": float(ecarts[touche].mean() * 1000) if touche.any() else None,
    }
    # Régulière = on peut compter en temps ; sinon on cale sur les accents réels.
    res["grille"]["fiable"] = bool(res["grille"]["residu_max_ms"] <= 30 and touche.mean() >= 0.8)
    return res


def accents(attaques, forces, n=12, ecart=2.0):
    """Les attaques les plus fortes, espacées d'au moins `ecart` secondes."""
    pris = []
    for k in np.argsort(forces)[::-1]:
        if all(abs(attaques[k] - t) >= ecart for t, _ in pris):
            pris.append((float(attaques[k]), float(forces[k] / forces.max())))
        if len(pris) == n:
            break
    return sorted(pris)


def analyse(a):
    y = son(a.fichier)
    m = mesure(y)
    if not len(m["attaques"]):
        sys.exit("Aucune attaque détectée : calage impossible sur ce son.")
    g = m["grille"]
    forts = accents(m["attaques"], m["forces"])
    print(f"Durée {len(y) / SR:.1f} s")
    if g:
        print(f"Tempo {g['bpm']:.2f} BPM, premier temps {g['t0']:.3f} s, un temps = {g['T']:.4f} s")
        print(f"Résidu max {g['residu_max_ms']:.0f} ms, {g['part_sur_attaque']:.0%} des temps sur une attaque")
    print("GRILLE FIABLE : couper sur des temps entiers." if g and g["fiable"]
          else "GRILLE NON FIABLE : caler sur les accents ci-dessous, pas sur le tempo.")
    print("Accents les plus forts (seconde, image, force) :")
    for t, f in forts:
        print(f"  {t:8.3f}  {round(t * a.fps):6d}  {f:.2f}")
    if g:
        g = {**g, "temps": [float(t) for t in g["temps"]]}
    Path(a.sortie).write_text(json.dumps({
        "fps": a.fps, "grille": g, "accents": [{"t": t, "force": f} for t, f in forts],
        "attaques": [float(t) for t in m["attaques"]]}, indent=1))
    print(f"Écrit : {a.sortie}")


def coupes_image(fichier, seuil):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(Path(fichier).resolve()), "-an", "-vf",
                        f"select='gt(scene,{seuil})',showinfo", "-f", "null", "-"],
                       capture_output=True, text=True, check=True)
    return [float(x) for x in re.findall(r"pts_time:([0-9.]+)", r.stderr)]


def verifie(a):
    coupes = ([float(x) for x in a.coupes.split(",")] if a.coupes
              else coupes_image(a.fichier, a.seuil))
    if not coupes:
        sys.exit("Aucune coupe trouvée (fondus ?) : donner les instants avec --coupes.")
    m = mesure(son(a.fichier))
    g = m["grille"]
    if g and g["fiable"]:
        cibles = np.arange(g["t0"], max(coupes) + g["T"], g["T"] / a.division)
        repere = "temps"
    else:
        cibles, repere = m["attaques"], "attaque"
    if not len(cibles):
        sys.exit("Aucun repère dans le son du film.")
    ecarts = [(t, float(cibles[np.abs(cibles - t).argmin()])) for t in coupes]
    ecarts = [(t, c, (t - c) * a.fps) for t, c in ecarts]
    print(f"Repère : {repere}. Écart en images à {a.fps} i/s (positif = coupe en retard).")
    for t, c, e in ecarts:
        print(f"  coupe {t:8.3f}  {repere} {c:8.3f}  écart {e:+6.2f}  {'OK' if abs(e) <= 3 else 'À CORRIGER'}")
    faux = sum(abs(e) > 3 for *_, e in ecarts)
    print(f"{len(ecarts) - faux}/{len(ecarts)} coupes à 3 images ou moins, écart médian "
          f"{np.median([e for *_, e in ecarts]):+.2f}")
    sys.exit(1 if faux else 0)


p = argparse.ArgumentParser()
s = p.add_subparsers(dest="mode", required=True)
x = s.add_parser("analyse")
x.add_argument("fichier")
x.add_argument("-o", "--sortie", default="beat_data.json")
x.add_argument("--fps", type=float, default=30)
x = s.add_parser("verifie")
x.add_argument("fichier")
x.add_argument("--coupes")
x.add_argument("--fps", type=float, default=30)
x.add_argument("--division", type=int, default=1, help="2 = coupes admises sur les demi-temps")
x.add_argument("--seuil", type=float, default=0.3)
a = p.parse_args()
{"analyse": analyse, "verifie": verifie}[a.mode](a)
