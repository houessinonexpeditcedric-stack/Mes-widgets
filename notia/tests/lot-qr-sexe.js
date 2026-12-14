// Test : attestations en lot, option « sans QR code », colonne Sexe de l'import — demo.html
const {chromium}=require('playwright');const path=require('path');const {execSync}=require('child_process');
const URL='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1300,height:900},acceptDownloads:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
await p.goto(URL);await p.evaluate(()=>localStorage.clear());await p.waitForTimeout(400);await p.goto(URL+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(700);
// 1. lot
await p.evaluate(()=>{const g=apprenants().filter(a=>a.statut==='actif')[0].groupe;window.__g=g;const ids=new Set(apprenants().filter(a=>a.groupe===g).map(a=>a.id));db.docsEmis=db.docsEmis.filter(d=>!(d.type==='attestation'&&ids.has(d.apprenant_id)));window.__n=ids.size;go('adm-dossiers')});await p.waitForTimeout(500);
ok('bouton « Émettre les … attestation(s) manquante(s) »',await p.locator('[data-act=attAll]').count()===1);
const n=await p.evaluate(()=>window.__n);
const [d]=await Promise.all([p.waitForEvent('download',{timeout:30000}),(async()=>{await p.click('[data-act=attAll]');await p.waitForSelector('#qy');await p.click('#qy')})()]);
await d.saveAs('/tmp/lot.zip');await p.waitForTimeout(800);
execSync('rm -rf /tmp/lotz && mkdir /tmp/lotz && cd /tmp/lotz && unzip -q /tmp/lot.zip');
const pdfs=execSync('ls /tmp/lotz').toString().trim().split('\n').filter(x=>/\.pdf$/.test(x));
ok('un PDF par étudiant dans le ZIP ('+pdfs.length+')',pdfs.length===n);
let un=true,nums=new Set();for(const f of pdfs){const pg=+execSync("pdfinfo /tmp/lotz/"+f+" | grep Pages | awk '{print $2}'").toString();const t=execSync('pdftotext /tmp/lotz/'+f+' -').toString();const m=t.match(/DOC-\d{4}-\d{5}/g)||[];m.forEach(x=>nums.add(x));if(pg!==1||new Set(m).size!==1)un=false}
ok('chaque PDF : une page, un seul numéro (aucun autre étudiant)',un);ok('numéros tous différents',nums.size===n);
ok('plus de bouton : toutes les attestations existent',await p.locator('[data-act=attAll]').count()===0);
// 2. sans QR code
await p.evaluate(()=>{S().verifOff=true;save()});
await p.evaluate(()=>go('adm-dossiers'));await p.waitForTimeout(400);
const [d2]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.click('[data-act=emisDl] >> nth=0')]);await d2.saveAs('/tmp/sansqr.pdf');
const t2=execSync('pdftotext /tmp/sansqr.pdf -').toString();ok('option « sans QR code » : ni numéro ni bloc de vérification',!/DOC-\d{4}-\d{5}/.test(t2)&&!/authentifié par QR/.test(t2));
await p.evaluate(()=>{S().verifOff=false;save()});
await p.evaluate(()=>go('adm-parametres'));await p.waitForTimeout(400);ok('case dans les paramètres',await p.locator('input[data-k=verifOff]').count()===1);
ok('aperçu avec QR code au départ',await p.locator('.aspqr').count()===1&&await p.locator('.aspwm').count()===1);
await p.click('input[data-k=verifOff]');await p.waitForTimeout(400);ok('aperçu : QR retiré aussitôt',await p.locator('.aspqr').count()===0);
await p.click('input[data-k=wmOff]');await p.waitForTimeout(400);ok('aperçu : filigrane retiré aussitôt',await p.locator('.aspwm').count()===0);
await p.click('input[data-k=pagesOff]');await p.waitForTimeout(400);ok('aperçu : numéro de page retiré',!/Page 1\/1/.test(await p.innerText('.asppage')));
await p.screenshot({path:'/tmp/aspect.png'});
await p.evaluate(()=>go('adm-dossiers'));await p.waitForTimeout(400);
const [d3]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.click('[data-act=emisDl] >> nth=0')]);await d3.saveAs('/tmp/sansrien.pdf');
ok('PDF sans numéro de page ni QR',!/Page 1\/1/.test(execSync('pdftotext /tmp/sansrien.pdf -').toString()));
await p.evaluate(()=>{S().wmOff=false;S().pagesOff=false;save()});
// 3. import sexe
const r=await p.evaluate(()=>{const o=parseStuImport(['Prénom;Nom;E-mail;Formation;Année;Mode;Date de naissance;Sexe','Zoé;Test;zoe.test@exemple.fr;;;;15/03/2004;Femme','Paul;Test;paul.test@exemple.fr;;;;;M','Eli;Test;eli.test@exemple.fr;;;;;bizarre'].join('\n'));return (o.rows||o.out||o).map?(o.rows||o.out||o).map(x=>[x.sexe,x.errs.join('|')]):o});
console.log(JSON.stringify(r));
ok('import : Femme et M reconnus',r[0][0]==='Femme'&&r[1][0]==='Homme'&&r[0][1]===''&&r[1][1]==='');ok('import : sexe inconnu signalé',/sexe inconnu/.test(r[2][1]));
console.log('errors',errs);ok('aucune erreur JS',errs.length===0);console.log('FAIL='+FAIL);await b.close()})();
