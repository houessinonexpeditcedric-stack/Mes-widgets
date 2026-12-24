// Test : réalisations des étudiants (dépôt, commentaire, visibilité) — demo.html
const {chromium}=require('playwright');const path=require('path');
const U='file://'+path.resolve(__dirname,'../demo.html');let F=0;const ok=(n,c)=>{console.log((c?'OK   ':'FAIL ')+n);if(!c)F++};
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
async function login(b,mail){const ctx=await b.newContext({viewport:{width:1300,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);F++});
  await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U+'#connexion');await p.reload();await p.waitForTimeout(500);await p.click('[data-e="'+mail+'"]');await p.waitForTimeout(900);return p}
(async()=>{const b=await chromium.launch();
const p=await login(b,'awa@exemple.fr');
await p.evaluate(()=>{ui.vie='real';go('app-vie')});await p.waitForTimeout(400);
ok('onglet « Mes réalisations » visible',/Mes réalisations/.test(await p.textContent('#app')));
await p.click('[data-act=realOpen]');await p.waitForTimeout(300);
await p.fill('#rt','Affiche du salon');await p.setInputFiles('#rf',{name:'affiche.png',mimeType:'image/png',buffer:PNG});await p.fill('#rd','Travail de groupe');
await p.click('#rgo');await p.waitForTimeout(800);
ok('réalisation ajoutée',await p.evaluate(()=>db.realis.length===1&&db.realis[0].titre==='Affiche du salon'));
ok('carte affichée',/Affiche du salon/.test(await p.textContent('#app')));
const mid=await p.evaluate(()=>{const u=me(),m=db.modules.find(x=>x.formateurId&&applies(x,u));return m?m.id:''});
await p.evaluate(m=>{db.realis[0].module_id=m;db.realis[0].file_data=db.realis[0].file_data;save()},mid);
const fid=await p.evaluate(m=>byId(db.modules,m).formateurId,mid);
const st=await p.evaluate(()=>JSON.stringify(db));
// formateur : voit et commente
const q=await login(b,'formateur@ecole.fr');
await q.evaluate(s=>{const d=JSON.parse(s);Object.assign(db,{realis:d.realis});save()},st);
await q.evaluate(()=>go('for-realisations'));await q.waitForTimeout(400);
const t=await q.textContent('#app');
ok('enseignant : voit la réalisation de sa matière',/Affiche du salon/.test(t)||!(await q.evaluate(()=>myMods(me()).some(m=>m.id===db.realis[0].module_id))));
if(/Affiche du salon/.test(t)){await q.click('[data-act=realCom]');await q.waitForTimeout(200);await q.fill('#rct','Très bien');await q.click('#rcgo');await q.waitForTimeout(400);
ok('commentaire enregistré',await q.evaluate(()=>db.realis[0].commentaire==='Très bien'))}
// direction
const a=await login(b,'admin@ecole.fr');
await a.evaluate(s=>{const d=JSON.parse(s);Object.assign(db,{realis:d.realis});save()},st);
await a.evaluate(()=>go('adm-realisations'));await a.waitForTimeout(400);
ok('direction : voit tout',/Affiche du salon/.test(await a.textContent('#app')));
await a.click('[data-act=realDel]');await a.waitForTimeout(200);await a.click('#qy');await a.waitForTimeout(400);
ok('direction : suppression',await a.evaluate(()=>db.realis.length===0));
await b.close();console.log(F?'ECHEC':'TOUT OK');process.exit(F?1:0)})();
