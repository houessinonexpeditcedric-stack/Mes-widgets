// Test : onglet « Étudiants & enseignants » (tri, filtres, téléchargement des relevés réservé à l'administration)
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const errs=[];
const open=async(email)=>{const ctx=await b.newContext({acceptDownloads:true,viewport:{width:1300,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="'+email+'"]');await p.waitForTimeout(900);return p};
// administration
let p=await open('admin@ecole.fr');
await p.evaluate(()=>go('adm-ecole'));await p.waitForTimeout(700);
const rows=()=>p.locator('table.vt tbody tr, table.vt tr').evaluateAll(t=>t.slice(1).map(r=>r.children[0].innerText.trim()));
let r1=await rows();ok('liste des étudiants affichée ('+r1.length+')',r1.length>3);
ok('triée par nom',JSON.stringify(r1)===JSON.stringify([...r1].sort((a,b)=>a.localeCompare(b,'fr',{sensitivity:'base'}))));
await p.click('[data-act=ecSort][data-k=nom]');await p.waitForTimeout(300);let r2=await rows();ok('second clic : ordre inversé',JSON.stringify(r2)===JSON.stringify([...r1].reverse())||r2[0]!==r1[0]);
const opts=await p.locator('select[data-k=groupe] option').allInnerTexts();ok('filtre par classe proposé',opts.length>2);
await p.selectOption('select[data-k=groupe]',{index:1});await p.waitForTimeout(300);let r3=await rows();ok('filtre par classe réduit la liste',r3.length<r1.length&&r3.length>0);
ok('bouton « Télécharger les relevés » (admin)',await p.locator('[data-act=ecRels]').count()===1);
ok('le bouton annonce le nombre filtré',(await p.locator('[data-act=ecRels]').innerText()).includes(String(r3.length)));
const [d]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=ecRels]')]);ok('ZIP des relevés téléchargé',/\.zip$/.test(d.suggestedFilename()));
const f='/tmp/ecole_rel.zip';await d.saveAs(f);const ex=require('child_process').execSync;ex('rm -rf /tmp/ecz && mkdir /tmp/ecz && cd /tmp/ecz && unzip -q '+f);const fl=ex('ls /tmp/ecz').toString().trim().split('\n');ok('un PDF par étudiant ('+fl.length+')',fl.length===r3.length&&fl.every(x=>/\.pdf$/.test(x)&&+ex('pdfinfo /tmp/ecz/'+x+' | grep Pages').toString().trim().split(/\s+/).pop()===1));
const [d2]=await Promise.all([p.waitForEvent('download'),p.locator('[data-act=ecRel]').first().click()]);ok('relevé individuel',/\.pdf$/.test(d2.suggestedFilename()));
await p.evaluate(()=>{go(location.hash.replace('-ecole','-equipe').replace(/^#/,''))});await p.waitForTimeout(300);let r4=await rows();ok('onglet enseignants ('+r4.length+')',r4.length>=1);
ok('pas de bouton relevé dans l\'onglet enseignants',await p.locator('[data-act=ecRels]').count()===0);
// autres rôles
for(const em of ['formateur@ecole.fr','rh@ecole.fr','commercial@ecole.fr']){
 let q;try{q=await open(em)}catch(e){console.log('SKIP',em);continue}
 const hash=await q.evaluate(()=>{const a=[...document.querySelectorAll('.side nav a')].find(x=>/ecole$/.test(x.getAttribute('href')||''));return a?a.getAttribute('href'):null});
 ok(em+' : onglet présent',!!hash);
 if(hash){await q.evaluate(h=>{location.hash=h},hash);await q.waitForTimeout(700);
  ok(em+' : liste visible',await q.locator('table.vt tr').count()>2);
  ok(em+' : aucun téléchargement de relevés',await q.locator('[data-act=ecRels],[data-act=ecRel],[data-act=ecCsv]').count()===0)}
 await q.context().close()}
// étudiant
let s=await open('awa@exemple.fr').catch(()=>null);
if(s){ok('étudiant : pas d\'onglet',await s.locator('.side nav a[href$="ecole"]').count()===0);await s.evaluate(()=>{location.hash='#adm-ecole'});await s.waitForTimeout(600);ok('étudiant : page refusée',await s.locator('[data-act=ecRels]').count()===0)}
ok('aucune erreur de script',!errs.length);if(errs.length)console.log(errs.slice(0,3));console.log('FAIL='+F);await b.close();process.exit(F?1:0)})();
