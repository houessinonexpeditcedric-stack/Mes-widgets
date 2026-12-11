const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext()).newPage();
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);
await p.click('[data-e="awa@exemple.fr"]');await p.waitForTimeout(700);
const r=await p.evaluate(()=>['Salutg','slaut','bonjuor','mrci','mes notse','atestation','emploi du temsp','mot de pase','notificatoin','xyzzy'].map(q=>[q,aiDemoReply(q).id||'-']));
console.log(JSON.stringify(r));
const m=Object.fromEntries(r);ok('salut',m['Salutg']==='salut'&&m['slaut']==='salut');ok('notes',m['mes notse']==='notes');ok('repli',m['xyzzy']==='-');
await b.close()})();
