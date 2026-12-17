// Test : matières évaluées par compétences (acquis / en cours / non acquis) — demo.html
const {chromium}=require('playwright');const path=require('path');const {execSync}=require('child_process');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const errs=[];
const ctx=await b.newContext({viewport:{width:1300,height:900},acceptDownloads:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(900);
await p.evaluate(()=>go('adm-modules'));await p.waitForTimeout(400);
ok('menu « Type d\'évaluation » à la création',(await p.locator('form[data-form=addModule] select[name=evalType]').count())===1);
await p.fill('form[data-form=addModule] input[name=nom]','Savoir-être professionnel');await p.selectOption('form[data-form=addModule] select[name=evalType]','competence');
await p.click('form[data-form=addModule] button');await p.waitForTimeout(400);
const mid=await p.evaluate(()=>db.modules.find(m=>m.nom==='Savoir-être professionnel').id);
ok('module créé en compétences',await p.evaluate(()=>db.modules.find(m=>m.nom==='Savoir-être professionnel').evalType==='competence'));
const aid=await p.evaluate(()=>apprenants().find(a=>a.email==='awa@exemple.fr').id);
await p.evaluate(([m,a])=>{evalForm;openModal(evalForm(null))},[mid,aid]);await p.waitForTimeout(200);
await p.selectOption('#mbox select[name=moduleId]',mid);await p.selectOption('#mbox select[name=apprenantId]',aid);await p.waitForTimeout(200);
ok('formulaire : niveau visible, note masquée',await p.evaluate(()=>getComputedStyle(document.querySelector('#mbox .evC')).display!=='none'&&getComputedStyle(document.querySelector('#mbox .evN')).display==='none'));
await p.fill('#mbox input[name=nom]','Ponctualité');await p.selectOption('#mbox select[name=niveau]','acquis');await p.click('#mbox form button.btn:not(.sec)');await p.waitForTimeout(300);
await p.evaluate(([m,a])=>openModal(evalForm(null)),[mid,aid]);await p.waitForTimeout(200);
await p.selectOption('#mbox select[name=moduleId]',mid);await p.selectOption('#mbox select[name=apprenantId]',aid);await p.fill('#mbox input[name=nom]','Travail en équipe');await p.selectOption('#mbox select[name=niveau]','cours');await p.click('#mbox form button.btn:not(.sec)');await p.waitForTimeout(300);
await p.evaluate(m=>{db.evals.filter(e=>e.moduleId===m).forEach(e=>e.pub=true)},mid);
const r=await p.evaluate(a=>{const x=moduleAvgs(a).find(y=>y.m.nom==='Savoir-être professionnel');return {n:x.n,avg:x.avg,niv:x.niv}},aid);
ok('2 évaluations, résultat « en cours », pas de moyenne',r.n===2&&r.avg==null&&r.niv==='cours');
const g0=await p.evaluate(a=>general(a),aid);
await p.evaluate(([m,a])=>openModal(evalForm(null)),[mid,aid]);await p.waitForTimeout(200);
await p.selectOption('#mbox select[name=moduleId]',mid);await p.selectOption('#mbox select[name=apprenantId]',aid);await p.fill('#mbox input[name=nom]','Respect des règles');await p.selectOption('#mbox select[name=niveau]','non');await p.click('#mbox form button.btn:not(.sec)');await p.waitForTimeout(300);await p.evaluate(m=>{db.evals.filter(e=>e.moduleId===m).forEach(e=>e.pub=true)},mid);
ok('un « non acquis » → résultat non acquis',await p.evaluate(a=>moduleAvgs(a).find(y=>y.m.nom==='Savoir-être professionnel').niv==='non',aid));
ok('moyenne générale inchangée',(await p.evaluate(a=>general(a),aid))===g0);
// modifier le type refusé s'il y a des évaluations
await p.evaluate(()=>go('adm-modules'));await p.waitForTimeout(300);
await p.selectOption(`select[data-change=mtype][data-id="${mid}"]`,'note');await p.waitForTimeout(300);
ok('changement de type refusé (évaluations existantes)',await p.evaluate(m=>db.modules.find(x=>x.id===m).evalType==='competence',mid));
// publier et vue étudiant
await p.evaluate(m=>{db.evals.filter(e=>e.moduleId===m).forEach(e=>e.pub=true)},mid);
await p.evaluate(()=>{});
const html=await p.evaluate(a=>{const d=relData(a);return JSON.stringify(d.comp)+'|'+relHtml(d,false)},aid);
ok('relevé général : matière par compétences listée',/Savoir-être professionnel/.test(html)&&/Notion non maîtrisée/.test(html));
// PDF relevé par matière
await p.evaluate(()=>{});
const pdf=await p.evaluate(async([a,m])=>{const d=relMatData(a,m);const doc=await makePdf('t',(dd,A)=>drawRelMat(dd,A,d),{date:'01/01/2027'});const buf=new Uint8Array(await doc.arrayBuffer());let s='';for(const c of buf)s+=String.fromCharCode(c);return btoa(s)},[aid,mid]);
require('fs').writeFileSync('/tmp/comp.pdf',Buffer.from(pdf,'base64'));
const t=execSync('pdftotext /tmp/comp.pdf -').toString();
ok('PDF matière : niveaux, résultat, sans moyenne',/Ponctualité/.test(t)&&/Notion maîtrisée/.test(t)&&/Résultat de la matière/.test(t)&&/Notion non maîtrisée/.test(t)&&!/Coefficient/.test(t));
const rows=await p.evaluate(a=>{const x=apprenants().find(y=>y.id===a);return evalTable(evs().filter(e=>e.apprenantId===a),true,true,true)},aid);
ok('tableau des évaluations : niveaux affichés',/Notion non maîtrisée/.test(rows)&&/partiellement maîtrisée/.test(rows));
console.log('errs',errs);ok('aucune erreur JS',!errs.length);console.log('FAIL='+F);await b.close()})();
