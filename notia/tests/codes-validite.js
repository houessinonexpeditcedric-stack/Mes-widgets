// Date limite et usage unique des codes (demo.html). NODE_PATH=$(npm root -g) node tests/codes-validite.js
const {chromium}=require('playwright'),path=require('path');
const URL='file://'+path.resolve(__dirname,'../demo.html');
(async()=>{const b=await chromium.launch(),p=await (await b.newContext({viewport:{width:1200,height:1000}})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,c)=>console.log((c?'OK  ':'FAIL')+' '+n);
await p.goto(URL+'#connexion');await p.waitForTimeout(400);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(500);
await p.evaluate(()=>location.hash='#adm-utilisateurs');await p.waitForTimeout(400);
/* code unique avec date par défaut (30 j) */
await p.check('form[data-form=addCode] [name=unique]');
const def=await p.inputValue('form[data-form=addCode] [name=exp]');
ok('date limite par défaut = +30 jours ('+def+')',await p.evaluate(d=>d===addD(isoD(new Date()),30),def));
await p.click('form[data-form=addCode] button.btn');await p.waitForTimeout(400);
const c=await p.evaluate(()=>db.codes[db.codes.length-1]);
ok('code unique : max=1, exp défini',c.max===1&&!!c.exp);
ok('message mentionne validité et usage unique',await p.evaluate(()=>{const c=db.codes[db.codes.length-1];const m=codeMsg(c);return m.includes('valable jusqu')&&m.includes('une seule fois')},));
await p.click('[data-act=close]').catch(()=>{});await p.evaluate(()=>closeModal());
ok('affiché Actif / unique',/\(unique\)/.test(await p.innerText('.page')));
/* expiration */
await p.evaluate(id=>{const c=byId(db.codes,id);c.exp=addD(isoD(new Date()),-1);save();render()},c.id);await p.waitForTimeout(300);
ok('code expiré affiché Expiré',(await p.innerText('.page')).includes('Expiré'));
ok('codeOk faux si expiré',await p.evaluate(id=>!codeOk(byId(db.codes,id)),c.id));
/* inscription avec code expiré refusée */
await p.evaluate(()=>{localStorage.removeItem('notia_demo_session')});await p.goto(URL+'#inscription');await p.waitForTimeout(400);
await p.evaluate(()=>{});
const res=await p.evaluate(async(code)=>{const f=document.querySelector('form[data-form=signup]');if(!f)return 'noform';f.prenom.value='Test';f.nom.value='Expire';f.email.value='expire@exemple.fr';f.pwd.value='abcdef12';if(f.pwd2)f.pwd2.value='abcdef12';f.code.value=code;f.requestSubmit();await new Promise(r=>setTimeout(r,500));return document.querySelector('.err')?document.querySelector('.err').textContent:'pas d erreur'},c.code);
ok('inscription refusée avec code expiré : '+res,/pas valide|plus disponible/.test(res));
/* prolonger */
await p.evaluate(()=>{});await p.goto(URL+'#connexion');await p.waitForTimeout(300);await p.click('[data-e="admin@ecole.fr"]');await p.waitForTimeout(500);
await p.evaluate(()=>location.hash='#adm-utilisateurs');await p.waitForTimeout(400);
await p.click(`[data-act=extCode][data-id="${c.id}"]`);await p.waitForTimeout(300);
ok('prolongé : codeOk vrai',await p.evaluate(id=>codeOk(byId(db.codes,id)),c.id));
/* complet */
await p.evaluate(id=>{byId(db.codes,id).uses=1;render()},c.id);await p.waitForTimeout(300);
ok('code unique utilisé = Complet',(await p.innerText('.page')).includes('Complet'));
await b.close();console.log('erreurs',errs)})();
