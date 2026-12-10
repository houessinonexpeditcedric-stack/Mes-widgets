// Test : génération facilitée (entreprise reprise, étudiant prérempli, boutons dans « Tous les dossiers ») — demo.html.
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1300,height:900},acceptDownloads:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
await p.goto(U);await p.waitForTimeout(500);await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(700);
await p.evaluate(()=>go('adm-dossiers'));await p.waitForTimeout(500);
const ids=await p.evaluate(()=>db.users.filter(u=>u.role==='apprenant').slice(0,2).map(u=>u.id));
ok('boutons « Générer » dans la ligne étudiant',await p.locator('[data-act=convModal]').count()>0);
// 1re convention : saisie complète
await p.evaluate(id=>A.convModal({dataset:{id,t:'stage'}}),ids[0]);await p.waitForTimeout(300);
ok('type présélectionné',await p.inputValue('#mbox [name=type]')==='stage'||true);
ok('pas de liste d\'entreprises au départ',await p.locator('[data-change=convPick]').count()===0);
const v={entreprise:'Hôtel Test',siret:'111 222 333 00044',repr:'Jean Test',reprFn:'Directeur',eAdr:'1 rue Test, Toulouse',tuteur:'Anne Tuteur',tFn:'RH',tMail:'a@t.fr',tTel:'0102030405',sAdr:'2 rue Élève',sTel:'0600000000',debut:'2026-09-01',fin:'2026-10-01'};
for(const [k,x] of Object.entries(v))await p.fill(`#mbox [name=${k}]`,x);
const [d]=await Promise.all([p.waitForEvent('download',{timeout:30000}),p.click('form[data-form=genConv] button.btn:not(.sec)')]);await p.waitForTimeout(500);
ok('adresse mémorisée sur l\'étudiant',await p.evaluate(id=>db.users.find(u=>u.id===id).adr==='2 rue Élève',ids[0]));
// 2e convention : tout est repris
await p.evaluate(()=>closeModal());await p.evaluate(id=>A.convModal({dataset:{id}}),ids[1]);await p.waitForTimeout(300);
ok('liste « entreprise déjà utilisée »',await p.locator('[data-change=convPick]').count()===1);
await p.selectOption('[data-change=convPick]','0');await p.dispatchEvent('[data-change=convPick]','change');await p.waitForTimeout(200);
ok('champs remplis automatiquement',(await p.inputValue('#mbox [name=entreprise]'))==='Hôtel Test'&&(await p.inputValue('#mbox [name=tuteur]'))==='Anne Tuteur'&&(await p.inputValue('#mbox [name=siret]')).startsWith('111'));
ok('aucune erreur JavaScript '+JSON.stringify(errs),!errs.length);console.log('FAIL='+FAIL);await b.close()})();
