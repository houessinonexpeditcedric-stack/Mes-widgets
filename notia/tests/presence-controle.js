// Test : contrôle des signatures (code qui change, QR code, localisation, liste « à vérifier ») sur demo.html.
const {chromium}=require('playwright');const path=require('path');
const URL='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:1200,height:900},permissions:['geolocation'],geolocation:{latitude:48.8566,longitude:2.3522}});
const errs=[];const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
const draw=async()=>{await p.waitForSelector('#sigcv');const bb=await p.locator('#sigcv').boundingBox();await p.mouse.move(bb.x+30,bb.y+90);await p.mouse.down();for(let i=0;i<15;i++)await p.mouse.move(bb.x+30+i*12,bb.y+90+Math.sin(i)*30);await p.mouse.up();await p.click('#sigok');await p.waitForTimeout(500)};
const login=async em=>{await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(URL+'#connexion');await p.waitForTimeout(400);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(600)};
const loginAs=async em=>{await p.evaluate(e=>{localStorage.setItem('notia_demo_session',db.users.find(u=>u.email===e).id)},em);await p.goto('about:blank');await p.goto(URL);await p.waitForTimeout(800)};
const rightCode=()=>p.evaluate(()=>presCodeNow(db.appels.find(a=>appelOpen(a))));
await p.goto(URL);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(700);

/* Mise en place : séance du jour + position de l'école (Toulouse) */
await login('admin@ecole.fr');
const info=await p.evaluate(()=>{const t=db.users.find(x=>x.email==='formateur@ecole.fr'),a=db.users.find(x=>x.email==='awa@exemple.fr');
  const m=db.modules.find(m=>m.formateurId===t.id&&applies(m,a));const other=db.users.filter(x=>x.role==='apprenant'&&x.statut==='actif'&&x.id!==a.id&&applies(m,x));
  db.seances.push({id:'sctl',moduleId:m.id,date:isoD(new Date()),debut:'08:00',fin:'18:00',salle:'Salle 7',note:''});
  Object.assign(S(),{geo_lat:'43.6047',geo_lng:'1.4442',geo_rayon:300});save();return{second:other[0]&&other[0].email,third:other[1]&&other[1].email}});
ok('au moins 3 étudiants concernés',!!(info.second&&info.third));
await p.evaluate(()=>go('adm-parametres'));await p.waitForTimeout(500);
ok('Paramètres : position de l\'école',await p.locator('input[name=geo_lat]').count()===1&&await p.locator('[data-act=geoHere]').count()===1);

/* Enseignante : lance et voit le code + le QR code */
await login('formateur@ecole.fr');
await p.evaluate(()=>go('for-presence'));await p.waitForTimeout(400);
await p.locator('.pcard:has-text("Salle 7") [data-act=presLaunch]').click();await p.waitForTimeout(1600);
const shown=(await p.innerText('.pcode .pcd')).replace(/\s/g,'');
ok('enseignant : code à 4 chiffres affiché',/^\d{4}$/.test(shown));
ok('enseignant : QR code affiché',await p.locator('.pcode .pcq img').count()===1);
ok('le code affiché est le bon',shown===await rightCode());
await p.click('[data-act=presBig]');await p.waitForTimeout(500);
ok('projection en grand',await p.locator('#modal .pcode.big').count()===1);
await p.click('[data-act=close]');
const c1=await rightCode();
await p.evaluate(()=>{const a=db.appels.find(a=>appelOpen(a));const real=Date.now;window.__t=real;Date.now=()=>real()+31000});
const c2=await rightCode();await p.evaluate(()=>{Date.now=window.__t});
ok('le code change après 30 secondes',c1!==c2);

/* Étudiante (à Paris) : mauvais code refusé, bon code accepté */
await login('awa@exemple.fr');
await p.evaluate(()=>go('app-presence'));await p.waitForTimeout(400);
await p.click('[data-act=presSign]');await p.waitForTimeout(300);
ok('étudiant : demande du code',await p.locator('#pcin').count()===1);
const good=await rightCode(),bad=String((+good+1)%10000).padStart(4,'0');
await p.fill('#pcin',bad);await p.click('[data-act=pcGo]');await p.waitForTimeout(400);
let t=await p.innerText('#modal');
ok('mauvais code refusé dès la saisie',/Code incorrect/.test(t)&&await p.locator('#sigcv').count()===0&&await p.locator('#pcin').count()===1);
const chk=await p.evaluate(async()=>{const a=db.appels.find(a=>appelOpen(a));const old=presCodeNow(a),real=Date.now;
  Date.now=()=>real()+(30000-(real()%30000))+15000;let r1='ok';try{await presCodeCheck(a,old)}catch(e){r1=e.msg||''}
  const cur=presCodeNow(a);let r2='ok';try{await presCodeCheck(a,cur)}catch(e){r2=e.msg||''}Date.now=real;return{r1,r2,same:old===cur}});
ok('ancien code périmé : refusé',/Code incorrect/.test(chk.r1)&&!chk.same);
ok('nouveau code : accepté',chk.r2==='ok');
await p.click('[data-act=close]');await p.waitForTimeout(300);
await p.click('[data-act=presSign]');await p.waitForTimeout(300);
await p.fill('#pcin',await rightCode());await p.click('[data-act=pcGo]');await p.waitForTimeout(400);await draw();
t=await p.innerText('.page');
ok('bon code accepté',/Présence signée à/.test(t));
const e1=await p.evaluate(()=>{const e=db.emarg.find(x=>x.user_id===me().id);return{ctl:e.ctl,dist:e.dist,dev:!!e.dev}});
ok('position enregistrée : loin de l\'école',e1.ctl==='loin'&&e1.dist>100000&&e1.dev);

/* Annuler puis re-signer : le code est redemandé */
await p.evaluate(()=>{ui.pcodeIn={}});
await login('awa@exemple.fr');await p.evaluate(()=>go('app-presence'));await p.waitForTimeout(300);
await p.evaluate(()=>{const e=db.emarg.find(x=>x.user_id===me().id);db.emarg=db.emarg.filter(x=>x!==e);window.__e=e;render()});await p.waitForTimeout(400);
await p.click('[data-act=presSign]');await p.waitForTimeout(250);await p.fill('#pcin',await rightCode());await p.click('[data-act=pcGo]');await p.waitForTimeout(450);
await p.click('[data-act=close]');await p.waitForTimeout(250);
await p.click('[data-act=presSign]');await p.waitForTimeout(300);
ok('après « Annuler », le code est redemandé',await p.locator('#pcin').count()===1);
await p.click('[data-act=close]');
await p.evaluate(()=>{db.emarg.push(window.__e);save()});

/* Enseignante : liste à vérifier */
await login('formateur@ecole.fr');
await p.evaluate(()=>go('for-presence'));await p.waitForTimeout(500);
t=await p.innerText('.page');
ok('liste « à vérifier » avec l\'étudiante',/À vérifier \(1\)/.test(t)&&/loin de l'école/.test(t));
await p.click('[data-act=presRev][data-ok="1"]');await p.waitForTimeout(500);
t=await p.innerText('.page');
ok('signature confirmée : la liste est vide',!/À vérifier \(/.test(t));

/* Deuxième étudiant, près de l'école mais avec le même téléphone */
await ctx.setGeolocation({latitude:43.6048,longitude:1.4443});
await loginAs(info.second);
await p.evaluate(()=>go('app-presence'));await p.waitForTimeout(400);
await p.click('[data-act=presSign]');await p.waitForTimeout(300);
await p.fill('#pcin',await rightCode());await p.click('[data-act=pcGo]');await p.waitForTimeout(450);await draw();
const e2=await p.evaluate(()=>db.emarg.find(x=>x.user_id===me().id));
ok('près de l\'école : position correcte',e2&&e2.ctl==='ok');
await login('formateur@ecole.fr');
await p.evaluate(()=>go('for-presence'));await p.waitForTimeout(500);
t=await p.innerText('.page');
ok('même téléphone repéré',/À vérifier \(1\)/.test(t)&&/même téléphone/.test(t));
await p.click('[data-act=presRev][data-ok="0"]');await p.waitForTimeout(300);await p.click('#qy');await p.waitForTimeout(500);
ok('signature retirée',await p.evaluate(e=>!db.emarg.some(x=>x.nom&&db.users.find(u=>u.id===x.user_id&&u.email===e)),info.second));

/* QR code : l'étudiant qui scanne arrive sur sa signature, code déjà saisi */
await loginAs(info.third);
const qr=await p.evaluate(()=>{const a=db.appels.find(a=>appelOpen(a));return a.id+'.'+presCodeNow(a)});
await p.goto('about:blank');await p.goto(URL+'#signer='+qr);await p.waitForTimeout(1500);
ok('QR code : signature ouverte directement',await p.locator('#sigcv').count()===1&&await p.locator('#pcin').count()===0);
await draw();
ok('QR code : présence signée',await p.evaluate(()=>db.emarg.some(x=>x.user_id===me().id)));
ok('aucune erreur JS',errs.length===0);if(errs.length)console.log(errs);
await b.close();console.log(FAIL?'ÉCHECS':'TOUT OK');process.exit(FAIL?1:0)})()
