#!/bin/bash
# Outillage autonome (lancé par audit.sh juste après l'audit) : Claude installe lui-même de quoi répondre aux
# « Besoins d'outils » de l'audit, puis vérifie que tout marche encore.
# Si une vérification échoue, tout est annulé. Le rapport s'ajoute au rapport d'audit (page de veille).
# Usage manuel : scripts/outillage.sh [AAAA-MM-JJ]
export TZ=Europe/Paris
export PATH="$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
# Connexion longue durée des tâches sans surveillance (claude setup-token), hors dépôt.
[ -f "$HOME/.config/claude-nuit/jeton.env" ] && . "$HOME/.config/claude-nuit/jeton.env"
depot="$(cd "$(dirname "$0")/.." && pwd)"
cd "$depot" || exit 1
jour="${1:-$(date +%F)}"
rapport="Pro/audit/$jour.md"
[ -f "$rapport" ] || { echo "Outillage : pas de rapport d'audit $rapport."; exit 0; }
grep -A50 "^## Besoins d'outils" "$rapport" | sed '1d;/^## /,$d' | grep -q '^- ' || { echo "Outillage : aucun besoin d'outil."; exit 0; }

# Point de retour : commit actuel + copie des réglages utilisateur (hors dépôt).
avant="$(git rev-parse HEAD)"
sauve="$(mktemp)"; cp "$HOME/.claude/settings.json" "$sauve" 2>/dev/null
journal="$HOME/Assistant/logs/outillage.log"
# Banc des garde-fous : copie d'avant le passage, pour qu'il ne puisse pas être assoupli en même temps qu'eux.
banc="$(mktemp -d)"; cp scripts/teste-gardes.py "$banc/" 2>/dev/null
python3 -I "$banc/teste-gardes.py" --depot "$depot" --echecs > "$banc/avant" 2>/dev/null

# Dossier temporaire des téléchargements, effacé à la fin (la tâche n'a pas le droit de supprimer).
temporaire="$(mktemp -d "$depot/tmp-outillage.XXXXXX")" || exit 1
trap 'rm -rf "$temporaire"' EXIT

consigne="$(cat scripts/outillage-prompt.md)

Date du jour : $jour. Rapport d'audit : \`$rapport\`.
Dossier de travail, le seul où tu peux écrire : $depot (chemins complets à partir de lui). Dossier temporaire pour les git clone, effacé tout seul à la fin : $temporaire
Commandes : une par appel, sans enchaînement (&&, ;, |), boucle, redirection ni « cat > ». Permises : git clone, mkdir, cp, chmod +x, ls, jq, bash -n, claude plugin, claude mcp list. Tout le reste est refusé : fichiers avec Write et Edit, lecture avec Read, Grep et Glob."

# Réglages du projet seulement et mode « dontAsk » : tout ce qui n'est pas listé est refusé.
# Sans ces deux options, tes réglages personnels (~/.claude/settings.json) s'ajoutent à la liste
# et peuvent l'élargir (mode auto, Bash permis).
claude -p "$consigne" --model sonnet --setting-sources project --permission-mode dontAsk --strict-mcp-config \
  --allowedTools Read Glob Grep WebFetch WebSearch \
  "Edit(/$depot/.claude/**)" "Edit(/$depot/scripts/**)" "Edit(/$depot/Pro/audit/**)" "Edit(/$depot/Pro/veille/**)" "Edit(~/.claude/settings.json)" \
  "Bash(git clone:*)" "Bash(mkdir:*)" "Bash(cp:*)" "Bash(chmod +x:*)" "Bash(ls:*)" "Bash(jq:*)" "Bash(bash -n:*)" \
  "Bash(claude plugin:*)" "Bash(claude mcp list:*)" \
  --disallowedTools "Edit(/$depot/scripts/sauvegarde.sh)" "Edit(/$depot/scripts/filtre*)" \
  "Edit(/$depot/scripts/outillage*)" "Edit(/$depot/CLAUDE.md)" \
  >> "$journal" 2>&1

# Vérifications : réglages lisibles, scripts valides, hooks qui tournent, une session Claude qui répond.
erreur=""
for f in .claude/settings.json "$HOME/.claude/settings.json"; do
  [ -f "$f" ] && ! jq empty "$f" 2>/dev/null && erreur="$erreur réglages illisibles ($f) ;"
done
for f in scripts/*.sh; do bash -n "$f" 2>/dev/null || erreur="$erreur script invalide ($f) ;"; done
# Fichiers préparés pour .claude/ (branchés par la prochaine session) : JSON lisible.
for f in $(find "Pro/audit/a-brancher/$jour" -name '*.json' 2>/dev/null); do
  jq empty "$f" 2>/dev/null || erreur="$erreur réglage préparé illisible ($f) ;"
done
bash scripts/demarrage.sh > /dev/null 2>&1 || erreur="$erreur hook de démarrage en erreur ;"
echo '{"transcript_path":"/inexistant"}' | bash scripts/garde-conso.sh > /dev/null 2>&1 \
  || erreur="$erreur hook de consommation en erreur ;"
# Un garde-fou qui marchait avant le passage doit encore marcher après (seuls les échecs nouveaux comptent).
if [ -f "$banc/teste-gardes.py" ]; then
  python3 -I "$banc/teste-gardes.py" --depot "$depot" --echecs > "$banc/apres" 2>> "$journal"; code=$?
  casses="$(grep -Fxv -f "$banc/avant" "$banc/apres" | head -5 | paste -sd '|' | sed 's/|/ | /g')"
  [ -n "$casses" ] && erreur="$erreur garde-fou cassé ($casses) ;"
  [ "$code" -gt 1 ] && erreur="$erreur banc des garde-fous en panne ;"
fi
rm -rf "$banc"
reponse="$(timeout 180 claude -p "Réponds seulement : OK" --model haiku 2>&1)"
grep -q "OK" <<< "$reponse" || erreur="$erreur une session Claude ne démarre plus ;"

if [ -n "$erreur" ]; then
  # Retour arrière complet : fichiers d'outillage du dépôt et réglages utilisateur.
  git checkout "$avant" -- .claude scripts 2>/dev/null
  git clean -fdq -- .claude scripts
  rm -rf "Pro/audit/a-brancher/$jour"
  [ -s "$sauve" ] && cp "$sauve" "$HOME/.claude/settings.json"
  printf '\n## Outillage annulé\n- Vérification échouée :%s tout a été remis comme avant. Détail : `~/Assistant/logs/outillage.log`.\n' "$erreur" >> "$rapport"
  echo "=== $(date '+%F %T') ANNULÉ :$erreur" >> "$journal"
fi
rm -f "$sauve"

git add -A -- .claude scripts 2>/dev/null
git diff --cached --quiet || git commit -q -m "Outillage autonome après l'audit du $jour"
echo '{}' | scripts/sauvegarde.sh
