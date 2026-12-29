// Verre liquide de l'accueil et de la connexion : décor dessiné, bulle déplaçable, repli sans WebGL, rien sur les pages de travail
const {chromium}=require('playwright'),path=require('path');
const url='file://'+path.resolve(__dirname,'../demo.html');let fail=0;const ok=(n,c)=>{console.log((c?'OK   ':'ÉCHEC ')+n);if(!c)fail=1};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const errs=[],page=async(o,init)=>{const p=await(await b.newContext(o)).newPage();p.on('pageerror',e=>errs.push(e.message));if(init)await p.addInitScript(init);return p};
  const p=await page({viewport:{width:1200,height:800}});await p.goto(url);
  await p.waitForSelector('.hp-hero.on',{timeout:15000});ok('décor dessiné sur l\'accueil',await p.locator('.hp-hero .lqcv').isVisible());
  await p.evaluate(()=>{window.__n=0;const f=lqDraw;lqDraw=function(){window.__n++;return f()}});await p.waitForTimeout(1200);
  ok('aucun redessin au repos (pas de clignotement)',await p.evaluate(()=>window.__n)<=1);
  await p.goto(url+'#connexion');await p.waitForSelector('.lqa.on',{timeout:15000});
  const q=p.locator('.lqb'),a=await q.boundingBox();await p.mouse.move(a.x+50,a.y+50);await p.mouse.down();await p.mouse.move(a.x+150,a.y+10,{steps:4});await p.mouse.up();
  const c=await q.boundingBox();ok('la bulle se déplace',Math.abs(c.x-a.x-100)<3&&Math.abs(c.y-a.y+40)<3);
  for(const r of ['inscription','mdp-oublie']){await p.evaluate(x=>{location.hash=x},r);await p.waitForTimeout(500);ok('verre sur '+r,await p.locator('.lqa.on .card').isVisible());if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+r+'.png',fullPage:true})}
  await p.evaluate(()=>{location.hash='confidentialite'});await p.waitForTimeout(400);ok('page de texte inchangée',await p.locator('.lqs').count()===0);
  await p.evaluate(()=>{location.hash='connexion'});await p.waitForTimeout(400);await p.getByText('Étudiant',{exact:true}).first().click();await p.waitForSelector('.shell');ok('connexion possible, pages de travail sans décor',await p.locator('.lqs,.lqcv').count()===0);
  const m=await page({viewport:{width:412,height:860},hasTouch:true,isMobile:true},()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...x){return t==='webgl2'?null:g.call(this,t,...x)}});
  await m.goto(url+'#connexion');await m.waitForSelector('.lqa');await m.waitForTimeout(500);
  ok('sans WebGL : panneau visible et sombre',await m.evaluate(()=>!document.querySelector('.lqa.on')&&getComputedStyle(document.querySelector('.lqa .card')).backgroundColor==='rgba(6, 58, 55, 0.55)'));
  ok('pas de débordement sur téléphone',await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(process.env.SHOT)await m.screenshot({path:process.env.SHOT+'nogl.png'});
  ok('aucune erreur JavaScript '+errs.join(' | '),!errs.length);await b.close();process.exit(fail);
})().catch(e=>{console.log('ÉCHEC',e.message);process.exit(1)});
