// Test : relevé par matière (étudiant, formateur de la matière, Direction en lot) et ses droits
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const errs=[];
const open=async email=>{const p=await (await b.newContext({acceptDownloads:true,viewport:{width:1300,height:900}})).newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="'+email+'"]');await p.waitForTimeout(900);return p};
const dl=async(p,fn)=>{try{const [d]=await Promise.all([p.waitForEvent('download',{timeout:4000}),fn()]);return d}catch(e){return null}};
// formateur
let p=await open('formateur@ecole.fr');
await p.evaluate(()=>go('for-moyennes'));await p.waitForTimeout(700);
ok('formateur : boutons « Relevé PDF » par étudiant',await p.locator('[data-act=relMat]').count()>0);
let d=await dl(p,()=>p.locator('[data-act=relMat]').first().click());ok('formateur : relevé de sa matière téléchargé',!!d&&/\.(zip|pdf)$/.test(d.suggestedFilename()));
const other=await p.evaluate(()=>{const u=me();const m=db.modules.find(x=>x.formateurId!==u.id);const a=apprenants().find(x=>evs().some(e=>e.apprenantId===x.id&&e.moduleId===m.id));return m&&a?{mid:m.id,aid:a.id}:null});
if(other){d=await dl(p,()=>p.evaluate(o=>A.relMat({dataset:{aid:o.aid,mid:o.mid}}),other));ok('formateur : refusé pour la matière d\'un collègue',!d)}
// Direction
p=await open('admin@ecole.fr');
await p.evaluate(()=>go('adm-ecole'));await p.waitForTimeout(800);
ok('Direction : sélecteur de matière',await p.locator('#ecm').count()===1);
const mid=await p.evaluate(()=>{const m=db.modules.find(m=>apprenants().some(a=>evs().some(e=>e.apprenantId===a.id&&e.moduleId===m.id)));return m.id});
await p.selectOption('#ecm',mid);
d=await dl(p,()=>p.click('[data-act=ecMats]'));ok('Direction : PDF des relevés d\'une matière',!!d&&/\.(zip|pdf)$/.test(d.suggestedFilename()));
if(d){await d.saveAs('/tmp/rm_lot.zip');const ex=require('child_process').execSync;ex('rm -rf /tmp/rmz && mkdir /tmp/rmz && cd /tmp/rmz && unzip -q /tmp/rm_lot.zip');const fl=ex('ls /tmp/rmz').toString().trim().split('\n');ok('un PDF par étudiant ('+fl.length+')',fl.length>=2&&fl.every(x=>/\.pdf$/.test(x)&&+ex('pdfinfo /tmp/rmz/'+x+' | grep Pages').toString().trim().split(/\s+/).pop()===1))}
// autres : pas de bouton
p=await open('rh@ecole.fr');await p.evaluate(()=>{const a=[...document.querySelectorAll('.side nav a')].find(x=>/ecole$/.test(x.getAttribute('href')||''));location.hash=a.getAttribute('href')});await p.waitForTimeout(700);
ok('RH : pas de relevés en lot',await p.locator('[data-act=ecMats]').count()===0);
ok('aucune erreur de script',!errs.length);console.log('FAIL='+F);await b.close();process.exit(F?1:0)})();
