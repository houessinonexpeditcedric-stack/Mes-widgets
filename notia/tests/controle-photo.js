// Test navigateur : contrôle d'un document par PHOTO (lecture OCR) sur la page de vérification (demo.html servi en http).
// Prérequis : playwright, pdftoppm, python3 + Pillow. Usage : NODE_PATH=$(npm root -g) node tests/controle-photo.js
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');const {execSync}=require('child_process');
const ROOT=path.resolve(__dirname,'..'),TMP=fs.mkdtempSync('/tmp/photo-');
let fail=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)fail++};
const MIME={'.html':'text/html','.js':'text/javascript','.gz':'application/gzip','.png':'image/png','.webmanifest':'application/json'};
const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
const photo=(pdf,out)=>execSync(`pdftoppm -r 130 -png -f 1 -l 1 ${pdf} ${TMP}/p && python3 - <<'PY'
from PIL import Image,ImageFilter
import glob
im=Image.open(glob.glob('${TMP}/p-*.png')[0]).convert('RGB')
bg=Image.new('RGB',(im.width+200,im.height+200),(70,60,50));bg.paste(im,(100,100))
bg=bg.rotate(1.6,resample=Image.BICUBIC,fillcolor=(70,60,50)).filter(ImageFilter.GaussianBlur(0.8));bg.save('${out}',quality=72)
PY`,{shell:'/bin/bash'});
(async()=>{
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const U=`http://127.0.0.1:${srv.address().port}/demo.html`;
const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:1000},acceptDownloads:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(U+'#connexion');await p.waitForTimeout(500);
const em=await p.evaluate(()=>db.users.find(x=>x.role==='admin').email);await p.click(`[data-e="${em}"]`);await p.waitForTimeout(600);
const id=await p.evaluate(()=>db.users.find(x=>x.role==='apprenant'&&x.valide).id);
await p.evaluate(id=>A.viewRel({dataset:{id}}),id);await p.waitForTimeout(400);
const [d]=await Promise.all([p.waitForEvent('download'),p.click('#mbox [data-act=pdf]')]);await d.saveAs(TMP+'/o.pdf');
const gen=await p.evaluate(id=>String(Number(general(id)).toFixed(2)).replace('.',','),id);
const hx=s=>Buffer.from(s).toString('hex');fs.writeFileSync(TMP+'/f.pdf',Buffer.from(fs.readFileSync(TMP+'/o.pdf').toString('latin1').split(hx(gen)).join(hx('19,99')),'latin1'));
photo(TMP+'/o.pdf',TMP+'/o.jpg');photo(TMP+'/f.pdf',TMP+'/f.jpg');
const url=execSync(`python3 ${ROOT}/tests/qr_decode.py ${TMP}/o.pdf`).toString().trim().replace(/^file:.*demo\.html/,U);
await p.evaluate(()=>closeModal());await p.goto(url);await p.waitForTimeout(800);
const run=async f=>{await p.setInputFiles('#vcFile',f);await p.waitForSelector('.vv',{timeout:120000});await p.waitForTimeout(200);return p.innerText('.vchk')};
let t=await run(TMP+'/o.jpg');ok('photo du document d\'origine → « Conforme »',t.includes('✓ Conforme')&&t.includes('Moyenne générale : '+gen));
t=await run(TMP+'/f.jpg');ok('photo d\'un document falsifié → « Différences constatées » avec le détail',t.includes('✗ Différences constatées')&&t.includes('19,99')&&t.includes(gen+' / 20'));
const blank=TMP+'/b.png';execSync(`python3 -c "from PIL import Image;Image.new('RGB',(800,1000),(255,255,255)).save('${blank}')"`);
t=await run(blank);ok('image sans texte → « Lecture impossible »',t.includes('Lecture impossible'));
ok('bouton « Prendre une photo » présent',(await p.locator('#vcFile2').count())===1);
ok('aucune erreur JavaScript '+JSON.stringify(errs),errs.length===0);
await b.close();srv.close();console.log('FAIL='+fail);process.exit(0)})();
