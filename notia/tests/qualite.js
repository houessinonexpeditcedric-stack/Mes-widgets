// Test : avis, réclamations et indicateurs publics (Qualité) — demo.html
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const errs=[];
const ctx=await b.newContext({viewport:{width:1300,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
const login=async em=>{await p.goto(U);await p.evaluate(()=>{const k=Object.keys(localStorage).filter(x=>x.includes('session')||x.includes('tokens'));k.forEach(x=>localStorage.removeItem(x))});await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="'+em+'"]');await p.waitForTimeout(900)};
const txt=()=>p.locator('#app').innerText();
await p.goto(U);await p.evaluate(()=>localStorage.clear());
// étudiant
await login('awa@exemple.fr');await p.evaluate(()=>go('app-vie'));await p.waitForTimeout(300);
ok('onglet « Mon avis · Réclamation »',(await p.locator('[data-act=vieTab][data-t=avis]').count())===1);
await p.click('[data-act=vieTab][data-t=avis]');await p.waitForTimeout(300);
const fill=async(v,reco)=>{const n=await p.locator('form[data-form=retourAvis] select[name^=c]').count();for(let i=0;i<n;i++)await p.selectOption('#qc'+i,String(v));await p.selectOption('#qreco',reco)};
ok('école : 6 critères',(await p.locator('form[data-form=retourAvis] select[name^=c]').count())===6);
await p.click('form[data-form=retourAvis] button');await p.waitForTimeout(300);ok('critères obligatoires',(await p.evaluate(()=>db.retours.length))===0);
await fill(4,'1');await p.fill('#ra_t','Cours clairs');await p.click('form[data-form=retourAvis] button');await p.waitForTimeout(400);
ok('avis enregistré',(await txt()).includes('Cours clairs'));
await fill(2,'0');await p.click('form[data-form=retourAvis] button');await p.waitForTimeout(400);
ok('un seul avis par sujet (modifié, pas dupliqué)',await p.evaluate(()=>db.retours.filter(r=>r.type==='avis').length===1&&db.retours[0].note===2));
await p.selectOption('#ra_m',{index:1});await p.waitForTimeout(300);ok('matière : critères propres à la matière',/Clarté des explications/.test(await txt()));await fill(5,'1');await p.click('form[data-form=retourAvis] button');await p.waitForTimeout(400);
await p.fill('#rr_t','La salle 3 est trop chaude.');await p.click('form[data-form=retourRec] button');await p.waitForTimeout(400);
ok('réclamation envoyée, état « Reçue »',/Reçue/.test(await txt())&&(await txt()).includes('salle 3'));
// direction
await login('admin@ecole.fr');
ok('menu « Qualité » avec badge',await p.locator('.side nav a:has-text("Qualité")').count()===1);
await p.evaluate(()=>go('adm-qualite'));await p.waitForSelector('[data-act=retourOpen]',{timeout:8000});let t=await txt();
ok('réclamation visible',t.includes('salle 3')&&/1 à traiter/.test(t));ok('statistiques des avis',/2 avis/.test(t)&&/de satisfaits/.test(t));
ok('détail par critère (matières)',/Clarté des explications/.test(t)&&/100 %/.test(t)&&/recommandent/.test(t));
await p.selectOption('select[data-change=qSujet]','');await p.waitForTimeout(300);t=await txt();ok('détail par critère (école)',/Accueil et information/.test(t)&&/0 %/.test(t));
ok('avis anonymes',!/Awa/.test(t.split('Avis des étudiants')[1]||''));
ok('tableau des 7 critères',(t.match(/Oui|Partielle/g)||[]).length>=7);
await p.click('[data-act=retourOpen]');await p.waitForTimeout(300);await p.fill('#rp_t','Un ventilateur sera installé.');await p.click('form[data-form=retourReply] button');await p.waitForTimeout(500);
ok('réclamation traitée',/Traitée/.test(await txt()));
await p.fill('input[name=reussite]','92');await p.fill('input[name=insertion]','78');await p.fill('input[name=effectif]','120');await p.fill('input[name=handicap]','Mme Test, handicap@ecole.fr');await p.click('form[data-form=indicSave] button');await p.waitForTimeout(400);
ok('indicateurs enregistrés',await p.evaluate(()=>S().indic&&S().indic.reussite==='92'&&S().indic.sat&&S().indic.sat.n===2));
// étudiant voit la réponse
await login('awa@exemple.fr');await p.evaluate(()=>{ui.vie='avis';go('app-vie')});await p.waitForTimeout(400);
ok('étudiant : réponse de la Direction',/ventilateur/.test(await txt())&&/Traitée/.test(await txt()));
// page publique
await p.evaluate(()=>{const u=me();window.__x=1});await p.evaluate(()=>go('indicateurs'));await p.waitForTimeout(400);t=await txt();
ok('page publique : chiffres',/92 %/.test(t)&&/78 %/.test(t)&&/120/.test(t)&&/satisfaction/.test(t)&&/handicap@ecole.fr/.test(t));
// autres rôles : pas de page Qualité
for(const em of ['rh@ecole.fr','formateur@ecole.fr']){await login(em);ok(em+' : pas de menu Qualité',await p.locator('.side nav a:has-text("Qualité")').count()===0)}
console.log('errs',errs);ok('aucune erreur JS',!errs.length);console.log('FAIL='+F);await b.close()})();
