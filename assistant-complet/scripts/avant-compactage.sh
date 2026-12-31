#!/bin/bash
# Hook PreCompact : le stdout devient les consignes du résumé de compactage.
# Aucune lecture de fiche : texte fixe, pas de coût.
cat <<'EOF'
Consignes pour le résumé (conversation de l’utilisateur) :
- Écrire le résumé en français.
- Garder en tête le chantier ou la tâche en cours (nom du dossier dans Pro/chantiers/ ou Perso/chantiers/ s'il existe) et où on en est.
- Lister les décisions prises par l’utilisateur et les corrections de ton ou de méthode qu'il a faites.
- Lister les fichiers créés ou modifiés (chemins complets) et ce qui reste à faire.
- Garder les chiffres et dates déjà vérifiés avec leur source ; ne rien ajouter d'inventé.
- Ajouter une ligne « Reprise » : fichiers de travail déjà lus ou écrits, état exact, et la consigne de ne pas les relire en entier (grep ou extraits).
- Ne reprendre aucun mot de passe, clé, donnée de marge ni coordonnée nominative.
EOF
exit 0
