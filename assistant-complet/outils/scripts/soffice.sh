#!/bin/bash
# LibreOffice sans sudo (AppImage extrait). Usage : soffice.sh --headless --convert-to pdf --outdir <dossier> <fichier.pptx>
exec "$HOME/Assistant/outils/libreoffice/opt/libreoffice26.8/program/soffice" "$@"
