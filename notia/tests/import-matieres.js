// Test : import Excel/CSV des matières (demo.html).
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1200,height:900}})).newPage();await p.addInitScript(()=>{window.__noType=true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(900);
await p.evaluate(()=>go('adm-modules'));await p.waitForTimeout(500);
ok('carte d\'import visible',await p.locator('#impModFile').count()===1);
const f0=await p.evaluate(()=>({f:S().formations[0],a:ANNEES()[0],prof:db.users.find(u=>u.role==='formateur'&&u.statut==='actif').nom}));
const csv=`Matière;Coefficient;Formation;Année;Enseignant;Évaluation\nGraphisme et mise en page;2;${f0.f};${f0.a};${f0.prof};Note\nSavoir-être;1;${f0.f};${f0.a};;Compétences\nMatière sans formation;1;Formation inventée;;;\nCoef faux;abc;;;;\n`;
require('fs').writeFileSync('/tmp/mat.csv',csv);
const n0=await p.evaluate(()=>db.modules.length);
await p.setInputFiles('#impModFile','/tmp/mat.csv');await p.waitForTimeout(600);
const html=await p.locator('.modal, #modal, [role=dialog]').first().innerText().catch(()=>'');
ok('aperçu : 2 valides, 2 à corriger',/2 matière\(s\) valide/.test(html)&&/2.*à corriger/.test(html));
ok('erreur formation inconnue',/formation inconnue/.test(html));
await p.click('[data-act="impModGo"]');await p.waitForTimeout(600);
const r=await p.evaluate(()=>({n:db.modules.length,g:db.modules.find(m=>m.nom==='Graphisme et mise en page'),s:db.modules.find(m=>m.nom==='Savoir-être')}));
ok('2 matières créées',r.n===n0+2);
ok('coef, enseignant, type corrects',r.g&&r.g.coef===2&&!!r.g.formateurId&&r.s&&r.s.evalType==='competence');
await p.setInputFiles('#impModFile','/tmp/mat.csv');await p.waitForTimeout(600);
const h2=await p.locator('.modal, #modal, [role=dialog]').first().innerText().catch(()=>'');
ok('2e import : doublons refusés',/existe déjà/.test(h2)&&/0 matière\(s\) valide/.test(h2));
ok('aucune erreur JS',errs.length===0);if(errs.length)console.log(errs);
await b.close();console.log(FAIL?'ÉCHECS':'TOUT OK');process.exit(FAIL?1:0)})()
