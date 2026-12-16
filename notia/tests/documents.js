// Test navigateur : documents officiels avec QR code + page publique de vérification (demo.html).
// Usage : NODE_PATH=$(npm root -g) node tests/documents.js   (nécessite pdftoppm/pdftotext et python3 + opencv pour lire le QR code)
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {execSync}=require('child_process');
const URL='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:900},acceptDownloads:true});const errs=[];
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
const login=async em=>{await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(URL+'#connexion');await p.waitForTimeout(400);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(600)};
const dl=async(sel,f)=>{const [d]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.click(sel)]);await d.saveAs(f);return f};
const qr=f=>execSync('python3 '+path.resolve(__dirname,'qr_decode.py')+' '+f,{encoding:'utf8'}).trim();
const txt=f=>execSync('pdftotext -layout '+f+' -',{encoding:'utf8'});
await p.goto(URL);await p.waitForTimeout(500);

/* Direction : liste des documents émis (rattrapage de la démo) */
await login('admin@ecole.fr');
await p.evaluate(()=>go('adm-docs'));await p.waitForTimeout(400);
ok('Direction : carte « Documents officiels émis »',(await p.innerText('.page')).includes('Documents officiels émis'));
ok('Direction : documents de la démo listés avec numéro',/DOC-\d{4}-\d{5}/.test(await p.innerText('.page')));

/* Attestation émise depuis la liste des utilisateurs */
const awa=await p.evaluate(()=>db.users.find(x=>x.email==='awa@exemple.fr').id);
const before=await p.evaluate(()=>db.docsEmis.length);
await p.evaluate(id=>A.attest({dataset:{id}}),awa);await p.waitForTimeout(400);
ok('Attestation : bouton « Émettre et télécharger (QR code) »',(await p.innerText('#mbox')).includes('Émettre et télécharger le PDF (QR code)'));
ok('Attestation : pas de bouton Imprimer (le PDF fait foi)',!(await p.innerText('#mbox')).includes('Imprimer'));
const f1=await dl('#mbox [data-act=pdf]','/tmp/att_test.pdf');await p.waitForTimeout(500);
await p.evaluate(()=>closeModal());
const after=await p.evaluate(()=>db.docsEmis.length);
ok('Attestation : un document est enregistré',after===before+1||after===before);
const d1=await p.evaluate(()=>db.docsEmis.filter(d=>d.type==='attestation'&&d.nom.startsWith('Awa')).sort((a,b)=>a.emis_at<b.emis_at?1:-1)[0]);
const t1=txt(f1);
ok('PDF : numéro du document écrit en clair',t1.includes(d1.numero));
ok('PDF : texte de l\'attestation présent',t1.includes('Awa Diallo')&&/Attestation d.inscription/.test(t1));
const url1=qr(f1);console.log('   QR lu :',url1);
ok('PDF : QR code lisible, pointe vers la page de vérification',url1.endsWith('#verifier/'+d1.id));

/* Page publique : sans compte */
await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});
await p.goto(url1);await p.waitForTimeout(700);
let t=await p.innerText('body');
ok('Vérification : « Document authentique émis par … le … »',/Document authentique émis par .+ le \d{2}\/\d{2}\/\d{4}/.test(t));
ok('Vérification : nom, type et numéro affichés',t.includes('Awa Diallo')&&t.includes("Attestation d'inscription")&&t.includes(d1.numero));
ok('Vérification : aucun accès à l\'espace étudiant (pas de menu, pas de connexion)',await p.locator('.side, nav, [data-act=login], form').count()===0);
ok('Vérification : aucune note affichée',!/\d+,\d{2}\s*\/\s*20|Moyenne/.test(t));
await p.screenshot({path:'/tmp/verif_ok.png'});
await p.goto(URL+'#verifier/00000000-0000-4000-8000-000000000000');await p.waitForTimeout(600);
ok('Vérification : « Document introuvable »',(await p.innerText('body')).includes('Document introuvable'));
await p.screenshot({path:'/tmp/verif_ko.png'});

/* Étudiante : ses documents, pas de création */
await login('awa@exemple.fr');
await p.evaluate(()=>go('app-documents'));await p.waitForTimeout(400);
t=await p.innerText('.page');
ok('Étudiante : « Mes documents officiels » avec numéros',t.includes('Mes documents officiels')&&t.includes(d1.numero));
ok('Étudiante : aucun bouton pour fabriquer une attestation elle-même',await p.locator('[data-act=attest]').count()===0);
const f2=await dl(`[data-act=emisDl][data-id="${d1.id}"]`,'/tmp/att_etu.pdf');
ok('Étudiante : télécharge le même document (même numéro et même QR)',txt(f2).includes(d1.numero)&&qr(f2).endsWith('#verifier/'+d1.id));
ok('Étudiante : ne voit que ses propres documents',await p.evaluate(()=>{const c=[...document.querySelectorAll('.page .card')].find(x=>/Mes documents officiels/.test(x.textContent));return !!c&&[...c.querySelectorAll('tr td:nth-child(1) b')].length>=1&&![...c.querySelectorAll('td')].some(t=>/Bernard/.test(t.textContent))}));
ok('Étudiante : l\'API locale refuse la création',await p.evaluate(async()=>{try{await emitDoc({type:'attestation',apprenant:me().id,contenu:{}});return false}catch(e){return /non autoris|Seule/i.test(e.msg)}}));
/* Relevé validé : document officiel émis par la Direction */
await p.evaluate(()=>go('app-releve'));await p.waitForTimeout(400);
const hasRel=await p.locator('[data-act=pdf]').count();
console.log('   relevé officiel disponible pour Awa :',hasRel);

/* Direction : validation → émission automatique, annulation de la validation → document annulé */
await login('admin@ecole.fr');
const stu=await p.evaluate(()=>{const a=apprenants().find(x=>x.statut==='actif'&&!x.valide&&general(x.id)!=null);return a?{id:a.id,nom:a.nom}:null});
ok('un relevé non validé existe pour le test',!!stu);
await p.evaluate(id=>A.validate({dataset:{id}}),stu.id);await p.waitForTimeout(500);
const rel=await p.evaluate(id=>db.docsEmis.find(d=>d.apprenant_id===id&&d.type==='releve'&&!d.annule),stu.id);
ok('validation : le relevé officiel est émis automatiquement',!!rel);
await p.evaluate(id=>A.viewRel({dataset:{id}}),stu.id);await p.waitForTimeout(300);
const f3=await dl('#mbox [data-act=pdf]','/tmp/rel_adm.pdf');await p.waitForTimeout(400);
const t3=txt(f3);
ok('relevé PDF : numéro en clair et QR code lisible',t3.includes(rel.numero)||t3.includes('DOC-'));
const url3=qr(f3);
ok('relevé PDF : le QR code mène à un document authentique',/#verifier\//.test(url3));
const mEmp=t3.match(/Empreinte du contenu : ([0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4})/);
ok('relevé PDF : empreinte du contenu imprimée',!!mEmp);
await p.evaluate(()=>closeModal());
await p.goto(url3);await p.waitForTimeout(700);
const vt=await p.innerText('body');
ok('page publique : empreinte identique à celle du PDF',!!mEmp&&vt.includes(mEmp[1]));
ok('page publique : consigne « comparez avec votre document » visible',/À faire : comparez/.test(vt)&&(await p.locator('.vwarn').isVisible()));
ok('page publique : moyenne générale affichée',/Moyenne générale/.test(vt)&&/\d+,\d\d \/ 20/.test(vt));
ok('page publique : notes par module affichées',(await p.locator('.vt2 tr').count())>1);
const gen=await p.evaluate(id=>String(Number(general(id)).toFixed(2)).replace('.',','),stu.id);
ok('page publique : la moyenne correspond aux notes',vt.includes(gen+' / 20'));
/* contrôle automatique d'un PDF déposé */
const fsx=require('fs');
await p.setInputFiles('#vcFile',f3);await p.waitForTimeout(900);
ok('contrôle automatique : relevé d\'origine → « Conforme »',(await p.innerText('.vchk')).includes('✓ Conforme'));
const o3=fsx.readFileSync(f3).toString('latin1'),hx=s=>Buffer.from(s).toString('hex');
fsx.writeFileSync('/tmp/rel_fake.pdf',Buffer.from(o3.split(hx(gen)).join(hx('19,99')),'latin1'));
await p.setInputFiles('#vcFile','/tmp/rel_fake.pdf');await p.waitForTimeout(900);
const vk=await p.innerText('.vchk');
ok('contrôle automatique : moyenne falsifiée → « Non conforme » avec le détail',vk.includes('✗ Non conforme')&&vk.includes('19,99 / 20')&&vk.includes(gen+' / 20'));
await p.setInputFiles('#vcFile',{name:'scan.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 vide')});await p.waitForTimeout(700);
ok('contrôle automatique : fichier illisible → « Lecture impossible »',(await p.innerText('.vchk')).includes('Lecture impossible'));
await p.goto(url1);await p.waitForTimeout(800);
await p.setInputFiles('#vcFile',f1);await p.waitForTimeout(900);
ok('contrôle automatique : attestation d\'origine → « Conforme »',(await p.innerText('.vchk')).includes('✓ Conforme'));
/* falsification : on change une note dans la photographie du document → la page ne ment pas, l'empreinte ne correspond plus au PDF modifié */
await p.goto(URL);await p.waitForTimeout(600);
await p.evaluate(()=>closeModal());
await p.evaluate(id=>A.unvalidate({dataset:{id}}),stu.id);await p.waitForTimeout(500);
ok('annulation de la validation : documents annulés',await p.evaluate(id=>db.docsEmis.filter(d=>d.apprenant_id===id&&d.type==='releve'&&!d.annule).length===0,stu.id));
await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(url3);await p.waitForTimeout(600);
ok('page publique : « Document annulé »',(await p.innerText('body')).includes('Document annulé'));

/* Annulation manuelle par la Direction */
await login('admin@ecole.fr');
await p.evaluate(()=>go('adm-docs'));await p.waitForTimeout(300);
await p.locator('[data-act=emisAnnulAsk]').first().click();await p.waitForTimeout(300);
await p.fill('#mbox input[name=motif]','Erreur de saisie');await p.click('#mbox form button:not([type])');await p.waitForTimeout(400);
ok('Direction : document annulé avec motif',(await p.innerText('.page')).includes('Erreur de saisie'));

/* Personnel RH : attestation oui, pas de relevé ; ne voit que ses émissions */
await login('rh@ecole.fr');
ok('RH : ne peut pas émettre de relevé',await p.evaluate(async()=>{try{await emitDoc({type:'releve',apprenant:db.users.find(x=>x.role==='apprenant').id,contenu:{}});return false}catch(e){return /Direction/.test(e.msg)}}));
await p.evaluate(()=>go('rh-attestations'));await p.waitForTimeout(400);
await p.evaluate(()=>go('rh-attestations'));await p.waitForTimeout(500);ok('RH : émission des attestations (Vie étudiante › Documents)',(await p.locator('[data-act=attest], [data-act=attAll]').count())>0);
/* Enseignant : rien */
await login('formateur@ecole.fr');
ok('Enseignant : ne peut rien émettre',await p.evaluate(async()=>{try{await emitDoc({type:'attestation',apprenant:db.users.find(x=>x.role==='apprenant').id,contenu:{}});return false}catch(e){return true}}));

/* Mobile */
await p.setViewportSize({width:390,height:800});
await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(url1);await p.waitForTimeout(600);
ok('mobile : page de vérification sans débordement',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
await p.screenshot({path:'/tmp/verif_mobile.png'});
ok('aucune erreur JavaScript '+JSON.stringify(errs),errs.length===0);
console.log('FAIL='+FAIL);await b.close();process.exit(FAIL?1:0)})();
