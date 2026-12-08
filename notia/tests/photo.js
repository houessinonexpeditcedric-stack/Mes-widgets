// Photo de profil (demo.html). NODE_PATH=$(npm root -g) node tests/photo.js
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const U='file://'+path.resolve(__dirname,'../demo.html'),OUT=process.env.OUT||'/tmp/';
(async()=>{const b=await chromium.launch(),p=await (await b.newContext({viewport:{width:1200,height:900}})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,c)=>console.log((c?'OK  ':'FAIL')+' '+n);
const login=async em=>{await p.evaluate(()=>localStorage.removeItem('notia_demo_session'));await p.goto(U+'#connexion');await p.waitForTimeout(400);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(500)};
/* image de test 800x500 générée dans la page */
const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=500;const x=c.getContext('2d');x.fillStyle='#39aaa6';x.fillRect(0,0,800,500);x.fillStyle='#fe9d2a';x.beginPath();x.arc(400,250,150,0,7);x.fill();return c.toDataURL('image/png').split(',')[1]});
fs.writeFileSync(OUT+'photo_test.png',Buffer.from(png,'base64'));
await p.goto(U);await p.waitForTimeout(300);
await login('awa@exemple.fr');
await p.evaluate(()=>location.hash='#app-profil');await p.waitForTimeout(400);
ok('profil : sans photo, initiales',(await p.$$('.av.lg img')).length===0);
await p.setInputFiles('#photoFile',OUT+'photo_test.png');await p.waitForSelector('#phs');await p.click('#phs');await p.waitForTimeout(500);
const ph=await p.evaluate(()=>{const u=me();return{ok:photoOk(u),len:(u.photo||'').length,head:(u.photo||'').slice(0,23)}});
ok('photo enregistrée en JPEG ('+Math.round(ph.len/1024)+' Ko)',ph.ok&&ph.head==='data:image/jpeg;base64,'&&ph.len<60000);
ok('carré 256 px',await p.evaluate(()=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.width===256&&i.height===256);i.src=me().photo})));
ok('affichée dans le profil et le menu',(await p.$$('.av.lg img')).length===1&&(await p.$$('.side .av img')).length===1);
await p.screenshot({path:OUT+'photo_profil.png'});
/* refus d'un fichier non image */
fs.writeFileSync(OUT+'faux.txt','bonjour');
await p.setInputFiles('#photoFile',{name:'faux.jpg',mimeType:'text/plain',buffer:Buffer.from('bonjour')});await p.waitForTimeout(400);
ok('fichier non image refusé',(await p.innerText('.page')).includes('Format non pris en charge'));
/* donnée forgée refusée à l'affichage */
ok('photo forgée ignorée',await p.evaluate(()=>!photoOk({photo:'javascript:alert(1)'})&&!photoOk({photo:'data:text/html;base64,AAAA'})));
/* la direction voit la photo et peut la retirer */
await login('admin@ecole.fr');await p.evaluate(()=>location.hash='#adm-utilisateurs');await p.waitForTimeout(500);
ok('liste des utilisateurs : photo visible',(await p.$$('table.vt td .av.sm img')).length>=1);
const rb=await p.$$('[data-act=photoDelFor]');ok('bouton Retirer la photo (direction)',rb.length===1);
await rb[0].click();await p.waitForTimeout(400);
ok('photo retirée par la direction',await p.evaluate(()=>!db.users.some(u=>u.photo)));
await login('awa@exemple.fr');await p.evaluate(()=>location.hash='#app-profil');await p.waitForTimeout(300);
await p.setInputFiles('#photoFile',OUT+'photo_test.png');await p.waitForSelector('#phs');await p.click('#phs');await p.waitForTimeout(500);
await p.click('[data-act=photoDel]');await p.waitForTimeout(300);
ok('l\'étudiant peut retirer sa photo',await p.evaluate(()=>!me().photo));
/* personnel : annuaire */
await login('rh@ecole.fr');await p.evaluate(()=>location.hash='#rh-profil');await p.waitForTimeout(300);
await p.setInputFiles('#photoFile',OUT+'photo_test.png');await p.waitForSelector('#phs');await p.click('#phs');await p.waitForTimeout(500);
await p.evaluate(()=>location.hash='#rh-annuaire');await p.waitForTimeout(400);
ok('annuaire : photo du personnel',(await p.$$('table.vt td .av.sm img')).length===1);
/* priorité : photo > avatar ; choisir un avatar retire la photo */
await login('awa@exemple.fr');await p.evaluate(()=>location.hash='#app-profil');await p.waitForTimeout(300);
await p.click('.avp button[data-v="f1"]');await p.waitForTimeout(300);
await p.setInputFiles('#photoFile',OUT+'photo_test.png');await p.waitForSelector('#phs');await p.click('#phs');await p.waitForTimeout(500);
ok('photo prioritaire sur l\'avatar',(await p.$$('.side .av img')).length===1&&(await p.$$('.side .av svg')).length===0&&await p.evaluate(()=>me().avatar==='f1'));
await p.click('.avp button[data-v="h2"]');await p.waitForTimeout(300);
ok('choisir un avatar retire la photo',await p.evaluate(()=>!me().photo&&me().avatar==='h2')&&(await p.$$('.side .av svg')).length===1);
await p.screenshot({path:OUT+'photo_avatar.png'});
await b.close();console.log('erreurs',errs)})();
