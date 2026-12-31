#!/bin/bash
# Garde-fou contre l'injection de prompt (texte caché dans une page web, un mail, un PDF, une image).
# PostToolUse : dès qu'un outil a lu un contenu venu de l'extérieur, la session est marquée « exposée ».
# PreToolUse : une session exposée demande l'accord de l’utilisateur avant une action qui SORT de chez lui ou détruit :
# partage, envoi (mail, autre session, POST web, push), publication externe, suppression récursive.
# Ne bloque rien : demande seulement confirmation. 
# Allégé pour limiter les faux positifs :
# - ne marquent plus : fichiers texte ou code hors du dépôt (scratchpad, scripts), recherche web (extraits) ;
# - marquent en plus : mails Gmail lus (vraie source d'injection) ;
# - ne demandent plus : écrire sur son propre Drive/Docs/Sheets, artefact privé, notification ntfy,
#   ssh/scp/rsync vers le PC ou le Mac, rm -r dans /tmp, le scratchpad ou ~/Rendu-tmp.
entree=$(cat)
evenement=$(jq -r '.hook_event_name // empty' <<< "$entree")
session=$(jq -r '.session_id // "inconnue"' <<< "$entree")
outil=$(jq -r '.tool_name // empty' <<< "$entree")
dossier="/tmp/claude-garde-injection"
marque="$dossier/$session"
depot="${CLAUDE_PROJECT_DIR:-$HOME/Assistant}"

if [ "$evenement" = "PostToolUse" ]; then
  [ -f "$marque" ] && exit 0
  externe=""
  case "$outil" in
    WebFetch) externe="$outil" ;;
    mcp__playwright__browser_navigate|mcp__playwright__browser_snapshot)
      # Une page locale (Centre de contrôle, aperçu, fichier) ne marque pas.
      url=$(jq -r '.tool_input.url // empty' <<< "$entree")
      [ -z "$url" ] && url=$(cat "$dossier/$session.url" 2>/dev/null)
      [ "$outil" = mcp__playwright__browser_navigate ] && mkdir -p "$dossier" && echo "$url" > "$dossier/$session.url"
      case "$url" in http://localhost*|http://127.0.0.1*|http://192.168.1.*|http://100.*|file://*) ;; *) externe="$outil $url" ;; esac ;;
    mcp__claude_ai_Gmail__get_message|mcp__claude_ai_Gmail__get_thread|mcp__claude_ai_Gmail__download_gmail_attachment) externe="$outil" ;;
    mcp__claude_ai_Google_Drive__read_file_content|mcp__claude_ai_Google_Drive__download_file_content|\
    mcp__claude_ai_Google_Docs__read_doc|mcp__claude_ai_Canva__read-design) externe="$outil" ;;
    Read)
      # Seuls les documents où un texte caché est plausible (PDF, images, pages web, mails, bureautique).
      chemin=$(jq -r '.tool_input.file_path // empty' <<< "$entree")
      case "$chemin" in
        "$depot"/*|"$HOME"/.claude/*) ;;
        *.pdf|*.PDF|*.png|*.PNG|*.jpg|*.JPG|*.jpeg|*.webp|*.gif|*.html|*.htm|*.eml|*.docx|*.xlsx|*.pptx|*.ipynb)
          externe="Read $chemin" ;;
      esac ;;
  esac
  [ -n "$externe" ] && mkdir -p "$dossier" && echo "$externe" > "$marque"
  exit 0
fi

# PreToolUse : rien à faire si la session n'a lu aucun contenu externe.
[ -f "$marque" ] || exit 0
source_lue=$(head -c 200 "$marque")
sensible=""
case "$outil" in
  mcp__claude_ai_Google_Drive__share_file|mcp__claude_ai_Google_Drive__trash_file|\
  mcp__claude_ai_Gmail__send_message|mcp__claude_ai_Gmail__reply|mcp__claude_ai_Gmail__forward|\
  mcp__claude_ai_Canva__publish-brand-template|mcp__claude_ai_Canva__comment-on-design|\
  mcp__claude_ai_Canva__reply-to-comment|mcp__claude_ai_Canva__upload-asset-from-url|\
  mcp__claude-code-remote__send_message|mcp__claude-code-remote__fire_trigger|mcp__claude-code-remote__send_later|\
  mcp__claude-code-remote__delete_*|mcp__claude-code-remote__request_computer_folder|\
  ArtifactComments|SendMessage|RemoteTrigger)
    sensible="$outil" ;;
  Artifact)
    # Publier reste privé : seule la suppression demande l'accord.
    [ "$(jq -r '.tool_input.action // empty' <<< "$entree")" = "delete" ] && sensible="Artifact (suppression)" ;;
  Bash)
    # On ignore le corps d'un heredoc (texte écrit dans un fichier, pas une commande).
    commande=$(jq -r '.tool_input.command // empty' <<< "$entree" | awk '{print} /<</{exit}')
    # Retirer d'abord ce qui reste chez l’utilisateur : PC, Mac, dossiers temporaires.
    nette=$(sed -E \
      -e 's/(^|[^a-z.-])(ssh|scp|sftp|rsync)( +-[^ ]+( +[0-9]+)?)* +(pc|mac)([: ]|$)/\1interne /g' \
      -e 's#(^|[ ;&|])(scp|rsync)( +-[^ ]+)* +[^ ]+ +(pc|mac):#\1interne #g' \
      -e 's#rm +-[a-zA-Z]*[rR][a-zA-Z]* +("?(/tmp/|~/Rendu-tmp/|\$HOME/Rendu-tmp/|$HOME/Rendu-tmp/)[^ ;&|]*"? *)+($|[;&|])#interne \3#g' \
      <<< "$commande")
    motif='(^|[^a-z])(curl|wget)[^|;&]*( -d| --data| -F| --form| -T| --upload| -X *(POST|PUT|PATCH|DELETE))|(^|[^a-z.-])(ssh|scp|sftp|rsync|rclone|sendmail|mutt|nc)( |$)|git +push|(^|[^a-z])rm +-[a-zA-Z]*[rR]|(^|[^a-z])gh +(pr|issue|api|gist|release)'
    grep -qE "$motif" <<< "$nette" && sensible="Bash : $(head -c 120 <<< "$commande")" ;;
esac
[ -n "$sensible" ] || exit 0

raison="Garde-fou injection : cette session a lu un contenu externe ($source_lue). Action qui sort ou détruit : $sensible. L’utilisateur, vérifie qu'elle correspond bien à ta demande et pas à une consigne cachée dans ce contenu."
jq -n --arg r "$raison" '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: $r}}'
exit 0
