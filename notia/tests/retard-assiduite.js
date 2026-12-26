const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1100,height:900}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const enterCode=async()=>{if(await p.locator('#pcin').count()){const id=await p.getAttribute('[data-act=pcGo]','data-id');const c=await p.evaluate(i=>presCodeNow(db.appels.find(a=>a.id===i)),id);await p.fill('#pcin',c);await p.click('[data-act=pcGo]');await p.waitForTimeout(300)}};
const login=async em=>{await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(U+'#connexion');await p.waitForTimeout(400);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(600)};
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(800);
await login('admin@ecole.fr');
/* séance commencée il y a 40 minutes, aujourd'hui */
const ids=await p.evaluate(async()=>{const aw=db.users.find(u=>u.email==='awa@exemple.fr'),lu=db.users.find(u=>u.email==='lucas@exemple.fr');
 const m=db.modules.find(m=>applies(m,aw)&&applies(m,lu))||db.modules.find(m=>applies(m,aw));
 const n=new Date(Date.now()-40*60000),hh=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');
 const sea={id:uid(),moduleId:m.id,date:isoD(new Date()),debut:hh,fin:'23:59',salle:'S9',note:''};db.seances.push(sea);await presLaunch(sea,60);return{sid:sea.id,aw:aw.id,lu:lu.id,m:m.id}});
await login('awa@exemple.fr');await p.evaluate(()=>{ui.prd=isoD(new Date())});await p.evaluate(()=>go('app-presence'));await p.waitForTimeout(600);
await p.click('.pcard.open [data-act=presSign] >> nth=0').catch(async()=>{await p.click('[data-act=presSign] >> nth=0')});await p.waitForTimeout(300);await enterCode();
await p.waitForSelector('#sigcv');const bb=await p.locator('#sigcv').boundingBox();await p.mouse.move(bb.x+30,bb.y+90);await p.mouse.down();for(let i=0;i<15;i++)await p.mouse.move(bb.x+30+i*12,bb.y+90+Math.sin(i)*30);await p.mouse.up();await p.click('#sigok');await p.waitForTimeout(500);
const r=await p.evaluate(()=>{const e=db.emarg.find(x=>x.nom==='Awa Diallo');return e?e.retard:null});console.log('retard Awa',r);
ok('retard détecté automatiquement (≥ 38 min)',r>=38);
ok('tag « En retard » affiché pour l\'étudiant',await p.locator('.pcard :text("En retard")').count()>=1);
/* clôture puis correction par l'enseignant */
await login('admin@ecole.fr');
await p.evaluate(async(i)=>{const a=appelOf(byId(db.seances,i.sid));await presClose(a)},ids);
await p.evaluate(()=>{ui.prd=isoD(new Date())});await p.evaluate(()=>go('adm-presence'));await p.waitForTimeout(600);
await p.evaluate(()=>{document.querySelectorAll('details').forEach(d=>d.open=true)});
const nb=await p.locator('[data-act=presMark][data-r="0"]').count();console.log('boutons marquer présent',nb);
ok('boutons de correction pour la Direction',nb>=1);
await p.click('[data-act=presMark][data-r="0"] >> nth=0');await p.waitForTimeout(400);
ok('présence ajoutée (manuel)',await p.evaluate(()=>db.emarg.some(e=>e.manuel===true&&e.retard===0)));
await p.evaluate(()=>{document.querySelectorAll('details').forEach(d=>d.open=true)});
if(await p.locator('[data-act=presMark][data-r="1"]').count()){await p.click('[data-act=presMark][data-r="1"] >> nth=0');await p.waitForTimeout(300);await p.fill('#rtm','25');await p.click('[data-act=presMarkGo]');await p.waitForTimeout(400);
 ok('retard manuel enregistré (25 min)',await p.evaluate(()=>db.emarg.some(e=>e.manuel===true&&e.retard===25)))}
ok('correction tracée dans l\'historique',await p.evaluate(()=>db.log.some(l=>l.act==='Présence corrigée')));
/* assiduité */
const as=await p.evaluate(ids=>{const a=assidOf(ids.aw);return{a,txt:assidTxt(a),html:relHtml(relData(ids.aw)).includes('Assiduité')}},ids);console.log(JSON.stringify(as));
ok('ligne d\'assiduité calculée',as.a&&as.a.seances>=1&&as.a.retards>=1);
ok('ligne d\'assiduité dans le relevé',as.html);
await login('awa@exemple.fr');await p.evaluate(()=>go('app-presence'));await p.waitForTimeout(500);
ok('carte « Mon assiduité » pour l\'étudiant',await p.locator('h2:text("Mon assiduité")').count()===1);
ok('aucune erreur',!errs.length);console.log(errs);await b.close()})();
