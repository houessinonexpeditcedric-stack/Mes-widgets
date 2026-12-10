#!/usr/bin/env node
// Génère les clés des notifications push d'UNE école (VAPID) et un secret d'appel.
// Usage : node tools/cles-push.js <identifiant-ecole> <fichier-de-sortie-hors-du-depot>
// - La clé PUBLIQUE va dans ecoles/<ecole>/ecole.json (champ vapidPublic) : elle est faite pour être vue.
// - La clé PRIVÉE et le secret vont UNIQUEMENT dans Supabase (Edge Functions > Secrets) et dans le fichier de sortie,
//   qui ne doit JAMAIS être déposé dans le dépôt (public). Le script refuse d'écrire dans le dépôt.
const crypto=require('crypto'),fs=require('fs'),path=require('path');
const [slug,out]=process.argv.slice(2);
if(!slug||!out){console.error('Usage : node tools/cles-push.js <identifiant-ecole> <fichier-de-sortie-hors-du-depot>');process.exit(1)}
const repo=path.resolve(__dirname,'..','..'),dest=path.resolve(out);
if(dest===repo||dest.startsWith(repo+path.sep)){console.error('Refusé : le fichier de sortie est dans le dépôt. Choisissez un dossier privé hors du dépôt.');process.exit(1)}
if(fs.existsSync(dest)){console.error('Refusé : '+dest+' existe déjà (pour ne pas écraser des clés en service).');process.exit(1)}
const b64u=b=>Buffer.from(b).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const e=crypto.createECDH('prime256v1');e.generateKeys();
const pub=b64u(e.getPublicKey()),priv=b64u(e.getPrivateKey()),sec=crypto.randomBytes(24).toString('hex');
fs.writeFileSync(dest,[
`CLÉS PUSH — ${slug} — CONFIDENTIEL, à ne jamais publier ni mettre dans le dépôt`,'',
`vapidPublic (à mettre dans ecoles/${slug}/ecole.json, public) :`,pub,'',
`VAPID_PUBLIC_KEY  (Supabase > Edge Functions > Secrets) :`,pub,'',
`VAPID_PRIVATE_KEY (Supabase > Edge Functions > Secrets, SECRET) :`,priv,'',
`PUSH_SECRET (Supabase > Edge Functions > Secrets ET dans push_config, SECRET) :`,sec,'',
`VAPID_SUBJECT (Secrets) : mailto:<e-mail de contact de l'école>`,''].join('\n'),{mode:0o600});
console.log('Clés écrites dans '+dest+' (droits 600).\nClé publique à reporter dans ecole.json :\n'+pub);
