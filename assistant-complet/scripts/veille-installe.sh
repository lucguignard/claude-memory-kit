#!/bin/bash
# Lancé par la page « Veille du matin » quand l’utilisateur touche Installer : veille-installe.sh <date> <pro|perso> <n>.
# Claude installe l'élément sans l’utilisateur (l'appui sur le bouton vaut accord), puis le résultat part sur son téléphone.
export TZ=Europe/Paris
# Tâche sans personne devant : le démarrage n'y affiche pas les rappels « à brancher ».
export SESSION_AUTO=1
export PATH="$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
# Connexion longue durée des tâches sans surveillance (claude setup-token), hors dépôt.
[ -f "$HOME/.config/claude-nuit/jeton.env" ] && . "$HOME/.config/claude-nuit/jeton.env"
depot="$(cd "$(dirname "$0")/.." && pwd)"
appli="$HOME/Assistant/applis/veille"
cd "$depot" || exit 1
date="$1"; portee="$2"; n="$3"
case "$portee" in pro) dossier=Pro/veille ;; perso) dossier=Perso/veille ;; *) exit 1 ;; esac
resultat="$appli/data/resultats/${date}_${portee}_${n}.json"
journal="$appli/data/installations.log"
titre="$(jq -r --argjson n "$n" '.elements[] | select(.n == $n) | .titre' "$dossier/$date.json")"

consigne="$(cat scripts/veille-installe-prompt.md)

Élément à installer : n°$n de \`$dossier/$date.json\` (note complète : \`$dossier/$date.md\`)."

sortie="$(claude -p "$consigne" --model sonnet --strict-mcp-config \
  --allowedTools Read Glob Grep WebFetch WebSearch \
  "Edit(/$depot/.claude/**)" "Edit(/$depot/scripts/**)" "Edit(/$depot/Pro/veille/**)" "Edit(/$depot/Perso/veille/**)" "Edit(~/.claude/settings.json)" \
  "Bash(git clone:*)" "Bash(mkdir:*)" "Bash(cp:*)" "Bash(chmod +x:*)" "Bash(ls:*)" "Bash(jq:*)" \
  "Bash(claude plugin:*)" "Bash(claude mcp list:*)" "Bash(mktemp:*)" "Bash(npm install:*)" "Bash(npm i:*)" \
  "Bash(python3 -m venv:*)" "Bash(*/.venv/bin/pip install:*)" "Bash(bash -n:*)" "Edit(/$depot/Pro/preferences.md)" 2>>"$journal")"
{ echo "=== $(date '+%F %T') $date $portee $n"; echo "$sortie"; } >> "$journal"

# Dernière ligne attendue : STATUT: INSTALLE|BESOIN|ECHEC — explication courte.
ligne="$(grep -E '^STATUT: ' <<< "$sortie" | tail -1)"
code="$(sed -E 's/^STATUT: ([A-Z_]+).*/\1/' <<< "$ligne")"
message="$(sed -E 's/^STATUT: [A-Z_]+ *[—-]? *//' <<< "$ligne")"
case "$code" in
  INSTALLE) statut=installe; decision=installé; notif="Installé : $titre" ;;
  PRET) statut=installe; decision="prêt, branché à la prochaine session"; notif="Prêt : $titre (branché à ta prochaine session)" ;;
  BESOIN) statut=besoin; decision="à finir avec l’utilisateur"; notif="Besoin de toi pour : $titre" ;;
  *) statut=echec; decision="échec d'installation"; notif="Installation impossible : $titre"
     [ -z "$message" ] && message="Le détail est dans le journal d'installation du serveur." ;;
esac
jq -n --arg s "$statut" --arg m "$message" '{statut: $s, message: $m}' > "$resultat"
echo "- $date — $titre — $decision" >> "$dossier/decisions.md"

# Outils modifiés (skills, hooks, réglages du dépôt) : commit local, l'appui sur Installer vaut accord de l’utilisateur.
git add -A -- .claude scripts Pro/veille/a-brancher 2>/dev/null
git diff --cached --quiet || git commit -q -m "Veille : installation de « $titre » ($date, n°$n)"
echo '{}' | scripts/sauvegarde.sh

sujet="$(jq -r .ntfy_sujet "$appli/config.json")"
lien="$(jq -r '.adresse + "/?k=" + .cle' "$appli/config.json")"; curl -fsS -m 20 -H "Title: Veille du matin" -H "Click: $lien" -H "Actions: view, Ouvrir la veille, $lien" \
  -d "$notif" "https://ntfy.sh/$sujet" > /dev/null
