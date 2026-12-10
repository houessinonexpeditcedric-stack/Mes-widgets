#!/bin/sh
# Crée le dossier d'une nouvelle école à partir du modèle : ./nouvelle-ecole.sh <identifiant>
# <identifiant> : lettres minuscules, chiffres et tirets (ex. dupont-formation).
cd "$(dirname "$0")" || exit 1
[ -n "$1" ] || { echo "Usage : $0 <identifiant-ecole>"; exit 1; }
echo "$1" | grep -Eq '^[a-z0-9][a-z0-9-]*$' || { echo "Identifiant invalide : minuscules, chiffres et tirets seulement."; exit 1; }
[ -e "ecoles/$1" ] && { echo "ecoles/$1 existe déjà."; exit 1; }
cp -r ecoles/_modele "ecoles/$1"
sed -i "s/\"slug\": \"a-remplir\"/\"slug\": \"$1\"/" "ecoles/$1/ecole.json"
echo "Dossier créé : ecoles/$1"
echo "1. Complétez ecoles/$1/ecole.json (tous les « À_REMPLIR ») et remplacez ecoles/$1/logo.png."
echo "2. Suivez GUIDE-NOUVELLE-ECOLE.md, puis : python3 tools/build.py $1"
