// Test : « ce n'est pas clair » -> l'assistant reprend sa dernière réponse en étapes (demo.html).
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1200,height:800}})).newPage();await p.addInitScript(()=>{window.__noType=true});
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(900);
const r=await p.evaluate(()=>{ui.ai={uid:me().id,open:false,msgs:[],busy:false};const a=aiDemoReply('comment retirer le QR code des documents');ui.ai.last=a.id;const b=aiDemoReply("Non ce n'est pas très clair");const b2=aiDemoReply('je ne comprends pas');ui.ai.last=null;const c=aiDemoReply("ce n'est pas clair");return{a:a.id,b:b.t,b2:b2.t,c:c.t}});
console.log(r.b);
ok('reprise en étapes',/étape par étape/.test(r.b)&&/1\. /.test(r.b));
ok('« je ne comprends pas » aussi',/étape par étape/.test(r.b2));
ok('sans sujet précédent : demande lequel',/sur quel point/.test(r.c));
ok('plus de « dépasse ce que je sais »',!/dépasse/.test(r.b+r.b2+r.c));
await b.close();console.log(FAIL?'ÉCHECS':'TOUT OK');process.exit(FAIL?1:0)})()
