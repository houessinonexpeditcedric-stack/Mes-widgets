// Page d'accueil : rendu, ancres, pas d'erreur, pas de débordement. NODE_PATH=$(npm root -g) node tests/accueil.js
const {chromium}=require('playwright'),path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch(),errs=[];const ok=(n,c)=>console.log((c?'OK  ':'FAIL')+' '+n);
for(const [n,w] of [['bureau',1280],['téléphone',390]]){const p=await (await b.newContext({viewport:{width:w,height:800}})).newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto(U);await p.waitForTimeout(600);
 ok(n+' : titre et sections',(await p.innerText('body')).includes('Votre scolarité')&&(await p.$$('.hp-f')).length===6&&(await p.$$('.hp-st')).length===3);
 ok(n+' : pas de débordement',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(w>800){await p.click('.hp-nav a[href="#espace"]');await p.waitForTimeout(900);ok('ancre Fonctions',await p.evaluate(()=>document.getElementById('espace').getBoundingClientRect().top<200));}
 await p.goto(U);await p.waitForTimeout(400);
 await p.click('.hp-cta .btn.cta');await p.waitForTimeout(400);ok(n+' : Se connecter ouvre la connexion',(await p.innerText('body')).includes('Connexion'));
 await p.goto(U+'#inscription');await p.waitForTimeout(300);ok(n+' : Créer un compte ouvre l\'inscription',(await p.innerText('body')).includes('Créer un compte'));}
await b.close();console.log('erreurs',errs)})();
