// Affichage téléphone : pas de débordement, tableaux en fiches. NODE_PATH=$(npm root -g) node tests/mobile.js
const {chromium}=require('playwright'),path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html'),OUT=process.env.OUT||'/tmp/';
(async()=>{const b=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']}),ctx=await b.newContext({viewport:{width:390,height:800},deviceScaleFactor:2,isMobile:true,hasTouch:true}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,c)=>console.log((c?'OK  ':'FAIL')+' '+n);
const roles=[['admin@ecole.fr',['adm-accueil','adm-utilisateurs','adm-modules','adm-notes','adm-validation','adm-planning','adm-docs','adm-parametres','adm-journal','adm-annees']],['formateur@ecole.fr',['for-saisie','for-planning','for-moyennes']],['awa@exemple.fr',['app-tableau','app-notes','app-planning','app-releve']],['commercial@ecole.fr',['com-etudiants','com-attestations']],['rh@ecole.fr',['rh-personnel']]];
await p.goto(U+'#connexion');await p.waitForTimeout(400);
let bad=0;
for(const [em,pages] of roles){await p.evaluate(()=>localStorage.removeItem('notia_demo_session'));await p.goto(U+'#connexion');await p.waitForTimeout(300);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(500);
 for(const pg of pages){await p.evaluate(h=>location.hash='#'+h,pg);await p.waitForTimeout(350);
  const w=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(w>0){bad++;console.log('DÉBORDE',em,pg,w)}}}
ok('aucune page ne déborde',bad===0);
await p.evaluate(()=>localStorage.removeItem('notia_demo_session'));await p.goto(U+'#connexion');await p.waitForTimeout(300);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(500);
await p.evaluate(()=>location.hash='#adm-utilisateurs');await p.waitForTimeout(400);
const info=await p.evaluate(()=>{const t=[...document.querySelectorAll('table.vt')].pop(),r=t.querySelector('tr:not(.hd)');return{hd:getComputedStyle(t.querySelector('tr.hd')).display,row:getComputedStyle(r).display,lab:[...r.cells].map(c=>c.dataset.l)}});
ok('en-tête masqué, lignes en fiches',info.hd==='none'&&info.row==='block');
ok('colonnes étiquetées : '+info.lab.join(' | '),info.lab.includes('Nom')||info.lab.includes('Rôle'));
const el=(await p.$$('table.vt')).pop();await el.scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'m_users.png'});
await p.evaluate(()=>location.hash='#adm-validation');await p.waitForTimeout(400);
const el2=(await p.$$('table.vt')).pop();await el2.scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'m_valid2.png'});
/* bureau : tableaux inchangés */
await p.setViewportSize({width:1200,height:900});await p.waitForTimeout(300);
ok('bureau : tableau normal',await p.evaluate(()=>getComputedStyle(document.querySelector('table.vt')).display==='table'));
await b.close();console.log('erreurs',errs)})();
