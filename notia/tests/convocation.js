// Test : convocations (un étudiant ou toute une classe) — demo.html
const {chromium}=require('playwright');const path=require('path');const {execSync}=require('child_process');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const errs=[];
const ctx=await b.newContext({viewport:{width:1300,height:900},acceptDownloads:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(900);
await p.evaluate(()=>go('adm-ecole'));await p.waitForTimeout(400);
await p.click('[data-act=wzStart]');await p.waitForTimeout(200);
ok('carte « Convocation »',(await p.locator('[data-act=wzDoc][data-d=conv]').count())===1);
await p.click('[data-act=wzDoc][data-d=conv]');await p.waitForTimeout(200);await p.click('[data-act=wzPick] >> nth=0');await p.waitForTimeout(300);
ok('formulaire : objet, date, heure, lieu',(await p.locator('#cv_objet').count())===1&&(await p.locator('#cv_date').count())===1&&(await p.locator('#cv_heure').count())===1&&(await p.locator('#cv_lieu').inputValue()).length>3);
await p.click('[data-act=convocPdf]');await p.waitForTimeout(300);ok('champs obligatoires (rien téléchargé)',(await p.locator('#cv_objet').count())===1);
const nom=await p.evaluate(()=>document.querySelector('#mbox h2').innerText.replace('Convocation — ','').trim());
await p.fill('#cv_objet','Examen de gestion');await p.fill('#cv_date','2027-01-12');await p.fill('#cv_heure','09:30');await p.fill('#cv_motif','Épreuve écrite de 2 h.');await p.fill('#cv_apporter','Pièce d\'identité');
const [d]=await Promise.all([p.waitForEvent('download',{timeout:30000}),p.click('[data-act=convocPdf]')]);await d.saveAs('/tmp/conv1.pdf');
const t=execSync('pdftotext /tmp/conv1.pdf -').toString();
ok('PDF : nom, objet, date, heure',t.includes(nom.split(' ')[0])&&/Examen de gestion/.test(t)&&/mardi 12 janvier 2027/i.test(t)&&/09h30/.test(t));
ok('PDF : informations, à apporter, présence obligatoire',/Épreuve écrite/.test(t)&&/identité/.test(t)&&/présence est obligatoire/i.test(t));
ok('PDF : sans numéro de document',!/DOC-\d{4}/.test(t));
ok('étudiant prévenu dans la messagerie',await p.evaluate(()=>(db.inbox||[]).some(x=>/Convocation/.test(JSON.stringify(x.data||{})))));
ok('action enregistrée dans l\'historique',await p.evaluate(()=>db.log.some(l=>/Convocation générée/.test(l.act||l.action||JSON.stringify(l)))));
// style courrier
await p.evaluate(()=>go('adm-ecole'));await p.waitForTimeout(300);await p.click('[data-act=wzStart]');await p.waitForTimeout(200);await p.click('[data-act=wzDoc][data-d=conv]');await p.waitForTimeout(200);await p.click('[data-act=wzPick] >> nth=0');await p.waitForTimeout(300);
await p.selectOption('#cv_style','lettre');await p.fill('#cv_objet','Entretien');await p.fill('#cv_date','2027-02-03');await p.fill('#cv_heure','10:15');
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:30000}),p.click('[data-act=convocPdf]')]);await dl.saveAs('/tmp/conv2.pdf');const tl=execSync('pdftotext /tmp/conv2.pdf -').toString();
ok('style courrier : lettre formelle',/Objet : convocation/i.test(tl)&&/salutations distinguées/.test(tl)&&/mercredi 3 février 2027/.test(tl)&&/10h15/.test(tl));
// classe
const g=await p.evaluate(()=>apprenants().filter(a=>a.statut==='actif')[0].groupe),n=await p.evaluate(()=>apprenants().filter(a=>a.statut==='actif'&&a.groupe===apprenants().filter(x=>x.statut==='actif')[0].groupe).length);
await p.waitForTimeout(500);await p.evaluate(()=>go('adm-ecole'));await p.waitForTimeout(300);
await p.click('[data-act=wzStart]');await p.waitForTimeout(200);await p.click('[data-act=wzDoc][data-d=conv]');await p.waitForTimeout(200);await p.click('[data-act=wzMode][data-m=class]');await p.waitForTimeout(200);
await p.selectOption('#mbox select[data-change=wzg]',g);await p.waitForTimeout(300);await p.click('[data-act=wzGo]');await p.waitForTimeout(300);
await p.fill('#cv_objet','Réunion de rentrée');await p.fill('#cv_date','2027-01-05');await p.fill('#cv_heure','14:00');
const [d2]=await Promise.all([p.waitForEvent('download',{timeout:90000}),p.click('[data-act=wzConvoc]')]);await d2.saveAs('/tmp/conv_cl.zip');
execSync('rm -rf /tmp/convz && mkdir /tmp/convz && cd /tmp/convz && unzip -q /tmp/conv_cl.zip');const fl=execSync('ls /tmp/convz').toString().trim().split('\n');
ok('ZIP : une convocation par étudiant ('+fl.length+')',fl.length===n&&fl.every(x=>/\.pdf$/.test(x)));
const one=execSync('pdftotext /tmp/convz/'+fl[0]+' -').toString();ok('chaque PDF : une page, sa Réunion de rentrée',/Réunion de rentrée/.test(one)&&+execSync('pdfinfo /tmp/convz/'+fl[0]+' | grep Pages').toString().trim().split(/\s+/).pop()===1);
// rôles
for(const [em,pre,att] of [['rh@ecole.fr','rh',1],['commercial@ecole.fr','com',1],['formateur@ecole.fr','for',0]]){await p.goto(U);await p.evaluate(()=>{Object.keys(localStorage).filter(x=>/session|tokens/.test(x)).forEach(x=>localStorage.removeItem(x))});await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="'+em+'"]');await p.waitForTimeout(900);await p.evaluate(h=>go(h),pre+'-ecole');await p.waitForTimeout(400);
  if(att){await p.click('[data-act=wzStart]');await p.waitForTimeout(200);ok(em+' : peut convoquer',(await p.locator('[data-act=wzDoc][data-d=conv]').count())===1)}else ok(em+' : pas de bouton',(await p.locator('[data-act=wzStart]').count())===0)}
console.log('errs',errs);ok('aucune erreur JS',!errs.length);console.log('FAIL='+F);await b.close()})();
