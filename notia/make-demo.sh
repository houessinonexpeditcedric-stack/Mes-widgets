#!/bin/sh
# Génère demo.html (version de démonstration) à partir de index.html (version de production).
cd "$(dirname "$0")" || exit 1
sed -e 's/^const DEMO=false;/const DEMO=true;/' -e 's#<title>Notia — Gestion des notes</title>#<title>Notia — Démonstration</title>#' index.html > demo.html
