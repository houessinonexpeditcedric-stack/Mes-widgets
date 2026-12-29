// (exclus : .hp-eye = petits titres orange de l'accueil, inchangés ; .rel = documents sur papier blanc, inchangés ; .eye = bouton posé sur un champ blanc)
// Démonstration « Verre liquide » : contraste de tous les textes, sur toutes les pages de tous les rôles (fond le plus défavorable : zone claire du décor)
const {chromium}=require('playwright'),path=require('path');const U='file://'+path.resolve(__dirname,'../demo.html');
const audit=()=>{const P=c=>{const m=(c||'').match(/[\d.]+/g);return m?[+m[0],+m[1],+m[2],m[3]===undefined?1:+m[3]]:[0,0,0,0]},ov=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])),L=c=>{const f=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
  const out={},w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){const t=n.nodeValue.trim(),e=n.parentElement;if(!t||!/[\p{L}\d]/u.test(t)||e.closest('.rel,.eye,.hp-eye,script,style,option,[aria-hidden=true] canvas'))continue;const r=e.getBoundingClientRect(),cs=getComputedStyle(e);if(!r.width||!r.height||cs.visibility==='hidden'||cs.opacity==='0')continue;
    const ch=[];let x=e,base=document.querySelector('.hp-hero')?[112,118,82]:[168,214,206];for(;x;x=x.parentElement){const s=getComputedStyle(x),b=P(s.backgroundColor);if(/gradient/.test(s.backgroundImage)&&s.webkitBackgroundClip!=='text'){const g=s.backgroundImage.match(/rgba?\([^)]*\)/g);if(g){const c=P(g[0]);if(c[3]>.3)ch.push(c)}}if(b[3])ch.push(b);if(ch.length&&ch[ch.length-1][3]>=.99)break}
    for(let i=ch.length;i--;)base=ov(ch[i],base);let fg=P(cs.color);if(e instanceof SVGElement&&cs.fill!=='none')fg=P(cs.fill);if(!fg[3])continue;fg=ov(fg,base);
    const a=L(fg),b=L(base),k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05),big=parseFloat(cs.fontSize)>=22||(parseFloat(cs.fontSize)>=18&&+cs.fontWeight>=700);
    if(k<(big?2.8:3.8)&&!e.closest(':disabled')){const key=(e.closest('[class]')?.className?.baseVal??e.closest('[class]')?.className)+'|'+e.tagName+'|'+cs.color+' sur '+base.map(Math.round);(out[key]=out[key]||[k.toFixed(1),t.slice(0,30)])}}
  return Object.entries(out).map(([k,v])=>k+' '+v.join(' '))};
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']}),all={},errs=[];let N=0;
  const add=(where,l)=>{N++;l.forEach(x=>{(all[x]=all[x]||[]).push(where)})};
  const run=async(em,mobile)=>{const p=await(await b.newContext({viewport:mobile?{width:412,height:860}:{width:1200,height:850}})).newPage();p.on('pageerror',e=>errs.push(em+' '+e.message));await p.goto(U+'#connexion');await p.waitForTimeout(500);
    if(!em){for(const r of ['connexion','inscription','mdp-oublie','confidentialite','indicateurs','']){await p.evaluate(r=>{location.hash=r},r);await p.waitForTimeout(250);add(r||'accueil',await p.evaluate(audit))}return}
    await p.click(`[data-e="${em}"]`);await p.waitForSelector('.shell');const L=await p.evaluate(()=>navOf(me()).map(n=>n[0]));
    for(const r of L){await p.evaluate(r=>{closeModal();location.hash=r},r);await p.waitForTimeout(300);add(r,await p.evaluate(audit));if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+r+(mobile?'_m':'')+'.png'});
      // onglets et fenêtres de la page
      const acts=await p.evaluate(()=>[...new Set([...document.querySelectorAll('.main [data-act]')].filter(e=>e.offsetWidth&&!/logout|del|Del|print|Dl|dl|export|Export|suppr|prep|send|look|menu|reset|Tpl|purge/i.test(e.dataset.act)).map(e=>e.dataset.act))].slice(0,14));
      for(const a of acts){await p.evaluate(r=>{closeModal();location.hash=r},r);const ok=await p.evaluate(a=>{const e=[...document.querySelectorAll('.main [data-act="'+a+'"]')].find(e=>e.offsetWidth);if(!e)return 0;e.click();return 1},a);if(ok){await p.waitForTimeout(180);add(r+'>'+a,await p.evaluate(audit))}}}
    await p.context().close()};
  const J=[[''],['awa@exemple.fr'],['formateur@ecole.fr'],['admin@ecole.fr'],['rh@ecole.fr'],['commercial@ecole.fr'],['autre@ecole.fr'],['awa@exemple.fr',1]];
  await Promise.all([0,1,2].map(async()=>{while(J.length){const j=J.shift();await run(...j).catch(e=>errs.push(j+' '+e.message.split('\n')[0]))}}));
  const K=Object.entries(all);K.forEach(([k,v])=>console.log('FAIL '+k+'   ['+v.length+'x '+v.slice(0,2)+']'));console.log(N+' écrans contrôlés, '+K.length+' textes peu lisibles');errs.forEach(e=>console.log('FAIL erreur',e));await b.close();process.exit(K.length||errs.length?1:0)})();
