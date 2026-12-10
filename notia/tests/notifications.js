// Test navigateur des notifications et de la messagerie (demo.html). Usage : NODE_PATH=$(npm root -g) node tests/notifications.js
const {chromium}=require('playwright');
const path=require('path'),fs=require('fs');
const URL='file://'+path.resolve(__dirname,'../demo.html');
const OUT=process.env.OUT||'/tmp/';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:900}});const errs=[];
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
const login=async em=>{await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(URL+'#connexion');await p.waitForTimeout(400);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(600)};
const ok=(n,c)=>console.log((c?'OK  ':'FAIL')+' '+n);
const bell=async()=>{const t=await p.$('.bellbar .bn');return t?+(await t.innerText()):0};
await p.goto(URL);await p.waitForTimeout(500);

/* 1. étudiante : notifications d'exemple */
await login('awa@exemple.fr');
ok('étudiante : cloche avec 3 notifications',await bell()===3);
ok('menu : Messagerie avec pastille 1',(await p.innerText('nav')).includes('Messagerie')&&await p.evaluate(()=>[...document.querySelectorAll('.side nav a')].find(a=>a.textContent.includes('Messagerie')).querySelector('.nb')?.textContent==='1'));
await p.click('.bellbar .bell');await p.waitForTimeout(300);
ok('panneau : 3 lignes',(await p.$$('.bpanel .nr')).length===3);
await p.screenshot({path:OUT+'notif_panneau.png'});
await p.click('.bpanel .nr:has-text("Marianne")');await p.waitForTimeout(500);
ok('clic sur le message : ouvre la conversation',(await p.innerText('.chh')).includes('Marianne')&&(await p.innerText('.chm')).includes('Bienvenue'));
ok('message lu : il reste 2 notifications',await bell()===2);
await p.screenshot({path:OUT+'notif_conversation.png'});

/* 2. réponse de l'étudiante à la Direction */
await p.fill('#chIn','Merci beaucoup, tout est clair.');await p.click('.chc .snd');await p.waitForTimeout(500);
ok('réponse envoyée : bulle ajoutée dans la conversation',(await p.innerText('.chm')).includes('Merci beaucoup')&&(await p.inputValue('#chIn'))==='');

/* 2 bis. liste des conversations et mise en page des bulles */
ok('deux colonnes sur ordinateur : la liste reste visible pendant la conversation',await p.evaluate(()=>{const l=document.querySelector('.mlist').getBoundingClientRect(),c=document.querySelector('.chat').getBoundingClientRect();return l.width>200&&c.width>400&&c.left>=l.right-1}));
ok('ordinateur : pas de bouton retour',await p.evaluate(()=>getComputedStyle(document.querySelector('.chh .bk')).display==='none'));
ok('liste : conversations avec avatar, aperçu et pastille',await p.evaluate(()=>{const r=document.querySelector('.cv');return !!r&&!!r.querySelector('.av')&&!!r.querySelector('.cvp')}));
ok('liste : nom et aperçu sur deux lignes distinctes (pas de chevauchement)',await p.evaluate(()=>{const r=document.querySelector('.cv');const a=r.querySelector('.cvn').getBoundingClientRect(),b=r.querySelector('.cvp').getBoundingClientRect();return b.top>=a.bottom-1}));
await p.click('.cv');await p.waitForTimeout(400);
ok('conversation : mes messages à droite, les autres à gauche',await p.evaluate(()=>{const m=document.querySelector('.bb.me'),o=document.querySelector('.bb:not(.me)');const c=document.querySelector('.chm').getBoundingClientRect();const mr=m.getBoundingClientRect(),or=o.getBoundingClientRect();return mr.right>c.left+c.width/2&&or.left<c.left+c.width/2}));
ok('conversation : bulles sans chevauchement',await p.evaluate(()=>{const bs=[...document.querySelectorAll('.bb')].map(b=>b.getBoundingClientRect());return bs.every((b,i)=>i===0||b.top>=bs[i-1].bottom-1)}));
ok('conversation : défilée jusqu\'au dernier message',await p.evaluate(()=>{const m=document.querySelector('.chm');return m.scrollTop+m.clientHeight>=m.scrollHeight-2}));
await p.setViewportSize({width:380,height:760});await p.waitForTimeout(300);
ok('mobile : aucun débordement horizontal',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
await p.setViewportSize({width:1200,height:900});await p.waitForTimeout(200);

/* 2 ter. recherche, fiche de la personne, accusé de lecture */
await p.fill('#cvQ','zzzz');await p.waitForTimeout(150);
ok('recherche : aucune personne trouvée',await p.evaluate(()=>[...document.querySelectorAll('.cvl .cv')].every(r=>r.style.display==='none')&&document.querySelector('#cvNo').style.display!=='none'));
await p.fill('#cvQ','marianne');await p.waitForTimeout(150);
ok('recherche : filtre par nom',await p.evaluate(()=>[...document.querySelectorAll('.cvl .cv')].some(r=>r.style.display!=='none')));
await p.fill('#cvQ','');await p.waitForTimeout(100);
await p.click('.chh .ib');await p.waitForTimeout(300);
ok('fiche : nom, rôle et message de suppression',await p.evaluate(()=>{const t=document.querySelector('#mbox').innerText;return /Marianne/.test(t)&&/rôle/i.test(t)&&/supprimer la conversation/i.test(t)}));
await p.click('#mbox [data-act=close]');await p.waitForTimeout(200);

/* 3. destinataires de l'étudiante : la Direction seulement */
await p.evaluate(()=>A.mBack());await p.waitForTimeout(200);await p.click('[data-act=compose]');await p.waitForTimeout(500);
const gl=await p.$$eval('#mbox input[name=g]',l=>l.map(x=>x.parentElement.textContent.trim()));
ok('étudiant : un seul groupe (la Direction)',gl.length===1&&/Direction/.test(gl[0]));
ok('étudiant : personnes = la Direction seulement',await p.$$eval('#mbox input[name=p]',l=>l.every(x=>/Direction/.test(x.parentElement.textContent))));
await p.click('#mbox [data-act=close]');
const r1=await p.evaluate(()=>{try{demoSend([{t:'role',v:'rh'}],'x','x');return 'envoyé'}catch(e){return e.msg}});
ok('étudiant -> RH refusé',r1==='Destinataire non autorisé');
const r2=await p.evaluate(()=>{try{demoSend([{t:'role',v:'apprenant'}],'x','x');return 'envoyé'}catch(e){return e.msg}});
ok('étudiant -> tous les étudiants refusé',r2==='Destinataire non autorisé');

/* 4. la Direction : sa réponse, le message du RH, l'inscription */
await login('admin@ecole.fr');
ok('Direction : cloche avec 4 (RH, étudiante, inscription)',await bell()===3);
await p.evaluate(()=>location.hash='#adm-messages');await p.waitForTimeout(400);
const txt=await p.innerText('.page');ok('Direction : messages reçus du RH et de l\'étudiante',txt.includes('Sophie Lambert')&&txt.includes('Awa Diallo'));
/* la Direction écrit à tout le personnel */
await p.click('[data-act=compose]');await p.waitForTimeout(500);
const gl2=await p.$$eval('#mbox input[name=g]',l=>l.map(x=>x.parentElement.textContent.trim()));
ok('Direction : peut écrire à tout le monde',gl2.some(x=>/Tout le monde/.test(x))&&gl2.some(x=>/Tous les étudiants/.test(x)));
await p.evaluate(()=>{const i=[...document.querySelectorAll('#mbox input[name=g]')].find(x=>/Tout le personnel/.test(x.parentElement.textContent));i.checked=true});
await p.fill('#cmS','Réunion de rentrée');await p.fill('#cmB','Réunion lundi à 9h.');await p.click('#mbox form button:not([type])');await p.waitForTimeout(500);
ok('Direction : message au personnel envoyé',(await p.innerText('.page')).includes('Message envoyé'));

/* 5. le RH reçoit la notification de la Direction */
await login('rh@ecole.fr');
ok('RH : notification du message de la Direction',await bell()===1);
await p.click('.bellbar .bell');await p.waitForTimeout(300);
ok('RH : le panneau affiche la Direction',(await p.innerText('.bpanel')).includes('Marianne Delcourt'));
await p.click('.bpanel [data-act=notifAll]');await p.waitForTimeout(300);
ok('RH : tout marquer comme lu',await bell()===0);
ok('RH : le panneau se ferme au clic ailleurs',await (async()=>{await p.click('.bellbar .bell');await p.waitForTimeout(200);await p.click('.page h1');await p.waitForTimeout(200);return (await p.$$('.bpanel')).length===0})());
const r3=await p.evaluate(()=>{try{return demoSend([{t:'role',v:'tous'}],'x','x')}catch(e){return e.msg}});
ok('RH -> tout le monde refusé',r3==='Destinataire non autorisé');

/* 6. un document ajouté : l'étudiant est prévenu */
await login('admin@ecole.fr');
await p.evaluate(()=>location.hash='#adm-docs');await p.waitForTimeout(500);
fs.writeFileSync(OUT+'doc_test.pdf','%PDF-1.4 test');
await p.fill('form[data-form=addDoc] input[name=nom]','Règlement intérieur 2026');
await p.selectOption('form[data-form=addDoc] select[name=aud]','apprenant');
await p.setInputFiles('form[data-form=addDoc] input[name=file]',OUT+'doc_test.pdf');
await p.click('form[data-form=addDoc] button:not([type])');await p.waitForTimeout(700);
const nDoc=await p.evaluate(()=>db.inbox.filter(i=>i.kind==='doc').length);
ok('document ajouté : une notification par étudiant',nDoc===await p.evaluate(()=>db.users.filter(u=>u.role==='apprenant'&&u.statut==='actif').length));
ok('document ajouté : le personnel n\'est pas notifié',await p.evaluate(()=>!db.inbox.some(i=>i.kind==='doc'&&db.users.find(u=>u.id===i.user_id).role!=='apprenant')));
ok('document ajouté : pas de notification pour l\'auteur',await p.evaluate(()=>!db.inbox.some(i=>i.kind==='doc'&&db.users.find(u=>u.id===i.user_id).email==='admin@ecole.fr')));

/* 7. note publiée, relevé validé, séance annulée */
await p.evaluate(()=>{const e=db.evals.find(x=>x.pub===false)||db.evals[0];e.pub=true;noteNotify(e);window.__ap=e.apprenantId;
  const a=byId(db.users,e.apprenantId);A.validate({dataset:{id:a.id}});
  const m=db.modules.find(x=>applies(x,a))||db.modules[0];seaNotify({moduleId:m.id,date:'2026-12-14',annule:true})});
const kinds=await p.evaluate(()=>db.inbox.filter(i=>i.user_id===window.__ap).map(i=>i.kind));
ok('note publiée : l\'étudiant est prévenu',kinds.includes('note'));
ok('relevé validé : l\'étudiant est prévenu',kinds.includes('releve'));
ok('séance annulée : l\'étudiant est prévenu',kinds.includes('planning'));

/* 8. nettoyage et accessibilité de base */
await login('awa@exemple.fr');
await p.click('.bellbar .bell');await p.waitForTimeout(300);
ok('bouton cloche accessible (aria-label)',await p.evaluate(()=>/Notifications/.test(document.querySelector('.bellbar .bell').getAttribute('aria-label'))));
/* mobile : la cloche est dans la barre du haut */
await p.setViewportSize({width:390,height:800});await p.waitForTimeout(300);
ok('mobile : cloche dans la barre du haut',(await p.$$('.mbar .bell')).length===1&&!(await p.isVisible('.bellbar')));
await p.screenshot({path:OUT+'notif_mobile.png'});
console.log('erreurs',errs);await b.close()})();
