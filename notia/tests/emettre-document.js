// Test : bouton « Émettre un document » (3 étapes) dans Vie étudiante — demo.html
const {chromium}=require('playwright');const path=require('path');const {execSync}=require('child_process');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const errs=[];
const open=async(email)=>{const ctx=await b.newContext({viewport:{width:1300,height:900},acceptDownloads:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="'+email+'"]');await p.waitForTimeout(900);return p};
const modal=p=>p.locator('#mbox').innerText();
// ----- Direction
let p=await open('admin@ecole.fr');await p.evaluate(()=>go('adm-ecole'));await p.waitForTimeout(400);
ok('bouton « Émettre un document »',(await p.locator('[data-act=wzStart]').count())===1);
await p.click('[data-act=wzStart]');await p.waitForTimeout(300);let t=await modal(p);
ok('étape 1 : 6 documents proposés',(await p.locator('[data-act=wzDoc]').count())===6&&/étape 1 sur 3/i.test(t));
// un étudiant : attestation
await p.click('[data-act=wzDoc][data-d=att]');await p.waitForTimeout(200);t=await modal(p);ok('étape 2 : pour qui',/pour qui/i.test(t)&&/Toute une classe/.test(t));
await p.click('[data-act=wzPick] >> nth=0');await p.waitForTimeout(400);t=await modal(p);ok('attestation individuelle ouverte (vérifier et émettre)',/Attestation d'inscription/i.test(t)&&(await p.locator('[data-act=pdf]').count())===1);
await p.evaluate(()=>closeModal());await p.waitForTimeout(200);
// convention : pas de mode classe
await p.click('[data-act=wzStart]');await p.waitForTimeout(200);await p.click('[data-act=wzDoc][data-d=stage]');await p.waitForTimeout(200);
ok('convention : pas de « toute une classe »',!/Toute une classe/.test(await modal(p)));
await p.click('[data-act=wzPick] >> nth=0');await p.waitForTimeout(400);ok('convention ouverte',/convention|stage/i.test(await modal(p)));await p.evaluate(()=>closeModal());await p.waitForTimeout(200);
// retour
await p.click('[data-act=wzStart]');await p.waitForTimeout(200);await p.click('[data-act=wzDoc][data-d=assid]');await p.waitForTimeout(200);await p.click('[data-act=wzBack]');await p.waitForTimeout(200);ok('retour à l\'étape 1',/étape 1 sur 3/i.test(await modal(p)));
// classe : attestations
await p.evaluate(()=>{const g=apprenants().filter(a=>a.statut==='actif')[0].groupe;window.__g=g;const ids=new Set(apprenants().filter(a=>a.groupe===g).map(a=>a.id));db.docsEmis=db.docsEmis.filter(d=>!(d.type==='attestation'&&ids.has(d.apprenant_id)));window.__n=ids.size});
const g=await p.evaluate(()=>window.__g),n=await p.evaluate(()=>window.__n);
await p.click('[data-act=wzDoc][data-d=att]');await p.waitForTimeout(200);await p.click('[data-act=wzMode][data-m=class]');await p.waitForTimeout(200);
ok('« Continuer » désactivé sans classe',await p.locator('[data-act=wzGo]').isDisabled());
await p.selectOption('#mbox select[data-change=wzg]',g);await p.waitForTimeout(300);await p.click('[data-act=wzGo]');await p.waitForTimeout(300);
t=await modal(p);ok('étape 3 : résumé',/étape 3 sur 3/i.test(t)&&new RegExp(String(n)).test(t));
const [d]=await Promise.all([p.waitForEvent('download',{timeout:60000}),(async()=>{await p.click('[data-act=wzAtt]');await p.waitForSelector('#qy');await p.click('#qy')})()]);
await d.saveAs('/tmp/wz_att.zip');execSync('rm -rf /tmp/wzz && mkdir /tmp/wzz && cd /tmp/wzz && unzip -q /tmp/wz_att.zip');
const fl=execSync('ls /tmp/wzz').toString().trim().split('\n');ok('ZIP : un PDF par étudiant ('+fl.length+')',fl.length===n&&fl.every(x=>/\.pdf$/.test(x)));
// classe : assiduité (ignore sans appel) et relevés
await p.waitForTimeout(500);await p.click('[data-act=wzStart]');await p.waitForTimeout(200);await p.click('[data-act=wzDoc][data-d=assid]');await p.waitForTimeout(200);await p.click('[data-act=wzMode][data-m=class]');await p.waitForTimeout(200);
await p.selectOption('#mbox select[data-change=wzg]',g);await p.waitForTimeout(300);await p.click('[data-act=wzGo]');await p.waitForTimeout(300);ok('assiduité : période et présentation proposées',(await p.locator('#ad_du').count())===1&&(await p.locator('#ad_st').count())===1);await p.evaluate(()=>closeModal());await p.waitForTimeout(200);
await p.evaluate(()=>{apprenants().filter(a=>a.statut==='actif'&&a.groupe===window.__g).forEach(a=>{a.valide=true})});
await p.click('[data-act=wzStart]');await p.waitForTimeout(200);await p.click('[data-act=wzDoc][data-d=rel]');await p.waitForTimeout(200);await p.click('[data-act=wzMode][data-m=class]');await p.waitForTimeout(200);
await p.selectOption('#mbox select[data-change=wzg]',g);await p.waitForTimeout(300);await p.click('[data-act=wzGo]');await p.waitForTimeout(300);
const [d2]=await Promise.all([p.waitForEvent('download',{timeout:90000}),p.click('[data-act=wzRel]')]);
await d2.saveAs('/tmp/wz_rel.zip');execSync('rm -rf /tmp/wzr && mkdir /tmp/wzr && cd /tmp/wzr && unzip -q /tmp/wz_rel.zip');
const fr=execSync('ls /tmp/wzr').toString().trim().split('\n');ok('relevés : un PDF par étudiant ('+fr.length+')',fr.length===n);
// ----- autres rôles
for(const [em,pre,docs] of [['rh@ecole.fr','rh',['att','assid','conv']],['commercial@ecole.fr','com',['att','assid','conv']],['formateur@ecole.fr','for',null]]){
  const q=await open(em);await q.evaluate(h=>go(h),pre+'-ecole');await q.waitForTimeout(400);
  if(!docs){ok(em+' : pas de bouton',(await q.locator('[data-act=wzStart]').count())===0)}
  else{await q.click('[data-act=wzStart]');await q.waitForTimeout(300);const ds=await q.locator('[data-act=wzDoc]').evaluateAll(a=>a.map(x=>x.dataset.d));ok(em+' : documents autorisés '+ds.join(','),docs.every(x=>ds.includes(x))&&!ds.includes('rel'))}
  await q.context().close()}
console.log('errs',errs);ok('aucune erreur JS',!errs.length);console.log('FAIL='+F);await b.close()})();
