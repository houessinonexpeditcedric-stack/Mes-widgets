// Test : « Préparer pour l'école » (confirmation, sauvegarde avant suppression, ce qui est conservé)
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const errs=[];
const open=async email=>{const p=await (await b.newContext({acceptDownloads:true,viewport:{width:1300,height:900}})).newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="'+email+'"]');await p.waitForTimeout(900);return p};
let p=await open('admin@ecole.fr');
await p.evaluate(()=>go('adm-parametres'));await p.waitForTimeout(700);
ok('carte « Préparer pour l\'école » (Direction principale)',await p.locator('[data-act=launchOpen]').count()===1);
const before=await p.evaluate(()=>({st:db.users.filter(u=>u.role==='apprenant').length,ev:db.evals.length,mods:db.modules.length,adm:db.users.filter(u=>u.role==='admin').length,staff:db.users.filter(u=>u.role!=='apprenant'&&u.role!=='admin').length,nom:S().nom}));
await p.click('[data-act=launchOpen]');await p.waitForTimeout(400);
ok('fenêtre d\'avertissement',await p.locator('#mbox :text("définitive")').count()>=1);
await p.fill('#mbox [name=confirm]','oui');await p.click('#mbox button[type=submit]');await p.waitForTimeout(400);
ok('sans PREPARER : refusé',await p.locator('#lErr:visible').count()===1&&await p.evaluate(()=>db.evals.length)===before.ev);
await p.fill('#mbox [name=confirm]','preparer');
const [d]=await Promise.all([p.waitForEvent('download'),p.click('#mbox button[type=submit]')]);ok('sauvegarde téléchargée d\'abord',/sauvegarde.*\.json$/.test(d.suggestedFilename()));
await p.waitForTimeout(1200);
const after=await p.evaluate(()=>({st:db.users.filter(u=>u.role==='apprenant').length,ev:db.evals.length,mods:db.modules.length,adm:db.users.filter(u=>u.role==='admin').length,staff:db.users.filter(u=>u.role!=='apprenant'&&u.role!=='admin').length,emis:db.docsEmis.length,nom:S().nom,mod:document.querySelector('#modal.open')?1:0}));
ok('étudiants supprimés ('+before.st+' → '+after.st+')',after.st===0);
ok('notes et documents émis supprimés',after.ev===0&&after.emis===0);
ok('modules conservés',after.mods===before.mods);
ok('Direction conservée',after.adm===before.adm);
ok('personnel de test conservé (option non cochée)',after.staff===before.staff);
ok('réglages de l\'école conservés',after.nom===before.nom);
ok('fenêtre fermée',after.mod===0);
// autres rôles : pas de carte
for(const em of ['rh@ecole.fr','formateur@ecole.fr']){const q=await open(em);ok(em+' : pas de bouton',await q.locator('[data-act=launchOpen]').count()===0);await q.evaluate(()=>A.launchOpen());ok(em+' : action refusée',await q.locator('#mbox :text("définitive")').count()===0)}
ok('aucune erreur de script',!errs.length);console.log('FAIL='+F);await b.close();process.exit(F?1:0)})();
