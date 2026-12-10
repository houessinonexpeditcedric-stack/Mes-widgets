const {chromium}=require('playwright');const fs=require('fs');
const OUT='/tmp/claude-0/-home-user-Mes-widgets/75e03ebd-3d4d-5780-898a-45ed2abb7810/scratchpad/';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({acceptDownloads:true,viewport:{width:1100,height:900}});const errs=[];
const open=async(em,hash)=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(em+' '+e.message));await p.goto('file:///home/user/Mes-widgets/notia/demo.html');await p.evaluate(()=>{Object.keys(localStorage).filter(k=>/session/.test(k)).forEach(k=>localStorage.removeItem(k))});await p.goto('file:///home/user/Mes-widgets/notia/demo.html#connexion');await p.waitForTimeout(600);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(700);await p.evaluate(h=>location.hash=h,hash);await p.waitForTimeout(400);return p};
const p=await open('admin@ecole.fr','#adm-utilisateurs');
for(const typ of ['stage','alternance']){
 await p.click('[data-act=dossier] >> nth=0');await p.waitForTimeout(300);
 await p.click('[data-act=convModal]');await p.waitForTimeout(300);
 await p.selectOption('select[name=type]',typ);
 await p.fill('input[name=entreprise]','Entreprise Exemple SA');await p.fill('input[name=siret]','123 456 789 00012');await p.fill('input[name=repr]','Jean Dupont');await p.fill('input[name=reprFn]','Directeur');await p.fill('input[name=eAdr]','1 rue de l\'Exemple, 31000 Toulouse');
 await p.fill('input[name=tuteur]','Marie Martin');await p.fill('input[name=tFn]','Responsable RH');await p.fill('input[name=tMail]','marie@exemple.fr');await p.fill('input[name=tTel]','0500000000');
 await p.fill('input[name=debut]','2026-09-01');await p.fill('input[name=fin]','2026-10-23');await p.fill('input[name=lieu]','1 rue de l\'Exemple, Toulouse');
 const [d]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.click('form[data-form=genConv] button.btn:not(.sec)')]);
 await d.saveAs(OUT+'conv_'+typ+'.pdf');console.log('ok',typ);
 await p.waitForTimeout(500);await p.click('#mbox [data-act=close]').catch(()=>{});
}
console.log('docs dossier',await p.evaluate(()=>db.docs.filter(d=>d.aud.startsWith('u:')).length));
for(const em of ['commercial@ecole.fr']){const c=await open(em,'#com-etudiants');await c.click('[data-act=dossier] >> nth=0');await c.waitForTimeout(300);console.log('commercial convBtn',(await c.$$('[data-act=convModal]')).length);
 console.log('commercial forced',await c.evaluate(()=>{A.convModal({dataset:{id:db.users.find(u=>u.role==='apprenant').id}});return document.querySelector('#mbox').innerText.includes('Générer une convention')&&document.querySelector('#mbox form[data-form=genConv]')!=null}))}
await b.close();console.log('errs',errs)})();
