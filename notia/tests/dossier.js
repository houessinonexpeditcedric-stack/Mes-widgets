const {chromium}=require('playwright');
const OUT='/tmp/claude-0/-home-user-Mes-widgets/75e03ebd-3d4d-5780-898a-45ed2abb7810/scratchpad/';
(async()=>{const b=await chromium.launch();const errs=[];
const ctx=await b.newContext({viewport:{width:1100,height:900}});const open=async(em,hash)=>{const p=await ctx.newPage();await p.goto('file:///home/user/Mes-widgets/notia/demo.html');await p.evaluate(()=>{Object.keys(localStorage).filter(k=>/session/.test(k)).forEach(k=>localStorage.removeItem(k))});p.on('pageerror',e=>errs.push(em+' '+e.message));await p.goto('file:///home/user/Mes-widgets/notia/demo.html#connexion');await p.waitForTimeout(600);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(700);await p.evaluate(h=>location.hash=h,hash);await p.waitForTimeout(400);return p};
const p=await open('commercial@ecole.fr','#com-etudiants');
await p.click('[data-act=dossier] >> nth=0');await p.waitForTimeout(300);
const pdf=OUT+'conv.pdf';require('fs').writeFileSync(pdf,'%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');
await p.fill('input[name=entreprise]','Hôtel Mercure');await p.fill('input[name=tuteur]','M. Martin');await p.fill('input[name=debut]','2026-09-01');await p.fill('input[name=fin]','2027-03-01');
await p.setInputFiles('input[type=file][name=file]',pdf);
await p.click('form[data-form=addDossier] button.btn');await p.waitForTimeout(600);
console.log('rows',await p.$$eval('#mbox tbody tr',r=>r.length),await p.innerText('#mbox').then(t=>t.includes('Hôtel Mercure')));
await p.screenshot({path:OUT+'dos.png'});
const who=await p.evaluate(()=>{const u=db.users.find(x=>x.role==='apprenant');return u.email+'|'+db.docs.filter(d=>d.aud==='u:'+u.id).length});console.log(who);
// student sees own
const [em]=who.split('|');
const s=await open(em,'#app-documents');console.log('student sees dossier',(await s.innerText('main, body')).includes('Mon dossier'));
// other student does not
for(const [e,h] of [['rh@ecole.fr','#rh-docs'],['autre@ecole.fr','#aut-docs'],['formateur@ecole.fr','#for-docs']]){const o=await open(e,h);console.log(e,'leak',(await o.innerText('body')).includes('Convention de stage')||(await o.innerText('body')).includes('Mercure'))}
// formateur library not leaking
const f=await open('formateur@ecole.fr','#for-docs');console.log('formateur leak',(await f.innerText('body')).includes('Convention de stage'));
await b.close();console.log('errs',errs)})();
