#!/bin/bash
# Hook SessionStart (source compact) : rappelle en bref le chantier touché dans les 2 derniers jours (sinon rien).
depot="$(cd "$(dirname "$0")/.." && pwd)"
dernier=$(find "$depot/Pro/chantiers" "$depot/Perso/chantiers" -mindepth 1 -maxdepth 1 -type d -mtime -2 -printf '%T@ %p\n' 2>/dev/null | sort -rn | head -1 | cut -d' ' -f2-)
[ -z "$dernier" ] && exit 0
echo "Après compactage : chantier récent ${dernier#$depot/}/ (lire plan.md / trouvailles.md au besoin)."
[ -f "$dernier/plan.md" ] && { echo "Reste à faire :"; grep -m 8 -- '- \[ \]' "$dernier/plan.md"; }
[ -f "$dernier/avancement.md" ] && { echo "Derniers points :"; tail -n 3 "$dernier/avancement.md" | cut -c1-300; }
exit 0
