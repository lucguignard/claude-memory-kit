#!/usr/bin/env bash
# Garde-fou des commandes destructives (idée reprise d'ECC « safety-guard », MIT, rendue bloquante).
# PreToolUse Bash : bloque (exit 2) ce qui est irréversible ou éteint une machine, avec la marche à suivre.
# Passer outre, avec l'accord explicite de l’utilisateur : préfixer la commande de « GARDE_OK=1 ».
cmd=$(jq -r '.tool_input.command // empty' 2>/dev/null)
[ -n "$cmd" ] || exit 0
[[ "$cmd" == GARDE_OK=1\ * ]] && exit 0
motif=""
# rm -r/-f visant la racine, le dossier personnel, le dépôt ~/Assistant entier
if printf '%s' "$cmd" | grep -Eq '(^|[;&|(`[:space:]])(sudo[[:space:]]+)?rm[[:space:]]+(-[a-zA-Z]*[rRf][a-zA-Z]*[[:space:]]+)+(--[[:space:]]+)?("?(/|~|\$HOME|$HOME)/?"?|"?(~|\$HOME|$HOME)/Assistant/?"?|\.|\*)([[:space:];&|)]|$)'; then
  motif="suppression récursive d'un dossier racine (/, ~, ~/Assistant, . ou *)"
elif printf '%s' "$cmd" | grep -Eq 'git[[:space:]]+push([^;&|]*)[[:space:]](-f|--force|--force-with-lease)([[:space:]=;&|]|$)|git[[:space:]]+push[^;&|]*[[:space:]]\+[A-Za-z0-9_/.-]+'; then
  motif="push forcé (réécrit l'historique distant)"
elif printf '%s' "$cmd" | grep -Eq 'git[[:space:]]+(reset[[:space:]]+--hard|clean[[:space:]]+-[a-zA-Z]*f|checkout[[:space:]]+(--[[:space:]]+)?\.([[:space:];&|]|$)|restore[[:space:]]+(--[a-z]+[[:space:]]+)*\.([[:space:];&|]|$))'; then
  motif="abandon de modifications locales (reset --hard, clean -f, checkout ., restore .)"
elif printf '%s' "$cmd" | grep -Eiq '(^|[;&|(`{]|ssh[[:space:]]+(-[a-zA-Z]+[[:space:]]+)*[^[:space:]]+)[[:space:]]*["'"'"']?[[:space:]]*((sudo|nohup|timeout[[:space:]]+[0-9]+)[[:space:]]+)*((powershell|pwsh)(\.exe)?[[:space:]]+(-[a-zA-Z]+[[:space:]]+)*["'"'"']?)?(shutdown|poweroff|reboot|halt|systemctl[[:space:]]+(poweroff|reboot|halt|suspend|hibernate)|Stop-Computer|Restart-Computer|pmset[[:space:]]+sleepnow)([[:space:];&|"'"'"']|$)' &&
  ! printf '%s' "$cmd" | python3 -I "$(dirname "$0")/lecture-seule.py" 2>/dev/null; then  # lire n'est pas exécuter
  motif="arrêt, redémarrage ou mise en veille d'une machine (serveur, PC ou Mac)"
elif printf '%s' "$cmd" | grep -Eq '(^|[[:space:]])(mkfs(\.[a-z0-9]+)?|dd[[:space:]][^;&|]*of=/dev/)|chmod[[:space:]]+(-R[[:space:]]+)?777|--no-verify'; then
  motif="formatage, écriture disque brute, chmod 777 ou --no-verify"
fi
[ -n "$motif" ] || exit 0
echo "Bloqué par le garde-fou : $motif. Règle de l’utilisateur : jamais d'arrêt de machine, de push forcé ni de suppression irrécupérable sans son accord. Proposer une alternative réversible (déplacer dans /tmp, git stash, nouvelle branche, vérifier que la machine est libre). Avec l'accord explicite de l’utilisateur dans cette conversation, relancer la même commande préfixée de « GARDE_OK=1 »." >&2
exit 2
