// Test navigateur du droit « cachet et signature » (demo.html). Usage : NODE_PATH=$(npm root -g) node tests/signature.js
const {chromium}=require('playwright');
const path=require('path'),fs=require('fs');
const URL='file://'+path.resolve(__dirname,'../demo.html');
const OUT=process.env.OUT||'/tmp/';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:900},acceptDownloads:true});const errs=[];
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
const login=async em=>{await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(URL+'#connexion');await p.waitForTimeout(500);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(600)};
const ok=(n,c)=>console.log((c?'OK  ':'FAIL')+' '+n);
await p.goto(URL);await p.waitForTimeout(600);
/* image de signature de test (fond transparent, trait bleu) */
const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=500;c.height=200;const x=c.getContext('2d');x.strokeStyle='#1d3f9c';x.lineWidth=6;x.beginPath();x.moveTo(20,150);x.bezierCurveTo(120,0,200,220,300,60);x.bezierCurveTo(360,-20,420,160,480,40);x.stroke();return c.toDataURL('image/png').split(',')[1]});
fs.writeFileSync(OUT+'sig_test.png',Buffer.from(png,'base64'));

/* 1. personne sans droit : pas de page, pas d'accès direct */
await login('autre@ecole.fr');
ok('sans droit : pas de menu Cachet et signature',!(await p.innerText('nav')).includes('Cachet et signature'));
await p.evaluate(()=>location.hash='#aut-signature');await p.waitForTimeout(400);
ok('sans droit : accès direct refusé',!(await p.innerText('.page')).includes('Cachet et signature'));
ok('sans droit : canSign faux',await p.evaluate(()=>!canSign(me())));

/* 2. la Direction accorde le droit à « autre » depuis la liste des utilisateurs */
await login('admin@ecole.fr');
await p.evaluate(()=>location.hash='#adm-utilisateurs');await p.waitForTimeout(500);
const id=await p.evaluate(()=>db.users.find(u=>u.email==='autre@ecole.fr').id);
ok('case Signature visible pour la Direction',(await p.$$(`input[data-change=peutSign][data-id="${id}"]`)).length===1);
ok('pas de case Signature pour un étudiant',(await p.$$('input[data-change=peutSign]')).length===await p.evaluate(()=>db.users.filter(u=>['rh','commercial','autre'].includes(u.role)).length));
await p.check(`input[data-change=peutSign][data-id="${id}"]`);await p.waitForTimeout(400);
ok('droit enregistré dans le profil',await p.evaluate(i=>byId(db.users,i).peutSign===true,id));
ok('journal : droit accordé',await p.evaluate(()=>db.log.some(l=>/cachet et signature accordé/i.test(l.act||l.action||JSON.stringify(l)))));
/* la Direction elle-même garde sa carte dans Paramètres */
await p.evaluate(()=>location.hash='#adm-parametres');await p.waitForTimeout(400);
ok('Paramètres : carte Cachet et signature',(await p.$$('#sigFile')).length===1);

/* 3. la personne autorisée change le cachet */
await login('autre@ecole.fr');
ok('avec droit : menu Cachet et signature',(await p.innerText('nav')).includes('Cachet et signature'));
await p.evaluate(()=>location.hash='#aut-signature');await p.waitForTimeout(400);
ok('avec droit : page affichée',(await p.innerText('.page')).includes('La Direction vous a autorisé'));
await p.setInputFiles('#sigFile',OUT+'sig_test.png');await p.waitForTimeout(800);
ok('signature enregistrée (PNG)',await p.evaluate(()=>/^data:image\/png/.test(S().signature||'')));
ok('aperçu affiché',(await p.$$('.page img')).length===1);
/* le PDF de convention utilise bien cette signature */
ok('journal : cachet modifié',await p.evaluate(()=>db.log.some(l=>/cachet et signature modifiés/i.test(JSON.stringify(l)))));
await p.click('[data-act=rmSig]');await p.waitForTimeout(400);
ok('retrait possible',await p.evaluate(()=>!S().signature));

/* 4. la Direction retire le droit : plus d'accès */
await login('admin@ecole.fr');
await p.evaluate(()=>location.hash='#adm-utilisateurs');await p.waitForTimeout(500);
await p.uncheck(`input[data-change=peutSign][data-id="${id}"]`);await p.waitForTimeout(400);
await login('autre@ecole.fr');
ok('droit retiré : plus de menu',!(await p.innerText('nav')).includes('Cachet et signature'));
const before=await p.evaluate(()=>S().signature||'');
await p.evaluate(()=>{const f=document.createElement('input');f.type='file';f.id='sigFile';document.body.appendChild(f)});
await p.setInputFiles('#sigFile',OUT+'sig_test.png');await p.waitForTimeout(600);
ok('droit retiré : envoi forcé ignoré',await p.evaluate(b=>(S().signature||'')===b,before));

/* 5. changement de rôle : le droit disparaît */
await login('admin@ecole.fr');
await p.evaluate(()=>location.hash='#adm-utilisateurs');await p.waitForTimeout(500);
await p.check(`input[data-change=peutSign][data-id="${id}"]`);await p.waitForTimeout(300);
await p.evaluate(i=>{const u=byId(db.users,i);u.role='formateur';delete u.peutConv;delete u.peutPlan;delete u.peutSign},id);
ok('un enseignant n\'a pas le droit',await p.evaluate(i=>!canSign(byId(db.users,i)),id));
console.log('erreurs',errs);await b.close()})();
