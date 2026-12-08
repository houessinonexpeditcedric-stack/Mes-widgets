// Règle des mots de passe (demo.html) : NODE_PATH=$(npm root -g) node tests/mdp-regles.js
const {chromium}=require('playwright'),path=require('path');
const URL='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch(),p=await (await b.newContext({viewport:{width:1000,height:1000}})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,c)=>console.log((c?'OK  ':'FAIL')+' '+n);
await p.goto(URL+'#inscription');await p.waitForTimeout(500);
const prob=pw=>p.evaluate(x=>pwProblems(x,{email:{value:'camille.durand@exemple.fr'},prenom:{value:'Camille'},nom:{value:'Durand'}}),pw);
ok('court refusé',(await prob('abc12')).length>0);
ok('sans chiffre refusé',(await prob('Abcdefghijkl')).includes('ajoutez un chiffre'));
ok('sans lettre refusé',(await prob('123456789012')).includes('ajoutez une lettre'));
ok('mot courant refusé',(await prob('Motdepasse2026')).some(x=>x.includes('mot courant')));
ok('azerty refusé',(await prob('azerty12345')).some(x=>x.includes('mot courant')));
ok('prénom refusé',(await prob('Camille2026xyz')).some(x=>x.includes('nom, prénom')));
ok('email refusé',(await prob('durand8472xx')).some(x=>x.includes('nom, prénom')));
ok('sans caractère spécial refusé',(await prob('Soleil2026Toulouse')).some(x=>x.includes('spécial')));ok('bon mot de passe accepté',(await prob('Tulipe-47-Rivage')).length===0);
ok('généré toujours conforme (200 essais)',await p.evaluate(()=>{for(let i=0;i<200;i++){const w=randPw();if(w.length!==12||pwProblems(w).length||!/[^A-Za-z0-9]/.test(w))return false}return true}));
/* indicateur en direct */
await p.fill('input[name=pwd]','abc');ok('indicateur : à corriger',(await p.innerText('.pwh')).includes('À corriger'));
await p.fill('input[name=pwd]','Tulipe-47-Rivage');ok('indicateur : conforme',(await p.innerText('.pwh')).includes('conforme'));
await p.screenshot({path:(process.env.OUT||'/tmp/')+'mdp-regles.png'});
/* inscription : refus puis acceptation */
const sub=async pw=>{await p.goto(URL+'#inscription');await p.waitForTimeout(400);await p.fill('[name=prenom]','Camille');await p.fill('[name=nom]','Durand');await p.fill('[name=email]','cd'+Math.random().toString(36).slice(2,6)+'@exemple.fr');await p.fill('[name=code]','DEMO-BTS1');await p.fill('[name=pwd]',pw);await p.fill('[name=pwd2]',pw);await p.evaluate(()=>document.querySelector('form[data-form=signup]').noValidate=true);await p.click('form[data-form=signup] button.btn');await p.waitForTimeout(500);return p.evaluate(()=>(document.querySelector('.err')||{}).textContent||'')};
const e1=await sub('azerty123');ok('inscription refusée : '+e1.slice(0,60),e1.includes('refusé'));
const e2=await sub('Tulipe-47-Rivage');ok('inscription acceptée avec bon mot de passe',!e2.includes('refusé'));
/* création par la direction : le bouton Générer donne un mot de passe conforme */
await p.goto(URL+'#connexion');await p.waitForTimeout(300);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(500);
await p.evaluate(()=>location.hash='#adm-utilisateurs');await p.waitForTimeout(400);
await p.click('[data-act=genpw]');const v=await p.inputValue('#newpwd');ok('Générer : '+v.length+' caractères conformes',v.length===12&&await p.evaluate(x=>pwProblems(x).length===0,v));
ok('indicateur après Générer : conforme',(await p.innerText('form[data-form=addUser] .pwh')).includes('conforme'));
await b.close();console.log('erreurs',errs)})();
