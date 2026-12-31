---
name: reprise
description: Reprendre un travail en cours sans relire tout le contexte. Utiliser quand l’utilisateur écrit « on reprend… », « où en était-on », ou /reprise <sujet>.
argument-hint: [sujet]
disable-model-invocation: true
allowed-tools: Bash(bash scripts/reprise.sh *)
---

L’utilisateur reprend un travail sur : $ARGUMENTS

Contexte déjà chargé (journal, avancement du chantier, état git) :

!`bash scripts/reprise.sh $ARGUMENTS || true`

Consignes : résume en 3 lignes maximum où en est le travail et propose la prochaine étape. N'ouvre `plan.md` ou une fiche que si l'avancement ci-dessus ne suffit pas. Pas d'info perso dans une reprise pro.
