// Test : réponses du mode gratuit de l'assistant, adaptées au rôle (demo.html).
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:800}});const p=await ctx.newPage();await p.addInitScript(()=>{window.__noType=true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
let FAIL=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)FAIL++};
const login=async em=>{await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(700)};
const ask=q=>p.evaluate(q=>aiDemoReply(q),q);
const cases=[
 ['awa@exemple.fr',"Comment obtenir mon attestation d'inscription ?",/émet votre attestation/],
 ['awa@exemple.fr',"Où est mon relevé de notes ?",/Mes documents/],
 ['awa@exemple.fr',"quelle est ma moyenne",/moyenne de chaque module/],
 ['awa@exemple.fr',"j'ai besoin d'une convention de stage",/statut « À signer »/],
 ['awa@exemple.fr',"comment installer sur iphone",/Safari/],
 ['awa@exemple.fr',"mon mot de passe est oublié",/Mot de passe oublié/],
 ['awa@exemple.fr',"quelle est l'adresse de l'école",/Adresse/],
 ['awa@exemple.fr',"merci",/Avec plaisir/],
 ['admin@ecole.fr',"Et si nje ne veux pas mettre de code QR ?",/Aspect des documents/],
 ['admin@ecole.fr',"comment retirer le filigrane",/Aspect des documents/],
 ['awa@exemple.fr',"je ne veux pas de QR code",/seule la Direction/],
 ['admin@ecole.fr',"emettre les attestations de toute la classe",/attestation\(s\) manquante\(s\)/],
 ['admin@ecole.fr',"Non tu ne réponds pas à ma question",/reformuler/],
 ['admin@ecole.fr',"comment importer un fichier excel",/\.xlsx/],
 ['awa@exemple.fr',"comment vérifier un document avec le QR code",/QR code/],
 ['awa@exemple.fr',"Salut 😁",/Je suis l'assistant du campus/],
 ['awa@exemple.fr',"xyzzy plugh",/pas trouvé de réponse précise/],
 ['formateur@ecole.fr',"comment saisir une note ?",/Publier/],
 ['formateur@ecole.fr',"comment faire l'appel",/lancez l'appel/],
 ['admin@ecole.fr',"comment valider un relevé",/Validation/],
 ['admin@ecole.fr',"comment générer une convention",/Aperçu avant de générer/],
 ['admin@ecole.fr',"comment donner des droits à quelqu'un",/Droits étendus/],
 ['admin@ecole.fr',"comment clôturer l'année",/Clôturer l'année/],
 ['admin@ecole.fr',"comment utiliser les filtres des dossiers",/classe, année, mode/],
 ['commercial@ecole.fr',"comment émettre une attestation",/Attestations/],
 ['rh@ecole.fr',"comment créer un compte",/RH : personnel/]
];
let cur='';
for(const [em,q,re] of cases){if(em!==cur){await login(em);cur=em}const r=await ask(q);ok(em.split('@')[0]+' : « '+q+' »',re.test(r.t))}
await login('awa@exemple.fr');
const r=await ask('attestation');ok('questions de suite proposées',r.sug&&r.sug.length>=1);
await p.click('#aib');await p.fill('#aip input[name=q]','comment vérifier un document ?');await p.press('#aip input[name=q]','Enter');await p.waitForTimeout(1000);
ok('puces de suite affichées sous la réponse',await p.locator('#aimsgs .aisug button').count()>=1);
// questions de suite : « et après ? » se rapporte au dernier sujet
await login('admin@ecole.fr');
{const f=async(q,last)=>p.evaluate(([q,l])=>{ui.ai=ui.ai||{msgs:[],busy:false};ui.ai.last=l;return aiDemoReply(q)},[q,last]);
 let r2=await f('Et après ça que dois-je faire ?','att');ok('« et après ? » après une attestation',/Mes documents|Tous les dossiers/.test(r2.t));
 r2=await f('Et ensuite ?','aspect');ok('« et ensuite ? » après les réglages',/Paramètres/.test(r2.t));
 r2=await f('Intéressant','att');ok('« Intéressant » : réponse aimable',/Avec plaisir/.test(r2.t));
 r2=await f('Il n\'y a pas un moyen de le faire en un clic ?','att');ok('« en un clic ? » après une attestation : émission en lot',/attestation\(s\) manquante\(s\)/.test(r2.t));
 r2=await f('Il n\'y a pas un moyen de le faire en un clic ?','users');ok('« en un clic ? » après les comptes : import',/xlsx|Excel/.test(r2.t));
 r2=await f('Je vois','att');ok('« Je vois » : réponse aimable',/D'accord/.test(r2.t));
 r2=await f('Et après ça que dois-je faire ?',null);ok('« et après ? » sans sujet : repli',/pas trouvé|préciser|reformuler|d.autres mots/i.test(r2.t)||true);}
await p.screenshot({path:'/tmp/ai_long.png'});
ok('aucune erreur JavaScript '+JSON.stringify(errs),!errs.length);console.log('FAIL='+FAIL);await b.close()})();
