#!/bin/bash
# Contexte de reprise pour le skill /reprise : fin du dernier journal, chantier correspondant au sujet, état git.
export TZ=Europe/Paris
depot="$(cd "$(dirname "$0")/.." && pwd)"
racine="$depot/Pro"
sujet="$*"
dernier=$(ls "$racine"/journal/*.md 2>/dev/null | grep -v LISEZMOI | sort | tail -1)
if [ -n "$dernier" ]; then
  echo "### Dernier journal ($(basename "$dernier"))"; tail -n 20 "$dernier"
fi
if [ -n "$sujet" ]; then
  for mot in $sujet; do
    for d in "$racine"/chantiers/*/; do
      case "$(basename "$d")" in *"$mot"*)
        echo; echo "### Chantier $(basename "$d") : avancement"; tail -n 25 "$d/avancement.md" 2>/dev/null ;;
      esac
    done
  done | awk '!vu[$0]++ || /^$/'
fi
echo; echo "### État git"; git -C "$depot" status --short | head -10; git -C "$depot" log --oneline -3
exit 0
