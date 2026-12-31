#!/usr/bin/env python3
"""Outils du point du matin.

  --ferie AAAA-MM-JJ   affiche « oui » si week-end ou jour férié en France métropolitaine
  --reponses           texte des réponses de l’utilisateur aux points du matin (boîte de Jarvis, IMAP, 10 jours)
  --envoyer F.html     envoie le point à l’utilisateur seul (objet = <title> du fichier)

Destinataire, hors dépôt : ~/.config/jarvis-mail/point-du-matin (une adresse). Expédition par
mail-jarvis.py (boîte de Jarvis). Seul destinataire possible : L’utilisateur, donc pas de double test.
"""
import email
import imaplib
import re
import sys
from datetime import date, timedelta
from email.header import decode_header, make_header
from email.utils import getaddresses, parseaddr
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import importlib.util

spec = importlib.util.spec_from_file_location("mail_jarvis", Path(__file__).parent / "mail-jarvis.py")
mj = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mj)


def paques(an):
    a, b, c = an % 19, an // 100, an % 100
    d, e = b // 4, b % 4
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    mois = (h + l - 7 * m + 114) // 31
    jour = (h + l - 7 * m + 114) % 31 + 1
    return date(an, mois, jour)


def ferie(j):
    if j.weekday() >= 5:
        return True
    p = paques(j.year)
    fixes = {(1, 1), (5, 1), (5, 8), (7, 14), (8, 15), (11, 1), (11, 11), (12, 25)}
    mobiles = {p + timedelta(days=1), p + timedelta(days=39), p + timedelta(days=50)}
    return (j.month, j.day) in fixes or j in mobiles


def destinataire():
    return mj.lire_config("point-du-matin")


def texte_utile(msg):
    corps = ""
    for part in msg.walk() if msg.is_multipart() else [msg]:
        if part.get_content_type() == "text/plain" and not part.get_filename():
            corps = part.get_payload(decode=True).decode(part.get_content_charset() or "utf-8", "replace")
            break
    lignes = []
    for l in corps.splitlines():
        # On s'arrête à la citation du mail d'origine.
        if l.startswith(">") or re.match(r"^\s*(Le .+ a écrit|On .+ wrote|De ?: |From: |-----)", l):
            break
        lignes.append(l)
    return "\n".join(lignes).strip()[:2000]


def reponses():
    moi = destinataire().lower()
    m = imaplib.IMAP4_SSL("imap.gmail.com", timeout=60)
    m.login(mj.lire_config("adresse"), mj.lire_config("mdp-app").replace(" ", ""))
    m.select("INBOX", readonly=True)
    depuis = (date.today() - timedelta(days=10)).strftime("%d-%b-%Y")
    _, ids = m.search(None, f'(SINCE {depuis} SUBJECT "Point du matin")')
    vus = 0
    for i in ids[0].split():
        _, data = m.fetch(i, "(RFC822)")
        msg = email.message_from_bytes(data[0][1])
        if parseaddr(msg.get("From", ""))[1].lower() != moi:
            continue  # seules les réponses de l’utilisateur comptent
        objet = str(make_header(decode_header(msg.get("Subject", ""))))
        print(f"## {msg.get('Date', '')} — {objet}\n{texte_utile(msg)}\n")
        vus += 1
    if not vus:
        print("(aucune réponse de l’utilisateur sur les 10 derniers jours)")
    m.logout()


def envoyer(chemin):
    html = Path(chemin).read_text(encoding="utf-8")
    t = re.search(r"<title>(.*?)</title>", html, re.S | re.I)
    objet = re.sub(r"\s+", " ", t.group(1)).strip() if t else f"Point du matin — {date.today():%d/%m}"
    moi = destinataire()
    if len(getaddresses([moi])) != 1 or "@" not in moi:
        mj.arret("~/.config/jarvis-mail/point-du-matin doit contenir une seule adresse")
    msg = mj.composer(objet, html, True, [], test=False)
    msg["To"] = moi
    if mj.expedier(msg, [moi]):
        sys.exit("ÉCHEC : refusé par le serveur")
    print(f"ENVOYÉ : {objet}")


if __name__ == "__main__":
    if len(sys.argv) >= 2 and sys.argv[1] == "--ferie":
        print("oui" if ferie(date.fromisoformat(sys.argv[2])) else "non")
    elif len(sys.argv) >= 2 and sys.argv[1] == "--reponses":
        reponses()
    elif len(sys.argv) >= 3 and sys.argv[1] == "--envoyer":
        envoyer(sys.argv[2])
    else:
        sys.exit(__doc__)
