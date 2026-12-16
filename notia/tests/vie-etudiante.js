// Test : page « Ma vie étudiante » (étudiant) et menus simplifiés du personnel — demo.html
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const errs=[];
const open=async(email)=>{const ctx=await b.newContext({viewport:{width:1300,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="'+email+'"]');await p.waitForTimeout(900);return p};
const nav=async p=>(await p.locator('.side nav a').allInnerTexts()).map(x=>x.replace(/\s+\d+$/,'').trim());
const txt=p=>p.locator('#app').innerText();
// étudiant
let p=await open('awa@exemple.fr');
let n=await nav(p);console.log(n.join(' | '));
ok('menu étudiant : « Ma vie étudiante »',n.includes('Ma vie étudiante'));
ok('menu étudiant : plus de Mes notes / Mon relevé / Mes documents',!n.includes('Mes notes')&&!n.includes('Mon relevé')&&!n.includes('Mes documents'));
await p.evaluate(()=>go('app-vie'));await p.waitForTimeout(400);
let t=await txt(p);ok('onglet notes par défaut',/Note d'origine/i.test(t));
await p.click('[data-act=vieTab][data-t=releve]');await p.waitForTimeout(300);t=await txt(p);ok('onglet relevé',/relevé/i.test(t)&&!/Note d'origine/i.test(t));
await p.click('[data-act=vieTab][data-t=docs]');await p.waitForTimeout(300);t=await txt(p);ok('onglet documents',/Attestation d'inscription/i.test(t));
// anciennes adresses
for(const [old,re] of [['app-notes',/Note d'origine/i],['app-documents',/Attestation d'inscription/i],['app-releve',/Mon relevé|relevé/i]]){await p.evaluate(h=>go(h),old);await p.waitForTimeout(400);ok(old+' : bon onglet',re.test(await txt(p))&&(await p.evaluate(()=>location.hash))==='#app-vie')}
// personnel
for(const [em,pre,gone,has] of [['admin@ecole.fr','adm',['Tous les dossiers','Annuaire'],['Vie étudiante','Équipe pédagogique','Équipe administrative']],['rh@ecole.fr','rh',['Attestations','Annuaire'],['Vie étudiante','Équipe pédagogique','Équipe administrative']],['commercial@ecole.fr','com',['Tous les dossiers','Attestations'],['Vie étudiante','Équipe pédagogique','Équipe administrative']],['formateur@ecole.fr','for',['Annuaire'],['Vie étudiante','Équipe pédagogique','Équipe administrative']]]){
  const q=await open(em);const m=await nav(q);
  ok(em+' : menus '+has.join(', '),has.every(x=>m.includes(x)));ok(em+' : anciens onglets retirés',gone.every(x=>!m.includes(x)));
  await q.evaluate(h=>go(h),pre+'-ecole');await q.waitForTimeout(400);let tt=await txt(q);ok(em+' : Vie étudiante = étudiants seulement',(await q.locator('[data-act=ecFiche]').count())>0&&!/Matières enseignées/i.test(tt));
  if(['adm','com','rh'].includes(pre)){ok(em+' : onglet « Documents des étudiants »',(await q.locator('[data-act=ecView][data-v=docs]').count())===1);await q.click('[data-act=ecView][data-v=docs]');await q.waitForTimeout(400);ok(em+' : table des documents',/Attestation d'inscription/i.test(await txt(q))&&true)}
  await q.evaluate(h=>go(h),pre+'-equipe');await q.waitForTimeout(400);tt=await txt(q);ok(em+' : Équipe pédagogique = enseignants',/équipe pédagogique/i.test(tt)&&(await q.locator('[data-act=ecFiche]').count())>0);
  await q.evaluate(h=>go(h),pre+'-annuaire');await q.waitForTimeout(400);ok(em+' : Équipe administrative sans enseignants',(await q.locator('[data-act=ecFiche]').count())>0&&!(await q.locator('#app').innerText()).includes('formateur@ecole.fr'));
  await q.context().close()}
// anciennes adresses du personnel
{const q=await open('commercial@ecole.fr');await q.evaluate(()=>go('com-dossiers'));await q.waitForTimeout(500);ok('com-dossiers → Vie étudiante › Documents',(await q.evaluate(()=>location.hash))==='#com-ecole'&&(await q.locator('[data-act=ecView][data-v=docs]').count())===1&&/documents/i.test(await txt(q)));
 await q.evaluate(()=>go('com-attestations'));await q.waitForTimeout(500);ok('com-attestations redirigé',(await q.evaluate(()=>location.hash))==='#com-ecole')}
console.log('errs',errs);ok('aucune erreur JS',!errs.length);console.log('FAIL='+F);await b.close()})();
