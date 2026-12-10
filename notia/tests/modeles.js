// Test : modèles vierges et exemples remplis (attestation, relevé, convention de stage, alternance) — demo.html.
const {chromium}=require('playwright');const {execSync}=require('child_process');const path=require('path');
(async()=>{let fail=0;const ok=(m,c)=>{console.log((c?'OK  ':'FAIL')+' '+m);if(!c)fail++};
const b=await chromium.launch();const p=await b.newPage({acceptDownloads:true});const errs=[];p.on('pageerror',e=>errs.push(e.stack.split('\n').slice(0,3).join('|')));
const U='file://'+path.resolve(__dirname,'../demo.html');
await p.goto(U);await p.waitForTimeout(500);await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(700);
await p.evaluate(()=>go('adm-validation'));await p.waitForTimeout(500);
for(const k of ['att','rel','stage','alt'])for(const f of [0,1]){
 const sel=`[data-act=modeleDl][data-k=${k}]${f?'[data-f]':':not([data-f])'}`;const el=await p.$(sel);ok('bouton '+k+(f?' rempli':' vierge'),!!el);if(!el)continue;
 const [d]=await Promise.all([p.waitForEvent('download'),el.click()]);const file=`/tmp/mod_${k}_${f}.pdf`;await d.saveAs(file);
 const pg=+execSync(`pdfinfo ${file}|grep Pages`).toString().split(':')[1];ok(k+(f?' rempli':' vierge')+' : '+pg+' page(s)',pg>=1&&pg<=4);
 const im=execSync(`pdfimages -list ${file}`).toString().trim().split('\n').length-2;ok('  filigrane présent',im>=1);
 const tx=execSync(`pdftotext ${file} -`).toString();
 if(f)ok('  données d\'exemple',/Camille|Martin/.test(tx));
}
ok('erreurs '+JSON.stringify(errs),errs.length==0);console.log('FAIL='+fail);await b.close()})();
