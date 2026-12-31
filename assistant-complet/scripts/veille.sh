#!/bin/bash
# Veille IA quotidienne (cron, 6 h) : cherche les skills, plugins et techniques qui auraient aidé l’utilisateur
# dans son travail de la veille (journaux pro et perso + demandes tapées dans les sessions Claude du serveur).
export TZ=Europe/Paris
# Tâche sans personne devant : le démarrage n'y affiche pas les rappels « à brancher ».
export SESSION_AUTO=1
export PATH="$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
# Connexion longue durée des tâches sans surveillance (claude setup-token), hors dépôt.
[ -f "$HOME/.config/claude-nuit/jeton.env" ] && . "$HOME/.config/claude-nuit/jeton.env"
depot="$(cd "$(dirname "$0")/.." && pwd)"
cd "$depot" || exit 1
mkdir -p Pro/veille Perso/veille
travail="$(mktemp -d)"; trap 'rm -rf "$travail"' EXIT
matiere="$travail/travail-de-la-veille.md"

# Dernier jour travaillé (jusqu'à 7 jours en arrière, pour le lundi ou après des congés).
for n in 1 2 3 4 5 6 7; do
  jour="$(date -d "-$n day" +%F)"
  : > "$matiere"
  for f in Pro/journal/"$jour"-*.md Perso/journal/"$jour"-*.md; do
    [ -f "$f" ] && { echo "## Journal $f"; cat "$f"; echo; } >> "$matiere"
  done
  # Demandes tapées par l’utilisateur ce jour-là (pas les sorties d'outils ni les runs de veille).
  find "$HOME/.claude/projects" -name '*.jsonl' -newermt "$jour" 2>/dev/null | while read -r t; do
    # Conversations que l’utilisateur veut garder privées : jamais lues (liste hors dépôt).
    basename "$t" .jsonl | grep -qxFf "$HOME/.config/claude-nuit/sessions-privees.txt" 2>/dev/null && continue
    demandes="$(jq -r --arg d "$jour" '
      select(.type == "user" and (.message.content | type) == "string")
      | select((.timestamp // "" | sub("\\.[0-9]+Z$"; "Z") | fromdateiso8601? | strflocaltime("%F")) == $d)
      | .message.content
      | select(startswith("<") | not)
      | select(contains("VEILLE-AUTO") | not)
      | select(startswith("[Image") or startswith("This session is being continued") | not)
      | "- " + (.[0:600] | gsub("\n"; " "))' "$t" 2>/dev/null)"
    [ -n "$demandes" ] && { echo "## Session $(basename "$t" .jsonl)"; echo "$demandes"; echo; } >> "$matiere"
  done
  [ -s "$matiere" ] && break
done
[ -s "$matiere" ] || echo "(Aucune activité trouvée sur les 7 derniers jours.)" > "$matiere"
# Audit de 5 h : ses « Besoins d'outils » sont prioritaires pour la veille.
for a in Pro/audit/"$(date +%F)"*.md Perso/audit/"$(date +%F)"*.md; do
  [ -f "$a" ] && { echo "## Audit de la nuit ($a)"; cat "$a"; echo; } >> "$matiere"
done

consigne="$(cat "$depot/scripts/veille-prompt.md")

Date du jour : $(date +%F). Jour de travail analysé : $jour.
Dossier de travail, le seul où tu peux écrire : $depot (chemins complets à partir de lui).
Pas de Bash dans cette tâche : lis avec Read, Grep et Glob, écris avec Write et Edit. Pages et dépôts : WebFetch.
Matière à analyser (lecture seule, hors dépôt) : $matiere"

# Réglages du projet seulement et mode « dontAsk » : tout ce qui n'est pas listé est refusé.
# Sans ces deux options, tes réglages personnels (~/.claude/settings.json) s'ajoutent à la liste
# et peuvent l'élargir (mode auto, Bash permis).
claude -p "$consigne" --model sonnet --setting-sources project --permission-mode dontAsk --strict-mcp-config --add-dir "$travail" \
  --allowedTools Read Glob Grep WebSearch WebFetch Agent SearchSkills SearchPlugins ListSkills \
  "Edit(/$depot/Pro/veille/**)" "Edit(/$depot/Perso/veille/**)" \
  --disallowedTools Bash
code=$?
# Alerte téléphone si la veille a échoué ou n'a pas écrit la note du jour.
if [ "$code" -ne 0 ] || [ ! -f "Pro/veille/$(date +%F).md" ]; then
  "$depot/scripts/alerte-echec.sh" "Veille en échec" "La veille de 6 h n'a pas produit sa note du jour (code $code)."
fi

# Le JSON lu par la page du matin est contrôlé ici : la tâche n'a pas Bash.
for f in Pro/veille/"$(date +%F)"*.json Perso/veille/"$(date +%F)"*.json; do
  [ -f "$f" ] && ! jq empty "$f" 2>/dev/null && "$depot/scripts/alerte-echec.sh" "Veille illisible" "Le fichier $f n'est pas un JSON valide."
done

# Filet de sécurité si le hook Stop n'a pas committé (le filtre s'applique).
echo '{}' | "$depot/scripts/sauvegarde.sh"
