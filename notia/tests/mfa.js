const {chromium}=require('playwright');
const U='https://mock.supabase.test';
const T={profiles:[],settings:[],modules:[],evals:[],apps:[],codes:[],archive_rows:[],docs:[],cours:[],seances:[],log:[]};
const auth=[];let MF=[],fn=0; // {id,email,pw}
let n=0;const nid=()=>'00000000-0000-0000-0000-'+String(++n).padStart(12,'0');
const jwt=id=>'tk_'+id;
const sess=a=>({access_token:jwt(a.id),refresh_token:'r_'+a.id,expires_in:3600,user:{id:a.id,email:a.email}});
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext();const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 const log=[];
 await ctx.route(U+'/**',async r=>{
  const req=r.request(),u=new URL(req.url()),path=u.pathname,m=req.method();let body=null;try{body=req.postDataJSON()}catch(e){}
  const hdr=req.headers();const uidTok=(hdr.authorization||'').replace('Bearer tk_','')||null;
  const J=(o,st=200)=>r.fulfill({status:st,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(o)});
  log.push(m+' '+path+u.search.slice(0,60));
  if(m==='OPTIONS')return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}});
  const A0=auth.find(x=>x.id===uidTok);
  if(path==='/auth/v1/token'&&m==='POST'){const a=auth.find(x=>x.email===body.email&&x.pw===body.password);if(!a)return J({error_code:'invalid_credentials',msg:'bad'},400);const s=sess(a);s.user.factors=MF.filter(f=>f.status==='verified').map(f=>({id:f.id,factor_type:'totp',status:f.status}));return J(s)}
  if(path==='/auth/v1/user'&&m==='GET'){const a=A0||auth[0];return J({id:a.id,email:a.email,factors:MF.map(f=>({id:f.id,factor_type:'totp',status:f.status}))})}
  if(path==='/auth/v1/factors'&&m==='POST'){const f={id:'f'+(++fn),status:'unverified'};MF.push(f);return J({id:f.id,type:'totp',totp:{qr_code:'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>',secret:'ABCDSECRET',uri:'otpauth://totp/Excellentia:dir%40x.fr?secret=ABCDSECRET&issuer=Excellentia'}})}
  let mm=path.match(/^\/auth\/v1\/factors\/(\w+)\/(challenge|verify)$/);
  if(mm&&m==='POST'){if(mm[2]==='challenge')return J({id:'ch1'});if(body.code==='123456'){MF.find(f=>f.id===mm[1]).status='verified';return J({access_token:'tk_'+auth[0].id,refresh_token:'r_'+auth[0].id,expires_in:3600,user:{id:auth[0].id,email:auth[0].email}})}return J({error_code:'mfa_verification_failed',msg:'Invalid TOTP code entered'},400)}
  mm=path.match(/^\/auth\/v1\/factors\/(\w+)$/);
  if(mm&&m==='DELETE'){MF=MF.filter(f=>f.id!==mm[1]);return J({})}
  if(path==='/auth/v1/logout')return J({});
  if(path==='/rest/v1/rpc/needs_setup')return J(!T.profiles.length);
  const t=path.replace('/rest/v1/','');
  if(T[t]){
   const pk=t==='settings'?'key':'id';
   if(m==='GET'){let rows=T[t];const idf=u.searchParams.get('id');if(idf&&idf.startsWith('eq.'))rows=rows.filter(x=>x.id===idf.slice(3));const pub=u.searchParams.get('is_public');if(pub)rows=rows.filter(x=>x.is_public);
     const off=+u.searchParams.get('offset')||0,lim=+u.searchParams.get('limit')||1000;
     if(t==='docs'||t==='cours'){rows=rows.map(x=>{const y={...x};if(!(u.searchParams.get('select')||'').includes('file_data'))delete y.file_data;return y})}
     return J(rows.slice(off,off+lim))}
   if(m==='POST'){const arr=Array.isArray(body)?body:[body];arr.forEach(x=>{const i=T[t].findIndex(y=>y[pk]===x[pk]);if(i>=0)T[t][i]={...T[t][i],...x};else T[t].push(x)});return r.fulfill({status:201,headers:{'access-control-allow-origin':'*'},body:''})}
   if(m==='PATCH'){const id=u.searchParams.get('id').slice(3);const i=T[t].findIndex(y=>y.id===id);T[t][i]={...T[t][i],...body};return r.fulfill({status:204,headers:{'access-control-allow-origin':'*'},body:''})}
   if(m==='DELETE'){const f=u.searchParams.get('id');const ids=f.slice(4,-1).split(',').map(x=>x.replace(/"/g,''));T[t]=T[t].filter(x=>!ids.includes(x.id));return r.fulfill({status:204,headers:{'access-control-allow-origin':'*'},body:''})}
  }
  return J({error:'nf '+path},404);
 });
 const fs=require('fs');fs.writeFileSync('/tmp/site2.html',fs.readFileSync('/home/user/Mes-widgets/notia/index.html','utf8').replace("const SB_URL='',SB_KEY='';","const SB_URL='"+U+"',SB_KEY='sb_publishable_x';"));
 const ok=(c,msg)=>{console.log((c?'OK   ':'FAIL ')+msg);if(!c)process.exitCode=1};
 auth.push({id:nid(),email:'dir@x.fr',pw:'Motdepasse1!x'});
 T.profiles.push({id:auth[0].id,email:'dir@x.fr',role:'apprenant',statut:'actif',data:{prenom:'Anne',nomfam:'D',nom:'Anne D',valide:false}});
 T.settings.push({key:'main',is_public:true,data:{nom:'Ecole test'}});
 const login=async()=>{await p.goto('file:///tmp/site2.html#connexion');await p.reload();await p.waitForTimeout(600);await p.fill('form[data-form=login] [name=email]','dir@x.fr');await p.fill('form[data-form=login] [name=pwd]','Motdepasse1!x');await p.click('form[data-form=login] button:has-text("Se connecter")');await p.waitForTimeout(1000);if(await p.locator('.avp').count())await p.evaluate(()=>closeModal())};
 await login();console.log('DBG',await p.evaluate(()=>[location.hash,ui.err]),log.slice(-6));ok((await p.evaluate(()=>location.hash)).startsWith('#app'),'connexion sans 2FA');
 await p.evaluate(()=>go('app-profil'));await p.waitForTimeout(800);
 ok(await p.locator('h2:text("Double authentification")').count()===1,'carte présente');
 ok(await p.locator('[data-act=mfaOn]').count()===1,'état : non activée');
 await p.click('[data-act=mfaOn]');await p.waitForTimeout(600);
 ok(await p.locator('#mbox img[alt*="QR"]').count()>=1&&await p.locator('#mbox :text("ABCDSECRET")').count()>=1,'QR code et clé affichés');
 ok(await p.locator('#qrSm img').count()===1&&await p.locator('#qrSt img').count()===1,'deux QR codes (appareil photo + standard)');
 await p.click('#qrSw');ok(await p.locator('#qrSm').isVisible(),'bascule vers le code appareil photo');await p.click('#qrSw');
 ok(await p.evaluate(()=>{const i=document.querySelector('#mbox img');return new Promise(r=>{if(i.complete)r(i.naturalWidth>0);else{i.onload=()=>r(true);i.onerror=()=>r(false)}})}),'image du QR code chargée');
 await p.fill('#mbox [name=code]','000000');await p.click('#mbox button[type=submit]');await p.waitForTimeout(500);
 ok(await p.locator('#mfErr:visible').count()===1,'mauvais code refusé');
 await p.fill('#mbox [name=code]','123456');await p.click('#mbox button[type=submit]');await p.waitForTimeout(900);
 ok(await p.locator('.okm:text("activée")').count()>=1,'activation réussie');
 await p.waitForTimeout(500);ok(await p.locator('[data-act=mfaOff]').count()===1,'état : activée');
 /* déconnexion puis connexion avec code */
 await p.evaluate(()=>A.logout());await p.waitForTimeout(500);
 await login();
 ok(await p.locator('#mbox [name=code]').count()===1,'le code est demandé à la connexion');
 ok(await p.evaluate(()=>localStorage.getItem('notia_sb_tokens'))===null,'aucun jeton enregistré avant le code');
 ok(await p.evaluate(()=>!location.hash.startsWith('#app')),'pas d\'accès avant le code');
 await p.fill('#mbox [name=code]','111111');await p.click('#mbox button[type=submit]');await p.waitForTimeout(500);
 ok(await p.locator('#mfErr:visible').count()===1,'mauvais code refusé à la connexion');
 await p.fill('#mbox [name=code]','123 456');await p.click('#mbox button[type=submit]');await p.waitForTimeout(1500);
 ok((await p.evaluate(()=>location.hash)).startsWith('#app'),'connecté après le bon code: '+await p.evaluate(()=>location.hash));
 await p.evaluate(()=>go('app-profil'));await p.waitForTimeout(900);
 if(await p.locator('.avp').count())await p.evaluate(()=>closeModal());await p.click('[data-act=mfaOff]');await p.waitForTimeout(400);await p.click('#qy');await p.waitForTimeout(900);
 ok(MF.length===0,'désactivation (facteur supprimé)');
 console.log('erreurs page:',errs.filter(e=>!/Failed to load resource/.test(e)));
 await b.close();
})();
