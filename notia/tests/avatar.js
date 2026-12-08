// Avatars illustrés (demo.html). NODE_PATH=$(npm root -g) node tests/avatar.js
const {chromium}=require('playwright'),path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html'),OUT=process.env.OUT||'/tmp/';
(async()=>{const b=await chromium.launch(),p=await (await b.newContext({viewport:{width:1200,height:900}})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,c)=>console.log((c?'OK  ':'FAIL')+' '+n);
const login=async em=>{await p.evaluate(()=>localStorage.removeItem('notia_demo_session'));await p.goto(U+'#connexion');await p.waitForTimeout(400);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(500)};
await p.goto(U);await p.waitForTimeout(300);
await login('awa@exemple.fr');
await p.evaluate(()=>location.hash='#app-profil');await p.waitForTimeout(400);
ok('profil : 7 choix (6 avatars + initiales)',(await p.$$('.avp button')).length===7);
ok('sans avatar : initiales dans le menu',(await p.$$('.side .av svg')).length===0);
await p.click('.avp button[data-v="f2"]');await p.waitForTimeout(400);
ok('avatar femme enregistré',await p.evaluate(()=>me().avatar==='f2'));
ok('affiché dans le menu et le profil',(await p.$$('.side .av svg')).length===1&&(await p.$$('.av.lg svg')).length===1);
await p.screenshot({path:OUT+'avatar_profil.png'});
await p.click('.avp button[data-v="h3"]');await p.waitForTimeout(300);ok('changement vers homme',await p.evaluate(()=>me().avatar==='h3'));
await p.click('.avp button[data-v="n"]');await p.waitForTimeout(300);ok('retour aux initiales',await p.evaluate(()=>!me().avatar)&&(await p.$$('.side .av svg')).length===0);
ok('valeur forgée ignorée',await p.evaluate(()=>!avOk({avatar:'<img src=x onerror=alert(1)>'})&&!avOk({avatar:'h9'})&&avOk({avatar:'f3'})));
/* personnel : annuaire + liste des utilisateurs */
await login('rh@ecole.fr');await p.evaluate(()=>location.hash='#rh-profil');await p.waitForTimeout(300);
await p.click('.avp button[data-v="h1"]');await p.waitForTimeout(300);
await p.evaluate(()=>location.hash='#rh-annuaire');await p.waitForTimeout(400);
ok('annuaire : avatar du personnel',(await p.$$('table.vt td .av.sm svg')).length===1);
await login('admin@ecole.fr');await p.evaluate(()=>location.hash='#adm-annuaire');await p.waitForTimeout(400);
ok('direction voit l\'avatar dans l\'annuaire',(await p.$$('table.vt td .av.sm svg')).length===1);
/* premier accès (version réelle uniquement) : fenêtre de choix */
await p.evaluate(()=>{DEMO_FORCE=1});
const asked=await p.evaluate(()=>{const u=me();delete u.avatar;delete u.avatarSkip;ui.avAsk=null;return typeof avAsk==='function'});ok('fonction de premier accès présente',asked);
await b.close();console.log('erreurs',errs)})();
