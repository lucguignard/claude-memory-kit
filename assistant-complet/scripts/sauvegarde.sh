#!/bin/bash
# Hook Stop : committe en local tout changement de Pro/ et Perso/ (fiches, journal, chantiers).
export TZ=Europe/Paris
entree="$(cat 2>/dev/null)"  # JSON du hook (contient stop_hook_active)
depot="$(cd "$(dirname "$0")/.." && pwd)"
cd "$depot" || exit 0
[ -z "$(git status --porcelain -- Pro Perso)" ] && exit 0
if [ "$CLAUDE_CODE_REMOTE" = "true" ]; then machine=cloud
# Une machine peut se nommer elle-même (ex. le serveur ThinkPad : ~/.claude-machine contient « serveur »).
elif [ -s "$HOME/.claude-machine" ]; then machine="$(head -1 "$HOME/.claude-machine")"
elif [ "$(uname)" = "Darwin" ]; then machine=mac
else machine=pc; fi
git add -A -- Pro Perso
# Gros fichiers (> 5 Mo) : jamais dans le dépôt, ils vont sur le Drive.
git diff --cached --name-only --diff-filter=AM -z | while IFS= read -r -d '' f; do
  if [ "$(wc -c < "$f")" -gt 5242880 ]; then
    git reset -q -- "$f"
    echo "Sauvegarde du contexte : « $f » fait plus de 5 Mo, non sauvegardé dans le dépôt (à mettre sur le Drive)." >&2
  fi
done
git diff --cached --quiet && exit 0
# Filtre infos sensibles : rien n'est enregistré tant que ce n'est pas nettoyé.
if ! alertes="$("$depot/scripts/filtre.sh")"; then
  git reset -q
  if grep -q '"stop_hook_active": *true' <<< "$entree"; then
    echo "Filtre : infos sensibles toujours présentes, rien n'a été enregistré. À régler avec l’utilisateur :" >&2
    echo "$alertes" >&2
    exit 0  # deuxième passage : on n'insiste pas, pour ne pas tourner en boucle
  fi
  {
    echo "FILTRE : ces ajouts contiennent des infos sensibles, rien n'a été enregistré."
    echo "$alertes"
    echo "Retire-les des fichiers (ou remplace par un rôle / une formulation sans chiffre), puis termine ta réponse en le signalant à l’utilisateur."
    echo "Si c'est une coordonnée GÉNÉRIQUE et publique (standard, SAV), demande à l’utilisateur avant de l'ajouter à scripts/filtre-autorises.txt."
  } >&2
  exit 2
fi
# Historique local uniquement : le serveur est la seule source, plus de push (la copie de secours chiffrée part sur le Drive chaque nuit).
git commit -q -m "Contexte : sauvegarde auto ($machine, $(date '+%F %H:%M'))" || exit 0
exit 0
