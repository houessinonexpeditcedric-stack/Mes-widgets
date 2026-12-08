const {chromium}=require('playwright');
const U='https://mock.supabase.test';
const T={profiles:[],settings:[],modules:[],evals:[],apps:[],codes:[],archive_rows:[],docs:[],cours:[],seances:[],log:[]};
const auth=[]; // {id,email,pw}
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
  if(path==='/auth/v1/signup'){if(auth.some(a=>a.email===body.email))return J({error_code:'user_already_exists',msg:'exists'},422);
    const a={id:nid(),email:body.email,pw:body.password};auth.push(a);const md=body.data||{};
    const first=!T.profiles.length;
    T.profiles.push({id:a.id,email:a.email,role:first?'admin':(md.demande||'apprenant'),statut:first?'actif':'en_attente',data:{prenom:md.prenom,nomfam:md.nomfam,nom:md.nom,fonction:md.fonction,valide:false,demande:md.demande}});
    return J(sess(a))}
  if(path==='/auth/v1/token'){const a=auth.find(x=>x.email===body.email&&x.pw===body.password);if(!a)return J({error_code:'invalid_credentials',msg:'bad'},400);return J(sess(a))}
  if(path==='/auth/v1/logout')return J({});
  if(path==='/auth/v1/user'&&m==='PUT'){const a=auth.find(x=>x.id===uidTok);a.pw=body.password;return J({id:a.id})}
  if(path==='/auth/v1/user'&&m==='GET'){const a=auth.find(x=>x.id===uidTok);return J({id:a.id,email:a.email})}
  if(path==='/auth/v1/recover')return J({});
  if(path==='/rest/v1/rpc/needs_setup')return J(!T.profiles.length);
  if(path==='/rest/v1/rpc/check_code'){const c=T.codes.find(c=>c.code===body.p_code);return J(c?{formation:c.data.formation}:null)}
  if(path==='/rest/v1/rpc/admin_create_user'){const a={id:nid(),email:body.p_email,pw:body.p_password};if(auth.some(x=>x.email===a.email))return J({message:'EMAIL_UTILISE'},400);auth.push(a);T.profiles.push({id:a.id,email:a.email,role:body.p_role,statut:'actif',data:{...body.p_data,valide:false}});return J(a.id)}
  if(path==='/rest/v1/rpc/admin_set_password'){auth.find(x=>x.id===body.p_user).pw=body.p_password;return J(null)}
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
 // build site file with mock url
 const fs=require('fs');let h=fs.readFileSync('/home/user/Mes-widgets/notia/index.html','utf8').replace("const SB_URL='',SB_KEY='';","const SB_URL='"+U+"',SB_KEY='sb_publishable_x';");
 fs.writeFileSync('/tmp/site.html',h);
 await p.goto('file:///tmp/site.html');
 await p.waitForFunction(()=>{try{return !!db.settings}catch(e){return false}});
 const ok=(c,msg)=>console.log((c?'OK  ':'FAIL')+' '+msg);
 await p.goto('file:///tmp/site.html#connexion');await p.reload();await p.waitForTimeout(500);
 ok(await p.locator('text=Première utilisation').count()>0,'page première utilisation');
 await p.fill('[name=prenom]','Anne');await p.fill('[name=nom]','Directrice');await p.fill('[name=email]','dir@x.fr');await p.fill('[name=pwd]','motdepasse1');await p.fill('[name=pwd2]','motdepasse1');
 await p.click('form[data-form=setup] button');await p.waitForTimeout(1500);
 console.log('ERR',await p.evaluate(()=>ui.err),log.slice(-8));ok(await p.evaluate(()=>location.hash)==='#adm-accueil','admin connecté après setup: '+await p.evaluate(()=>location.hash));
 ok(T.settings.some(s=>s.key==='main'),'settings main poussé');
 ok(T.profiles[0].role==='admin','profil admin');
 // module creation via UI action code
 await p.evaluate(()=>{db.modules.push({id:'m1',nom:'Algo',coef:2,formateurId:null,annee:'',formations:[]});save()});await p.waitForTimeout(1200);
 ok(T.modules.length===1&&T.modules[0].data.nom==='Algo','module poussé');
 // simpler: direct RPC through app functions
 const id=await p.evaluate(async()=>{return await rpc('admin_create_user',{p_email:'awa@x.fr',p_password:'awa12345',p_role:'apprenant',p_data:{prenom:'Awa',nomfam:'D',nom:'Awa D',groupe:'BTS',annee:'1re année'}})});
 await p.evaluate(async()=>{await pull()});
 ok(await p.evaluate(()=>db.users.length)===2,'pull voit 2 profils');
 // eval
 await p.evaluate(()=>{const a=db.users.find(u=>u.role==='apprenant');db.evals.push({id:'e1',apprenantId:a.id,moduleId:'m1',nom:'CC1',note:14,max:20,note20:14,ay:curAy(),date:'2026-11-01',pub:false});save()});await p.waitForTimeout(1200);
 ok(T.evals.length===1&&T.evals[0].pub===false&&T.evals[0].apprenant_id===id,'eval poussée (brouillon)');
 await p.evaluate(()=>{db.evals[0].pub=true;save()});await p.waitForTimeout(1200);ok(T.evals[0].pub===true,'publication');
 await p.evaluate(()=>{db.evals=[];save()});await p.waitForTimeout(1200);ok(T.evals.length===0,'suppression');
 // doc with file
 await p.evaluate(()=>{db.docs.push({id:'d1',nom:'Règlement',cat:'x',aud:'tous',name:'a.pdf',size:3,data:'data:application/pdf;base64,QUJD',date:'2026-01-01',by:'Dir'});save()});await p.waitForTimeout(1200);
 ok(T.docs[0].file_data==='data:application/pdf;base64,QUJD'&&!('data' in T.docs[0].data&&T.docs[0].data.data),'doc: fichier dans file_data, pas dans data');
 await p.evaluate(async()=>{await pull()});
 ok(await p.evaluate(()=>db.docs[0].data===undefined&&db.docs[0].hasFile),'doc rechargé sans fichier (lazy)');
 await p.evaluate(async()=>{await ensureFile('docs',db.docs[0])});ok(await p.evaluate(()=>db.docs[0].data.startsWith('data:')),'ensureFile récupère le fichier');
 // log
 await p.evaluate(()=>{logAct('Test','x');save()});await p.waitForTimeout(1200);ok(T.log.length>=1,'journal poussé');
 // logout & login as student
 await p.evaluate(()=>A.logout());await p.waitForTimeout(500);
 ok(await p.evaluate(()=>db.users.length)===0,'données purgées à la déconnexion');
 await p.goto('file:///tmp/site.html#connexion');await p.reload();await p.waitForTimeout(600);
 ok(await p.locator('text=Mot de passe oublié').count()>0,'lien mot de passe oublié');
 await p.fill('form[data-form=login] [name=email]','awa@x.fr');await p.fill('form[data-form=login] [name=pwd]','awa12345');await p.click('form[data-form=login] button');await p.waitForTimeout(1200);
 ok((await p.evaluate(()=>location.hash)).startsWith('#app'),'étudiant connecté: '+await p.evaluate(()=>location.hash));
 // signup pending
 await p.evaluate(()=>A.logout());await p.waitForTimeout(300);
 T.codes.push({id:'c1',code:'ABCD-1234',data:{formation:'BTS',annee:'1re année',actif:true,max:0,uses:0}});
 await p.goto('file:///tmp/site.html#inscription');await p.reload();await p.waitForTimeout(500);
 await p.fill('form[data-form=signup] [name=prenom]','Zoé');await p.fill('form[data-form=signup] [name=nom]','N');await p.fill('form[data-form=signup] [name=email]','zoe@x.fr');await p.fill('[name=code]','abcd-1234');await p.fill('[name=pwd]','zoe12345');await p.fill('[name=pwd2]','zoe12345');
 await p.click('form[data-form=signup] button');await p.waitForTimeout(1000);
 ok(T.profiles.some(x=>x.email==='zoe@x.fr'&&x.statut==='en_attente'),'inscription -> en attente');
 await p.fill('form[data-form=login] [name=email]','zoe@x.fr');await p.fill('form[data-form=login] [name=pwd]','zoe12345');await p.click('form[data-form=login] button');await p.waitForTimeout(1000);
 ok(await p.locator('text=en attente').count()>0,'connexion refusée (en attente)');
 // recovery
 await p.goto('about:blank');await p.goto('file:///tmp/site.html#access_token=tk_'+auth[1].id+'&refresh_token=r&expires_in=3600&type=recovery');await p.waitForTimeout(800);
 console.log('DBG',await p.evaluate(()=>[location.hash,ui.err,ui.recovery,JSON.stringify(tok)]),log.slice(-3));ok(await p.locator('text=Nouveau mot de passe').count()>0,'page nouveau mot de passe');
 await p.fill('[name=pwd]','neuf12345');await p.fill('[name=pwd2]','neuf12345');await p.click('form[data-form=newPwd] button');await p.waitForTimeout(800);
 ok(auth[1].pw==='neuf12345','mot de passe mis à jour');
 console.log('erreurs page:',errs.filter(e=>!/Failed to load resource/.test(e)));
 await b.close();
})();
