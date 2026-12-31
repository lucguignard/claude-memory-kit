#!/usr/bin/env python3
"""Commande unique pour les mails envoyés depuis la boîte de Jarvis.

  mail-jarvis.py --corps mail.html --objet "…" [--a X] [--cc Y] [--cci Z] [--pj F]
      aperçu (par défaut) : rien ne part, aucune connexion
  … --test      envoie à l’utilisateur seul, avec « [TEST] » et un bandeau
  … --envoyer   envoi réel, refusé si ce même mail n'a pas été testé

Le corps (.html ou .txt) est le mail final, SANS bandeau : le script ajoute le bandeau
au seul test. L'empreinte couvre l'objet, le corps et les pièces jointes ; changer l'un
d'eux oblige à refaire un test. Les destinataires n'en font pas partie.

Configuration, hors dépôt, lue à l'exécution et jamais affichée (~/.config/jarvis-mail/) :
  adresse   adresse de la boîte de Jarvis
  mdp-app   mot de passe d'application
  test      adresse de l’utilisateur, seul destinataire des tests
"""
import argparse
import hashlib
import json
import mimetypes
import re
import smtplib
import ssl
import sys
from datetime import datetime
from email.message import EmailMessage
from email.utils import formataddr, getaddresses
from html.parser import HTMLParser
from pathlib import Path

CONFIG = Path.home() / ".config" / "jarvis-mail"
ETAT = Path.home() / ".local" / "state" / "jarvis-mail" / "testes.json"
SERVEUR, PORT = "smtp.gmail.com", 465
NOM = "Jarvis, l'assistant de l’utilisateur"
TAILLE_MAX = 18 * 1024 * 1024  # Gmail : 25 Mo une fois encodé
BANDEAU = "MAIL DE TEST — envoyé à toi seul. Ce bandeau ne sera pas dans l'envoi réel."


def arret(message):
    sys.exit(f"REFUSÉ : {message}")


class EnTexte(HTMLParser):
    """Version texte d'un corps HTML (aperçu et partie texte du mail)."""
    BLOCS = {"p", "div", "br", "tr", "li", "h1", "h2", "h3", "h4", "table", "ul", "ol", "hr"}
    MUETS = {"style", "script", "title"}

    def __init__(self):
        super().__init__()
        self.morceaux, self.muet, self.liens = [], 0, []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in self.MUETS:
            self.muet += 1
        if tag in self.BLOCS:
            self.morceaux.append("\n")
        if tag == "li":
            self.morceaux.append("- ")
        if tag == "hr":
            self.morceaux.append("----------\n")
        if tag == "img":
            self.morceaux.append(f"[image : {attrs.get('alt') or 'sans description'}]")
        if tag == "a" and attrs.get("href"):
            self.liens.append(attrs["href"])
            self.morceaux.append(f"[lien {len(self.liens)}] ")

    def handle_endtag(self, tag):
        if tag in self.MUETS:
            self.muet = max(0, self.muet - 1)
        if tag in self.BLOCS:
            self.morceaux.append("\n")

    def handle_data(self, data):
        if not self.muet:
            self.morceaux.append(re.sub(r"\s+", " ", data))

    def texte(self):
        lignes = [l.strip() for l in "".join(self.morceaux).split("\n")]
        t = re.sub(r"\n{3,}", "\n\n", "\n".join(lignes)).strip()
        if self.liens:
            t += "\n\n" + "\n".join(f"[lien {i}] {u}" for i, u in enumerate(self.liens, 1))
        return t


def en_texte(html):
    p = EnTexte()
    p.feed(html)
    p.close()
    return p.texte()


def charger(args):
    """Lit une seule fois le corps et les pièces jointes : ce qui est haché est ce qui part."""
    chemin = Path(args.corps)
    try:
        corps = chemin.read_text(encoding="utf-8")
        pieces = [(Path(p).name, Path(p).read_bytes()) for p in args.pj]
    except (OSError, UnicodeDecodeError) as e:
        arret(f"fichier illisible ({e})")
    if not corps.strip():
        arret("le corps est vide")
    if not args.objet.strip():
        arret("l'objet est vide")
    if sum(len(d) for _, d in pieces) > TAILLE_MAX:
        arret("pièces jointes de plus de 18 Mo : les déposer sur le Drive et mettre le lien")
    est_html = chemin.suffix.lower() in (".html", ".htm")
    return corps, est_html, pieces


def empreinte(objet, corps, est_html, pieces):
    contenu = [objet, est_html, corps, [(n, hashlib.sha256(d).hexdigest()) for n, d in pieces]]
    return hashlib.sha256(json.dumps(contenu, ensure_ascii=False).encode()).hexdigest()


def alertes(corps, texte):
    a = []
    if re.search(r"mail de test|\[test\]|bandeau (de )?test|ceci est un test", corps, re.I):
        a.append("le corps contient une mention de test : le bandeau est ajouté par le script, retire-la")
    if re.search(r"^\s*[-=_*—─━═]{3,}\s*$", texte, re.M):
        a.append("le texte contient une ligne de séparation : vérifie que ce n'est pas un reste de bandeau")
    if "jarvis" not in texte.lower():
        a.append("pas de signature « Jarvis, l'assistant de l’utilisateur » dans le corps")
    return a


def adresses(valeurs):
    paires = getaddresses(valeurs)
    if valeurs and (not paires or any(not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", a) for _, a in paires)):
        arret(f"adresse mal écrite : {', '.join(valeurs)}")
    return [formataddr(p) for p in paires], [a for _, a in paires]


def lire_config(nom):
    try:
        valeur = (CONFIG / nom).read_text(encoding="utf-8").strip()
    except OSError:
        arret(f"fichier de configuration absent : {CONFIG / nom}")
    if not valeur:
        arret(f"fichier de configuration vide : {CONFIG / nom}")
    return valeur


def composer(objet, corps, est_html, pieces, test):
    m = EmailMessage()
    m["Subject"] = f"[TEST] {objet}" if test else objet
    if est_html:
        html = corps
        texte = en_texte(corps)
        if test:
            bloc = ('<div style="background:#ffe08a;color:#000;padding:12px;margin:0 0 16px;'
                    f'font:bold 14px sans-serif">{BANDEAU}</div>')
            html, n = re.subn(r"<body\b[^>]*>", lambda x: x.group(0) + bloc, corps, count=1, flags=re.I)
            if not n:
                html = bloc + corps
            texte = f"{BANDEAU}\n\n{texte}"
        m.set_content(texte)
        m.add_alternative(html, subtype="html")
    else:
        m.set_content(f"{BANDEAU}\n\n{corps}" if test else corps)
    for nom, donnees in pieces:
        genre = mimetypes.guess_type(nom)[0] or "application/octet-stream"
        principal, sous = genre.split("/", 1)
        if principal in ("message", "multipart"):
            principal, sous = "application", "octet-stream"
        m.add_attachment(donnees, maintype=principal, subtype=sous, filename=nom)
    return m


def expedier(m, destinataires):
    expediteur = lire_config("adresse")
    m["From"] = formataddr((NOM, expediteur))
    secret = lire_config("mdp-app").replace(" ", "")
    try:
        with smtplib.SMTP_SSL(SERVEUR, PORT, context=ssl.create_default_context(), timeout=60) as s:
            s.login(expediteur, secret)
            return s.send_message(m, to_addrs=destinataires)
    except smtplib.SMTPAuthenticationError:
        sys.exit("ÉCHEC : connexion à la boîte de Jarvis refusée (mot de passe d'application à vérifier)")
    except (smtplib.SMTPException, OSError) as e:
        sys.exit(f"ÉCHEC : envoi non confirmé ({type(e).__name__}). Vérifie les messages envoyés avant de relancer.")


def lire_tests():
    try:
        return json.loads(ETAT.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {}
    except (OSError, ValueError):
        arret(f"registre des tests illisible : {ETAT}")


def noter_test(cle, objet):
    tests = lire_tests()
    tests[cle] = {"date": datetime.now().isoformat(timespec="seconds"), "objet": objet}
    ETAT.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    ETAT.write_text(json.dumps(tests, ensure_ascii=False, indent=1), encoding="utf-8")


def main(argv=None):
    p = argparse.ArgumentParser(description="Mails de la boîte de Jarvis : aperçu, test, envoi.",
                                allow_abbrev=False)
    p.add_argument("--corps", required=True, help="fichier .html ou .txt, sans bandeau de test")
    p.add_argument("--objet", required=True)
    p.add_argument("--a", action="append", default=[], help="destinataire (répétable)")
    p.add_argument("--cc", action="append", default=[], help="copie (répétable)")
    p.add_argument("--cci", action="append", default=[], help="copie cachée (répétable)")
    p.add_argument("--pj", action="append", default=[], help="pièce jointe (répétable)")
    mode = p.add_mutually_exclusive_group()
    mode.add_argument("--apercu", action="store_true", help="par défaut : rien ne part")
    mode.add_argument("--test", action="store_true", help="envoi à l’utilisateur seul")
    mode.add_argument("--envoyer", action="store_true", help="envoi réel, après un test")
    args = p.parse_args(argv)

    corps, est_html, pieces = charger(args)
    cle = empreinte(args.objet, corps, est_html, pieces)
    texte = en_texte(corps) if est_html else corps.strip()
    a_aff, a = adresses(args.a)
    cc_aff, cc = adresses(args.cc)
    cci_aff, cci = adresses(args.cci)
    teste = lire_tests().get(cle)

    print(f"Objet : {args.objet}")
    print(f"À     : {', '.join(a_aff) or '(aucun)'}")
    print(f"Copie : {', '.join(cc_aff) or '(aucune)'}")
    if cci_aff:
        print(f"Copie cachée : {', '.join(cci_aff)}")
    for nom, donnees in pieces:
        print(f"Pièce jointe : {nom} ({len(donnees) / 1024:.0f} Ko)")
    print(f"Empreinte : {cle[:12]} — " + (f"testée le {teste['date']}" if teste else "jamais testée"))
    print("\n----- début du corps final -----")
    print(texte)
    print("----- fin du corps final -----\n")
    for alerte in alertes(corps, texte):
        print(f"ATTENTION : {alerte}")

    if args.test:
        moi = lire_config("test")
        if len(getaddresses([moi])) != 1 or not re.fullmatch(r"[^@\s,;<>]+@[^@\s,;<>]+", moi):
            arret(f"{CONFIG / 'test'} doit contenir une seule adresse")
        m = composer(args.objet, corps, est_html, pieces, test=True)
        m["To"] = moi
        if expedier(m, [moi]):
            sys.exit("ÉCHEC : le test a été refusé par le serveur")
        noter_test(cle, args.objet)
        print("TEST envoyé à l’utilisateur seul (les destinataires et copies ci-dessus n'ont rien reçu).")
    elif args.envoyer:
        if not a:
            arret("aucun destinataire (--a)")
        if not teste:
            arret("ce mail (objet, corps, pièces jointes) n'a pas été testé : relance avec --test")
        m = composer(args.objet, corps, est_html, pieces, test=False)
        m["To"] = ", ".join(a_aff)
        if cc_aff:
            m["Cc"] = ", ".join(cc_aff)
        refuses = expedier(m, a + cc + cci)  # la copie cachée n'est dans aucun en-tête
        if refuses:
            sys.exit(f"ENVOI PARTIEL : refusé pour {', '.join(refuses)} ; les autres l'ont reçu.")
        print("ENVOYÉ (envoi réel, sans bandeau).")
    else:
        print("APERÇU seulement : rien n'est parti.")


if __name__ == "__main__":
    main()
