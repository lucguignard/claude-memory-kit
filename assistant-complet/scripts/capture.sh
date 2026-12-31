#!/bin/bash
# Capture d'écran en une commande, sans chercher le navigateur : prend le Chromium déjà présent.
# Usage : capture.sh <url|fichier.html> [sortie.png] [largeur] [hauteur]
src="$1"; out="${2:-/tmp/capture.png}"; w="${3:-800}"; h="${4:-900}"
[ -z "$src" ] && { echo "Usage : capture.sh <url|fichier.html> [sortie.png] [largeur] [hauteur]" >&2; exit 1; }
[ -f "$src" ] && src="file://$(readlink -f "$src")"
bin=""
for c in "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell \
         "$HOME"/.cache/ms-playwright/chromium-*/chrome-linux*/chrome \
         "$(command -v chromium)" "$(command -v chromium-browser)" "$(command -v google-chrome)"; do
  [ -n "$c" ] && [ -x "$c" ] && bin="$c"
done
if [ -z "$bin" ]; then echo "Aucun Chromium trouvé : utiliser node scripts/capture.cjs" >&2; exit 2; fi
timeout 60 "$bin" --headless --no-sandbox --disable-gpu --hide-scrollbars \
  --window-size="$w,$h" --screenshot="$out" "$src" >/dev/null 2>&1
[ -s "$out" ] && echo "$out" || { echo "Capture échouée" >&2; exit 3; }
