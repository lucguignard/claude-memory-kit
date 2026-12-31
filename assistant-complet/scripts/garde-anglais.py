#!/usr/bin/env python3
"""Repère une phrase en anglais dans le texte affiché pendant le tour en cours et rappelle la règle.

Hook PostToolUse : ne bloque jamais rien, sort toujours en 0, reste muet au moindre doute.
Mesure sur un journal de session : garde-anglais.py --mesure <journal.jsonl>
"""
import hashlib
import json
import os
import re
import sys

# Mots anglais courants qui ne sont pas aussi des mots français.
ANGLAIS = set("""the and now let's i'll i'm i've we're we'll it's that's here's there's don't doesn't
is are was were be been this that these those with for of to it its have has had will can could should
would not but from all some more then first next check checking update updating file files done good
great looks see run running both still need needs here there what which my your they them their into
after before only also again cleanup notes looking reading writing fixing testing adding everything
works working fine found new same let be by at if so how why when where while each any no yes yet just
""".split())
# La présence d'un seul de ces mots (ou d'une lettre accentuée) suffit à considérer la phrase comme française.
FRANCAIS = set("""le la les un une des du de d l et est je j tu il elle nous vous ils elles que qu qui
pas ne n pour avec dans sur ce cette ces au aux en mais ou donc puis sa ses mon ma mes ton ta tes
leur leurs plus sont fait c s si par sans sous chez vers voici voila rien tout tous deux
""".split())
MAX_PAR_BLOC = 4
DEBUTS = re.compile(r"^(now|let me|let's|i'll|i will|i'm|i've|next,|first,|then,|checking|looking|reading|"
                    r"writing|running|updating|fixing|testing|adding)\b", re.I)
ACCENTS = re.compile(r"[àâäçéèêëîïôöùûüœ]", re.I)


def nettoyer(texte):
    """Retire ce qui a le droit d'être en anglais : code, citations, liens, chemins."""
    texte = re.sub(r"(```|~~~).*?(\1|\Z)", " . ", texte, flags=re.S)
    texte = re.sub(r"^\s*(>|\|| {4}).*$", " . ", texte, flags=re.M)
    texte = re.sub(r"`[^`\n]*`", " x ", texte)
    texte = re.sub(r"«[^»]*»|“[^”]*”|\"[^\"\n]*\"", " x ", texte)
    texte = re.sub(r"\]\([^)]*\)", "] ", texte)
    texte = re.sub(r"https?://\S+|\S*[/\\_]\S*|\S+\.[a-z0-9]{1,5}\b", " x ", texte)
    return texte.replace("’", "'")


def phrases_anglaises(texte):
    trouvees = []
    for phrase in re.split(r"(?<=[.!?…:])\s+|\n+|\s[→—–]\s", nettoyer(texte)):
        phrase = phrase.strip(" -*#•()[]")
        if not phrase or ACCENTS.search(phrase):
            continue
        mots = [m.lower().strip("'") for m in re.findall(r"[A-Za-z']+", phrase)]
        if len(mots) < 2:
            continue
        morceaux = [p for m in mots for p in (m.split("'") if m not in ANGLAIS else [m])]
        if any(p in FRANCAIS for p in morceaux):
            continue
        touches = [m for m in mots if m in ANGLAIS]
        part = len(touches) / len(mots)
        if (len(set(touches)) >= 2 and part >= 0.3) or (DEBUTS.match(phrase) and len(mots) >= 3 and touches):
            trouvees.append(phrase[:140])
    # Beaucoup d'anglais d'un coup : un texte demandé en anglais (annonce, traduction), pas un oubli.
    return trouvees if len(trouvees) <= MAX_PAR_BLOC else []


def blocs_texte(entree):
    contenu = (entree.get("message") or {}).get("content")
    if isinstance(contenu, str):
        return [contenu]
    return [b.get("text", "") for b in contenu or [] if isinstance(b, dict) and b.get("type") == "text"]


def lignes_json(lignes):
    for ligne in lignes:
        try:
            entree = json.loads(ligne)
        except ValueError:
            continue
        if isinstance(entree, dict) and not entree.get("isSidechain"):
            yield entree


def texte_du_tour(chemin):
    """Textes affichés depuis le dernier message de l'utilisateur (fin du journal seulement)."""
    with open(chemin, "rb") as f:
        f.seek(0, os.SEEK_END)
        f.seek(max(0, f.tell() - 1_500_000))
        lignes = f.read().decode("utf-8", "replace").splitlines()
    textes = []
    for entree in reversed(list(lignes_json(lignes))):
        if entree.get("type") == "assistant":
            textes.extend(blocs_texte(entree))
        elif entree.get("type") == "user" and any(blocs_texte(entree)):
            break
    return list(reversed(textes))


def mesurer(chemin):
    total = signales = 0
    with open(chemin, encoding="utf-8", errors="replace") as f:
        for entree in lignes_json(f):
            if entree.get("type") != "assistant":
                continue
            for texte in blocs_texte(entree):
                total += 1
                for phrase in phrases_anglaises(texte):
                    signales += 1
                    print("-", phrase)
    print(f"{signales} phrase(s) signalée(s) sur {total} bloc(s) de texte")


def hook(stop=False):
    donnees = json.load(sys.stdin)
    if stop and donnees.get("stop_hook_active"):  # un seul rappel par réponse, jamais deux de suite
        return
    if donnees.get("agent_id"):  # sous-agent : son texte n'est pas affiché à l’utilisateur
        return
    chemin = donnees.get("transcript_path") or ""
    session = re.sub(r"[^A-Za-z0-9-]", "", str(donnees.get("session_id") or ""))
    if not session or not os.path.isfile(chemin):
        return
    textes = texte_du_tour(chemin)
    if stop:
        textes.append(str(donnees.get("last_assistant_message") or ""))
    phrases = [p for t in textes for p in phrases_anglaises(t)]
    if not phrases:
        return
    # Une phrase n'est rappelée qu'une fois par session.
    marque = os.path.join(os.environ.get("TMPDIR", "/tmp"), f"garde-anglais-{os.getuid()}-{session}")
    try:
        with open(marque) as f:
            deja = set(f.read().split())
    except FileNotFoundError:
        deja = set()
    neuves = {hashlib.sha1(p.encode()).hexdigest(): p for p in phrases}
    neuves = {h: p for h, p in neuves.items() if h not in deja}
    if not neuves:
        return
    with open(marque, "a") as f:
        f.write("".join(h + "\n" for h in neuves))
    extraits = " ; ".join(f"« {p} »" for p in list(neuves.values())[-3:])
    rappel = (f"Contrôle de langue : du texte affiché pendant ce tour semble être en anglais : {extraits}. "
              "La règle de l’utilisateur (preferences.md) demande que tout texte visible soit en français, y compris "
              "les phrases courtes entre deux outils. Si c'est un nom ou une citation, il n'y a rien à changer.")
    if stop:
        print(json.dumps({"decision": "block", "reason": rappel + " Redis en une ligne, en français, ce qui a été affiché."},
                         ensure_ascii=False))
        return
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PostToolUse", "additionalContext": rappel}},
                     ensure_ascii=False))


if __name__ == "__main__":
    try:
        if len(sys.argv) == 3 and sys.argv[1] == "--mesure":
            mesurer(sys.argv[2])
        else:
            hook(stop=len(sys.argv) == 2 and sys.argv[1] == "--stop")
    except Exception:  # un contrôle de langue ne doit jamais gêner la session
        pass
    sys.exit(0)
