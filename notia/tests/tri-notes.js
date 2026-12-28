// Test : les notes s'affichent dans l'ordre (matière, date, numéro du contrôle) — demo.html.
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1200,height:900}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="awa@exemple.fr"]');await p.waitForTimeout(800);
await p.evaluate(()=>{const u=me(),m=db.modules.find(m=>applies(m,u));['5e contrôle','1er contrôle','Controle 2','2e contrôle','4e contrôle','Controle 3','3e controle'].forEach(n=>db.evals.push({id:uid(),moduleId:m.id,apprenantId:u.id,nom:n,date:'2026-12-10',note:12,max:20,note20:12,pub:true,coef:1}));window.__m=m.nom;save();go('app-notes')});
await p.waitForTimeout(500);
const rows=await p.evaluate(()=>[...document.querySelectorAll('.page table tr')].slice(1).map(r=>[...r.cells].slice(0,2).map(c=>c.textContent.trim())).filter(r=>/contr/i.test(r[1])&&r[0]===window.__m));
const names=rows.map(r=>r[1]);console.log(names.join(' | '));
const nums=names.map(n=>+/(\d+)/.exec(n)[1]);
ok('contrôles dans l\'ordre croissant',names.length>=7&&nums.every((v,i)=>i===0||v>=nums[i-1]));
ok('aucune erreur JS',errs.length===0);
await b.close();console.log(FAIL?'ÉCHECS':'TOUT OK');process.exit(FAIL?1:0)})()
