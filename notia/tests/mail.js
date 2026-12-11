const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext()).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);
await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(700);
const r=await p.evaluate(()=>{ui.ai={msgs:[],last:'att'};return ['Et pour envoyer aux étudiants par mail ?','mail','par email','Comment émettre une attestation ?'].map(q=>[aiDemoReply(q).id])});
console.log(JSON.stringify(r));ok('mail 1',r[0][0]==='mail');ok('mail 2',r[1][0]==='mail');ok('email',r[2][0]==='mail');ok('att ok',r[3][0]==='att');ok('err',!errs.length);await b.close()})();
