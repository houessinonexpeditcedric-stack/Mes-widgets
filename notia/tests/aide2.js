const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext()).newPage();
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);
await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(700);
const Q=[['Comment valider un relevé ?','valid'],['Où est l\'historique des actions ?','journal'],['Qui a supprimé une note ?','journal'],['Comment créer un module ?','modules'],['Comment saisir une note ?','saisie'],['Comment publier les notes ?','saisie'],['Comment demander une attestation ?','demande'],['Je veux contester une absence','reclam'],['Comment annuler un document ?','annuldoc'],['Comment désactiver un compte ?','comptes'],['Le code a expiré, comment le prolonger ?','codes'],['Comment changer mon mot de passe ?','profil2'],['Comment modifier mon profil ?','profil2'],['Télécharger mes données','mesdonnees'],['Mon mot de passe est oublié','mdp'],['Où sont mes notes ?','notes'],['Comment obtenir mon relevé ?','rel'],['Comment installer l\'application ?','inst'],['Je voudrais une attestation','att'],['Mon emploi du temps','edt'],['Comment changer ma photo ?','photo'],['Comment importer des étudiants ?','users'],['Qu\'est-ce que les droits étendus ?','droits'],['Comment vérifier un document ?','ver']];
const r=await p.evaluate(Q=>Q.map(q=>aiDemoReply(q[0]).id),Q);
Q.forEach((q,i)=>ok(q[0]+' → '+q[1]+' (obtenu '+r[i]+')',r[i]===q[1]));
await b.close()})();
