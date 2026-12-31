#!/bin/bash
# Filtre « infos sensibles » : examine les lignes AJOUTÉES (déjà indexées par git)
# et affiche chaque ligne problématique. Code retour 1 s'il y en a, 0 sinon.
# Exceptions légitimes (numéros de standard, adresses génériques) : scripts/filtre-autorises.txt, une par ligne.
depot="$(cd "$(dirname "$0")/.." && pwd)"
autorises="$depot/scripts/filtre-autorises.txt"

# Partout (pro et perso) : secrets et identifiants.
secrets='(mot de passe|password|passwd|mdp|api[ _-]?key|token|secret|code pin|code d.acc[eè]s)[[:space:]]*[:=]|sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|\bFR[0-9]{2}( ?[0-9A-Z]{4}){5}|\b([0-9]{4}[ -]?){3}[0-9]{4}\b|\b[12] ?[0-9]{2} ?[0-9]{2} ?[0-9]{2} ?[0-9]{3} ?[0-9]{3} ?[0-9]{2}\b'
# Pro uniquement (Pro/) : coordonnées nominatives, codes clients, chiffres internes, données RH.
pro='[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}|\b0[1-9]([ .]?[0-9]{2}){4}\b|\bC[0-9]{7}\b|[0-9] ?(k|K|M) ?€|\b(marges?|coef(ficient)?s?|prix d.achat|taux de marque|chiffre d.affaires|CA|salaires?|r[ée]mun[ée]rations?|primes?)\b[^.;|]{0,40}[0-9]'
# Avant ce contrôle pro, on retire ce qui n'est pas un chiffre interne :
# les dates AAAA-MM-JJ et la « marge » de mise en page (bord, page, cadre, mm, px, fond perdu…).
mise_en_page='marges?( [^.;|]{0,40})?(bords?|pages?|cadres?|[0-9] ?(mm|cm|px|pt)\b|fond perdu|reliure|blanc|texte|images?|[ée]tiquettes?|impression|s[ée]curit[ée]|int[ée]rieure|ext[ée]rieure)'

exceptions=()
[ -f "$autorises" ] && mapfile -t exceptions < <(grep -v -e '^#' -e '^$' "$autorises")

verifier() {  # $1 = chemins, $2 = motif, $3 = étiquette
  git -C "$depot" diff --cached -U0 --no-color -- $1 \
    | awk '/^\+\+\+ b\//{f=substr($0,7)} /^\+[^+]/{print f": "substr($0,2)}' \
    | while IFS= read -r l; do
        reste="$l"
        for e in "${exceptions[@]}"; do reste="${reste//"$e"/}"; done  # on n'ignore que le texte autorisé, pas toute la ligne
        [ "$3" = "info pro sensible" ] && reste=$(sed -E -e 's/[0-9]{4}-[0-9]{2}-[0-9]{2}//g' -e "s/$mise_en_page//Ig" <<< "$reste")
        grep -q -E -i -- "$2" <<< "$reste" && echo "[$3] $l"
      done
}
resultat="$(verifier "Pro Perso" "$secrets" "secret/identifiant"; verifier "Pro" "$pro" "info pro sensible")"
if [ -n "$resultat" ]; then
  echo "$resultat"
  exit 1
fi
exit 0
