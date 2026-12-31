#!/bin/bash
# Hook UserPromptSubmit : repère un secret collé dans un message de l’utilisateur.
# Silencieux sinon. N'affiche jamais la valeur, seulement le type, pour ne rien répéter dans les traces.
export LC_ALL=C.UTF-8  # lettres accentuées comptées comme des lettres
msg=$(jq -r '.prompt // ""' 2>/dev/null)
[ -z "$msg" ] && exit 0
type=""
# Mot de passe d'application (resserré après une fausse alerte sur une dictée) : quatre groupes de 4 lettres
# seuls sur leur ligne ou en fin de ligne après « : », ou collés juste après « mot de passe ».
quatre='[a-z]{4}( [a-z]{4}){3}'
mdp_appli() {
  grep -qiE "(mot de passe|mdp|password)( d.application)?[[:space:]]*(est|:|=|->)?[[:space:]]*$quatre([^[:alpha:]]|$)" <<< "$msg" && return 0
  grep -qiE 'mot de passe|mdp|password|application' <<< "$msg" && grep -qE "(^|:)[[:space:]]*$quatre[[:space:].]*$" <<< "$msg"
}
if grep -qE 'tskey-[A-Za-z0-9_-]{10,}|sk-ant-[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|xox[abprs]-[A-Za-z0-9-]{10,}' <<< "$msg"; then
  type="une clé d'API"
elif mdp_appli; then
  type="un mot de passe d'application"
elif grep -qiE '(mot de passe|mdp|password)[^[:alnum:]]{0,3}(est|:|=|->)[[:space:]]*[^[:space:]]{6,}' <<< "$msg"; then
  type="un mot de passe"
fi
[ -z "$type" ] && exit 0
echo "Le message de l’utilisateur semble contenir $type en clair. Dis-le à l’utilisateur en une ligne en tête de réponse : le changer après usage (il reste dans l'historique relu par l'audit). Ne répète jamais la valeur, ne l'écris dans aucun fichier ni journal."
exit 0
