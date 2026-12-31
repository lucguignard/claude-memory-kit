#!/bin/bash
# Point du matin (cron, jours ouvrés, 7 h 30) : Jarvis écrit l'état des dossiers pro + une idée,
# puis l’envoie à l’utilisateur, depuis une boîte mail réservée à l’assistant (réglage : Pro/point-du-matin/LISEZMOI.md).
# Usage : point-du-matin.sh [--sans-envoi] [--forcer]   (--forcer : même un jour férié ou en pause)
export TZ=Europe/Paris
# Tâche sans personne devant : le démarrage n'y affiche pas les rappels « à brancher ».
export SESSION_AUTO=1
export PATH="$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
[ -f "$HOME/.config/claude-nuit/jeton.env" ] && . "$HOME/.config/claude-nuit/jeton.env"
depot="$(cd "$(dirname "$0")/.." && pwd)"
cd "$depot" || exit 1
envoi=1; forcer=0
for a in "$@"; do case "$a" in --sans-envoi) envoi=0 ;; --forcer) forcer=1 ;; esac; done
jour="$(date +%F)"
dossier="Pro/point-du-matin"
mkdir -p "$dossier"

# Jours ouvrés seulement : pas le week-end, pas les jours fériés, pas pendant une pause (congés).
if [ "$forcer" -eq 0 ]; then
  ferie="$(python3 "$depot/scripts/point-du-matin-mail.py" --ferie "$jour")"
  [ "$ferie" = "oui" ] && { echo "$jour : week-end ou férié, pas de point."; exit 0; }
  pause="$(cat "$dossier/pause-jusqu-au" 2>/dev/null | tr -d '[:space:]')"
  [ -n "$pause" ] && [[ "$jour" < "$pause" || "$jour" == "$pause" ]] && { echo "$jour : en pause jusqu'au $pause."; exit 0; }
fi

python3 scripts/tableau-chantiers.py > /dev/null 2>&1
travail="$(mktemp -d)"; trap 'rm -rf "$travail"' EXIT
matiere="$travail/matiere.md"
{
  echo "# Journaux pro des 7 derniers jours"
  for n in 0 1 2 3 4 5 6 7; do
    for f in Pro/journal/"$(date -d "-$n day" +%F)"-*.md; do
      [ -f "$f" ] && { echo "## $f"; cat "$f"; echo; }
    done
  done
  echo "# Réponses de l’utilisateur aux points précédents (ses consignes)"
  python3 "$depot/scripts/point-du-matin-mail.py" --reponses || echo "(lecture des réponses impossible ce matin)"
} > "$matiere"

consigne="$(cat "$depot/scripts/point-du-matin-prompt.md")

Date du jour : $jour ($(date +%A)).
Dossier de travail, le seul où tu peux écrire : $depot (chemins complets à partir de lui).
Pas de Bash dans cette tâche : lis avec Read, Grep et Glob, écris avec Write et Edit.
Matière (lecture seule, hors dépôt) : $matiere"

# Réglages du projet seulement et mode « dontAsk » : tout ce qui n'est pas listé est refusé.
# Sans ces deux options, tes réglages personnels (~/.claude/settings.json) s'ajoutent à la liste
# et peuvent l'élargir (mode auto, Bash permis).
claude -p "$consigne" --model opus --setting-sources project --permission-mode dontAsk --strict-mcp-config --add-dir "$travail" \
  --allowedTools Read Glob Grep WebSearch "Edit(/$depot/$dossier/**)" \
  --disallowedTools Bash
code=$?
mail="$dossier/$jour.html"
if [ "$code" -ne 0 ] || [ ! -s "$mail" ]; then
  "$depot/scripts/alerte-echec.sh" "Point du matin en échec" "Jarvis n'a pas pu rédiger le point du matin (code $code)."
  exit 1
fi

# Filtre pro avant tout envoi : rien de sensible ne part ni n'est sauvegardé.
git add "$dossier" 2>/dev/null
if ! bloque="$("$depot/scripts/filtre.sh")"; then
  echo "$bloque"
  "$depot/scripts/alerte-echec.sh" "Point du matin retenu" "Le filtre pro a bloqué le point du matin : rien n'est parti. À corriger en session."
  git reset -q "$dossier"
  exit 1
fi

if [ "$envoi" -eq 1 ]; then
  python3 "$depot/scripts/point-du-matin-mail.py" --envoyer "$mail" \
    || "$depot/scripts/alerte-echec.sh" "Point du matin non envoyé" "Le mail du point du matin n'est pas parti (voir logs/point-du-matin.log)."
fi

echo '{}' | "$depot/scripts/sauvegarde.sh"
