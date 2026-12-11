const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext()).newPage();
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);
await p.click('[data-e="awa@exemple.fr"]');await p.waitForTimeout(700);
const Q=[['Que sais-tu faire ?','aide'],['Tu es un robot ?','qui'],['Au revoir','bye'],['Bonne journée','bye'],['Où est la barre de recherche ?','recherche'],['Où trouver l\'annuaire ?','annuaire'],['Comment me déconnecter ?','deco'],['Retour à l\'accueil','accueil'],['Ça ne marche pas','bug'],['Mes notes','notes'],['Comment installer l\'application ?','inst'],['Merci','merci'],['Bonjour','salut'],['Mon emploi du temps','edt'],['Je voudrais mon attestation','att']];
const r=await p.evaluate(Q=>Q.map(q=>aiDemoReply(q[0]).id),Q);
Q.forEach((q,i)=>ok(q[0]+' → '+q[1]+' (obtenu '+r[i]+')',r[i]===q[1]));
await b.close()})();
