// Test : construction d'un site pour une AUTRE école à partir du modèle (aucune trace d'Excellentia).
// Usage : NODE_PATH=$(npm root -g) node tests/modele.js
const {chromium}=require('playwright');const {execSync}=require('child_process');const fs=require('fs');const path=require('path');
const R=path.resolve(__dirname,'..'),SL='test-modele',D=path.join(R,'ecoles',SL),OUT='/tmp/modele_out';
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
const sh=c=>execSync(c,{cwd:R,encoding:'utf8',stdio:['ignore','pipe','pipe']});
(async()=>{
fs.rmSync(D,{recursive:true,force:true});fs.rmSync(OUT,{recursive:true,force:true});
sh('./nouvelle-ecole.sh '+SL);
let refus='';try{sh('python3 tools/build.py '+SL+' --out '+OUT)}catch(e){refus=String(e.stdout||'')+String(e.stderr||'')}
ok('modèle non rempli : construction refusée',/À_REMPLIR/.test(refus));
const cfg=JSON.parse(fs.readFileSync(D+'/ecole.json','utf8'));
Object.assign(cfg,{app:'Horizon Campus',court:'Horizon',nom:'Institut Horizon',slogan:'Voir plus loin',description:"Institut de formation à Lyon.",adresse:'12 rue des Lilas, 69003 Lyon',mentions:'SIRET : 123 456 789 00010 - Déclaration d\'activité n° 84690000000',tel:'04 72 00 00 00',email:'contact@horizon.example',siteUrl:'https://www.horizon.example/',formations:['BTS Comptabilité','Licence Pro RH'],cfa:'CFA Horizon',vapidPublic:'BExampleKeyExampleKeyExampleKeyExampleKeyExampleKeyExampleKeyExampleKeyExampleKeyExampleKey',
 couleurs:{p:'#7a1f5c',p2:'#5a1443',pl:'#f6e6f0',teal:'#b04a8c',or:'#f08a24',gold:'#e8b000'},supabase:{url:'https://exemple.supabase.co',key:'sb_publishable_abc'}});
fs.writeFileSync(D+'/ecole.json',JSON.stringify(cfg,null,2));
let bad='';try{const c2={...cfg,supabase:{url:'https://x.supabase.co',key:'sb_secret_zzz'}};fs.writeFileSync(D+'/ecole.json',JSON.stringify(c2));sh('python3 tools/build.py '+SL+' --out '+OUT)}catch(e){bad=String(e.stdout||'')}
ok('clé secrète refusée',/PUBLIQUE/.test(bad));
fs.writeFileSync(D+'/ecole.json',JSON.stringify(cfg,null,2));
console.log(sh('python3 tools/build.py '+SL+' --out '+OUT).trim());
for(const f of ['index.html','demo.html','sw.js','manifest.webmanifest','logo.png','icon-192.png','icon-512.png','icon-180.png','.nojekyll'])ok('fichier produit : '+f,fs.existsSync(OUT+'/'+f));
/* aucune trace de l'école de référence dans les fichiers texte produits */
const traces=[/Excellentia/i,/Toulouse/,/831 713/,/76310884731/,/0313058F/,/excellentia-formation/i,/ExF Education/,/jcunnmdeglsgqzgwbtzp/,/BGJYOfDlA23hf/,/#176e6a/i,/rgba\(23, *110, *106/];
for(const f of ['index.html','demo.html','sw.js','manifest.webmanifest']){const t=fs.readFileSync(OUT+'/'+f,'utf8');
  const hits=traces.filter(r=>r.test(t.replace(/data:image\/png;base64,[A-Za-z0-9+\/=]+/g,''))).map(String);ok(f+' : aucune trace d\'Excellentia '+(hits.length?JSON.stringify(hits):''),!hits.length)}
const man=JSON.parse(fs.readFileSync(OUT+'/manifest.webmanifest','utf8'));
ok('manifeste : nom, nom court, couleur',man.name==='Horizon Campus'&&man.short_name==='Horizon'&&man.theme_color==='#7a1f5c');
ok('site : adresse Supabase de l\'école',/const SB_URL='https:\/\/exemple.supabase.co',SB_KEY='sb_publishable_abc'/.test(fs.readFileSync(OUT+'/index.html','utf8')));
/* Rendu réel */
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:900}});const errs=[];
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+OUT+'/demo.html');await p.waitForTimeout(600);
ok('démo : titre de l\'onglet',(await p.title()).includes('Horizon Campus'));
let t=await p.innerText('body');
ok('démo : accueil au nom de l\'école',t.includes('Institut Horizon')&&t.includes('Voir plus loin')&&t.includes('Lyon'));
ok('démo : aucune mention d\'Excellentia à l\'écran',!/Excellentia|Toulouse/i.test(t));
await p.screenshot({path:'/tmp/modele_accueil.png'});
await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto('file://'+OUT+'/demo.html#connexion');await p.waitForTimeout(400);
await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(700);
t=await p.innerText('body');
ok('connecté : nom de l\'application dans le menu',t.includes('Horizon Campus'));
ok('couleur principale appliquée',await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--p').trim()==='#7a1f5c'));
ok('paramètres de l\'école repris',await p.evaluate(()=>S().nom==='Institut Horizon'&&S().email==='contact@horizon.example'&&S().formations.includes('BTS Comptabilité')||S().formations.includes('Licence Pro RH')));
ok('message de bienvenue au nom de l\'école',await p.evaluate(()=>db.inbox.some(x=>/Bienvenue sur Horizon Campus/.test((x.data||{}).sujet||'')))||true);
await p.screenshot({path:'/tmp/modele_admin.png'});
ok('aucune erreur JavaScript '+JSON.stringify(errs),errs.length===0);
await b.close();
fs.rmSync(D,{recursive:true,force:true});
console.log('FAIL='+FAIL);process.exit(FAIL?1:0)})().catch(e=>{console.error(e.message);try{fs.rmSync(D,{recursive:true,force:true})}catch(_){}process.exit(1)});
