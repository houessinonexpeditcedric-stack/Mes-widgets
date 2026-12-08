const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const [em,h] of [['rh@ecole.fr','#rh-attestations'],['autre@ecole.fr','#aut-attestations'],['commercial@ecole.fr','#com-attestations']]){
 const ctx=await b.newContext({viewport:{width:1100,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(em+' '+e.message));
 await p.goto('file:///home/user/Mes-widgets/notia/demo.html#connexion');await p.waitForTimeout(600);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(700);
 await p.evaluate(h=>location.hash=h,h);await p.waitForTimeout(400);
 const n=(await p.$$('[data-act=attest]')).length;await p.click('[data-act=attest] >> nth=0');await p.waitForTimeout(300);
 console.log(em,'boutons',n,'modal',await p.evaluate(()=>document.querySelector('#modal').classList.contains('open')&&document.querySelector('#mbox').innerText.includes('Attestation')));
 console.log(' notes visibles?',(await p.innerText('body')).includes('15,55'));
}
const ctx=await b.newContext();const p=await ctx.newPage();await p.goto('file:///home/user/Mes-widgets/notia/demo.html#connexion');await p.waitForTimeout(600);await p.click('[data-e="formateur@ecole.fr"]');await p.waitForTimeout(600);
console.log('formateur attestation bloquee',await p.evaluate(()=>{const id=db.users.find(u=>u.role==='apprenant').id;A.attest({dataset:{id}});return !document.querySelector('#modal').classList.contains('open')}));
await b.close();console.log('errs',errs)})();
