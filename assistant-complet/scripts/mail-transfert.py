#!/usr/bin/env python3
"""Transfère vers ton adresse les mails écrits par des personnes dans la boîte de l'assistant.

  (sans option)  transfère les nouveaux mails depuis le dernier passage (cron, toutes les 10 min)
  --simuler      dit ce qui serait fait pour TOUTE la boîte, sans rien envoyer
  --test         envoie un mail de contrôle à l'adresse de transfert

Destination, hors dépôt : ~/.config/jarvis-mail/transfert (une adresse).
Ignorés : alertes, newsletters, robots, réponses automatiques, et tes propres mails (adresses
`transfert`, `point-du-matin` et `test`). Boîte ouverte en lecture seule : rien n'est marqué lu ni supprimé.
"""
import email
import fcntl
import imaplib
import importlib.util
import json
import re
import smtplib
import ssl
import subprocess
import sys
from email import policy
from email.header import decode_header, make_header
from email.message import EmailMessage
from email.utils import formataddr, make_msgid, formatdate, parseaddr
from pathlib import Path

DEPOT = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("mail_jarvis", DEPOT / "mail-jarvis.py")
mj = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mj)

ETAT = Path.home() / ".local/state/jarvis-mail/transfert.json"
ROBOT = re.compile(r"(no-?_?reply|do-?not-?reply|ne-?pas-?repondre|mailer-daemon|postmaster|^(alerte|notifications?|newsletter)s?@)", re.I)


def clair(v):
    try:
        return re.sub(r"\s+", " ", str(make_header(decode_header(str(v or ""))))).strip()
    except Exception:
        return str(v or "")


def motif_ignore(msg, a_moi):
    """Pourquoi ne pas transférer ce mail ; None si c'est une personne."""
    adr = parseaddr(clair(msg.get("From")))[1].lower()
    if adr in a_moi:
        return "toi ou l'assistant"
    if not adr or ROBOT.search(adr):
        return "robot"
    if msg.get("List-Unsubscribe") or msg.get("List-Id"):
        return "liste ou alerte"
    if str(msg.get("Precedence", "")).lower() in ("bulk", "list", "junk"):
        return "envoi en masse"
    if str(msg.get("Auto-Submitted", "no")).lower() != "no":
        return "réponse automatique"
    return None


def envoyer(octets, dest):
    moi = mj.lire_config("adresse")
    with smtplib.SMTP_SSL(mj.SERVEUR, mj.PORT, context=ssl.create_default_context(), timeout=60) as s:
        s.login(moi, mj.lire_config("mdp-app").replace(" ", ""))
        s.sendmail(moi, [dest], octets)


def transferer(brut, dest):
    """Même contenu et mêmes pièces jointes ; seuls les en-têtes changent. « Répondre » écrit à la personne."""
    msg = email.message_from_bytes(brut, policy=policy.compat32)
    nom, adr = parseaddr(clair(msg.get("From")))
    objet, date_, a = clair(msg.get("Subject")) or "(sans objet)", clair(msg.get("Date")), clair(msg.get("To"))
    reponse = parseaddr(clair(msg.get("Reply-To")))[1] or adr
    garder = {"content-type", "content-transfer-encoding", "content-disposition", "mime-version"}
    for k in set(msg.keys()):
        if k.lower() not in garder:
            del msg[k]
    ent = EmailMessage()
    ent["From"] = formataddr((f"{nom or adr} (via Jarvis)", mj.lire_config("adresse")))
    ent["To"] = dest
    ent["Reply-To"] = reponse
    ent["Subject"] = f"[Boîte Jarvis] {objet}"
    ent["Date"] = formatdate(localtime=True)
    ent["Message-ID"] = make_msgid()
    ent["X-Expediteur-Origine"] = adr
    ent["X-Date-Origine"] = date_
    ent["Auto-Submitted"] = "auto-forwarded"
    tete = ent.as_bytes(policy=policy.SMTP).split(b"\r\n\r\n")[0]
    envoyer(tete + b"\r\n" + msg.as_bytes(policy=policy.SMTP), dest)


def main():
    dest = mj.lire_config("transfert")
    if "--test" in sys.argv:
        m = EmailMessage()
        m["From"] = formataddr((mj.NOM, mj.lire_config("adresse")))
        m["To"], m["Subject"] = dest, "Transfert de la boîte de Jarvis : test"
        m["Date"], m["Message-ID"] = formatdate(localtime=True), make_msgid()
        m.set_content("Bonjour,\n\nCe mail vérifie le transfert : les mails écrits par des personnes à la boîte "
                      "de Jarvis arriveront ici, avec « [Boîte Jarvis] » dans l'objet. « Répondre » écrira "
                      "directement à la personne, depuis ton adresse.\n\nJarvis, ton assistant\n")
        envoyer(m.as_bytes(policy=policy.SMTP), dest)
        print("TEST ENVOYÉ")
        return
    simuler = "--simuler" in sys.argv
    a_moi = {dest.lower()} | {mj.lire_config(f).lower() for f in ("adresse", "point-du-matin", "test")}
    etat = json.loads(ETAT.read_text()) if ETAT.exists() else {}
    m = imaplib.IMAP4_SSL("imap.gmail.com", timeout=60)
    m.login(mj.lire_config("adresse"), mj.lire_config("mdp-app").replace(" ", ""))
    m.select("INBOX", readonly=True)
    validite = m.response("UIDVALIDITY")[1][0].decode()
    uids = [int(u) for u in m.uid("search", None, "ALL")[1][0].split()]
    if not simuler and etat.get("validite") != validite:
        # Premier passage : on part d'ici, l'ancien n'est pas renvoyé.
        etat = {"validite": validite, "dernier": max(uids, default=0)}
        ETAT.parent.mkdir(parents=True, exist_ok=True)
        ETAT.write_text(json.dumps(etat))
        print("Point de départ posé.")
    for u in uids:
        if not simuler and u <= etat["dernier"]:
            continue
        brut = m.uid("fetch", str(u), "(BODY.PEEK[])")[1][0][1]
        msg = email.message_from_bytes(brut)
        motif = motif_ignore(msg, a_moi)
        if simuler:
            print(f"{'ignoré : ' + motif if motif else 'TRANSFÉRÉ':28}{parseaddr(clair(msg.get('From')))[1]}")
            continue
        if not motif:
            transferer(brut, dest)
            print(f"{formatdate(localtime=True)} 1 mail transféré (uid {u})")
        etat["dernier"] = u
        ETAT.write_text(json.dumps(etat))
    m.logout()
    if not simuler and etat.pop("echecs", 0):
        ETAT.write_text(json.dumps(etat))


if __name__ == "__main__":
    ETAT.parent.mkdir(parents=True, exist_ok=True)
    verrou = open(ETAT.with_suffix(".verrou"), "w")
    try:
        fcntl.flock(verrou, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        sys.exit(0)
    try:
        main()
    except Exception as e:
        print(f"{formatdate(localtime=True)} ÉCHEC : {type(e).__name__} {e}", file=sys.stderr)
        if len(sys.argv) == 1:
            # Alerte téléphone au 6e échec de suite (environ 1 h), une seule fois.
            etat = json.loads(ETAT.read_text()) if ETAT.exists() else {}
            etat["echecs"] = etat.get("echecs", 0) + 1
            ETAT.write_text(json.dumps(etat))
            if etat["echecs"] == 6:
                subprocess.run([str(DEPOT / "alerte-echec.sh"), "Transfert des mails de Jarvis",
                                "Le transfert ne marche plus depuis une heure."])
        sys.exit(1)
