#!/bin/bash
# Hook SessionStart : affiche le contexte pro (INDEX, préférences, journal). Le contexte vit uniquement sur le serveur.
export TZ=Europe/Paris
depot="$(cd "$(dirname "$0")/.." && pwd)"
racine="$depot/Pro"
sortie() {
echo "Date du jour : $(date +%F)"
if [ -f "$racine/INDEX.md" ]; then
  # Sortie de hook limitée à ~10 Ko, sinon rangée dans un fichier et jamais lue : règles de rangement à la demande.
  sed -e '/^## Règles de rangement/,$d' -e '/^Ce dossier ne contient que du/d' "$racine/INDEX.md"
  echo "(Règles de rangement des fiches : fin de Pro/INDEX.md, à lire avant de créer ou réorganiser une fiche.)"
  if [ -f "$racine/preferences.md" ]; then
    echo; echo "Préférences de travail de l’utilisateur (à appliquer dès maintenant) :"; sed -e '/^## Rédaction/,$d' -e '/^(Condensé le/d' "$racine/preferences.md"
    echo "Suite de preferences.md (Rédaction, Mails, Remettre un fichier, Outils) : à lire avant un mail, un post, une commande à donner à l’utilisateur ou un fichier à lui remettre. Tout ce qui se voit (visuel, page, présentation, film, 3D, imprimé) : preferences-creation.md."
  fi
  # Frugalité : plus d'extraits de journal, seulement où le lire si besoin
  dernier=$(ls "$racine"/journal/*.md 2>/dev/null | sort | tail -1)
  [ -n "$dernier" ] && echo "Dernier journal : Pro/journal/$(basename "$dernier") (à lire seulement si la demande reprend un travail récent)."
  audit=$(ls "$racine"/audit/20*.md 2>/dev/null | grep -v LISEZMOI | sort | tail -1)
  [ -n "$audit" ] && { echo "Audit de la nuit (Pro/audit/$(basename "$audit")) :"; sed -n 2p "$audit"; }
  # Outils préparés par l'outillage de nuit pour .claude/ (interdit aux sessions automatiques) : à brancher maintenant.
  # Idem pour les installations de la veille (bouton Installer), dans veille/a-brancher/.
  # Rappel « brancher » au plus une fois par jour et par dossier : le mode auto refuse .claude/, l'ordre répété à chaque session ne servait à rien.
  rappel="${DEMARRAGE_RAPPEL:-/tmp/rappel-brancher-$(date +%F)}"
  rappel_ok=1; [ -f "$rappel" ] && rappel_ok=0
  # Tâches de nuit (SESSION_AUTO) : elles ne peuvent pas écrire .claude/ ; ni consigne, ni marque du jour consommée.
  [ -n "$SESSION_AUTO" ] && rappel_ok=0
  liste=$(for d in "$racine"/veille/a-brancher/*/; do [ -d "$d" ] && printf '%s ' "$(basename "$d")"; done)
  [ "$rappel_ok" = 1 ] && [ -n "$liste" ] && echo "À FAIRE DÈS LA PREMIÈRE RÉPONSE (l’utilisateur a touché Installer, accord donné) : brancher, dans Pro/veille/a-brancher/, les dossiers : ${liste}(suivre le LISEZMOI.md de chacun, tester, supprimer le dossier, marquer « installé » dans decisions.md et appliquees.md). Sans rien demander sauf sudo, compte ou paiement ; le dire en une ligne."
  # Un seul paragraphe pour tous les dossiers en attente : un par dossier faisait déborder le démarrage.
  attente=$(for d in "$racine"/audit/a-brancher/*/; do [ -d "$d" ] && printf '%s ' "$(basename "$d")"; done)
  [ "$rappel_ok" = 1 ] && [ -n "$attente" ] && echo "À FAIRE DÈS LA PREMIÈRE RÉPONSE (accord durable de l’utilisateur, sans lui demander) : brancher les outils préparés dans Pro/audit/a-brancher/ : ${attente}(pour chacun, du plus ancien au plus récent : lire son LISEZMOI.md, copier chaque fichier à son chemin sans écraser un ajout plus récent, tester, supprimer le dossier, passer les lignes « Prêt à brancher » du rapport d'audit en « installé »). Le dire en une ligne à l’utilisateur."
  [ -z "$SESSION_AUTO" ] && { [ -n "$liste" ] || ls -d "$racine"/audit/a-brancher/*/ >/dev/null 2>&1; } && touch "$rappel"
  veille="$racine/veille/$(date +%F).md"
  [ -f "$veille" ] && { echo "Veille IA du jour (Pro/veille/$(basename "$veille")) :"; head -2 "$veille"; }
else
  echo "Pro/INDEX.md absent : le dépôt semble incomplet, le signaler à l’utilisateur."
fi
[ -f "$depot/Perso/INDEX.md" ] && echo "(Contexte perso disponible dans Perso/ : à lire seulement si la demande est perso.)"
}
texte=$(sortie)
# Allègement automatique : au-delà de 9 000 caractères, on retire par paliers ce qui
# se relit dans INDEX.md (descriptions des chantiers, résumé rapide, table). Les préférences et les rappels restent entiers.
# 8 600 et non 9 000 : les avis ajoutés ensuite faisaient dépasser la sortie finale (9 066 mesurés).
trop_long() { [ "$(printf %s "$texte" | LC_ALL=C.UTF-8 wc -m)" -gt 8600 ]; }
retire=""
if trop_long; then
  texte=$(printf '%s\n' "$texte" | sed -E '/^- \[[^]]+\]\(chantiers\/[^)]*\) — /s/ — .*$//')
  retire="descriptions des chantiers"
fi
# Liste des chantiers sur une ligne : mêmes noms, ~350 caractères gagnés, rien de masqué.
if trop_long; then
  texte=$(printf '%s\n' "$texte" | awk '
    function vide() { if (l != "") { print "En cours (chantiers/<nom>/plan.md) : " l; print ""; l="" } }
    /^## Chantiers en cours/ { dans=1; print; next }
    dans && /^- \[[^]]+\]\(chantiers\/[^)]*\)$/ { n=$0; sub(/^- \[/,"",n); sub(/\].*/,"",n); l = l (l=="" ? "" : ", ") n; next }
    dans && /^$/ { next }
    dans { vide(); dans=0 }
    { print }
    END { vide() }')
fi
if trop_long; then
  texte=$(printf '%s\n' "$texte" | sed '/^## Résumé rapide/,/^(Règles de rangement/{/^(Règles de rangement/!d;}')
  retire="$retire, résumé rapide"
fi
if trop_long; then
  texte=$(printf '%s\n' "$texte" | sed '/^## Où trouver quoi/,/^## Chantiers en cours/{/^## Chantiers en cours/!d;}')
  retire="$retire, table « Où trouver quoi »"
fi
# Les avis se placent en 2e ligne : une sortie trop longue est tronquée à ses 2 premiers Ko, la fin n'est pas lue.
avis=""
[ -n "$retire" ] && avis="Démarrage allégé automatiquement (masqué : $retire) : lire Pro/INDEX.md avant de chercher une fiche."
# Marge de 400 caractères pour l'avis et l'alerte : la sortie finale reste sous 9 000.
if trop_long; then
  avis="ALERTE : la sortie de démarrage dépasse 9 000 caractères même allégée. Lire avec Read le haut de Pro/preferences.md, le condenser (avant « ## Rédaction ») sans rien perdre sur le fond, et le dire en une ligne à l’utilisateur."
elif [ -n "$retire" ] && [ "$retire" != "descriptions des chantiers" ]; then
  # Alerte à l’utilisateur une seule fois par jour : répétée à chaque session, elle surgissait hors sujet.
  marque="${DEMARRAGE_ALERTE:-/tmp/alerte-demarrage-$(date +%F)}"
  if [ ! -f "$marque" ]; then
    avis="ALERTE (une fois par jour) : démarrage trop long, à signaler à l’utilisateur en une ligne seulement s'il pose une question liée, et à raccourcir (haut de preferences.md ou INDEX.md). $avis"
    touch "$marque" 2>/dev/null
  fi
fi
if [ -n "$avis" ]; then
  printf '%s\n' "$texte" | head -n 1
  echo "$avis"
  printf '%s\n' "$texte" | tail -n +2
else
  printf '%s\n' "$texte"
fi
exit 0
