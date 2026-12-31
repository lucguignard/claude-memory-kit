#!/bin/bash
# Installe l'assistant dans ~/Assistant (chemin attendu par les scripts). N'écrase jamais un fichier existant.
# Usage : bash installe.sh
set -e
src="$(cd "$(dirname "$0")" && pwd)"
cible="$HOME/Assistant"
for c in git jq python3; do command -v "$c" >/dev/null || { echo "Il manque : $c (à installer d'abord)"; exit 1; }; done
command -v node >/dev/null || echo "Note : node est absent. L'assistant marche sans, mais pas les applis ni les captures."
command -v claude >/dev/null || echo "Note : Claude Code (claude) est absent, à installer avant de commencer : https://code.claude.com/docs"
# Sur Mac, ~/assistant et ~/Assistant sont le même dossier : ne pas mélanger avec le kit de base.
[ -e "$cible/kit.conf" ] && { echo "$cible contient déjà le kit de base : déplace ou renomme ce dossier, puis relance."; exit 1; }
if [ "$src" = "$cible" ]; then echo "Déjà dans $cible : rien à copier."; else
  mkdir -p "$cible"
  # Seuls les fichiers du dossier sont copiés, un par un ; un fichier déjà présent est gardé tel quel.
  ( cd "$src" && find . -type f -not -path '*/node_modules/*' -not -path './.git/*' -not -path './logs/*' -not -name reglages.env ) | while read -r f; do
    if [ -e "$cible/$f" ]; then echo "Gardé : ${f#./}"
    else mkdir -p "$cible/$(dirname "$f")"; cp -p "$src/$f" "$cible/$f"; fi
  done
fi
cd "$cible"
mkdir -p logs
find scripts outils applis .claude -type f \( -name '*.sh' -o -name '*.py' \) -not -path '*/node_modules/*' -exec chmod +x {} +
chmod +x outils/acces/c outils/acces/ts
neuf=; [ -e .git ] || { git init -q; neuf=1; }
# La sauvegarde automatique committe toute seule : il lui faut une identité.
git config user.email >/dev/null || { git config user.name "assistant"; git config user.email "assistant@localhost"; }
# Dossier qui avait déjà son historique : on n'y committe rien, tu choisis.
if [ -n "$neuf" ]; then git add -A; git diff --cached --quiet || git commit -q -m "Installation de l'assistant"; fi
cat <<FIN

Installé dans $cible

1. Lis .claude/settings.json : il lance des scripts à chaque étape. Claude Code te demandera de les accepter.
2. cd ~/Assistant && claude
   Au premier démarrage, l'assistant te pose les questions de Pro/profil.md et remplit tes fiches.
3. Le reste est à la carte : LISEZMOI.md, puis methodes/ et outils/LISEZMOI.md.
FIN
