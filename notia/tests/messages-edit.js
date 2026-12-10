// Test navigateur : modifier / retirer un message envoyé (demo.html). Usage : NODE_PATH=$(npm root -g) node tests/messages-edit.js
const {chromium}=require('playwright');
const path=require('path');
const URL='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:900}});const errs=[];
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
const login=async em=>{await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(URL+'#connexion');await p.waitForTimeout(400);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(600)};
await p.goto(URL);await p.waitForTimeout(500);

/* La Direction écrit à Awa */
await login('admin@ecole.fr');
await p.evaluate(()=>go('adm-messages'));await p.waitForTimeout(400);
await p.click('[data-act=compose]');await p.waitForTimeout(500);
await p.fill('#cpQ','Awa');await p.check('#cpL label:not([style*="none"]) input');
await p.fill('#cmS','Reunion');await p.fill('#cmB','Texte initial');await p.click('#mbox form button:not([type])');await p.waitForTimeout(500);
/* Une seule conversation par personne, même avec des objets différents */
await p.evaluate(()=>go('adm-messages'));await p.waitForTimeout(300);
await p.click('[data-act=compose]');await p.waitForTimeout(400);
await p.fill('#cpQ','Awa');await p.check('#cpL label:not([style*="none"]) input');
await p.fill('#cmS','Autre sujet');await p.fill('#cmB','Deuxieme message');await p.click('#mbox form button:not([type])');await p.waitForTimeout(500);
ok('une seule conversation avec Awa malgré deux objets différents',await p.evaluate(()=>[...document.querySelectorAll('.cv')].filter(r=>r.querySelector('.cvn b').textContent.includes('Awa')).length)===1);
await p.click('.cv:has-text("Awa")');await p.waitForTimeout(400);
ok('conversation : les deux messages dans le même fil',(await p.innerText('.chm')).includes('Texte initial')&&(await p.innerText('.chm')).includes('Deuxieme message'));
ok('auteur : boutons Modifier visibles',await p.locator('[data-act=mEdit]').count()===2);
ok('auteur : boutons Retirer pour tous visibles',await p.locator('[data-act=mRetract]').count()===2);
await p.screenshot({path:'/tmp/edit_fil.png'});

ok('avant lecture : pas de « Lu »',!/Lu/.test(await p.evaluate(()=>[...document.querySelectorAll('.bb.me .mt')].map(m=>m.innerText).join('|'))));

/* Modification */
await p.click('[data-act=mEdit]');await p.waitForTimeout(300);
ok('formulaire prérempli',await p.inputValue('#emB')==='Texte initial');
await p.fill('#emB','Texte corrige');await p.fill('#emS','Reunion deplacee');await p.click('#mbox form button:not([type])');await p.waitForTimeout(500);
let t=await p.innerText('.page');
ok('auteur : texte corrigé et mention « modifié »',t.includes('Texte corrige')&&t.includes('modifié')&&!t.includes('Texte initial'));
ok('confirmation affichée',t.includes('Message modifié'));
await p.screenshot({path:'/tmp/edit_apres.png'});

/* Vérification de l'état stocké : même texte chez Awa, pas de nouvelle alerte */
const st=await p.evaluate(()=>{const aw=db.users.find(u=>u.email==='awa@exemple.fr');const m=db.inbox.filter(i=>i.user_id===aw.id&&i.kind==='message'&&i.data.thread===db.inbox.find(x=>x.kind==='sent'&&x.data.sujet==='Reunion deplacee').data.thread);return {n:m.length,corps:m[0]&&m[0].data.corps,sujet:m[0]&&m[0].data.sujet,lu:m[0]&&m[0].lu,nn:m[0]&&m[0].n}});
ok('Awa : message corrigé chez elle',st.n===1&&st.corps==='Texte corrige'&&st.sujet==='Reunion deplacee');
ok('Awa : toujours un seul exemplaire non lu, sans compteur gonflé',st.lu===false&&st.nn===1);

/* Awa : voit la version corrigée, sans boutons */
await login('awa@exemple.fr');
await p.evaluate(()=>{ui.mthread=null;go('app-messages')});await p.waitForTimeout(400);
await p.click('.cv:has-text("Marianne")');await p.waitForTimeout(400);
t=await p.innerText('.page');
ok('Awa : voit « Texte corrige » avec mention modifié',t.includes('Texte corrige')&&t.includes('modifié'));
ok('Awa : aucun bouton Modifier ni Retirer sur le message reçu',await p.locator('[data-act=mEdit],[data-act=mRetract]').count()===0);

/* « Lu » : la destinataire ouvre le message, l'auteur le voit */
await login('admin@ecole.fr');await p.evaluate(()=>{ui.mthread=null;go('adm-messages')});await p.waitForTimeout(300);
await p.click('.cv:has-text("Awa")');await p.waitForTimeout(400);
const lu1=await p.evaluate(()=>[...document.querySelectorAll('.bb.me .mt')].map(m=>m.innerText).join('|'));
ok('après lecture par la destinataire : « Lu » affiché sous les messages',(lu1.match(/Lu/g)||[]).length===2);
/* Délai de 10 minutes dépassé : plus de bouton Modifier, Retirer reste possible */
await login('admin@ecole.fr');
await p.evaluate(()=>{const s=db.inbox.find(x=>x.kind==='sent'&&x.data.sujet==='Reunion deplacee');const old=new Date(Date.now()-11*60000).toISOString();db.inbox.filter(x=>x.data.de===s.data.de).forEach(x=>x.created_at=old);save()});
await p.evaluate(()=>go('adm-messages'));await p.waitForTimeout(300);
await p.click('.cv:has-text("Awa")');await p.waitForTimeout(400);
ok('après 11 min : plus de bouton Modifier',await p.locator('[data-act=mEdit]').count()===0);
ok('après 11 min : Retirer pour tous toujours possible',await p.locator('[data-act=mRetract]').count()===2);
const late=await p.evaluate(async()=>{try{await editMsg(db.inbox.find(x=>x.kind==='sent'&&x.data.sujet==='Reunion deplacee').id,'x','trop tard');return 'accepté'}catch(e){return e.msg}});
ok('après 11 min : la modification est refusée',/10 minutes/.test(late));

/* Retrait */
await p.click('[data-act=mRetract]');await p.waitForTimeout(300);await p.click('#mbox .btn:not(.sec)');await p.waitForTimeout(500);
ok('retrait : message disparu chez l\'auteur',!(await p.innerText('.page')).includes('Reunion deplacee')&&(await p.innerText('.page')).includes('Message retiré'));
const gone=await p.evaluate(()=>db.inbox.filter(x=>x.data&&x.data.sujet==='Reunion deplacee').length);
ok('retrait : plus aucun exemplaire (auteur et destinataire)',gone===0);

/* Plus de 24 h : retrait refusé */
await p.evaluate(async()=>{await sendMsg([{t:'user',id:db.users.find(u=>u.email==='awa@exemple.fr').id}],'Ancien','Vieux message')});
const r24=await p.evaluate(async()=>{const s=db.inbox.find(x=>x.kind==='sent'&&x.data.sujet==='Ancien');const old=new Date(Date.now()-25*3600000).toISOString();db.inbox.filter(x=>x.data.thread===s.data.thread&&x.data.de===s.data.de).forEach(x=>x.created_at=old);try{await retractMsg(s.id);return 'accepté'}catch(e){return e.msg}});
ok('après 25 h : retrait refusé',/24 heures/.test(r24));

ok('aucune erreur JavaScript '+JSON.stringify(errs),errs.length===0);
console.log('FAIL='+FAIL);await b.close();process.exit(FAIL?1:0)})().catch(e=>{console.error(e);process.exit(2)});
