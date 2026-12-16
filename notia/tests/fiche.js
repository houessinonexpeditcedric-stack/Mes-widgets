// Test : « Vie étudiante » — fiche complète d'un étudiant ou d'un enseignant
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const errs=[];
const open=async(email)=>{const ctx=await b.newContext({viewport:{width:1300,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="'+email+'"]');await p.waitForTimeout(900);return p};
const txt=p=>p.locator('#app').innerText();
for(const [em,pre] of [['admin@ecole.fr','adm'],['formateur@ecole.fr','for'],['rh@ecole.fr','rh'],['commercial@ecole.fr','com']]){
  const p=await open(em);await p.evaluate(h=>go(h),pre+'-ecole');await p.waitForTimeout(500);
  ok(em+' : menu « Vie étudiante »',(await p.locator('nav, .nav, #nav, aside').allInnerTexts().then(a=>a.join(' '))).includes('Vie étudiante'));
  await p.click('[data-act=ecFiche]');await p.waitForTimeout(400);
  let t=await txt(p);ok(em+' : fiche étudiant ouverte',/fiche étudiant/i.test(t)&&/E-mail/i.test(t));
  if(pre==='adm'){ok('admin : notes, assiduité, documents et dossier',/Notes/i.test(t)&&/Assiduité/i.test(t)&&/Attestations et relevés émis/i.test(t)&&/Dossier : conventions/i.test(t));ok('admin : moyenne générale visible',/Moyenne générale/i.test(t))}
  if(pre==='for'){ok('formateur : notes limitées à ses matières',/vos matières/i.test(t)&&!/Moyenne générale/i.test(t));ok('formateur : pas de dossier ni de documents émis',!/Dossier : conventions/i.test(t)&&!/Attestations et relevés émis/i.test(t))}
  if(pre==='rh'){ok('RH : pas de notes',!/Notes/i.test(t)&&!/Assiduité/i.test(t));ok('RH : documents émis visibles',/Attestations et relevés émis/i.test(t));ok('RH : pas de dossier',!/Dossier : conventions/i.test(t))}
  if(pre==='com'){ok('commercial : dossier visible, pas de notes',/Dossier : conventions/i.test(t)&&!/Moyenne/.test(t))}
  await p.click('[data-act=ecBack]');await p.waitForTimeout(300);ok('retour à la liste',(await p.locator('[data-change=ecq]').count())===1);
  await p.click('[data-act=ecTab][data-t=ens]');await p.waitForTimeout(300);await p.click('[data-act=ecFiche]');await p.waitForTimeout(300);
  t=await txt(p);ok('fiche enseignant : matières enseignées',/matières enseignées/i.test(t)&&/fiche enseignant/i.test(t));
  await p.context().close()}
{const p=await open('admin@ecole.fr');await p.evaluate(()=>go('adm-ecole'));await p.waitForTimeout(400);await p.click('[data-act=ecFiche]');await p.waitForTimeout(300);await p.evaluate(()=>go('adm-accueil'));await p.waitForTimeout(300);await p.evaluate(()=>go('adm-ecole'));await p.waitForTimeout(300);ok('quitter la page referme la fiche',(await p.locator('[data-change=ecq]').count())===1)}
console.log('errs',errs);ok('aucune erreur JS',!errs.length);console.log('FAIL='+F);await b.close()})();
