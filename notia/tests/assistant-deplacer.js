// Test : le bouton de l'assistant se déplace, garde sa place, et se remet en place au double clic (demo.html).
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:900,height:700}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="awa@exemple.fr"]');await p.waitForTimeout(800);
const pos=()=>p.evaluate(()=>{const r=document.getElementById('aib').getBoundingClientRect();return{x:Math.round(r.left),y:Math.round(r.top)}});
const p0=await pos();
const bb=await p.locator('#aib').boundingBox();
await p.mouse.move(bb.x+30,bb.y+30);await p.mouse.down();await p.mouse.move(bb.x-250,bb.y-300,{steps:8});await p.mouse.up();await p.waitForTimeout(500);
const p1=await pos();
ok('le bouton a bougé',Math.abs(p1.x-p0.x)>150&&Math.abs(p1.y-p0.y)>150);
ok('glisser n\'ouvre pas l\'assistant',await p.locator('#aip.open, .aipan.open').count()===0&&await p.evaluate(()=>!ui.ai.open));
await p.reload();await p.waitForTimeout(900);
const p2=await pos();
ok('la place est gardée après rechargement',Math.abs(p2.x-p1.x)<=2&&Math.abs(p2.y-p1.y)<=2);
await p.click('#aib');await p.waitForTimeout(500);
ok('un simple appui ouvre toujours l\'assistant',await p.evaluate(()=>!!ui.ai.open));
await p.evaluate(()=>document.getElementById('aib').click());await p.waitForTimeout(300);
await p.evaluate(()=>document.getElementById('aib').dispatchEvent(new MouseEvent('dblclick',{bubbles:true})));await p.waitForTimeout(500);
const p3=await pos();
ok('double clic : retour à la place d\'origine',Math.abs(p3.x-p0.x)<=2&&Math.abs(p3.y-p0.y)<=2);
ok('aucune erreur JS',errs.length===0);if(errs.length)console.log(errs);
await b.close();console.log(FAIL?'ÉCHECS':'TOUT OK');process.exit(FAIL?1:0)})()
