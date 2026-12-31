#!/usr/bin/env python3
"""Contrôle des liens et des QR codes d'un livrable.
Usage : uv run --no-project --with pymupdf --with pillow --with zxing-cpp --with python-pptx \
          python -I scripts/controle-liens.py <fichier.pdf|.pptx|.html|.png|.jpg|url> [--sans-reseau]
Relève chaque lien et chaque QR code avec sa page, ouvre l'adresse et affiche où elle mène (adresse finale, titre).
Le script ne sait pas quelle destination est la bonne : la comparer à la demande de l’utilisateur. Ne modifie rien.
Sortie : 0 = rien d'anormal, 1 = au moins une ALERTE, 2 = usage ou fichier illisible."""
import html, io, json, os, re, subprocess, sys, tempfile
import urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit

args = [a for a in sys.argv[1:] if a != "--sans-reseau"]
reseau = "--sans-reseau" not in sys.argv
if len(args) != 1:
    sys.exit(print(__doc__) or 2)
cible = args[0]
est_url = bool(re.match(r"https?://", cible, re.I))
if not est_url and not os.path.isfile(cible):
    sys.exit(print("Fichier introuvable : " + cible) or 2)
ext = "url" if est_url else Path(cible).suffix.lower()

import zxingcpp
from PIL import Image
Image.MAX_IMAGE_PIXELS = 300_000_000
trouves = {}   # (type, adresse) -> emplacements
notes = []
SUSPECTS = re.compile(r"(^|\.)(claude\.(ai|com)|anthropic\.com|example\.(com|org))$")

def ajoute(genre, adresse, ou):
    lieux = trouves.setdefault((genre, (adresse or "").strip()), [])
    if ou not in lieux:
        lieux.append(ou)

def qr(image, ou):
    for c in zxingcpp.read_barcodes(image.convert("RGB")):
        if "QR" in str(c.format).upper():
            ajoute("QR", c.text, ou)

def lire_pdf():
    import pymupdf
    doc = pymupdf.open(cible)
    for i, page in enumerate(doc, 1):
        for l in page.get_links():
            if l.get("uri"):
                ajoute("lien", l["uri"], f"p. {i}")
            elif l["kind"] == pymupdf.LINK_GOTO and not 0 <= l.get("page", -1) < len(doc):
                ajoute("interne", "page inexistante", f"p. {i}")
        # 200 ppp, plafonné à 5000 px pour les grands formats
        z = min(200 / 72, 5000 / max(page.rect.width, page.rect.height))
        p = page.get_pixmap(matrix=pymupdf.Matrix(z, z), alpha=False)
        qr(Image.frombytes("RGB", (p.width, p.height), p.samples), f"p. {i}")

def lire_pptx():
    from pptx import Presentation
    for i, d in enumerate(Presentation(cible).slides, 1):
        for r in d.part.rels.values():
            if r.reltype.endswith("/hyperlink") and r.is_external:
                ajoute("lien", r.target_ref, f"diapo {i}")
            elif r.reltype.endswith("/image") and not r.is_external:
                try:
                    qr(Image.open(io.BytesIO(r.target_part.blob)), f"diapo {i}")
                except Exception:
                    notes.append(f"diapo {i} : une image illisible ici (SVG, EMF…), QR non cherché dedans")
    notes.append("PPTX : QR cherchés dans les images insérées ; un QR dessiné en formes se contrôle sur l'export PDF")

def lire_page():
    racine = Path(__file__).resolve().parent.parent
    js = r"""
const [mod, url, png] = process.argv.slice(1);
const { chromium } = require(mod);
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    await p.goto(url, { waitUntil: 'load', timeout: 45000 });
    await p.waitForTimeout(2000);
    const l = await p.evaluate(() => [...document.querySelectorAll('a')].map((a) => {
      const brut = a.getAttribute('href'), t = (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 40);
      let ancre = null;
      if (brut && brut.startsWith('#') && brut.length > 1 && !/^#[/!]/.test(brut)) {
        const id = decodeURIComponent(brut.slice(1));
        ancre = id === 'top' || !!document.getElementById(id) || document.getElementsByName(id).length > 0;
      }
      return { brut, href: a.href, t, ancre };
    }));
    await p.screenshot({ path: png, fullPage: true });
    console.log(JSON.stringify(l));
  } finally { await b.close(); }
})().catch((e) => { console.error(e.message); process.exit(1); });
"""
    url = cible if est_url else Path(cible).resolve().as_uri()
    with tempfile.TemporaryDirectory() as t:
        png = os.path.join(t, "page.png")
        r = subprocess.run(["node", "-e", js, str(racine / ".claude/skills/print-marketing/node_modules/playwright"), url, png],
                           capture_output=True, text=True, timeout=120)
        if r.returncode:
            raise RuntimeError(r.stderr.strip()[:300])
        for l in json.loads(r.stdout):
            ou = f"« {l['t'] or 'sans texte'} »"
            if l["ancre"] is False:
                ajoute("interne", f"ancre absente {l['brut']}", ou)
            elif l["ancre"] is None:
                vide = l["brut"] in (None, "", "#") or l["brut"].lower().startswith("javascript:")
                ajoute("lien", "" if vide else l["href"], ou)
        qr(Image.open(png), "page")
    notes.append("Page : seuls les liens <a> et les QR visibles à l'arrivée sont vus, pas ceux qui apparaissent après un clic")

def teste(adresse):
    """-> (niveau, explication)"""
    if not adresse:
        return "ALERTE", "lien vide"
    s = urlsplit(adresse)
    if s.scheme in ("mailto", "tel", "sms"):
        ok = re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", s.path) if s.scheme == "mailto" else re.fullmatch(r"[+\d][\d\s().-]{2,}", s.path)
        return ("OK", "format correct, destinataire à relire") if ok else ("ALERTE", "adresse ou numéro mal formé")
    if s.scheme == "file":
        return ("OK", "fichier local présent") if ext in (".html", ".htm") and os.path.exists(urllib.request.url2pathname(s.path)) else ("ALERTE", "chemin local, ne marchera pas chez le destinataire")
    if s.scheme not in ("http", "https"):
        return "À VOIR", "pas une adresse web"
    h = s.hostname or ""
    if h == "localhost" or h.endswith((".local", ".ts.net")) or re.match(r"(127|10|192\.168|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.", h):
        return "ALERTE", "adresse privée, inaccessible au destinataire"
    if SUSPECTS.search(h):
        return "ALERTE", "pointe vers Claude ou un site d'exemple, voulu ?"
    if re.search(r"unsubscribe|desinscri|désinscri|confirm|delete|supprim|logout|token=", adresse, re.I):
        return "À VOIR", "non ouvert : l'ouvrir pourrait déclencher une action"
    if not reseau:
        return "À VOIR", "non testé (sans réseau)"
    try:
        q = urllib.request.Request(adresse, headers={"User-Agent": "Mozilla/5.0 (compatible; link-check)"})
        with urllib.request.urlopen(q, timeout=15) as r:
            corps, final = r.read(200_000).decode("utf-8", "replace"), r.url
    except urllib.error.HTTPError as e:
        return ("ALERTE", f"erreur {e.code}") if e.code in (404, 410) or e.code >= 500 else ("À VOIR", f"le site refuse le contrôle ({e.code}), à ouvrir dans un navigateur")
    except Exception as e:
        return "ALERTE", f"ne s'ouvre pas ({str(getattr(e, 'reason', e))[:80]})"
    m = re.search(r"<title[^>]*>(.*?)</title>", corps, re.I | re.S)
    titre = " ".join(html.unescape(m.group(1)).split())[:80] if m else "sans titre"
    suite = f"mène à {final} — " if final.rstrip("/") != adresse.rstrip("/") else ""
    hote = urlsplit(final).hostname or ""
    if SUSPECTS.search(hote):
        return "ALERTE", f"{suite}« {titre} » : pointe vers Claude ou un site d'exemple, voulu ?"
    return "OK", f"{suite}« {titre} »"

try:
    if ext == ".pdf": lire_pdf()
    elif ext == ".pptx": lire_pptx()
    elif ext in (".html", ".htm", "url"): lire_page()
    elif ext in (".png", ".jpg", ".jpeg", ".webp"): qr(Image.open(cible), "image")
    else: sys.exit(print("Format non pris en charge : " + ext) or 2)
except Exception as e:
    sys.exit(print(f"ERREUR : contrôle impossible, ne pas conclure OK ({e})") or 2)

print(f"== Liens et QR codes : {cible}")
externes = [k for k in trouves if k[0] != "interne"]
with ThreadPoolExecutor(8) as ex:
    res = dict(zip(externes, ex.map(lambda k: teste(k[1]), externes)))
alertes = 0
for k, lieux in trouves.items():
    niveau, quoi = res.get(k, ("ALERTE", "ne mène nulle part"))
    alertes += niveau == "ALERTE"
    plus = f" (+{len(lieux) - 5})" if len(lieux) > 5 else ""
    print(f"[{niveau}] {k[0]} {', '.join(lieux[:5])}{plus} : {k[1] or '(vide)'} → {quoi}")
print(f"-- {sum(k[0] == 'QR' for k in trouves)} QR lu(s), {sum(k[0] != 'QR' for k in trouves)} lien(s) distinct(s), {alertes} alerte(s)")
for n in dict.fromkeys(notes):
    print("Note : " + n)
print("Un QR visible sur la capture mais absent de cette liste = illisible : à signaler comme défaut.")
sys.exit(1 if alertes else 0)
