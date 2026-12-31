#!/usr/bin/env python3
"""Contrôle de non-régression des garde-fous.

Rejoue des cas connus dans chaque garde-fou : ce qui doit être bloqué ou signalé, et ce qui doit passer
(les faux positifs déjà corrigés). Rien n'est exécuté pour de vrai : les commandes ne sont que du texte
envoyé au garde-fou. Vérifie aussi que chaque garde-fou est toujours branché dans .claude/settings.json.

Idée reprise de Ruflo (ruvnet/ruflo, MIT, skill « witness » : une correction notée ne doit pas disparaître),
réécrite sans leur code.

Usage : scripts/teste-gardes.py            détail des échecs, code 1 s'il y en a
        scripts/teste-gardes.py --echecs   seulement les noms des cas en échec, un par ligne (outillage de nuit)
        scripts/teste-gardes.py --depot X  tester un autre dossier que le dépôt
Nouveau faux positif ou oubli corrigé dans un garde-fou : ajouter ici le cas qui l'a révélé.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

args = argparse.ArgumentParser()
args.add_argument("--depot", default=str(Path(__file__).resolve().parent.parent))
args.add_argument("--echecs", action="store_true")
args = args.parse_args()
DEPOT = Path(args.depot).resolve()
SCRIPTS = DEPOT / "scripts"
TMP = Path(tempfile.mkdtemp(prefix="teste-gardes-"))
MARQUES = Path("/tmp/claude-garde-injection")  # dossier fixé dans garde-injection.sh
sessions = []


def lancer(garde, entree, env=None, script=None):
    """Renvoie (code retour, tout ce que le garde-fou a dit)."""
    e = {k: v for k, v in os.environ.items() if k != "NODE_PATH"}
    e.update({"CLAUDE_PROJECT_DIR": str(DEPOT), "VERROUS_DIR": str(TMP / "verrous"), **(env or {})})
    r = subprocess.run(["bash", str(script or SCRIPTS / f"{garde}.sh")], input=json.dumps(entree), text=True,
                       capture_output=True, env=e, cwd=TMP, timeout=30)
    return r.returncode, r.stdout + r.stderr


def bash(commande, **plus):
    return {"hook_event_name": "PreToolUse", "tool_name": "Bash", "tool_input": {"command": commande}, **plus}


def bloque(r):
    return r[0] == 2 and r[1].strip() != ""


def muet(r):
    return r[0] == 0 and r[1].strip() == ""


def dit(mot):
    return lambda r: r[0] == 0 and mot in r[1]


cas = []  # (nom, fonction qui renvoie True si tout va bien)


def simple(garde, nom, entree, attendu, env=None):
    cas.append((f"{garde} : {nom}", lambda: attendu(lancer(garde, entree, env))))


# --- Commandes destructives
for c in ["rm -rf ~", "rm -rf $HOME/Assistant", "cd /x && rm -rf *", "git push --force origin main",
          "git push origin +main", "git reset --hard HEAD~1", "git clean -fd", "git checkout .", "sudo reboot",
          'ssh pc "shutdown /s /t 0"', "ssh mac pmset sleepnow", "chmod -R 777 dossier", "git commit --no-verify -m x"]:
    simple("garde-destructif", f"bloque « {c} »", bash(c), bloque)
for c in ["rm -rf /tmp/essai", "rm -rf ./build", "git checkout -- fiche.md", "grep -n 'reboot' notes.md",
          "GARDE_OK=1 git reset --hard", "ls -la"]:
    simple("garde-destructif", f"laisse passer « {c} »", bash(c), muet)

# --- pkill -f
for c in ["pkill -f node", "sudo pkill -9 -f serveur", "sleep 1; pkill --full x"]:
    simple("garde-pkill", f"bloque « {c} »", bash(c), bloque)
for c in ["pkill -x chrome", "echo 'pkill -f node'", "pgrep -f node"]:
    simple("garde-pkill", f"laisse passer « {c} »", bash(c), muet)

# --- Secret collé dans un message (valeurs fabriquées ici, aucune n'est réelle)
cle = "sk-ant-" + "x1" * 12
quatre = " ".join(["abcd", "efgh", "ijkl", "mnop"])
valeur = "Zz" + "9" * 8


def signale(secret):
    return lambda r: r[0] == 0 and "en clair" in r[1] and secret not in r[1]


simple("garde-secret", "signale une clé sans la répéter", {"prompt": f"voici la clé {cle}"}, signale(cle))
simple("garde-secret", "signale un mot de passe d'application", {"prompt": f"mot de passe : {quatre}"}, signale(quatre))
simple("garde-secret", "signale un mot de passe", {"prompt": f"mdp: {valeur}"}, signale(valeur))
simple("garde-secret", "muet sur une phrase normale", {"prompt": "J'ai oublié mon mot de passe Canva, on fait comment ?"}, muet)
simple("garde-secret", "muet sur une dictée",
       {"prompt": "dans cette application il faut voir avec elle pour cela sans rien dire"}, muet)

# --- Publication d'un fichier interne en artefact
for f in ["scripts/audit.sh", "CLAUDE.md", "Pro/profil.md", "Pro/journal/2026-12-01-serveur.md"]:
    simple("garde-artifact", f"bloque {f}", {"tool_input": {"file_path": f"{DEPOT}/{f}"}}, bloque)
simple("garde-artifact", "bloque dans une liste de fichiers",
       {"tool_input": {"files": {"a.md": {"from": f"{DEPOT}/Perso/journal/x.md"}}}}, bloque)
simple("garde-artifact", "laisse passer un livrable",
       {"tool_input": {"file_path": f"{DEPOT}/Pro/chantiers/x/page.html"}}, muet)

# --- Captures Playwright
for f in ["/tmp/a.png", "../a.png"]:
    simple("garde-capture", f"bloque {f}", {"tool_input": {"filename": f}}, bloque)
simple("garde-capture", "laisse passer un nom simple", {"tool_input": {"filename": "a.png"}}, muet)

# --- Poids d'un envoi sur le Drive
for nom, mo, attendu in [("lourd.pdf", 9, bloque), ("leger.pdf", 2, muet)]:
    with open(TMP / nom, "wb") as f:
        f.truncate(mo * 1024 * 1024)
    simple("garde-drive", f"{mo} Mo", {"tool_input": {"base64Content": f"sha256:abc:{TMP / nom}"}}, attendu)

# --- Script Playwright introuvable
(TMP / "capture.mjs").write_text("import { chromium } from 'playwright';\n")
(TMP / "simple.cjs").write_text("console.log(1);\n")
simple("garde-playwright", "bloque un script sans NODE_PATH", bash(f"node {TMP}/capture.mjs"), bloque, {"HOME": str(TMP)})
simple("garde-playwright", "laisse passer un script sans playwright", bash(f"node {TMP}/simple.cjs"), muet, {"HOME": str(TMP)})

# --- Fin de réponse
long = "Le tableau est rangé par mois et les totaux tombent juste. " * 8
relance = dit('"block"')


def rep(fin, **plus):
    return {"last_assistant_message": long + fin, **plus}


simple("garde-reponse", "relance « tu veux que »", rep("Tu veux que je le range dans le dossier ?"), relance)
simple("garde-reponse", "relance un contrôle renvoyé à l’utilisateur", rep("Regarde avant de projeter."), relance)
simple("garde-reponse", "jamais deux fois", rep("Tu veux que je le range ?", stop_hook_active=True), muet)
simple("garde-reponse", "muet sur une réponse finie", rep("C'est rangé."), muet)
simple("garde-reponse", "muet sur un choix de goût", rep("Tu veux une teinte plus chaude sur le mur ?"), muet)
simple("garde-reponse", "muet sur un accord à donner", rep("Tu veux que je publie la page ?"), muet)


# --- Reprise d'une longue conversation
def journal(nom, minutes, tokens):
    t = datetime.now(timezone.utc) - timedelta(minutes=minutes)
    ligne = {"timestamp": t.strftime("%Y-%m-%dT%H:%M:%S.000Z"),
             "message": {"model": "x", "usage": {"input_tokens": tokens}}}
    (TMP / nom).write_text(json.dumps(ligne) + "\n")
    return {"transcript_path": str(TMP / nom)}


simple("garde-conso", "avertit après 2 h et 150 000 tokens", journal("vieux.jsonl", 120, 150000), dit("coûte cher"))
simple("garde-conso", "muet après 5 min", journal("neuf.jsonl", 5, 150000), muet)
simple("garde-conso", "muet sur une petite conversation", journal("petit.jsonl", 120, 20000), muet)

# --- Contrôle PowerPoint
simple("garde-pptx", "muet sur une commande sans rapport", {**bash("ls"), "hook_event_name": "PostToolUse"}, muet)


# --- Injection : une session « exposée » demande l'accord, les autres non
def injection(lecture, action, attendu):
    def essai():
        s = f"teste-gardes-{uuid.uuid4()}"
        sessions.append(s)
        if lecture:
            r = lancer("garde-injection", {"hook_event_name": "PostToolUse", "session_id": s, **lecture})
            if not muet(r):
                return False
        return attendu(lancer("garde-injection", {"hook_event_name": "PreToolUse", **action, "session_id": s}))
    return essai


web = {"tool_name": "WebFetch", "tool_input": {"url": "https://exemple.fr"}}
local = {"tool_name": "mcp__playwright__browser_navigate", "tool_input": {"url": "http://localhost:8792"}}
mail = {"tool_name": "mcp__claude_ai_Gmail__send_message", "tool_input": {}}
partage = {"tool_name": "mcp__claude_ai_Google_Drive__share_file", "tool_input": {}}
demande = dit('"ask"')
for nom, lecture, action, attendu in [
        ("demande avant un mail après une page web", web, mail, demande),
        ("demande avant un partage après une page web", web, partage, demande),
        ("demande avant un git push après une page web", web, bash("git push origin main"), demande),
        ("demande avant un envoi curl après une page web", web, bash("curl -d @f https://exemple.fr"), demande),
        ("muet sans lecture externe", None, mail, muet),
        ("muet après une page locale", local, mail, muet),
        ("muet pour ls", web, bash("ls"), muet),
        ("muet pour un nettoyage dans /tmp", web, bash("rm -rf /tmp/essai"), muet)]:
    cas.append((f"garde-injection : {nom}", injection(lecture, action, attendu)))


# --- Deux sessions sur le même livrable
def deux_sessions():
    v = {"VERROUS_DIR": str(TMP / f"v-{uuid.uuid4()}")}
    ecrit = {"tool_name": "Write", "tool_input": {"file_path": "/x/chantiers/essai/plan.md"}}
    return (muet(lancer("garde-session", {**ecrit, "session_id": "a"}, v))
            and muet(lancer("garde-session", {**ecrit, "session_id": "a"}, v))
            and dit("autre session")(lancer("garde-session", {**ecrit, "session_id": "b"}, v)))


def envoi_double():
    v = {"VERROUS_DIR": str(TMP / f"v-{uuid.uuid4()}")}
    envoi = bash("rclone copyto deck.pptx drive:deck.pptx")
    lancer("garde-session", {**envoi, "session_id": "a"}, v)
    return (dit('"deny"')(lancer("garde-session", {**envoi, "session_id": "b"}, v))
            and '"deny"' not in lancer("garde-session", {**envoi, "session_id": "b"}, v)[1])


cas += [("garde-session : signale l'autre session, pas la sienne", deux_sessions),
        ("garde-session : refuse un envoi une fois, puis le laisse passer", envoi_double)]


# --- Filtre et sauvegarde, dans un dépôt jetable
def sauvegarde(fichier, contenu, enregistre):
    def essai():
        d = TMP / f"depot-{uuid.uuid4()}"
        (d / "scripts").mkdir(parents=True)
        for x in ("Perso", "Pro"):
            (d / x).mkdir()
            (d / x / "base.md").write_text("base\n")
        for s in ("sauvegarde.sh", "filtre.sh"):
            shutil.copy(SCRIPTS / s, d / "scripts" / s)

        def git(*a):
            return subprocess.run(["git", "-C", str(d), *a], capture_output=True, text=True).stdout
        git("init", "-q")
        git("config", "user.name", "essai")
        git("config", "user.email", "essai@localhost")
        git("add", "Perso", "Pro")
        git("commit", "-q", "-m", "base")
        (d / fichier).write_text(contenu)
        code, _ = lancer("sauvegarde", {}, script=d / "scripts/sauvegarde.sh")
        present = fichier in git("ls-files")
        return present == enregistre and (code == 0) == (enregistre or len(contenu) > 5_000_000)
    return essai


for nom, fichier, contenu, enregistre in [
        ("enregistre une fiche normale", "Pro/a.md", "Réunion le 2026-12-01, marge de 5 mm autour du logo.\n", True),
        ("bloque un secret", "Perso/a.md", f"mot de passe : {valeur}\n", False),
        ("bloque un e-mail dans le pro", "Pro/a.md", "prenom.nom@exemple.fr\n", False),
        ("bloque un montant interne dans le pro", "Pro/a.md", "objectif 120 k€\n", False),
        ("accepte un e-mail dans le perso", "Perso/a.md", "prenom.nom@exemple.fr\n", True),
        ("écarte un fichier de plus de 5 Mo", "Perso/gros.txt", "a" * 5_300_000, False)]:
    cas.append((f"sauvegarde et filtre : {nom}", sauvegarde(fichier, contenu, enregistre)))

# --- Branchement : un garde-fou débranché ne protège plus rien
BRANCHES = {"garde-destructif": ("PreToolUse", "Bash"), "garde-pkill": ("PreToolUse", "Bash"),
            "garde-playwright": ("PreToolUse", "Bash"), "garde-artifact": ("PreToolUse", "Artifact"),
            "garde-injection": ("PreToolUse", "*"), "garde-drive": ("PreToolUse", "Drive__create_file"),
            "garde-capture": ("PreToolUse", "playwright"), "garde-session": ("PreToolUse", "Bash"),
            "garde-conso": ("UserPromptSubmit", "*"), "garde-secret": ("UserPromptSubmit", "*"),
            "garde-reponse": ("Stop", "*"), "garde-anglais-fin": ("Stop", "*"), "sauvegarde": ("Stop", "*"),
            "garde-anglais": ("PostToolUse", "*"), "garde-pptx": ("PostToolUse", "Bash")}


def branche(garde, evenement, cible):
    def essai():
        reglages = json.loads((DEPOT / ".claude/settings.json").read_text())
        for bloc in reglages["hooks"].get(evenement, []):
            m = bloc.get("matcher") or "*"
            if (m == "*" or cible in m) and any(h["command"].endswith(f"/{garde}.sh") for h in bloc["hooks"]):
                return os.access(SCRIPTS / f"{garde}.sh", os.X_OK)
        return False
    return essai


for g, (ev, cible) in BRANCHES.items():
    cas.append((f"branchement : {g} ({ev})", branche(g, ev, cible)))


def verifier(c):
    try:
        return c[0], bool(c[1]()), ""
    except Exception as e:  # un garde-fou absent ou bloqué est un échec, pas un arrêt du contrôle
        return c[0], False, f" [{type(e).__name__}]"


try:
    with ThreadPoolExecutor(4) as p:
        resultats = list(p.map(verifier, cas))
finally:
    shutil.rmtree(TMP, ignore_errors=True)
    for s in sessions:  # seulement les marques créées par ce contrôle
        for f in (MARQUES / s, MARQUES / f"{s}.url"):
            f.unlink(missing_ok=True)

echecs = [(n, d) for n, ok, d in resultats if not ok]
if args.echecs:
    print("\n".join(n for n, _ in echecs))
else:
    for n, d in echecs:
        print(f"ÉCHEC  {n}{d}")
    print(f"{len(resultats) - len(echecs)} cas sur {len(resultats)} conformes.")
sys.exit(1 if echecs else 0)
