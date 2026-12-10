// Test : résumé affiché à la connexion, selon le rôle (demo.html).
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1200,height:850}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
const login=async em=>{await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(800)};
for(const [em,re] of [['awa@exemple.fr',/Moyenne générale/],['formateur@ecole.fr',/./],['admin@ecole.fr',/à valider|à traiter|sans attestation/],['commercial@ecole.fr',/./],['rh@ecole.fr',/./]]){
 await login(em);const has=await p.locator('.rescard').count()===1;ok(em.split('@')[0]+' : carte résumé présente',has);if(has)ok('   résumé placé après le bandeau d\'accueil',await p.evaluate(()=>{const w=document.querySelector('.welcome'),r=document.querySelector('.rescard');return !!w&&!!(w.compareDocumentPosition(r)&Node.DOCUMENT_POSITION_FOLLOWING)}));
 if(has){const t=await p.innerText('.rescard');console.log('   '+t.replace(/\n+/g,' | ').slice(0,260));ok('   contenu',re.test(t))}}
await login('awa@exemple.fr');
await p.click('.reslk >> nth=0');await p.waitForTimeout(500);ok('clic sur une ligne : va à la page ('+await p.evaluate(()=>location.hash)+')',!/tableau$/.test(await p.evaluate(()=>location.hash)));
await p.evaluate(()=>go('app-tableau'));await p.waitForTimeout(400);
await p.click('[data-act=resHide]');await p.waitForTimeout(300);ok('masquer',await p.locator('.rescard').count()===0&&await p.locator('[data-act=resShow]').count()===1);
await p.click('[data-act=resShow]');await p.waitForTimeout(300);ok('ré-afficher',await p.locator('.rescard').count()===1);
await p.evaluate(()=>go('app-notes'));await p.waitForTimeout(400);ok('pas de résumé sur les autres pages',await p.locator('.rescard').count()===0);
await p.setViewportSize({width:390,height:800});await p.evaluate(()=>go('app-tableau'));await p.waitForTimeout(500);await p.screenshot({path:'/tmp/res_m.png'});
ok('aucune erreur JavaScript '+JSON.stringify(errs),!errs.length);console.log('FAIL='+FAIL);await b.close()})();
