// Test du bandeau « Installer l'application » (build hébergé simulé).
const fs=require('fs'),path=require('path');const ROOT=path.join(__dirname,'..');let FAIL=0;
const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)FAIL++};
(async()=>{
  const {chromium}=require('playwright');const br=await chromium.launch();
  const tmp=path.join(ROOT,'.tmp-inst.html');
  fs.writeFileSync(tmp,fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace("const SB_URL='',SB_KEY='';","const SB_URL='https://fake.supabase.co',SB_KEY='sb_publishable_x';"));
  const mk=async(ua,touch)=>{const c=await br.newContext({userAgent:ua,serviceWorkers:'block',viewport:{width:420,height:800}});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
    await p.route('https://fake.supabase.co/**',r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));await p.goto('file://'+tmp);await p.waitForTimeout(500);return p};
  // Android sans invite du navigateur : explications manuelles
  let q=await mk('Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile Safari/537.36');
  ok((await q.evaluate(()=>installBanner({}))).includes('installHow'),'Android sans invite : bandeau avec bouton Installer');
  await q.evaluate(()=>A.installHow());ok((await q.locator('#mbox').innerText()).includes('Ajouter à l’écran d’accueil'),'Android : étapes du menu Chrome affichées');
  // Android / Chrome
  let p=await mk('Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile Safari/537.36');
  const user={id:'u',role:'apprenant',nom:'Awa'};
  
  await p.evaluate(()=>{window.__asked=0;instEvt={prompt(){window.__asked++},userChoice:Promise.resolve({outcome:'accepted'})}});
  let h=await p.evaluate(()=>installBanner({}));ok(h.includes('data-act="install"')&&h.includes('Installer'),'Android : bandeau avec bouton Installer');
  await p.evaluate(()=>A.install());ok(await p.evaluate(()=>window.__asked)===1,'Android : l\'invite du navigateur est déclenchée');
  ok(await p.evaluate(()=>installBanner({}))==='' ,'Android : bandeau retiré après installation');
  ok(await p.evaluate(()=>localStorage.getItem('notia_install_off'))==='1','choix mémorisé');
  ok(p.errs.length===0,'Android : aucune erreur JS');
  // iPhone Safari
  p=await mk('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1');
  h=await p.evaluate(()=>installBanner({}));ok(h.includes('data-act="installHow"'),'iPhone : bandeau avec bouton Installer');
  await p.evaluate(()=>A.installHow());ok((await p.locator('#mbox').innerText()).includes('Sur l’écran d’accueil'),'iPhone : étapes affichées');
  await p.evaluate(()=>{closeModal();A.installHide()});ok(await p.evaluate(()=>installBanner({}))==='','iPhone : « × » masque le bandeau');
  // iPhone déjà installé
  p=await mk('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1');
  await p.evaluate(()=>{Object.defineProperty(navigator,'standalone',{value:true,configurable:true})});
  ok(await p.evaluate(()=>installBanner({}))==='','application déjà installée : pas de bandeau');
  // Ordinateur Firefox : rien
  p=await mk('Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0');
  ok(await p.evaluate(()=>installBanner({}))==='','navigateur sans installation : pas de bandeau');
  // Démo : rien
  const d=await(await br.newContext()).newPage();await d.goto('file://'+path.join(ROOT,'demo.html'));await d.waitForTimeout(400);
  await d.evaluate(()=>{instEvt={}});ok(await d.evaluate(()=>installBanner({}))==='','démo : pas de bandeau');
  await br.close();fs.unlinkSync(tmp);console.log('FAIL='+FAIL);process.exit(FAIL?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
