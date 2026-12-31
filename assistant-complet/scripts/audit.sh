#!/bin/bash
# Audit de capitalisation (cron, 5 h) : relit les conversations du dernier jour travaillé (demandes de l’utilisateur,
# réponses de Claude, erreurs d'outils), écrit les règles et les faits qui manquaient, et liste les besoins
# d'outils que la veille de 6 h ira chercher. Usage manuel : scripts/audit.sh [AAAA-MM-JJ]
export TZ=Europe/Paris
# Tâche sans personne devant : le démarrage n'y affiche pas les rappels « à brancher ».
export SESSION_AUTO=1
export PATH="$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
# Connexion longue durée des tâches sans surveillance (claude setup-token), hors dépôt.
[ -f "$HOME/.config/claude-nuit/jeton.env" ] && . "$HOME/.config/claude-nuit/jeton.env"
depot="$(cd "$(dirname "$0")/.." && pwd)"
cd "$depot" || exit 1
mkdir -p Pro/audit Perso/audit
travail="$(mktemp -d)"; trap 'rm -rf "$travail"' EXIT
matiere="$travail/conversations.md"

# Une session, condensée : demandes de l’utilisateur en entier, réponses de Claude et appels d'outils raccourcis, erreurs.
condenser() {
  jq -r --arg d "$2" '
    select(.timestamp != null)
    | select((.timestamp | sub("\\.[0-9]+Z$"; "Z") | fromdateiso8601? | strflocaltime("%F")) == $d)
    # Résumé de reprise après compactage : recopie d échanges déjà lus.
    | select(.isCompactSummary != true)
    | if .type == "user" and (.message.content | type) == "string" then
        (.message.content | select(startswith("<") | not) | "\n**l’utilisateur** : " + (.[0:1500] | gsub("\n"; " ")))
      elif .type == "user" then
        (.message.content[] | select(.type == "tool_result" and .is_error == true)
         | "  [ERREUR outil] " + ((.content | tostring)[0:300] | gsub("\n"; " ")))
      elif .type == "assistant" then
        (.message.content[]
         | if .type == "text" then "**Claude** : " + (.text[0:900] | gsub("\n"; " "))
           elif .type == "tool_use" then "  [" + .name + "] " + ((.input.description // .input.file_path // .input.command // .input.query // "") | tostring | .[0:150] | gsub("\n"; " "))
           else empty end)
      else empty end' "$1" 2>/dev/null
}

# Dernier jour travaillé (ou date passée en argument).
if [ -n "$1" ]; then jours="$1"; else jours="$(for n in 1 2 3 4 5 6 7; do date -d "-$n day" +%F; done)"; fi
for jour in $jours; do
  : > "$matiere"
  for f in Pro/journal/"$jour"-*.md Perso/journal/"$jour"-*.md; do
    [ -f "$f" ] && { echo "## Journal $f"; cat "$f"; echo; } >> "$matiere"
  done
  find "$HOME/.claude/projects" -name '*.jsonl' -not -path "*/-tmp*" -newermt "$jour" 2>/dev/null | while read -r t; do
    # Conversations que l’utilisateur veut garder privées : jamais lues (liste hors dépôt).
    basename "$t" .jsonl | grep -qxFf "$HOME/.config/claude-nuit/sessions-privees.txt" 2>/dev/null && continue
    # Remote Control double la conversation dans <session>/remote-control/ : on ne lit que l'original s'il existe.
    case "$t" in */remote-control/*) [ -f "${t%/*/remote-control/*}/${t#*/remote-control/}" ] && continue ;; esac
    # On écarte les runs automatiques (audit, veille, installation).
    jq -r 'select(.type == "user" and (.message.content | type) == "string") | .message.content' "$t" 2>/dev/null \
      | head -1 | grep -qE "^(AUDIT-AUTO|VEILLE-AUTO|VEILLE-INSTALLE)" && continue
    # Et les sessions de test de permissions / de réglages (sans lien avec le travail).
    jq -r 'select(.type == "user" and (.message.content | type) == "string") | .message.content' "$t" 2>/dev/null \
      | head -1 | grep -qiE "^\s*(test|essai)[ s]*(de |des |du )?(permission|hook|r[eé]glage|write|bash)" && continue
    texte="$(condenser "$t" "$jour")"
    [ -n "$texte" ] && { echo "## Session $(basename "$t" .jsonl)"; echo "$texte"; echo; } >> "$matiere"
  done
  grep -q "^## Session" "$matiere" && break
done
grep -q "^## Session" "$matiere" || { echo "Audit : aucune conversation sur les 7 derniers jours."; exit 0; }
# AUDIT_TEST=1 : montre la matière sans lancer Claude.
[ -n "$AUDIT_TEST" ] && { echo "Jour : $jour"; wc -c "$matiere"; grep -c "^## Session" "$matiere"; cat "$matiere"; exit 0; }

consigne="$(cat "$depot/scripts/audit-prompt.md")

Date du jour : $(date +%F) ($(date +%A)). Jour analysé : $jour.
Dossier de travail, le seul où tu peux écrire : $depot (chemins complets à partir de lui).
Pas de Bash dans cette tâche : lis avec Read, Grep et Glob, écris avec Write et Edit.
Taille actuelle (plafond 16 000 octets) : $(cd Pro && wc -c preferences.md preferences-creation.md 2>/dev/null | head -2 | awk '{print $2 " " $1}' | paste -sd ',' -).
Conversations à auditer (lecture seule, hors dépôt) : $matiere"

# Réglages du projet seulement et mode « dontAsk » : tout ce qui n'est pas listé est refusé.
# Sans ces deux options, tes réglages personnels (~/.claude/settings.json) s'ajoutent à la liste
# et peuvent l'élargir (mode auto, Bash permis).
claude -p "$consigne" --model sonnet --setting-sources project --permission-mode dontAsk --strict-mcp-config --add-dir "$travail" \
  --allowedTools Read Glob Grep \
  "Edit(/$depot/Pro/**)" "Edit(/$depot/Perso/**)" \
  --disallowedTools Bash
code=$?
# Alerte téléphone si l'audit a échoué.
[ "$code" -ne 0 ] && "$depot/scripts/alerte-echec.sh" "Audit en échec" "L'audit de 5 h a échoué (code $code)."

# Filet de sécurité si le hook Stop n'a pas committé (le filtre s'applique).
echo '{}' | "$depot/scripts/sauvegarde.sh"

# Copie de secours bloquée ou en échec : alerte téléphone.
[ -z "$1" ] && "$depot/scripts/surveille-secours.sh" --alerter

# Puis Claude installe lui-même les outils demandés par l'audit.
[ -z "$1" ] || [ "$1" = "$(date +%F)" ] && "$depot/scripts/outillage.sh"
