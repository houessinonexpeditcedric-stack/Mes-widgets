#!/bin/sh
# Génère la version hébergée (connectée à Supabase) : docs/index.html à la racine du dépôt (GitHub Pages)
# Usage : ./make-site.sh https://xxxx.supabase.co sb_publishable_xxx
# (sans argument : valeurs par défaut de supabase/config.env si présent)
cd "$(dirname "$0")" || exit 1
[ -f supabase/config.env ] && . supabase/config.env
URL="${1:-$SB_URL}"; KEY="${2:-$SB_KEY}"
[ -n "$URL" ] && [ -n "$KEY" ] || { echo "Usage: $0 <url-supabase> <cle-publishable>"; exit 1; }
mkdir -p ../docs
sed -e "s#^const SB_URL='',SB_KEY='';#const SB_URL='$URL',SB_KEY='$KEY';#" -e "s#^const LQ_IMG='.*';#const LQ_IMG='';#" index.html > ../docs/index.html
cp logo.png ../docs/ 2>/dev/null
# Page d'accueil du QR code de la double authentification (ouvre l'application ou renvoie vers son installation)
cp 2fa.html ../docs/2fa.html 2>/dev/null
# Lecteur PDF (aperçu des documents sur téléphone et tablette)
rm -rf ../docs/pdfjs; cp -r pdfjs ../docs/pdfjs 2>/dev/null
# Lecteur de texte des photos (contrôle de documents par photo)
rm -rf ../docs/ocr; cp -r ocr ../docs/ocr 2>/dev/null
cp sw.js manifest.webmanifest icon-192.png icon-512.png icon-180.png ../docs/ 2>/dev/null
# Démonstration (données fictives) publiée à côté du site : docs/demo.html
[ -f demo.html ] && cp demo.html ../docs/demo.html
touch ../docs/.nojekyll
echo "Site généré : docs/index.html"
