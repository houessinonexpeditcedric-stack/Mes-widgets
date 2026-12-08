const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const [em,routes] of [['admin@ecole.fr',['adm-accueil','adm-utilisateurs','adm-modules','adm-notes','adm-cours','adm-validation','adm-annees','adm-annuaire','adm-docs','adm-journal','adm-parametres']],['formateur@ecole.fr',['for-saisie','for-moyennes','for-cours','for-docs']],['awa@exemple.fr',['app-tableau','app-notes','app-cours','app-releve','app-documents']],['commercial@ecole.fr',['com-etudiants']]]){
 const p=await b.newPage();p.on('pageerror',e=>errs.push(em+' '+e.message));
 await p.goto('file:///home/user/Mes-widgets/notia/demo.html#connexion');await p.waitForTimeout(600);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(700);
 for(const r of routes){await p.evaluate(r=>location.hash='#'+r,r);await p.waitForTimeout(250);}
 console.log(em,'ok',await p.evaluate(()=>location.hash));}
console.log('errors',errs);await b.close()})();
