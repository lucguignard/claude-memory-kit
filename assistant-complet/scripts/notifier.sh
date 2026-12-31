#!/bin/bash
# Prévient la personne sur son téléphone, depuis n'importe quelle session (avec ou sans Remote Control).
# Usage : scripts/notifier.sh "Titre" "Message"
# 1) notification web de l'app « Aujourd'hui » (chiffrée, texte transmis) ; 2) sinon ntfy, message générique seulement (sujet public).
# NOTIFIER_ESSAI=1 : n'envoie rien, dit ce qui partirait. Code 0 = envoyé, 1 = usage, 2 = rien n'est parti.
[ -n "$1" ] && [ -n "$2" ] || { echo 'Usage : notifier.sh "Titre" "Message"' >&2; exit 1; }
app="${NOTIFIER_APP:-$HOME/Assistant/applis/aujourdhui}"
config="${NOTIFIER_CONFIG:-$HOME/Assistant/applis/veille/config.json}"
if [ -f "$app/push.js" ]; then
  n=$(timeout 40 node -e '
    const push = require(process.argv[1]), [titre, texte] = process.argv.slice(2);
    if (process.env.NOTIFIER_ESSAI) console.log(push.abonnes().length);
    else push.envoie({ titre, texte, vers: "jour" }, m => console.error(m)).then(k => console.log(k));
  ' "$app/push.js" "$1" "$2")
  if [ "${n:-0}" -gt 0 ] 2>/dev/null; then
    [ -n "$NOTIFIER_ESSAI" ] && echo "Essai : partirait par l'app « Aujourd'hui » ($n abonnement(s))." || echo "Notification envoyée par l'app « Aujourd'hui »."
    exit 0
  fi
fi
sujet=$(jq -r '.ntfy_sujet // empty' "$config" 2>/dev/null)
if [ -n "$sujet" ]; then
  [ -n "$NOTIFIER_ESSAI" ] && { echo "Essai : partirait par ntfy (message générique)."; exit 0; }
  if curl -fsS -m 10 -H "Title: Jarvis" -d "Un message t'attend : ouvre la session Claude." "https://ntfy.sh/$sujet" >/dev/null 2>&1; then
    echo "Notification générique envoyée par ntfy (peut n'apparaître qu'à l'ouverture de l'app)."
    exit 0
  fi
fi
echo "Aucune notification n'est partie : ne pas annoncer à la personne qu'il a été prévenu." >&2
exit 2
