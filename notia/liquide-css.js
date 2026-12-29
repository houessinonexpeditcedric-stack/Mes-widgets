// Calcule les couleurs « verre liquide » (démonstration) à partir de la feuille de style de index.html,
// et les écrit entre les repères LIQ. À relancer après un changement de couleurs : node liquide-css.js
const fs=require('fs'),f=__dirname+'/index.html';let html=fs.readFileSync(f,'utf8');
const A='/* LIQ-AUTO> */',Z='/* <LIQ-AUTO */';const css=html.slice(html.indexOf('<style>')+7,html.indexOf('/* LIQ> */')).replace(/\/\*[\s\S]*?\*\//g,'');
const hex=h=>{h=h.slice(1);if(h.length<6)h=[...h].slice(0,3).map(x=>x+x).join('');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16))};
const parse=v=>{let m;if(/^#[0-9a-f]{3,6}$/i.test(v))return [...hex(v),1];if(m=v.match(/^rgba?\(([^)]+)\)$/)){const a=m[1].split(',').map(Number);return [a[0],a[1],a[2],a[3]??1]}return v==='white'?[255,255,255,1]:null};
const hsl=([r,g,b])=>{r/=255;g/=255;b/=255;const M=Math.max(r,g,b),m=Math.min(r,g,b),l=(M+m)/2,d=M-m;if(!d)return [0,0,l];const s=d/(1-Math.abs(2*l-1)),h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;return [Math.round(h*60),s,l]};
const bg=v=>{if(v==='var(--p)')return '#177873';if(v==='var(--g)')return '#157f3b';if(v==='var(--r)')return '#c62828';if(v==='var(--teal)')return '#177873';
  const c=parse(v);if(!c)return null;const [h,s,l]=hsl(c);if(l<.8||c[3]<.3)return null;return (s<.25||l>.955||(h>150&&h<215))?(l===1?'rgba(255,255,255,.07)':'rgba(255,255,255,.1)'):`hsla(${h},75%,58%,.2)`};
const fg=v=>{const c=parse(v);if(!c)return null;const [h,s,l]=hsl(c);if(l>.52||c[3]<.5)return null;return s<.32||(h>200&&h<240)?(l<.3?'var(--tx)':'var(--mu)'):`hsl(${h},85%,80%)`};
const bd=v=>{const c=parse(v);if(!c)return null;const [h,s,l]=hsl(c);if(l<.62||c[3]<.4)return null;return s>.4&&!(h>150&&h<230)?`hsla(${h},75%,65%,.55)`:'rgba(255,255,255,.2)'};
const split=(s,ch)=>{const o=[];let d=0,q='',c='';for(const x of s){if(q){if(x===q)q=''}else if(x==='"'||x==="'")q=x;else if(x==='(')d++;else if(x===')')d--;if(x===ch&&!d&&!q){o.push(c);c=''}else c+=x}o.push(c);return o};
const COL=/#[0-9a-fA-F]{3,6}\b|rgba?\([^)]*\)|var\(--[\w-]+\)|\bwhite\b/;
const skip=/\.rel\b|\.stamp|\.ldg|\.splash|#nbar|\.spin|:root|not\(\[data-look|\.lq|\.hp-|\.pvwrap|\.logo|::-webkit|\.av\b|^input|^select|^textarea|canvas|\.sig|\.pcode img|\.qr/;
const out=[];
(function walk(s,wrap){let i=0;while(i<s.length){const o=s.indexOf('{',i);if(o<0)break;const sel=s.slice(i,o).trim();let d=1,j=o+1,q='';for(;d&&j<s.length;j++){const x=s[j];if(q){if(x===q)q=''}else if(x==='"'||x==="'")q=x;else if(x==='{')d++;else if(x==='}')d--}
  const body=s.slice(o+1,j-1);i=j;
  if(sel[0]==='@'){if(/^@media(?!.*print)/.test(sel))walk(body,sel);else if(/^@supports/.test(sel)&&/blur/.test(sel))walk(body,wrap);continue}
  const D={};split(body,';').forEach(x=>{const k=x.indexOf(':');if(k>0)D[x.slice(0,k).trim()]=x.slice(k+1).replace('!important','').trim()});
  const r=[],bv=D['background-color']||D.background,bm=bv&&!/gradient|url/.test(bv)&&bv.match(COL),nb=bm&&bg(bm[0]);
  if(nb)r.push('background-color:'+nb);
  // le texte sombre posé sur un fond vif conservé (orange…) reste sombre
  const keeps=bv&&!nb&&(bm&&(bm[0]==='var(--or)'||bm[0]==='var(--gold)'||(parse(bm[0])&&parse(bm[0])[3]>.5))||/gradient/.test(bv));
  if(D.color&&!keeps){const c=fg(D.color);if(c)r.push('color:'+c)}
  for(const k in D)if(/^border(-(top|left|right|bottom))?(-color)?$/.test(k)){const m=D[k].match(COL),n=m&&bd(m[0]);if(n)r.push((k.endsWith('color')?k:k+'-color')+':'+n)}
  if(!r.length)continue;
  const ss=split(sel,',').map(x=>x.trim()).filter(x=>x&&!skip.test(x)).map(x=>{x=x.replace(/^html\[data-look=sobre\]\s*/,'');if(/^(html|body)/.test(x)||!x)return '';const p=x.match(/(::?(before|after|placeholder|marker))$/);const b=p?x.slice(0,-p[0].length):x;return 'html[data-liq][data-look] '+b+':not(:where(.rel,.rel *))'+(p?p[0]:'')}).filter(Boolean);
  if(ss.length)out.push([wrap,ss.join(',')+'{'+r.map(x=>x+'!important').join(';')+'}']);
}})(css,'');
let t='',w='';for(const [k,x] of out){if(k!==w){if(w)t+='}\n';if(k)t+=k+'{\n';w=k}t+=x+'\n'}if(w)t+='}\n';
const a=html.indexOf(A),z=html.indexOf(Z);if(a<0||z<a)throw Error('repères LIQ-AUTO absents');
html=html.slice(0,a+A.length)+'\n'+t+html.slice(z);fs.writeFileSync(f,html);console.log(out.length+' règles');
