const {chromium}=require('playwright');const {execSync}=require('child_process');
(async()=>{let fail=0;const ok=(c,m)=>{console.log((c?'OK  ':'FAIL')+' '+m);if(!c)fail++};
const b=await chromium.launch();const p=await b.newPage({acceptDownloads:true});const errs=[];p.on('pageerror',e=>errs.push(e.stack.split('\n').slice(0,4).join('|')));
await p.goto('file://'+require('path').resolve(__dirname,'../demo.html'));await p.waitForTimeout(800);
await p.goto('file://'+require('path').resolve(__dirname,'../demo.html')+'#connexion');await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(400);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(600);
await p.evaluate(()=>go('adm-validation'));await p.waitForTimeout(500);
for(const [act,name] of [['modeleAtt','att'],['modeleRel','rel']]){
 const el=await p.$(`[data-act="${act}"]`);ok(!!el,'bouton '+act);if(!el)continue;
 const [d]=await Promise.all([p.waitForEvent('download'),el.click()]);const f='/tmp/mod_'+name+'.pdf';await d.saveAs(f);
 const n=execSync(`pdfinfo ${f}|grep Pages`).toString();ok(/1$/.test(n.trim()),name+' 1 page');
 const im=execSync(`pdfimages -list ${f}`).toString().trim().split('\n').length-2;ok(im>=1,name+' filigrane (image)');
 const tx=execSync(`pdftotext ${f} -`).toString();ok(/Modèle|Relevé|Attestation/i.test(tx),name+' texte');}
ok(errs.length==0,'erreurs '+JSON.stringify(errs));console.log('FAIL='+fail);await b.close()})();
