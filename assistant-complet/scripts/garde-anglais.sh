#!/bin/bash
# Hook PostToolUse : rappelle la règle « tout en français » si une phrase en anglais vient d'être affichée.
# Ne bloque jamais. Détail et mesure : scripts/garde-anglais.py
python3 -I "$(dirname "$(readlink -f "$0")")/garde-anglais.py" 2>/dev/null
exit 0
