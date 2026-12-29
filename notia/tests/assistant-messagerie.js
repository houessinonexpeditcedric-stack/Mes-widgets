// Test : sur la messagerie, le bouton de l'assistant ne cache pas le bouton « Envoyer » (téléphone).
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:800},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="awa@exemple.fr"]');await p.waitForTimeout(800);
await p.evaluate(()=>go('app-messages'));await p.waitForTimeout(600);
await p.evaluate(()=>{const l=document.querySelector('[data-act=openThread],[data-act=mthread],.thread,.conv');if(l)l.click()});await p.waitForTimeout(500);
const r=await p.evaluate(()=>{const a=document.getElementById('aib').getBoundingClientRect(),s=document.querySelector('.page [data-form] button.btn,.composer button,button[data-act=msgSend],form button[type=submit]');if(!s)return{nosend:true,ab:a.bottom,at:a.top};const q=s.getBoundingClientRect();return{overlap:!(a.right<q.left||a.left>q.right||a.bottom<q.top||a.top>q.bottom)}});
console.log(JSON.stringify(r));
if(r.nosend){ok('messagerie : bouton assistant relevé (au-dessus du bas de page)',r.ab<=800-80)}else ok('le bouton assistant ne cache pas « Envoyer »',!r.overlap);
await p.evaluate(()=>go('app-notes'));await p.waitForTimeout(400);
ok('hors messagerie : bouton à sa place habituelle',await p.evaluate(()=>getComputedStyle(document.getElementById('aib')).bottom==='16px'));
ok('aucune erreur JS',errs.length===0);
await b.close();console.log(FAIL?'ÉCHECS':'TOUT OK');process.exit(FAIL?1:0)})()
