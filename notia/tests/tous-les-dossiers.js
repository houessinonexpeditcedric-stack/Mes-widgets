// Test : page « Tous les dossiers » (une ligne par étudiant, tous les documents) — demo.html.
const {chromium}=require('playwright');const path=require('path');const {execSync}=require('child_process');
const URL='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1300,height:900},acceptDownloads:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
const login=async em=>{await p.goto(URL);await p.evaluate(()=>localStorage.clear());await p.waitForTimeout(400);await p.goto(URL+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(700)};
await login('admin@ecole.fr');
ok('menu « Tous les dossiers » (direction)',(await p.innerText('nav, .side, body')).includes('Tous les dossiers'));
await p.evaluate(()=>go('adm-dossiers'));await p.waitForTimeout(400);
const n=await p.locator('table.vt tr').count();ok('une ligne par étudiant ('+(n-1)+')',n>10);
ok('colonnes documents',/attestation d.inscription/i.test(await p.innerText('.page'))&&/contrat/i.test(await p.innerText('.page')));
const [d]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.click('[data-act=emisDl] >> nth=0')]);await d.saveAs('/tmp/dos_att.pdf');
ok('téléchargement depuis la ligne',/Attestation|Relev/i.test(execSync('pdftotext /tmp/dos_att.pdf -',{encoding:'utf8'})));
await p.fill('[data-change=dq2]','Awa');await p.press('[data-change=dq2]','Tab');await p.waitForTimeout(300);
ok('recherche',(await p.locator('table.vt tr').count())<=3);
await login('commercial@ecole.fr');await p.evaluate(()=>go('com-dossiers'));await p.waitForTimeout(400);
ok('commercial : page accessible',(await p.innerText('.page')).includes('Tous les dossiers'));
await login('rh@ecole.fr');ok('RH : pas de menu dossiers',!(await p.innerText('body')).includes('Tous les dossiers'));
ok('aucune erreur JavaScript '+JSON.stringify(errs),!errs.length);console.log('FAIL='+FAIL);await b.close()})();
