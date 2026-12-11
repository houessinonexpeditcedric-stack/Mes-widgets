const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1200,height:900}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(800);
const r=await p.evaluate(()=>({s:db.seances.length,c:db.cours.length,v:!!db.demoV2,m:db.modules.length}));console.log(JSON.stringify(r));
ok('séances nombreuses',r.s>200);ok('cours nombreux',r.c>=r.m*4);ok('drapeau',r.v);const mx=await p.evaluate(()=>db.seances.reduce((a,x)=>x.date>a?x.date:a,''));console.log('dernière séance',mx);ok('jusqu\'à fin février 2027 au plus',mx<='2027-02-28'&&mx>='2027-02-01');
await p.click('[data-e="awa@exemple.fr"]');await p.waitForTimeout(700);
await p.evaluate(()=>go('app-planning'));await p.waitForTimeout(400);await p.click('[data-act=planView][data-v=month]');await p.waitForTimeout(500);
await p.screenshot({path:'/tmp/mois2.png'});
await p.evaluate(()=>go('app-cours'));await p.waitForTimeout(500);
ok('cours visibles',await p.locator('.card h2').count()>=2);
await p.screenshot({path:'/tmp/cours2.png',fullPage:false});
/* ne doit rien ajouter une 2e fois */
const r2=await p.evaluate(()=>{const n=db.seances.length;demoEnrich();return db.seances.length===n});ok('pas de doublon',r2);
ok('aucune erreur',!errs.length);console.log(errs);await b.close()})();
