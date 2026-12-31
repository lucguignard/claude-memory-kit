#!/bin/bash
# Quand la sauvegarde bloque : affiche fichier, numéro de ligne et mot(s) déclencheur(s).
# Lecture seule : reprend les motifs de scripts/filtre.sh sans le modifier ; le filtre reste seul juge.
depot="$(cd "$(dirname "$0")/.." && pwd)"
cd "$depot" || exit 1
# Motifs lus dans filtre.sh (lignes d'affectation entre apostrophes uniquement).
eval "$(grep -E "^(secrets|pro|mise_en_page)='[^']*'$" scripts/filtre.sh)"
[ -n "$secrets" ] && [ -n "$pro" ] && [ -n "$mise_en_page" ] || { echo "Motifs introuvables dans scripts/filtre.sh : lire le filtre." >&2; exit 1; }
mapfile -t exceptions < <(grep -v -e '^#' -e '^$' scripts/filtre-autorises.txt 2>/dev/null)
# Lignes ajoutées par rapport au dernier enregistrement, fichiers nouveaux compris : « fichier<TAB>ligne<TAB>texte ».
ajouts() {
  git -c core.quotepath=false diff HEAD -U0 --no-color -- Pro Perso |
    awk '/^\+\+\+ b\//{f=substr($0,7); next} /^@@/{split($3,a,","); n=substr(a[1],2); next} /^\+/{print f"\t"n"\t"substr($0,2); n++}'
  git ls-files --others --exclude-standard -z -- Pro Perso |
    while IFS= read -r -d '' f; do
      [ "$(wc -c < "$f")" -le 5242880 ] && grep -Iq . "$f" && awk -v f="$f" '{print f"\t"NR"\t"$0}' "$f"
    done
}
trouve=0
while IFS=$'\t' read -r f n l; do
  for e in "${exceptions[@]}"; do l="${l//"$e"/}"; done
  mots=$(grep -oiE -- "$secrets" <<<"$l"); type="secret/identifiant"
  if [ -z "$mots" ] && [[ "$f" == Pro/* ]]; then
    reste=$(sed -E -e 's/[0-9]{4}-[0-9]{2}-[0-9]{2}//g' -e "s/$mise_en_page//Ig" <<<"$l")
    mots=$(grep -oiE -- "$pro" <<<"$reste"); type="info pro sensible"
  fi
  [ -n "$mots" ] || continue
  trouve=1
  printf '%s:%s [%s] déclencheur : « %s »\n' "$f" "$n" "$type" "$(paste -sd'|' <<<"$mots" | sed 's/|/ » « /g')"
done < <(ajouts)
[ "$trouve" = 1 ] && exit 1
echo "Aucun déclencheur dans les ajouts non enregistrés."
