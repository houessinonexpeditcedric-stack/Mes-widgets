// Fonction Edge « push » : envoie une notification sur les appareils de la personne concernée.
// Appelée par le déclencheur SQL tg_push (push.sql). Secrets à définir dans Supabase > Edge Functions > Secrets :
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (ex. mailto:contact@exemple.fr), PUSH_SECRET.
// SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement. Désactiver « Verify JWT » pour cette fonction :
// l'appel est protégé par l'en-tête secret x-push-secret.
import webpush from "npm:web-push@3.6.7";

const BASE = Deno.env.get("SUPABASE_URL");
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const SECRET = Deno.env.get("PUSH_SECRET");
webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") || "mailto:contact@example.org",
  Deno.env.get("VAPID_PUBLIC_KEY"),
  Deno.env.get("VAPID_PRIVATE_KEY"),
);

// Texte affiché sur l'écran verrouillé : jamais le contenu complet d'un message
function payloadOf(r) {
  const d = r.data || {};
  const n = r.n || 1;
  if (r.kind === "message") {
    return { title: d.deNom || "Nouveau message", body: d.sujet || "Vous avez un nouveau message", lien: "messages", tag: "msg-" + (d.thread || r.id) };
  }
  return { title: (d.titre || "Notification") + (n > 1 ? " (" + n + ")" : ""), body: d.texte || "", lien: d.lien || "", tag: r.kind + "-" + (r.ref || r.id) };
}

const rest = (path, init) =>
  fetch(BASE + "/rest/v1/" + path, {
    ...init,
    headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json", ...((init && init.headers) || {}) },
  });

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  if (!SECRET || req.headers.get("x-push-secret") !== SECRET) return new Response("forbidden", { status: 403 });
  let rec;
  try {
    rec = (await req.json()).record;
  } catch (_) {
    return new Response("bad request", { status: 400 });
  }
  if (!rec || !rec.user_id || rec.kind === "sent" || rec.lu) return new Response(JSON.stringify({ sent: 0 }), { status: 200 });

  const r = await rest("push_subs?select=endpoint,p256dh,auth&user_id=eq." + encodeURIComponent(rec.user_id));
  if (!r.ok) return new Response("subs", { status: 502 });
  const subs = await r.json();
  const body = JSON.stringify(payloadOf(rec));
  let sent = 0, removed = 0;
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, { TTL: 86400, urgency: "high" });
      sent++;
    } catch (e) {
      // appareil désinscrit ou expiré : on le retire
      if (e && (e.statusCode === 404 || e.statusCode === 410)) {
        await rest("push_subs?endpoint=eq." + encodeURIComponent(s.endpoint), { method: "DELETE" });
        removed++;
      }
    }
  }));
  return new Response(JSON.stringify({ sent, removed }), { status: 200, headers: { "Content-Type": "application/json" } });
});
