// Tests des notifications push : fonction Edge (Deno simulé), service worker (vm), carte du profil (navigateur).
// Usage : NODE_PATH=$(npm root -g) node tests/push.js    (web-push installé dans /tmp/po/wp)
const fs = require('fs'), vm = require('vm'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..');
let FAIL = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) FAIL++; };

(async () => {
  /* ---------- 1. Fonction Edge ---------- */
  require('https').request = (o, cb) => http.request(typeof o === 'string' ? o : { ...o, protocol: 'http:', agent: undefined }, cb); // web-push n'accepte que https : on redirige vers le faux serveur
  const webpush = require('/tmp/po/wp/node_modules/web-push');
  const keys = webpush.generateVAPIDKeys();
  const sent = [];                                // appels « service push » reçus
  const deleted = [];
  let subs = [];
  const mock = http.createServer((req, res) => {
    let b = ''; req.on('data', d => b += d); req.on('end', () => {
      if (req.url.startsWith('/rest/v1/push_subs') && req.method === 'GET') { res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify(subs)); }
      if (req.url.startsWith('/rest/v1/push_subs') && req.method === 'DELETE') { deleted.push(decodeURIComponent(req.url.split('endpoint=eq.')[1])); res.statusCode = 204; return res.end(); }
      if (req.url.startsWith('/push/')) { sent.push(req.url); res.statusCode = req.url.includes('gone') ? 410 : 201; return res.end(); }
      res.statusCode = 404; res.end();
    });
  });
  await new Promise(r => mock.listen(0, r));
  const port = mock.address().port, base = 'http://127.0.0.1:' + port;
  const mkSub = (n) => {
    const c = require('crypto').createECDH('prime256v1'); c.generateKeys();
    return { endpoint: base + '/push/' + n, p256dh: c.getPublicKey('base64url'), auth: require('crypto').randomBytes(16).toString('base64url') };
  };
  const env = { SUPABASE_URL: base, SUPABASE_SERVICE_ROLE_KEY: 'svc', PUSH_SECRET: 'S3', VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey, VAPID_SUBJECT: 'mailto:a@b.fr' };
  let handler;
  global.Deno = { env: { get: k => env[k] }, serve: h => { handler = h; } };
  const src = fs.readFileSync(path.join(ROOT, 'supabase/functions/push/index.ts'), 'utf8')
    .replace('import webpush from "npm:web-push@3.6.7";', 'const webpush = require("/tmp/po/wp/node_modules/web-push");');
  new Function('require', 'Deno', 'fetch', 'Response', src)(require, global.Deno, fetch, Response);
  const call = (rec, hdr = { 'x-push-secret': 'S3' }, method = 'POST') =>
    handler(new Request('http://f/', { method, headers: hdr, body: method === 'POST' ? JSON.stringify({ record: rec }) : undefined }));

  ok((await call({}, {})).status === 403, 'sans secret : 403');
  ok((await call({}, { 'x-push-secret': 'faux' })).status === 403, 'mauvais secret : 403');
  ok((await call({}, undefined, 'GET')).status === 405, 'GET : 405');
  ok((await handler(new Request('http://f/', { method: 'POST', headers: { 'x-push-secret': 'S3' }, body: 'pas du json' }))).status === 400, 'corps invalide : 400');
  subs = [mkSub('ok1'), mkSub('ok2'), mkSub('gone1')];
  let r = await call({ user_id: 'u1', kind: 'sent', data: {} });
  ok((await r.json()).sent === 0 && sent.length === 0, 'kind=sent : rien envoyé');
  r = await call({ user_id: 'u1', kind: 'doc', lu: true, data: {} });
  ok((await r.json()).sent === 0 && sent.length === 0, 'déjà lu : rien envoyé');
  r = await call({ id: 'i1', user_id: 'u1', kind: 'message', n: 1, data: { deNom: 'Marianne D', sujet: 'Réunion', corps: 'SECRET-CONTENU', thread: 't1' } });
  const j = await r.json();
  ok(j.sent === 2 && j.removed === 1, 'envoi sur 3 appareils : 2 ok, 1 retiré (410)');
  ok(deleted.length === 1 && deleted[0].endsWith('/push/gone1'), 'appareil expiré supprimé de la base');
  ok(sent.length === 3, 'le service push a reçu 3 requêtes');
  // contenu du message : jamais le corps
  const pl = (await (async () => { const f = new Function('return 0'); return 0; })(), null);
  // on vérifie la charge utile via payloadOf (même code)
  const m = src.match(/function payloadOf[\s\S]*?\n}\n/)[0];
  const payloadOf = new Function(m + '; return payloadOf;')();
  const p1 = payloadOf({ id: 'i1', kind: 'message', n: 1, data: { deNom: 'Marianne D', sujet: 'Réunion', corps: 'SECRET-CONTENU', thread: 't1' } });
  ok(p1.title === 'Marianne D' && p1.body === 'Réunion' && !JSON.stringify(p1).includes('SECRET'), 'message : expéditeur + objet, jamais le corps');
  ok(p1.lien === 'messages', 'message : lien vers la messagerie');
  const p2 = payloadOf({ id: 'i2', kind: 'doc', ref: 'tous', n: 3, data: { titre: 'Nouveaux documents', texte: 'Règlement', lien: 'docs' } });
  ok(p2.title === 'Nouveaux documents (3)' && p2.lien === 'docs', 'document regroupé : titre avec (n) et lien');
  mock.close();

  /* ---------- 2. Service worker ---------- */
  const shown = [], opened = []; let listeners = {};
  const clientsList = [];
  const sw = {
    registration: { scope: 'https://x.github.io/Mes-widgets/', showNotification: (t, o) => { shown.push([t, o]); return Promise.resolve(); } },
    clients: { claim: () => Promise.resolve(), matchAll: () => Promise.resolve(clientsList), openWindow: u => { opened.push(u); return Promise.resolve(); } },
    skipWaiting() { },
    addEventListener: (n, f) => { listeners[n] = f; }, URL
  };
  sw.self = sw; vm.createContext(sw);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), sw);
  let pr; const ev = (extra) => ({ waitUntil: p => { pr = p; }, ...extra });
  listeners.push(ev({ data: { json: () => ({ title: 'T', body: 'B', lien: 'docs', tag: 'x' }) } })); await pr;
  ok(shown[0][0] === 'T' && shown[0][1].body === 'B' && shown[0][1].data.url === './#go-docs', 'sw : push affiché avec le bon lien');
  listeners.push(ev({ data: { json: () => { throw new Error('x'); } } })); await pr;
  ok(shown[1][0] === 'Excellentia Campus', 'sw : charge illisible → titre par défaut');
  listeners.push(ev({ data: { json: () => ({ lien: '../evil"><x' }) } })); await pr;
  ok(/^\.\/#go-[a-z0-9_-]*$/i.test(shown[2][1].data.url), 'sw : lien assaini');
  let closed = false;
  listeners.notificationclick(ev({ notification: { close: () => { closed = true; }, data: { url: './#go-docs' } } })); await pr;
  ok(closed && opened[0] === 'https://x.github.io/Mes-widgets/#go-docs', 'sw : clic sans fenêtre ouverte → ouvre le site au bon endroit');
  let nav = null, foc = false;
  clientsList.push({ navigate: u => { nav = u; }, focus: () => { foc = true; return Promise.resolve(); } });
  listeners.notificationclick(ev({ notification: { close() { }, data: { url: './#go-messages' } } })); await pr;
  ok(foc && nav === 'https://x.github.io/Mes-widgets/#go-messages', 'sw : clic avec fenêtre ouverte → la réutilise');

  /* ---------- 3. Navigateur : carte du profil et activation ---------- */
  const { chromium } = require('playwright');
  const br = await chromium.launch();
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
    .replace("const SB_URL='',SB_KEY='';", "const SB_URL='https://fake.supabase.co',SB_KEY='sb_publishable_x';");
  const tmp = path.join(ROOT, '.tmp-push.html'); fs.writeFileSync(tmp, html);
  const pg = await (await br.newContext({ serviceWorkers: 'block' })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.route('https://fake.supabase.co/**', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await pg.goto('file://' + tmp); await pg.waitForTimeout(800);
  const card = (st) => pg.evaluate(s => { ui.pushSt = s; ui.pushErr = ''; return pushCard({ id: 'x', role: 'apprenant' }); }, st);
  const c1 = await card('off'); ok(c1.includes('data-act="pushOn"') && c1.includes('jamais le contenu complet'), 'carte : état désactivé → bouton Activer + mention confidentialité');
  const c2 = await card('on'); ok(c2.includes('pushTest') && c2.includes('pushOff') && !c2.includes('pushOn"'), 'carte : état activé → Tester / Désactiver');
  const c3 = await card('denied'); ok(c3.includes('bloquées') && !c3.includes('data-act="pushOn"'), 'carte : bloqué → explication, pas de bouton');
  const c4 = await card('ios-install'); ok(c4.includes('écran d’accueil'), 'carte : iPhone non installé → consigne');
  const c5 = await card('unsupported'); ok(c5.includes('ne permet pas'), 'carte : navigateur non compatible');
  ok(await pg.evaluate(() => { const b = SB; return b; }), 'build hébergé simulé');
  // Clé VAPID : 65 octets décodés
  ok(await pg.evaluate(() => b64u(VAPID_PUB).length === 65 && b64u(VAPID_PUB)[0] === 4), 'clé publique VAPID valide (65 octets, format non compressé)');
  // Flux d’activation avec faux navigateur
  const flow = await pg.evaluate(async () => {
    const calls = [];
    let subbed = null;
    const fakeSub = { endpoint: 'https://push.example/e1', toJSON: () => ({ endpoint: 'https://push.example/e1', keys: { p256dh: 'P', auth: 'A' } }), unsubscribe: async () => { subbed = null; calls.push('unsub'); return true; } };
    const reg = { pushManager: { getSubscription: async () => subbed, subscribe: async o => { calls.push('subscribe:' + (o.userVisibleOnly ? 'visible' : 'x') + ':' + o.applicationServerKey.length); subbed = fakeSub; return fakeSub; } }, showNotification: async (t, o) => { calls.push('show:' + o.body); } };
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { getRegistration: async () => reg, register: async () => reg, ready: Promise.resolve(reg) } });
    window.PushManager = function () { };
    window.Notification = { permission: 'default', requestPermission: async () => { window.Notification.permission = 'granted'; return 'granted'; } };
    window.rpc = undefined;
    const rp = []; globalThis.__rp = rp;
    return { reg, calls, rp };
  });
  // rpc est une const : on intercepte plutôt le réseau
  const rpcs = [];
  await pg.route('https://fake.supabase.co/rest/v1/rpc/*', async rt => { const u = rt.request().url().split('/rpc/')[1]; rpcs.push([u, rt.request().postDataJSON()]); await rt.fulfill({ status: 200, contentType: 'application/json', body: 'null' }); });
  await pg.evaluate(() => { tok = { access: 'a', refresh: 'r', exp: Math.floor(Date.now() / 1000) + 3600, uid: 'u1' }; });
  await pg.evaluate(async () => { await A.pushOn(); });
  ok(rpcs.some(c => c[0] === 'push_register' && c[1].p_endpoint === 'https://push.example/e1' && c[1].p_p256dh === 'P' && c[1].p_auth === 'A'), 'activation : abonnement enregistré côté serveur (push_register)');
  ok(await pg.evaluate(() => ui.pushSt) === 'on', 'activation : état « activé »');
  await pg.evaluate(async () => { await A.pushOff(); });
  ok(rpcs.some(c => c[0] === 'push_unregister' && c[1].p_endpoint === 'https://push.example/e1'), 'désactivation : push_unregister appelé');
  ok(await pg.evaluate(() => ui.pushSt) === 'off', 'désactivation : état « désactivé »');
  // Bouton « Tester l'affichage » : retour visible
  await pg.evaluate(() => { Notification.permission = 'granted'; window.__shown = []; navigator.serviceWorker.getRegistration = async () => ({ pushManager: { getSubscription: async () => null }, showNotification: async (t, o) => { window.__shown.push(t); } }); navigator.serviceWorker.ready = Promise.resolve({}); });
  await pg.evaluate(async () => { await A.pushTest(); });
  ok(await pg.evaluate(() => window.__shown.length) === 1, 'test d\'affichage : alerte locale demandée');
  ok((await pg.evaluate(() => document.querySelector('#toast').textContent)).includes('Alerte de test envoyée'), 'test d\'affichage : message de confirmation à l\'écran');
  // Refus de la permission
  await pg.evaluate(() => { Notification.permission = 'default'; Notification.requestPermission = async () => { Notification.permission = 'denied'; return 'denied'; }; });
  await pg.evaluate(async () => { await A.pushOn(); });
  ok(await pg.evaluate(() => ui.pushSt) === 'denied' && (await pg.evaluate(() => ui.pushErr)).includes('refusée'), 'refus : état « bloqué » et message');
  // Déconnexion : l’appareil est retiré
  await pg.evaluate(() => { Notification.permission = 'granted'; navigator.serviceWorker.getRegistration = async () => ({ pushManager: { getSubscription: async () => ({ endpoint: 'https://push.example/e2', unsubscribe: async () => true }) } }); });
  rpcs.length = 0;
  await pg.evaluate(async () => { await pushDrop(); });
  ok(rpcs.some(c => c[0] === 'push_unregister' && c[1].p_endpoint === 'https://push.example/e2'), 'déconnexion : push_unregister avant fermeture de session');
  // Activation par défaut
  const setup = (perm, standalone) => pg.evaluate(([perm, standalone]) => {
    window.__rq = 0; window.__sub = null;
    const fakeSub = { endpoint: 'https://push.example/auto', toJSON: () => ({ endpoint: 'https://push.example/auto', keys: { p256dh: 'P', auth: 'A' } }), unsubscribe: async () => { window.__sub = null; } };
    const reg = { pushManager: { getSubscription: async () => window.__sub, subscribe: async () => { window.__sub = fakeSub; return fakeSub; } } };
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { getRegistration: async () => reg, register: async () => reg, ready: Promise.resolve(reg) } });
    window.Notification = { permission: perm, requestPermission: async () => { window.__rq++; window.Notification.permission = 'granted'; return 'granted'; } };
    window.matchMedia = q => ({ matches: standalone && /standalone/.test(q) });
    localStorage.removeItem('notia_push_off'); pushSynced = null; tok = { access: 'a', refresh: 'r', exp: Math.floor(Date.now() / 1000) + 3600, uid: 'u' + Math.random() };
  }, [perm, standalone]);
  const click = async () => { await pg.evaluate(() => document.body.dispatchEvent(new MouseEvent('click',{bubbles:true}))); await pg.waitForTimeout(150); };
  rpcs.length = 0; await setup('default', true); await pg.evaluate(() => pushSync()); await pg.waitForTimeout(100);
  ok(await pg.evaluate(() => window.__rq) === 0, 'défaut (app installée) : aucune demande avant le premier appui');
  await click();
  ok(await pg.evaluate(() => window.__rq) === 1 && rpcs.some(c => c[0] === 'push_register' && c[1].p_endpoint === 'https://push.example/auto'), 'défaut (app installée) : une seule demande d\'autorisation au premier appui, puis inscription automatique');
  rpcs.length = 0; await setup('default', true); await pg.evaluate(() => { setPushOff(true); return pushSync(); }); await click();
  ok(await pg.evaluate(() => window.__rq) === 0 && rpcs.length === 0, 'désactivé volontairement : jamais réactivé tout seul');
  rpcs.length = 0; await setup('default', false); await pg.evaluate(() => pushSync()); await click();
  ok(await pg.evaluate(() => window.__rq) === 0 && rpcs.length === 0, 'simple navigateur : pas de demande surprise');
  rpcs.length = 0; await setup('granted', false); await pg.evaluate(() => pushSync()); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => window.__rq) === 0 && rpcs.some(c => c[0] === 'push_register'), 'déjà autorisé : inscription directe, sans nouvelle demande');
  rpcs.length = 0; await setup('denied', true); await pg.evaluate(() => pushSync()); await click();
  ok(await pg.evaluate(() => window.__rq) === 0 && rpcs.length === 0, 'refusé dans les réglages du téléphone : rien n\'est forcé');
  rpcs.length = 0; await setup('default', true); await pg.evaluate(async () => { await A.pushOff(); });
  ok(await pg.evaluate(() => localStorage.getItem('notia_push_off')) === '1', 'bouton Désactiver : choix mémorisé');
  await pg.evaluate(async () => { await A.pushOn(); }); ok(await pg.evaluate(() => localStorage.getItem('notia_push_off')) === null, 'bouton Activer : choix effacé');
  // Route go-
  const route = await pg.evaluate(() => { const u = { role: 'apprenant' }; return routeFor(u, 'docs') + '|' + routeFor(u, 'messages'); });
  ok(route === 'app-documents|app-messages', 'liens des notifications : routes « docs » et « messages » valides (' + route + ')');
  // Démo : la carte n’apparaît pas
  const pd = await (await br.newContext()).newPage();
  await pd.goto('file://' + path.join(ROOT, 'demo.html')); await pd.waitForTimeout(500);
  ok(await pd.evaluate(() => pushCard({ id: 'x', role: 'apprenant' })) === '', 'démo : pas de carte push');
  ok(errs.length === 0, 'aucune erreur JavaScript' + (errs.length ? ' : ' + errs[0] : ''));
  await br.close(); fs.unlinkSync(tmp);
  console.log('FAIL=' + FAIL); process.exit(FAIL ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
