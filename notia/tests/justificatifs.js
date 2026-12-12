const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {execSync}=require('child_process');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:900},acceptDownloads:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const login=async em=>{await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(U+'#connexion');await p.waitForTimeout(400);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(600)};
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(800);
await login('admin@ecole.fr');
/* séance d'hier avec appel clôturé, Awa absente */
const ids=await p.evaluate(async()=>{const aw=db.users.find(u=>u.email==='awa@exemple.fr');const m=db.modules.find(m=>applies(m,aw));
 const d=new Date(Date.now()-86400000);const sea={id:uid(),moduleId:m.id,date:isoD(d),debut:'09:00',fin:'12:00',salle:'S9',note:''};db.seances.push(sea);await presLaunch(sea,60);
 const a=appelOf(sea);await presClose(a);return{aid:a.id,aw:aw.id}});
/* photo volumineuse générée dans le navigateur (≈ 4000x3000 bruitée) */
const big=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=4000;c.height=3000;const x=c.getContext('2d');for(let i=0;i<4000;i+=8)for(let j=0;j<3000;j+=8){x.fillStyle=`rgb(${(i*7+j)%255},${(i+j*3)%255},${(i*j)%255})`;x.fillRect(i,j,8,8)}
 const bl=await new Promise(r=>c.toBlob(r,'image/png'));const f=new File([bl],'photo.png',{type:'image/png'});const r=await justifFile(f);return{orig:bl.size,after:Math.round(r.data.length*.75),type:r.type,name:r.name}});
console.log(JSON.stringify(big));ok('photo réduite ≤ 800 Ko',big.after<=800000&&big.type==='image/jpeg');
await login('awa@exemple.fr');await p.evaluate(()=>{ui.prd=isoD(new Date(Date.now()-86400000))});await p.evaluate(()=>go('app-presence'));await p.waitForTimeout(600);
ok('bouton « Justifier mon absence »',await p.locator('[data-act=justifOpen]').count()>=1);
await p.click('[data-act=justifOpen] >> nth=0');await p.waitForTimeout(300);
/* fichier : petite image */
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==','base64');
await p.setInputFiles('#jf',{name:'certificat.png',mimeType:'image/png',buffer:png});await p.selectOption('#jm','Maladie');await p.fill('#jc','Grippe');
await p.click('#jgo');await p.waitForTimeout(900);
ok('justificatif enregistré en attente',await p.evaluate(()=>db.justifs.length===1&&db.justifs[0].statut==='attente'&&db.justifs[0].file_type==='image/jpeg'));
ok('étudiant voit « en attente »',await p.locator(':text("en attente d\'examen")').count()>=1);
/* admin */
await login('admin@ecole.fr');await p.evaluate(()=>go('adm-justifs'));await p.waitForTimeout(600);
ok('page Justificatifs : 1 à examiner',await p.locator('[data-act=justifDec][data-ok="1"]').count()===1);
await p.click('[data-act=justifView]');await p.waitForTimeout(700);ok('aperçu du justificatif',await p.locator('#modal.open').count()>=1);await p.evaluate(()=>closeModal());
await p.click('[data-act=justifDec][data-ok="1"]');await p.waitForTimeout(300);await p.fill('#jr','OK');await p.click('[data-act=justifDecGo]');await p.waitForTimeout(500);
ok('absence acceptée',await p.evaluate(()=>db.justifs[0].statut==='accepte'));
const as=await p.evaluate(ids=>{const a=assidOf(ids.aw);return{a,txt:assidTxt(a)}},ids);console.log(JSON.stringify(as));
ok('assiduité : « dont 1 justifiée »',as.a&&as.a.justifiees===1&&/justifiée/.test(as.txt));
/* attestation d'assiduité */
await p.evaluate(()=>go('adm-dossiers'));await p.waitForTimeout(600);
const btn=p.locator('[data-act=assidDoc][data-id="'+ids.aw+'"]');ok('bouton Assiduité présent',await btn.count()===1);
await btn.click();await p.waitForTimeout(300);await p.fill('#ad_du','2026-01-01');if(process.env.DET)await p.selectOption('#ad_st','detail');
await p.click('[data-act=assidGo]');await p.waitForTimeout(2500);
const dd=await p.evaluate(()=>{const d=db.docsEmis.find(x=>x.type==='assiduite');return d?{id:d.id,num:d.numero}:null});console.log(JSON.stringify(dd));
ok('attestation d\'assiduité émise',!!dd);
const dl=await p.evaluate(async id=>{const d=db.docsEmis.find(x=>x.id===id);const j=emisJob(d);const bl=await makePdf(j.title,j.draw,j.opt);const r=new FileReader();return await new Promise(ok=>{r.onload=()=>ok(r.result);r.readAsDataURL(bl)})},dd.id).catch(e=>'ERR '+e);
console.log(String(dl).slice(0,40));
if(String(dl).startsWith('data:application/pdf')){fs.writeFileSync('/tmp/assid.pdf',Buffer.from(dl.split(',')[1],'base64'));const t=execSync('pdftotext -layout /tmp/assid.pdf -').toString();console.log(t);ok('PDF',process.env.DET?(/justifiées/.test(t)&&/Bilan/.test(t)):(/100 %/.test(t)&&/exemplaire/.test(t)&&/CERTIFICAT/.test(t)))}
ok('aucune erreur JS',!errs.length);console.log(errs);await b.close();process.exit(F?1:0)})();
