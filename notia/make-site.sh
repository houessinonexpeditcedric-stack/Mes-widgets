#!/bin/sh
# Génère la version hébergée (connectée à Supabase) : docs/index.html à la racine du dépôt (GitHub Pages)
# Usage : ./make-site.sh https://xxxx.supabase.co sb_publishable_xxx
# (sans argument : valeurs par défaut de supabase/config.env si présent)
cd "$(dirname "$0")" || exit 1
[ -f supabase/config.env ] && . supabase/config.env
URL="${1:-$SB_URL}"; KEY="${2:-$SB_KEY}"
[ -n "$URL" ] && [ -n "$KEY" ] || { echo "Usage: $0 <url-supabase> <cle-publishable>"; exit 1; }
mkdir -p ../docs
sed -e "s#^const SB_URL='',SB_KEY='';#const SB_URL='$URL',SB_KEY='$KEY';#" index.html > ../docs/index.html
cp logo.png ../docs/ 2>/dev/null
touch ../docs/.nojekyll
echo "Site généré : docs/index.html"
