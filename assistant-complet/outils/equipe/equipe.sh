#!/bin/bash
# Fait travailler une équipe d'agents : un par fiche de postes/, à la suite, puis assemble leurs comptes rendus dans bilans/.
# Usage : equipe.sh [--refaire]   (--refaire remplace le bilan du jour)
# Consomme ton abonnement Claude : un passage par poste, 20 minutes au plus chacun.
export SESSION_AUTO=1
export PATH="$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
[ -f "$HOME/.config/claude-nuit/jeton.env" ] && . "$HOME/.config/claude-nuit/jeton.env"
d="$(cd "$(dirname "$0")" && pwd)"; cd "$d" || exit 1
refaire=0
case "${1:-}" in "") ;; --refaire) refaire=1 ;; *) sed -n '2,4p' "$0"; exit 2 ;; esac
command -v claude >/dev/null || { echo "Claude Code (claude) est introuvable."; exit 1; }
if grep -q "À REMPLIR" objectif.md postes/*.md; then
  echo "À compléter avant de lancer l'équipe :"; grep -n "À REMPLIR" objectif.md postes/*.md; exit 1
fi
exec 9> .verrou; flock -n 9 || { echo "L'équipe travaille déjà."; exit 0; }
jour="$(date +%F)"; bilan="bilans/$jour.md"; echecs=0
[ -e "$bilan" ] && [ "$refaire" = 0 ] && { echo "Bilan du $jour déjà prêt (--refaire pour le remplacer)."; exit 0; }
mkdir -p bilans comptes-rendus
echo "# Bilan du $jour" > "$bilan.tmp"
# Un compte rendu d'un passage précédent ne doit pas passer pour celui d'aujourd'hui.
rm -f comptes-rendus/"$jour"-*.md
for fiche in postes/*.md; do
  p="$(basename "$fiche" .md)"
  [[ "$p" =~ ^[0-9A-Za-z_-]+$ ]] || { echo "Nom de fiche refusé : $p (lettres sans accent, chiffres, tirets)"; echecs=$((echecs+1)); continue; }
  cr="comptes-rendus/$jour-$p.md"
  mkdir -p "travaux/$p"
  # Chacun lit tout le dossier, mais n'écrit que ses travaux et son compte rendu du jour. Pas de commandes, pas de sous-agents.
  # --setting-sources project (plus bas) écarte tes réglages personnels : un « Edit » autorisé partout passerait avant cette liste.
  outils=("Read(/$d/**)" "Edit(/$d/travaux/$p/**)" "Edit(/$d/$cr)")
  interdits=(Bash Agent)
  if grep -q '^Web : oui' "$fiche"; then outils+=(WebSearch WebFetch); else interdits+=(WebSearch WebFetch); fi
  timeout 1200 claude -p "Date : $jour. Ton poste : $p. Lis regles.md, objectif.md, consignes.md et $fiche, puis les comptes rendus d'aujourd'hui de tes collègues s'il y en a, et le dernier des tiens. Fais ton travail du jour, puis écris ton compte rendu dans $cr." \
    --model sonnet --permission-mode default --setting-sources project --strict-mcp-config \
    --allowedTools "${outils[@]}" --disallowedTools "${interdits[@]}" < /dev/null
  code=$?
  { echo; echo "## $p"; echo; } >> "$bilan.tmp"
  if [ -s "$cr" ]; then cat "$cr" >> "$bilan.tmp"
  else echo "Pas de compte rendu (code $code)." >> "$bilan.tmp"; echecs=$((echecs+1)); fi
done
mv "$bilan.tmp" "$bilan"
prevenir="$HOME/Assistant/scripts/notifier.sh"
if [ -x "$prevenir" ]; then
  suite="Tout le monde a rendu son compte rendu."; [ "$echecs" = 0 ] || suite="Compte rendu manquant : $echecs."
  "$prevenir" "Bilan de l'équipe" "$suite" || true
fi
echo "$d/$bilan : prêt, $echecs échec(s)."
[ "$echecs" -eq 0 ]
