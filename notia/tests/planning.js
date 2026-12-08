// Test navigateur de l'emploi du temps (demo.html). Usage : NODE_PATH=$(npm root -g) node tests/planning.js
const {chromium}=require('playwright');
const path=require('path');
const URL='file://'+path.resolve(__dirname,'../demo.html');
const OUT=process.env.OUT||'/tmp/';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:1000},acceptDownloads:true});const errs=[];
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
const login=async em=>{await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(URL+'#connexion');await p.waitForTimeout(500);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(600)};
const ok=(n,c)=>console.log((c?'OK  ':'FAIL')+' '+n);
await p.goto(URL);await p.waitForTimeout(600);
/* étudiant */
await login('awa@exemple.fr');
ok('menu étudiant', (await p.innerText('nav')).includes('Emploi du temps'));
await p.evaluate(()=>location.hash='#app-planning');await p.waitForTimeout(400);
const txt=await p.innerText('.page');ok('page étudiant affiche des séances',/\d\d:\d\d – \d\d:\d\d/.test(txt));
ok('étudiant sans bouton Ajouter',!txt.includes('Ajouter des séances')&&!txt.includes('Modifier'));
ok('étudiant ne voit que son groupe (pas Fonctions Excel)',!txt.includes('Fonctions Excel avancées')&&!txt.includes('Paie et gestion RH'));
await p.screenshot({path:OUT+'plan_etudiant.png',fullPage:true});
const [d1]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=planPdf][data-v=week]')]);ok('PDF semaine '+d1.suggestedFilename(),/\.pdf$/.test(d1.suggestedFilename()));
await d1.saveAs(OUT+'plan_semaine.pdf');
const [d2]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=planPdf][data-v=month]')]);await d2.saveAs(OUT+'plan_mois.pdf');ok('PDF mois',true);
const [d3]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=planIcs]')]);await d3.saveAs(OUT+'plan.ics');ok('ICS '+d3.suggestedFilename(),/\.ics$/.test(d3.suggestedFilename()));
await p.click('[data-act=planNav][data-v="7"]');await p.waitForTimeout(300);ok('navigation semaine suivante',(await p.innerText('.page')).includes('Semaine du'));
/* direction : création */
await login('admin@ecole.fr');
await p.evaluate(()=>location.hash='#adm-planning');await p.waitForTimeout(400);
ok('direction voit Ajouter',(await p.innerText('.page')).includes('Ajouter des séances'));
const n0=await p.evaluate(()=>db.seances.length);
await p.click('[data-act=seanceModal]');await p.waitForTimeout(300);
const mid=await p.evaluate(()=>db.modules[0].id);
await p.selectOption('[name=moduleId]',mid);
const dt=await p.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+400);return d.toISOString().slice(0,10)});
await p.fill('[name=date]',dt);await p.fill('[name=debut]','10:00');await p.fill('[name=fin]','09:00');
await p.click('#mbox button.btn:not(.sec):not(.ko)');await p.waitForTimeout(200);
ok('fin avant début refusée',(await p.innerText('#sErr')).includes('après'));
await p.fill('[name=fin]','12:00');
const end=await p.evaluate(dt=>{const d=new Date(dt+'T12:00:00');d.setDate(d.getDate()+21);return d.toISOString().slice(0,10)},dt);
await p.fill('[name=jusqu]',end);
const skip=await p.evaluate(dt=>{const d=new Date(dt+'T12:00:00');d.setDate(d.getDate()+7);const z=n=>String(n).padStart(2,'0');return z(d.getDate())+'/'+z(d.getMonth()+1)+'/'+d.getFullYear()},dt);
await p.fill('[name=skip]',skip);
await p.click('#mbox button.btn:not(.sec):not(.ko)');await p.waitForTimeout(400);
const n1=await p.evaluate(()=>db.seances.length);ok('série créée : 4 dates - 1 ignorée = 3 ('+(n1-n0)+')',n1-n0===3);
/* conflit : même module même heure */
await p.click('[data-act=seanceModal]');await p.waitForTimeout(300);
await p.selectOption('[name=moduleId]',mid);await p.fill('[name=date]',dt);await p.fill('[name=debut]','11:00');await p.fill('[name=fin]','13:00');
await p.click('#mbox button.btn:not(.sec):not(.ko)');await p.waitForTimeout(300);
const cm=await p.innerText('#mbox');ok('conflit détecté et demande de confirmation',cm.includes('Conflits détectés'));
await p.click('#qn');await p.waitForTimeout(200);
ok('conflit refusé : rien créé',(await p.evaluate(()=>db.seances.length))===n1);
/* annulation */
const sid=await p.evaluate(dt=>db.seances.find(s=>s.date===dt).id,dt);
await p.evaluate(()=>{}) ;
await p.evaluate(dt=>{ui.plw=mondayOf(dt);render()},dt);await p.waitForTimeout(300);
await p.click(`[data-act=seanceModal][data-id="${sid}"]`);await p.waitForTimeout(300);
await p.check('[name=annule]');await p.fill('[name=motif]','Formateur malade');
await p.click('#mbox button.btn:not(.sec):not(.ko)');await p.waitForTimeout(400);
ok('annulation visible',(await p.innerText('.page')).includes('Formateur malade'));
await p.screenshot({path:OUT+'plan_direction.png',fullPage:true});
/* supprimer la série */
await p.click(`[data-act=seanceModal][data-id="${sid}"]`);await p.waitForTimeout(300);
await p.click('[data-act=seanceDel][data-v=serie]');await p.waitForTimeout(300);await p.click('#qy');await p.waitForTimeout(300);
ok('série supprimée',(await p.evaluate(()=>db.seances.length))===n0);
/* droit planning pour autre */
await login('autre@ecole.fr');
ok('autre sans droit : pas de menu planning',!(await p.innerText('nav')).includes('Emploi du temps'));
await p.evaluate(()=>location.hash='#aut-planning');await p.waitForTimeout(300);ok('route refusée',!(await p.innerText('body')).includes('Semaine du'));
await login('admin@ecole.fr');await p.evaluate(()=>location.hash='#adm-utilisateurs');await p.waitForTimeout(400);
const aid=await p.evaluate(()=>db.users.find(u=>u.email==='autre@ecole.fr').id);
await p.click(`input[data-change=peutPlan][data-id="${aid}"]`);await p.waitForTimeout(400);
ok('droit planning accordé',await p.evaluate(id=>db.users.find(u=>u.id===id).peutPlan===true,aid));
await login('autre@ecole.fr');
ok('autre avec droit : menu planning',(await p.innerText('nav')).includes('Emploi du temps'));
await p.evaluate(()=>location.hash='#aut-planning');await p.waitForTimeout(400);
ok('autre avec droit : bouton Ajouter',(await p.innerText('.page')).includes('Ajouter des séances'));
/* enseignant */
await login('formateur@ecole.fr');
await p.evaluate(()=>location.hash='#for-planning');await p.waitForTimeout(400);
const ft=await p.innerText('.page');ok('enseignant voit ses séances en lecture seule',/\d\d:\d\d – \d\d:\d\d/.test(ft)&&!ft.includes('Modifier'));
await p.setViewportSize({width:390,height:800});await p.waitForTimeout(300);await p.screenshot({path:OUT+'plan_mobile.png',fullPage:false});
await b.close();console.log('erreurs JS:',errs);})();
