#!/bin/sh
# Génère demo.html (version de démonstration) à partir de index.html (version de production).
cd "$(dirname "$0")" || exit 1
sed -e 's/^const DEMO=false;/const DEMO=true;/' -e 's#<title>Excellentia Campus — Espace en ligne</title>#<title>Excellentia Campus — Démonstration</title>#' index.html > demo.html
