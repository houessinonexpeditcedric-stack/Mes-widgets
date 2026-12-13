// Test : barre de défilement à droite (tablette / téléphone)
const {chromium,devices}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();
const go=async ctxo=>{const ctx=await b.newContext(ctxo);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(900);await p.evaluate(()=>go('adm-ecole'));await p.waitForTimeout(1500);return{p,errs}};
// tablette tactile
let {p,errs}=await go({...devices['iPad (gen 7)'],viewport:{width:1000,height:700}});
ok('barre visible sur tablette',await p.locator('.dsb.on').count()===1);
const y0=await p.evaluate(()=>scrollY);
const box=await p.locator('.dsb i').boundingBox(),tr=await p.locator('.dsb').boundingBox();
await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width/2,box.y+box.height/2+120,{steps:6});await p.mouse.up();await p.waitForTimeout(300);
const y1=await p.evaluate(()=>scrollY);ok('glisser la barre fait défiler la page ('+y0+' → '+y1+')',y1>y0);
await p.mouse.click(tr.x+tr.width/2,tr.y+tr.height-6);await p.waitForTimeout(1200);
const y2=await p.evaluate(()=>scrollY),max=await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight);ok('cliquer en bas de la barre va en bas ('+y2+'/'+max+')',y2>=max-5);
await p.mouse.click(tr.x+tr.width/2,tr.y+4);await p.waitForTimeout(1200);ok('cliquer en haut remonte',await p.evaluate(()=>scrollY)<5);
ok('aucune erreur',!errs.length);
console.log('FAIL='+F);await b.close();process.exit(F?1:0)})();
