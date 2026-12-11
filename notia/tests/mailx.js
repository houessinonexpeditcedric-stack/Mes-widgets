const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext()).newPage();
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);
await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(700);
const r=await p.evaluate(()=>['Et pour des étudiants précis ?','Et pour un seul étudiant ?','par mail','Comment voir les notes des étudiants ?'].map(q=>aiDemoReply(q).id));
console.log(r);ok('précis',r[0]==='mailx');ok('seul',r[1]==='mailx');ok('mail',r[2]==='mail');ok('notes',r[3]!=='mailx');await b.close()})();
