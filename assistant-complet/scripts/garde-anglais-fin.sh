#!/bin/bash
# Hook Stop : si le texte du tour (y compris la réponse finale) contient une phrase en anglais, demande une fois de la redire en français.
# Une phrase n'est signalée qu'une fois par session ; muet sinon. Détail : scripts/garde-anglais.py --stop
python3 -I "$(dirname "$(readlink -f "$0")")/garde-anglais.py" --stop 2>/dev/null
exit 0
