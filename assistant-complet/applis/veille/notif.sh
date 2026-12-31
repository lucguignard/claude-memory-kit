#!/bin/bash
# Cron 7 h : prévient l’utilisateur sur son téléphone (appli ntfy) que la veille du jour est prête. Rien de détaillé dans le message.
export TZ=Europe/Paris
ici="$(cd "$(dirname "$0")" && pwd)"
depot="$(jq -r .depot "$ici/config.json")"
jour="$(date +%F)"
nb=0
for f in "$depot/Pro/veille/$jour.json" "$depot/Perso/veille/$jour.json"; do
  [ -f "$f" ] && nb=$((nb + $(jq '.elements | length' "$f")))
done
if [ "$nb" -eq 0 ]; then
  [ -f "$depot/Pro/veille/$jour.md" ] && msg="Ta veille du $(date +%d/%m) : rien de solide aujourd'hui." || msg="La veille de ce matin n'a pas tourné. Regarde le journal du serveur."
else
  [ "$nb" -gt 1 ] && s=s || s=
  titres="$(jq -rs '[.[].elements[]] | to_entries | map("\(.key + 1). \(.value.titre)") | join("\n")' \
    $(ls "$depot/Pro/veille/$jour.json" "$depot/Perso/veille/$jour.json" 2>/dev/null))"
  msg="$(printf 'Ta veille du %s : %s idée%s à trier.\n%s' "$(date +%d/%m)" "$nb" "$s" "$titres")"
fi
# Résumé de l'audit de 5 h, en une ligne sous les idées.
audit="$(sed -n 's/^Résumé : //p' "$depot/Pro/audit/$jour.md" 2>/dev/null | head -1)"
[ -n "$audit" ] && msg="$(printf '%s\nAudit de la nuit : %s' "$msg" "$audit")"
# Veille appart (6 h 40) : nouvelles annonces dans les critères.
immo="$ici/../immo/data/$jour.json"
if [ -f "$immo" ]; then
  if [ "$(jq .premier_passage "$immo")" = true ]; then ap="$(jq .dans_criteres "$immo") annonces dans vos critères"
  else ap="$(jq .nouveaux "$immo") nouvelle(s) ou en baisse dans vos critères"; fi
  # Pépites nouvelles ou en baisse aujourd'hui (nettement sous les annonces et les ventes comparables).
  pep="$(jq '[.biens[] | select(.verdict == "pepite" and (.nouveau or .baisse > 0 or $p))] | length' --argjson p "$(jq .premier_passage "$immo")" "$immo" 2>/dev/null)"
  [ "${pep:-0}" -gt 0 ] && ap="$ap, dont $pep PÉPITE(S) à regarder vite"
  msg="$(printf '%s\nAppart : %s' "$msg" "$ap")"
fi
lien="$(jq -r '.adresse + "/?k=" + .cle' "$ici/config.json")"; curl -fsS -m 20 -H "Title: Veille du matin" -H "Click: $lien" -H "Actions: view, Ouvrir la veille, $lien" \
  -d "$msg" "https://ntfy.sh/$(jq -r .ntfy_sujet "$ici/config.json")" > /dev/null
