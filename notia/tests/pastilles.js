// Pastilles de tâches dans le menu (demo.html). NODE_PATH=$(npm root -g) node tests/pastilles.js
const {chromium}=require('playwright'),path=require('path');
const URL='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch(),p=await (await b.newContext({viewport:{width:1200,height:900}})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL);await p.waitForTimeout(500);
for(const em of ['admin@ecole.fr','rh@ecole.fr','commercial@ecole.fr','formateur@ecole.fr','awa@exemple.fr','autre@ecole.fr']){
 await p.evaluate(()=>localStorage.removeItem('notia_demo_session'));await p.goto(URL+'#connexion');await p.waitForTimeout(400);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(500);
 console.log(em,await p.$$eval('nav a',a=>a.filter(x=>x.querySelector('.nb')).map(x=>x.textContent+' | '+x.querySelector('.nb').title)));}
await p.evaluate(()=>localStorage.removeItem('notia_demo_session'));await p.goto(URL+'#connexion');await p.waitForTimeout(400);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(500);await p.screenshot({path:(process.env.OUT||'/tmp/')+'pastilles.png'});
await b.close();console.log('erreurs',errs)})();
