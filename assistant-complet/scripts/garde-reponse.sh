#!/bin/bash
# Hook Stop : relit la fin de la réponse avant qu'elle parte.
# Rappelle, une seule fois par réponse, deux règles de preferences.md qui reviennent malgré l'écriture :
# 1. « faire au lieu de proposer » : réponse qui finit par « tu veux que… ? » pour une action sans risque ;
# 2. livrable non vérifié : « regarde avant de projeter », « à vérifier de ton côté ».
# Silencieux sinon. Ne bloque jamais deux fois de suite (stop_hook_active).
entree=$(cat)
[ "$(jq -r '.stop_hook_active // false' <<< "$entree" 2>/dev/null)" = "true" ] && exit 0
fin=$(jq -r '.last_assistant_message // ""' <<< "$entree" 2>/dev/null | tail -c 400)
[ -z "$fin" ] && exit 0
# Muet si le dernier message de l’utilisateur n'est qu'un accusé (« OK », « merci »…) : aucune tâche en cours.
chemin=$(jq -r '.transcript_path // ""' <<< "$entree" 2>/dev/null)
if [ -n "$chemin" ] && [ -r "$chemin" ]; then
  dernier=$(tail -n 200 "$chemin" | jq -rs '[.[] | select(.type=="user" and (.isSidechain|not)) | .message.content | if type=="string" then . else ([.[]? | select(.type=="text") | .text] | join(" ")) end | select(length>0)] | last // ""' 2>/dev/null)
  if [ -n "$dernier" ] && [ "${#dernier}" -le 40 ] && grep -qiE "^[[:space:]]*(ok|okay|d'accord|merci|top|parfait|super|yes|oui|nickel|génial|bien|cool|ça marche)[[:space:]!.,a-zé]*$" <<< "$dernier"; then
    exit 0
  fi
fi
# pas de relance si la question est une vraie clarification (info manquante, choix, accord pour publier/envoyer/supprimer)
# ni pour une réponse courte (mode vocal : 1 à 3 phrases).
complet=$(jq -r '.last_assistant_message // ""' <<< "$entree" 2>/dev/null)
[ "${#complet}" -le 350 ] && exit 0
if grep -qiE "(d'accord pour|ton accord|enregistre|modifi|install|publi|envoy|poste|supprim|effac|écras|valid|confirm|lequel|laquelle|lesquel|quel(le|s|les)? |dict[ée]e|coup[ée]|voulais dire|ou plutôt|préfères|choisi|sudo|mot de passe|compte|paiement)" <<< "$fin"; then
  exit 0
fi
# laisser passer un choix de fond (« A ou B ? », usage) ou un accord (éteindre une machine, dépense).
question=$(tr '\n' ' ' <<< "$fin" | grep -oiE "(tu veux|veux-tu|souhaites-tu|tu souhaites|je peux aussi|dis-moi si tu veux)[^?]*\?" | tail -1)
if grep -qiE "( ou |éteign|éteindre|extinction|redémarr|en veille|allumée?[ ?]|pour quoi|t'en servir|l'utiliser|dépens|achet|payer)" <<< "$question"; then
  exit 0
fi
# goût, aménagement, engagement envers un client = choix de l’utilisateur, la question reste une question.
if grep -qiE "(couleur|teinte|style|à ton goût|ambiance|décor|meuble|aménag|agencement|disposition|cloison|le mur|client|revendeur|promo|remise|garantie|promet|engage)" <<< "$question"; then
  exit 0
fi
raison=""
if grep -qiE "(tu veux|veux-tu|souhaites-tu|tu souhaites|je peux aussi|dis-moi si tu veux)[^?]{0,150}\?[^?]*$" <<< "$fin"; then
  raison="Ta réponse finit par une question « tu veux ? ». Si l'action est sans risque et réversible (copie, nettoyage de ton propre artefact, livrable sur le Drive), fais-la maintenant et dis-le. Sinon laisse la question telle quelle. Choix de goût, d'aménagement ou engagement envers un client : ne l'applique pas, ce rappel ne vaut pas accord."
elif grep -qiE "regarde (avant|d'abord)|à vérifier de ton côté|je n'ai pas (pu )?(vérifié|contrôlé) le rendu" <<< "$fin"; then
  raison="Tu renvoies le contrôle du livrable à l’utilisateur. Vérifie le rendu toi-même (Playwright MCP, capture, relecture page par page) avant de dire « prêt ». Si c'est impossible, dis-le clairement."
fi
[ -z "$raison" ] && exit 0
jq -n --arg r "$raison" '{decision: "block", reason: $r}'
exit 0
