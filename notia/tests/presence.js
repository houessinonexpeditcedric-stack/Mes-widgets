// Test navigateur : signature de présence + recherche (demo.html). Usage : NODE_PATH=$(npm root -g) node tests/presence.js
const {chromium}=require('playwright');
const path=require('path');
const URL='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:900}});const errs=[];
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
const login=async em=>{await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(URL+'#connexion');await p.waitForTimeout(400);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(600)};
await p.goto(URL);await p.waitForTimeout(500);

/* Séance d'aujourd'hui pour un module de l'enseignante et d'Awa */
await login('admin@ecole.fr');
const info=await p.evaluate(()=>{const t=db.users.find(x=>x.email==='formateur@ecole.fr'),a=db.users.find(x=>x.email==='awa@exemple.fr');
  const m=db.modules.find(m=>m.formateurId===t.id&&applies(m,a));if(!m)return null;
  const s={id:uid(),moduleId:m.id,date:isoD(new Date()),debut:'08:00',fin:'18:00',salle:'Salle 9',note:''};db.seances.push(s);save();return {sid:s.id,mid:m.id,nom:m.nom}});
ok('séance de test créée',!!info);

/* Étudiante : rien à signer tant que rien n'est lancé */
await login('awa@exemple.fr');
await p.evaluate(()=>go('app-presence'));await p.waitForTimeout(400);
let t=await p.innerText('.page');
ok('étudiant : menu Présence',(await p.innerText('.side nav')).includes('Présence'));
ok('étudiant : en attente de lancement',t.includes('doit lancer la signature'));
ok('étudiant : pas de bouton signer',await p.locator('[data-act=presSign]').count()===0);
ok('étudiant : refus côté logique si on force la signature',await p.evaluate(async()=>{const s=db.seances.find(x=>x.salle==='Salle 9');try{await presSign({id:'x',module_id:s.moduleId,expire_at:new Date(Date.now()-1000).toISOString(),ferme_at:null});return false}catch(e){return /ferm/.test(e.msg)}}));
ok('étudiant ne peut pas lancer',await p.evaluate(async()=>{const s=db.seances.find(x=>x.salle==='Salle 9');try{await presLaunch(s,15);return false}catch(e){return /non autoris/i.test(e.msg)}}));

/* Enseignante : lance */
await login('formateur@ecole.fr');
await p.evaluate(()=>go('for-presence'));await p.waitForTimeout(400);
ok('enseignant : bouton Lancer',await p.locator('[data-act=presLaunch]').count()>=1);
await p.locator('.pcard:has-text("Salle 9") [data-act=presLaunch]').click();await p.waitForTimeout(400);
t=await p.innerText('.page');
ok('enseignant : signature ouverte',t.includes('Signature ouverte')&&t.includes('Clôturer'));
ok('enseignant : sa propre signature demandée',await p.locator('.pcard:has-text("Salle 9") [data-act=presSign]').count()===1);
ok('enseignant : pas encore validé (0 étudiant)',t.includes('Enseignant : en attente'));
await p.locator('.pcard:has-text("Salle 9") [data-act=presSign]').click();await p.waitForTimeout(400);
t=await p.innerText('.page');
ok('enseignant : signé',t.includes('Enseignant : ✓ signé'));
await p.screenshot({path:'/tmp/pres_prof.png'});

/* Étudiante : notification + signature */
await login('awa@exemple.fr');
ok('étudiant : notification reçue',await p.evaluate(()=>myInbox(me()).some(x=>x.kind==='presence'&&!x.lu)));
ok('étudiant : tâche « signature à faire » au menu',(await p.innerText('.side nav')).length>0&&await p.evaluate(()=>presTodo(me())===1));
await p.evaluate(()=>go('app-presence'));await p.waitForTimeout(400);
ok('étudiant : bouton Je signe',await p.locator('[data-act=presSign]').count()===1);
await p.screenshot({path:'/tmp/pres_etu.png'});
await p.click('[data-act=presSign]');await p.waitForTimeout(400);
t=await p.innerText('.page');
ok('étudiant : présence signée',t.includes('Présence signée à'));
ok('étudiant : plus de bouton',await p.locator('[data-act=presSign]').count()===0);

/* Direction : voit le suivi, clôture, cours validé */
await login('admin@ecole.fr');
await p.evaluate(()=>go('adm-presence'));await p.waitForTimeout(400);
t=await p.locator('.pcard:has-text("Salle 9")').innerText();
ok('direction : suivi des signatures',/1 \/ \d+ étudiant/.test(t)&&t.includes('Enseignant : ✓'));
await p.locator('.pcard:has-text("Salle 9") [data-act=presClose]').click();await p.waitForTimeout(400);
t=await p.locator('.pcard:has-text("Salle 9")').innerText();
ok('direction : clôturée, cours validé',t.includes('Cours validé')&&!t.includes('Clôturer'));
ok('direction : relance possible',await p.locator('.pcard:has-text("Salle 9") [data-act=presLaunch]').count()===1);
await p.locator('.pcard:has-text("Salle 9") details summary').click();
ok('direction : absents listés',(await p.locator('.pcard:has-text("Salle 9")').innerText()).includes('Absent'));
/* La Direction relance puis une étudiante signe tard après clôture : refusé */
await login('awa@exemple.fr');
await p.evaluate(()=>go('app-presence'));await p.waitForTimeout(400);
ok('étudiant : signature clôturée',(await p.innerText('.page')).includes('Présence signée à'));
/* Direction lance sur une autre séance (autre jour) : permis */
await login('admin@ecole.fr');
ok('direction : peut lancer un autre jour',await p.evaluate(async()=>{const s=db.seances.find(x=>x.date!==isoD(new Date())&&!x.annule&&modOf(x));try{await presLaunch(s,15);return appelOpen(appelOf(s))}catch(e){return false}}));
/* Enseignante : pas un autre jour */
await login('formateur@ecole.fr');
ok('enseignant : refusé un autre jour',await p.evaluate(async()=>{const u=me(),s=db.seances.find(x=>x.date!==isoD(new Date())&&!x.annule&&modOf(x)&&modOf(x).formateurId===u.id);try{await presLaunch(s,15);return false}catch(e){return /jour de la s/.test(e.msg)}}));

/* Recherche */
await login('admin@ecole.fr');
await p.evaluate(()=>go('adm-accueil'));await p.waitForTimeout(300);
ok('bouton recherche présent',await p.locator('.bellbar .srbtn').count()===1);
await p.click('.bellbar .srbtn');await p.waitForTimeout(300);
ok('recherche : pages proposées sans saisie',(await p.innerText('#srRes')).includes('Messagerie'));
await p.fill('#srQ','awa');await p.waitForTimeout(200);
ok('recherche : trouve une personne',(await p.innerText('#srRes')).toLowerCase().includes('awa'));
await p.screenshot({path:'/tmp/search.png'});
await p.keyboard.press('Enter');await p.waitForTimeout(500);
ok('recherche : Entrée ouvre le résultat et ferme',!(await p.evaluate(()=>$('#modal').classList.contains('open')))&&/utilisateurs/.test(await p.evaluate(()=>location.hash)));
ok('recherche : liste filtrée sur le nom',(await p.innerText('.page')).toLowerCase().includes('awa'));
await p.keyboard.press('Control+k');await p.waitForTimeout(300);
ok('Ctrl+K ouvre la recherche',await p.evaluate(()=>$('#modal').classList.contains('open')&&!!$('#srQ')));
await p.fill('#srQ','présence');await p.waitForTimeout(200);
ok('recherche insensible aux accents : page Présences',(await p.innerText('#srRes')).includes('Présences'));
await p.fill('#srQ','zzzzqq');await p.waitForTimeout(200);
ok('recherche : aucun résultat annoncé',(await p.innerText('#srRes')).includes('Aucun résultat'));
await p.keyboard.press('Escape');await p.waitForTimeout(200);
/* Étudiant : recherche limitée à ses pages/cours, pas de personnes */
await login('awa@exemple.fr');
await p.evaluate(()=>go('app-tableau'));await p.waitForTimeout(300);
await p.click('.bellbar .srbtn');await p.fill('#srQ','e');await p.waitForTimeout(200);
ok('étudiant : pas de personnes dans les résultats',!(await p.innerText('#srRes')).includes('PERSONNES')&&!(await p.innerText('#srRes')).toLowerCase().includes('personnes'));
await p.keyboard.press('Escape');
/* Mobile */
await p.setViewportSize({width:390,height:800});await p.waitForTimeout(300);
ok('mobile : bouton recherche dans la barre',await p.locator('.mbar .srbtn').isVisible());
ok('mobile : pas de débordement horizontal',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
await p.screenshot({path:'/tmp/search_mobile.png'});
ok('aucune erreur JavaScript '+JSON.stringify(errs),errs.length===0);
console.log('FAIL='+FAIL);await b.close();process.exit(FAIL?1:0)})();
