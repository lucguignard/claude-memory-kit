#!/usr/bin/env python3
"""Réveille un PC Windows éteint ou en veille (Wake-on-LAN), puis attend qu'il réponde en SSH.

  reveille-pc.py                 réveille et attend (3 min au plus)
  reveille-pc.py --sans-attente  envoie seulement le signal
Réglages : outils/reglages.env (PC_MAC, DIFFUSION_LOCALE, PC_SSH). Préparer le PC : methodes/reveil-du-pc.md
"""
import re, socket, subprocess, sys, time
from pathlib import Path

f = Path(__file__).resolve().parent.parent / "reglages.env"
if not f.exists():
    sys.exit(f"Réglages absents : copier reglages.exemple.env en {f}")
R = dict(l.split("=", 1) for l in f.read_text().splitlines() if "=" in l and not l.startswith("#"))
mac = re.sub(r"[^0-9A-Fa-f]", "", R.get("PC_MAC", ""))
if len(mac) != 12 or mac.upper() == "AABBCCDDEEFF":
    sys.exit("PC_MAC n'est pas rempli dans reglages.env (12 caractères, « getmac /v » sur le PC).")
paquet = b"\xff" * 6 + bytes.fromhex(mac) * 16
s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
s.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
for cible in {R.get("DIFFUSION_LOCALE", "255.255.255.255"), "255.255.255.255"}:
    for port in (9, 7):
        s.sendto(paquet, (cible, port))
print("Signal de réveil envoyé au PC.")
if "--sans-attente" in sys.argv:
    sys.exit(0)
debut = time.time()
while time.time() - debut < 180:
    r = subprocess.run(["ssh", "-o", "ConnectTimeout=8", "-o", "BatchMode=yes", R.get("PC_SSH", "pc"), "echo ok"],
                       capture_output=True, text=True)
    if "ok" in r.stdout:
        print(f"PC allumé et joignable en SSH ({time.time() - debut:.0f} s).")
        sys.exit(0)
    time.sleep(10)
sys.exit("Pas de réponse après 3 min : voir les vérifications dans methodes/reveil-du-pc.md.")
