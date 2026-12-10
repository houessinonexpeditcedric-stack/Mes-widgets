// Test navigateur : décision du jury facultative à la clôture + appréciation générale écrite par les enseignants (demo.html).
const {chromium}=require('playwright');const path=require('path');const {execSync}=require('child_process');
const URL='file://'+path.resolve(__dirname,'../demo.html');
let fail=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)fail++};
(async()=>{
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1100,height:900},acceptDownloads:true});const errs=[];p.on('pageerror',e=>errs.push(e.message+' @ '+String(e.stack).split('\n').slice(0,3).join(' | ')));
const login=async role=>{await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(URL+'#connexion');await p.waitForTimeout(400);
  const em=await p.evaluate(r=>db.users.find(x=>x.role===r).email,role);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(600)};
await p.goto(URL);await p.waitForTimeout(500);
/* Enseignant : appréciation générale */
await login('formateur');
const info=await p.evaluate(()=>{const f=me();const m=db.modules.find(m=>m.formateurId===f.id);const a=apprenants().find(a=>applies(m,a)&&moduleAvgs(a.id).some(x=>x.avg!=null));return {mid:m.id,aid:a.id,nom:a.nom}});
await p.evaluate(m=>{ui.fmod=m;go('ens-notes')},info.mid);await p.waitForTimeout(500);
ok('enseignant : carte « Appréciation générale des étudiants » visible',(await p.innerText('.page')).includes('Appréciation générale des étudiants'));
const inp=p.locator(`input[data-change=apprG][data-id="${info.aid}"]`);
await inp.fill('Étudiant sérieux et très investi');await inp.dispatchEvent('change');await p.waitForTimeout(300);
ok('enseignant : appréciation enregistrée',await p.evaluate(a=>db.apps.some(x=>x.apprenantId===a&&x.moduleId==='_general'&&/sérieux/.test(x.text)),info.aid));
/* Direction : voit l'appréciation sur le relevé (HTML + PDF) */
await login('admin');
await p.evaluate(a=>{const u=byId(db.users,a);u.valide=true;save()},info.aid);
await p.evaluate(id=>A.viewRel({dataset:{id}}),info.aid);await p.waitForTimeout(400);
ok('relevé : appréciation des enseignants affichée',(await p.innerText('#mbox')).includes('Appréciation des enseignants')&&(await p.innerText('#mbox')).includes('très investi'));
const [d]=await Promise.all([p.waitForEvent('download'),p.click('#mbox [data-act=pdf]')]);await d.saveAs('/tmp/rel_app.pdf');
const t=execSync('pdftotext -layout /tmp/rel_app.pdf -',{encoding:'utf8'});
ok('relevé PDF : appréciation des enseignants imprimée',t.includes('Appréciation des enseignants')&&t.includes('très investi'));
await p.evaluate(()=>closeModal());
/* Clôture sans aucune décision du jury */
const av=await p.evaluate(()=>{const l=apprenants();l.forEach(u=>{delete u.decision});save();return l.length});
await p.evaluate(()=>go('adm-annees'));await p.waitForTimeout(400);
ok('jury : mention « facultatif »',(await p.innerText('.page')).includes('(facultatif)'));
await p.evaluate(()=>A.closeYearAsk());await p.waitForTimeout(300);
const dis=await p.evaluate(()=>document.querySelector('#mbox form button.ko').disabled);
ok('clôture possible sans décision du jury',dis===false&&(await p.innerText('#mbox')).includes('sans décision'));
const before=await p.evaluate(a=>byId(db.users,a).annee,info.aid);
await p.click('#mbox form button.ko');await p.waitForTimeout(600);
ok('année clôturée sans décision',await p.evaluate(()=>db.archives.length>0&&db.archives[db.archives.length-1].rows.length>0));
ok('sans décision : l\'étudiant reste dans son année d\'études',await p.evaluate(a=>byId(db.users,a).annee,info.aid)===before);
const snap=await p.evaluate(a=>{const ar=db.archives[db.archives.length-1];const i=ar.rows.findIndex(r=>r.userId===a);return {ay:ar.ay,i,profAvis:ar.rows[i].profAvis}},info.aid);
ok('archive : appréciation des enseignants conservée',/sérieux/.test(snap.profAvis||''));
await p.evaluate(s=>A.viewSnap({dataset:{ay:s.ay,i:String(s.i)}}),snap);await p.waitForTimeout(400);
const tx=await p.innerText('#mbox');
ok('relevé final : pas de case « Décision du jury » vide',!tx.includes('Décision du jury')&&tx.includes('Mention')&&tx.includes('Appréciation des enseignants'));
ok('aucune erreur JavaScript '+JSON.stringify(errs),errs.length===0);
await b.close();console.log('FAIL='+fail)})();
