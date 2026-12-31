#!/usr/bin/env python3
"""Promos de la semaine pour chaque magasin des profils (enseigne + ville), via Bonial.
Écrit data/promos/<enseigne>-<ville>.json : {"magasin", "jusqu", "maj", "offres": ["texte", ...]}.
Usage : python3 -I promos.py            (tous les magasins des profils)
        python3 -I promos.py --test     (affiche sans écrire)
Le magasin retenu est celui de l'enseigne le plus proche de la ville (ou de l'adresse si elle est remplie).
"""
import datetime, json, os, re, sys, unicodedata, urllib.parse, urllib.request

DIR = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(DIR, "data")
API = "https://content-viewer-be.bonial.fr/v1"
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64)"}
BONIAL = {  # enseigne du profil -> page Bonial (vérifiées le 2026-11-12)
    "intermarche": "Intermarche", "e-leclerc": "E-Leclerc", "carrefour": "Carrefour",
    "carrefour-market": "Carrefour-Market", "super-u": "Super-U", "hyper-u": "Hyper-U",
    "auchan": "Auchan", "lidl": "Lidl", "aldi": "Aldi", "monoprix": "Monoprix",
    "netto": "Netto", "grand-frais": "Grand-Frais",
}


def slug(t):
    t = unicodedata.normalize("NFD", str(t or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def get(url, brut=False):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read().decode("utf-8", "ignore") if brut else json.load(r)


def situer(ville, adresse=""):
    q = urllib.parse.quote(f"{adresse} {ville}".strip())
    f = get(f"https://api-adresse.data.gouv.fr/search/?q={q}&limit=1")["features"]
    if not f:
        raise ValueError("ville introuvable")
    lng, lat = f[0]["geometry"]["coordinates"]
    return lat, lng


def brochures(page):
    html = get(f"https://www.bonial.fr/Enseignes/{page}", brut=True)
    ids = re.findall(r'contentViewer/static/([0-9a-f-]{36})', html) + re.findall(r'"contentId":"([0-9a-f-]{36})"', html)
    return list(dict.fromkeys(ids))


def prix(v):
    return f"{v:.2f}".replace(".", ",") + " €" if isinstance(v, (int, float)) else ""


LOT = re.compile(r"offert|gratuit|rembours|avantage carte|remise|\d\s*%|\b[234]\s*(e|ème|eme|nd)\b", re.I)


def tarif(d, texte):
    """(prix affiché, vraie remise ?). Un prix seul est un prix de prospectus : bon à savoir, mais pas une promo."""
    vente, normal = d.get("SALES_PRICE"), d.get("REGULAR_PRICE") or d.get("RECOMMENDED_RETAIL_PRICE")
    if vente and normal and vente < normal:
        return f"{prix(vente)} (au lieu de {prix(normal)})", True
    return prix(vente or normal), bool(LOT.search(texte))


def magasin(enseigne, ville, adresse=""):
    """Offres en cours du magasin de l'enseigne le plus proche."""
    page = BONIAL.get(slug(enseigne))
    if not page:
        raise ValueError("enseigne absente de Bonial")
    lat, lng = situer(ville, adresse)
    q = f"partner=bonial_web_mobile&brochureKey=&lat={lat}&lng={lng}"
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M")
    offres, vus, fin, nom, ref = [], set(), "", "", None
    for bid in brochures(page):
        try:
            info = get(f"{API}/brochures/{bid}?{q}")["content"]
            if slug(info.get("publisher", {}).get("name", "")).split("-")[0] != slug(enseigne).split("-")[0]:
                continue  # autre enseigne (suggestions Bonial)
            if not (info.get("validFrom", "") <= now <= info.get("validUntil", "9")):
                continue
            st = get(f"{API}/nearestStore?{q}&brochureId={bid}") or {}
            if not st.get("id"):
                continue  # prospectus non diffusé près de cette ville
            if ref is None:
                ref = st["id"]
                nom = " ".join(x for x in [info.get("publisher", {}).get("name", enseigne), st.get("city") or ville, st.get("street") or ""] if x).strip()
            elif st["id"] != ref:
                continue  # prospectus d'un autre magasin
            fin = max(fin, info.get("validUntil", "")[:10])
            for p in get(f"{API}/brochures/{bid}/pages?{q}")["contents"]:
                for o in p.get("offers", []):
                    c = o["content"]
                    d = {x["type"]: x.get("min") for x in c.get("deals") or []}
                    cond = "; ".join(y.get("other") for x in c.get("deals") or [] for y in x.get("conditions") or [] if y.get("other"))
                    kilo = next((" ".join(x["priceByBaseUnit"].split()) for x in c.get("deals") or [] if x.get("priceByBaseUnit")), "")
                    for pr in c.get("products") or [{}]:
                        nomp = " ".join(x for x in [pr.get("brandName"), pr.get("name")] if x)
                        if not nomp:
                            continue
                        px, remise = tarif(d, f"{nomp} ; {cond}")
                        txt = " | ".join(x for x in ["REMISE" if remise else "PRIX", nomp, px, kilo, cond] if x)
                        if txt not in vus:
                            vus.add(txt); offres.append(txt[:300])
        except Exception as e:
            print(f"  prospectus {bid} illisible : {e}", file=sys.stderr)
    offres.sort(key=lambda t: not t.startswith("REMISE"))  # les vraies remises d'abord
    return {"magasin": nom or f"{enseigne} {ville}", "jusqu": fin, "maj": now, "offres": offres}


def magasins_des_profils():
    vus = {}
    d = os.path.join(DATA, "users")
    for u in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        try:
            p = json.load(open(os.path.join(d, u, "profil.json"), encoding="utf-8"))
        except Exception:
            continue
        if p.get("enseigne") and p.get("ville") and p["enseigne"] != "Autre":
            vus.setdefault(f"{slug(p['enseigne'])}-{slug(p['ville'])}", (p["enseigne"], p["ville"], p.get("adresse", "")))
    return vus


if __name__ == "__main__":
    test = "--test" in sys.argv
    ok, ko = [], []
    for cle, (ens, ville, adr) in magasins_des_profils().items():
        try:
            r = magasin(ens, ville, adr)
            if not r["offres"]:
                raise ValueError("aucune offre trouvée")
            if test:
                print(cle, r["magasin"], r["jusqu"], len(r["offres"]), r["offres"][:2])
            else:
                os.makedirs(os.path.join(DATA, "promos"), exist_ok=True)
                f = os.path.join(DATA, "promos", cle + ".json")
                json.dump(r, open(f + ".tmp", "w", encoding="utf-8"), ensure_ascii=False)
                os.replace(f + ".tmp", f)
            ok.append(f"{ens} {ville} ({len(r['offres'])})")
        except Exception as e:
            ko.append(f"{ens} {ville} : {e}")
    print("Promos : " + (", ".join(ok) or "aucune") + (" ; sans promos : " + ", ".join(ko) if ko else ""))
    sys.exit(1 if ko and not ok else 0)
