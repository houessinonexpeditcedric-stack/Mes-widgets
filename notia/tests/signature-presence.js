const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:900}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const login=async em=>{await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(U+'#connexion');await p.waitForTimeout(400);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(600)};
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(800);
/* lancer un appel sur une séance du jour pour Awa */
await login('admin@ecole.fr');
const sid=await p.evaluate(async()=>{const t=isoD(new Date());let s=db.seances.find(x=>x.date===t&&!x.annule&&rosterOf(x).some(r=>r.email==='awa@exemple.fr'));
 if(!s){const m=db.modules.find(m=>applies(m,db.users.find(u=>u.email==='awa@exemple.fr')));s={id:uid(),moduleId:m.id,date:t,debut:'09:00',fin:'12:00',salle:'S1',note:''};db.seances.push(s)}
 await presLaunch(s,30);return s.id});
await login('awa@exemple.fr');
await p.evaluate(()=>{ui.prd=isoD(new Date())});await p.evaluate(()=>go('app-presence'));await p.waitForTimeout(600);
await p.click('[data-act=presSign] >> nth=0');await p.waitForTimeout(400);
ok('cadre de signature ouvert',await p.locator('#sigcv').count()===1);
ok('bouton valider désactivé au départ',await p.locator('#sigok').isDisabled());
const bb=await p.locator('#sigcv').boundingBox();
await p.mouse.move(bb.x+40,bb.y+100);await p.mouse.down();for(let i=0;i<20;i++)await p.mouse.move(bb.x+40+i*10,bb.y+100+Math.sin(i/2)*40);await p.mouse.up();
ok('valider activé après avoir signé',!(await p.locator('#sigok').isDisabled()));
await p.screenshot({path:'/tmp/sig1.png'});
await p.click('#sigok');await p.waitForTimeout(600);
const r=await p.evaluate(()=>{const e=db.emarg.find(x=>x.nom==='Awa Diallo');return e?{has:!!e.sig,len:(e.sig||'').length,png:/^data:image\/png/.test(e.sig||'')}:null});console.log(JSON.stringify(r));
ok('signature enregistrée avec son image',r&&r.has&&r.png&&r.len>500);
ok('image visible',await p.locator('.sigimg').count()>=1);
await p.screenshot({path:'/tmp/sig2.png'});
ok('aucune erreur',!errs.length);console.log(errs);await b.close()})();
