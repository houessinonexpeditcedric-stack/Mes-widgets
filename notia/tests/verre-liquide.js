// Verre liquide (démonstration) : décor sur toutes les pages, rien au repos, bulle, repli sans WebGL, réglage d'apparence, papier blanc, site réel intact
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const url='file://'+path.resolve(__dirname,'../demo.html');let fail=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)fail=1};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const errs=[],page=async(o,init)=>{const p=await(await b.newContext(o)).newPage();p.on('pageerror',e=>errs.push(e.message));if(init)await p.addInitScript(init);return p};
  const p=await page({viewport:{width:1200,height:800}});await p.goto(url);
  const deco=()=>p.waitForFunction(()=>_lq&&_lq.ok&&document.querySelector('body>.lqcv')&&_lq.cv.width>300,null,{timeout:20000}).then(()=>true,()=>false);
  ok('décor dessiné sur l\'accueil',await deco());
  await p.goto(url+'#connexion');await deco();await p.waitForTimeout(400);
  const q=p.locator('.lqb'),a=await q.boundingBox();await p.mouse.move(a.x+50,a.y+50);await p.mouse.down();await p.mouse.move(a.x+150,a.y+10,{steps:4});await p.mouse.up();
  const c=await q.boundingBox();ok('la bulle se déplace',Math.abs(c.x-a.x-100)<3&&Math.abs(c.y-a.y+40)<3);
  await p.click('[data-e="awa@exemple.fr"]');await p.waitForSelector('.shell');
  for(const r of ['app-tableau','app-cours','app-planning','app-presence','app-messages','app-profil']){await p.evaluate(r=>{location.hash=r},r);await p.waitForTimeout(250);ok('décor et cadres en verre : '+r,await p.evaluate(()=>!!document.querySelector('body>.lqcv')&&/, 0\.2\)/.test(getComputedStyle(document.querySelector('.card,.msgs')).backgroundColor)))}
  await p.evaluate(()=>{location.hash='app-planning'});await p.waitForTimeout(6000);
  await p.evaluate(()=>{window.__n=0;const f=_lq.gl.drawArrays.bind(_lq.gl);_lq.gl.drawArrays=(...x)=>{window.__n++;f(...x)}});await p.waitForTimeout(1500);ok('aucun redessin au repos (pas de clignotement)',await p.evaluate(()=>window.__n)<=1);
  await p.evaluate(()=>{window.__n=0;window.scrollTo(0,300)});await p.waitForTimeout(500);ok('le verre suit le défilement',await p.evaluate(()=>window.__n)>=1);
  await p.evaluate(()=>{ui.vie='releve';location.hash='app-vie'});await p.waitForTimeout(600);ok('relevé officiel sur papier blanc',await p.evaluate(()=>{const r=document.querySelector('.rel');return !!r&&getComputedStyle(r).backgroundColor==='rgb(255, 255, 255)'&&getComputedStyle(r).color==='rgb(27, 36, 51)'}));
  await p.evaluate(()=>{location.hash='app-profil'});await p.waitForTimeout(300);await p.click('[data-act=look][data-v=sobre]');await p.waitForTimeout(300);ok('« Sobre » retire le décor',await p.evaluate(()=>!document.querySelector('.lqcv')&&getComputedStyle(document.querySelector('.card')).backgroundColor==='rgb(255, 255, 255)'));
  await p.click('[data-act=look][data-v=liquide]');await p.waitForTimeout(400);ok('« Verre liquide » le remet',await p.evaluate(()=>!!document.querySelector('.lqcv')));
  const m=await page({viewport:{width:412,height:860},hasTouch:true,isMobile:true},()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...x){return t==='webgl2'?null:g.call(this,t,...x)}});
  await m.goto(url+'#connexion');await m.waitForTimeout(500);
  ok('sans WebGL : image fixe et cadre transparent',await m.evaluate(()=>!document.querySelector('.lqcv')&&/url\(/.test(getComputedStyle(document.documentElement).backgroundImage)&&/, 0\.2\)/.test(getComputedStyle(document.querySelector('.card')).backgroundColor)));
  ok('pas de débordement sur téléphone',await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const site=fs.readFileSync(path.resolve(__dirname,'../../docs/index.html'),'utf8');ok('site de l\'école : rien du verre liquide',!/LQ_IMG|data-liq|lqcv/.test(site)&&/const DEMO=false/.test(site));
  ok('aucune erreur JavaScript '+errs.join(' | '),!errs.length);await b.close();process.exit(fail);
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
