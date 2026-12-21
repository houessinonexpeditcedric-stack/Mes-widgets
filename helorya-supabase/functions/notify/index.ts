// HELORYA SERVICES — envoi des e-mails de notification (Supabase Edge Function + Resend).
// Secrets à définir : RESEND_API_KEY, NOTIFY_SECRET, ADMIN_EMAIL, FROM_EMAIL, SITE_URL
// (SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement par Supabase.)

const env = (k: string) => Deno.env.get(k) ?? "";
const SITE = env("SITE_URL") || "https://heloryaservices.com";
const ADMIN = env("ADMIN_EMAIL");
const FROM = env("FROM_EMAIL") || "HELORYA SERVICES <onboarding@resend.dev>";

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function layout(title: string, body: string, cta?: { label: string; url: string }) {
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#101A4A">
  <h2 style="margin:0 0 12px">${esc(title)}</h2>${body}
  ${cta ? `<p style="margin:24px 0"><a href="${esc(cta.url)}" style="background:#E9B44C;color:#101A4A;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">${esc(cta.label)}</a></p>` : ""}
  <p style="color:#6b7390;font-size:12px">HELORYA SERVICES · Cotonou, Bénin</p></div>`;
}

async function send(to: string, subject: string, html: string) {
  if (!to || !env("RESEND_API_KEY")) return;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject, html, reply_to: ADMIN || undefined }),
  });
  if (!r.ok) console.error("Resend", r.status, await r.text());
}

async function booking(id: string) {
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/bookings?id=eq.${encodeURIComponent(id)}&select=*`, {
    headers: { apikey: env("SUPABASE_SERVICE_ROLE_KEY"), Authorization: `Bearer ${env("SUPABASE_SERVICE_ROLE_KEY")}` },
  });
  const rows = await r.json();
  return rows?.[0];
}

const account = { label: "Ouvrir mon compte", url: SITE + "/index.html" };
const adminLink = { label: "Ouvrir l'espace Gaëlle", url: SITE + "/admin.html" };

const statusMail: Record<string, [string, string]> = {
  "Devis envoyé": ["Votre devis est prêt : à vous de répondre", "Gaëlle vous a envoyé votre devis. Ouvrez votre compte pour le lire, puis cliquez sur « J'approuve le devis » pour l'accepter, ou répondez-lui si vous avez une question. Le travail commence dès votre accord."],
  "À payer": ["Devis approuvé : paiement à effectuer", "Ouvrez votre compte pour voir les modalités de règlement (moyens de paiement ou facture), puis cliquez sur « J'ai payé » une fois le règlement envoyé."],
  "En cours": ["Paiement reçu, projet en cours", "Gaëlle a bien reçu votre paiement et travaille sur votre création."],
  "Livrée": ["Votre création est prête !", "Votre création est disponible : ouvrez votre compte pour la télécharger."],
  "Terminée": ["Commande terminée", "Merci pour votre confiance ! Votre commande est terminée. Votre avis nous aiderait beaucoup : vous pouvez le laisser depuis votre compte."],
  "Annulée": ["Réservation annulée", "Votre réservation a été annulée. Écrivez à Gaëlle depuis votre compte si c'est une erreur."],
};

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== env("NOTIFY_SECRET") || !env("NOTIFY_SECRET")) {
    return new Response("forbidden", { status: 403 });
  }
  try {
    const { table, type, record: r } = await req.json();

    if (table === "bookings" && type === "INSERT") {
      const reduc = r.discount_percent ? `<p>Réduction : −${esc(r.discount_percent)} % (code ${esc(r.discount_code)})</p>` : "";
      await send(ADMIN, `Nouvelle réservation : ${r.service}`, layout("Nouvelle réservation",
        `<p><strong>${esc(r.contact_name)}</strong> (${esc(r.contact_email)}) a réservé « ${esc(r.service)} ».</p><p style="white-space:pre-wrap">${esc(r.description)}</p>${reduc}`, adminLink));
      await send(r.contact_email, "Demande enregistrée — HELORYA SERVICES", layout("Demande enregistrée",
        `<p>Bonjour ${esc(String(r.contact_name || "").split(" ")[0])}, merci pour votre réservation « ${esc(r.service)} ».</p><p>Gaëlle prépare votre devis et vous l'envoie sous 24 h : vous n'avez rien à faire pour l'instant. Vous le retrouverez dans votre compte.</p><p>Vous pouvez encore modifier votre demande pendant 24 h depuis votre compte, tant que le devis n'est pas envoyé.</p>${reduc}`, account));
    } else if (table === "bookings" && type === "UPDATE") {
      const m = statusMail[r.status];
      if (m) await send(r.contact_email, `${m[0]} — HELORYA SERVICES`, layout(m[0],
        `<p>Bonjour ${esc(String(r.contact_name || "").split(" ")[0])},</p><p>${esc(m[1])}</p><p style="color:#6b7390">Réservation : ${esc(r.service)}</p>`, account));
    } else if (table === "booking_messages" && type === "INSERT") {
      const b = await booking(r.booking_id);
      if (b) {
        if (r.author === "admin") {
          await send(b.contact_email, `Nouveau message de Gaëlle — ${b.service}`, layout("Nouveau message de Gaëlle",
            `<p style="white-space:pre-wrap;background:#f4f6fb;padding:12px;border-radius:10px">${esc(r.body)}</p><p style="color:#6b7390">Réservation : ${esc(b.service)}</p>`, account));
        } else {
          await send(ADMIN, `Message de ${b.contact_name} — ${b.service}`, layout(`Message de ${b.contact_name}`,
            `<p style="white-space:pre-wrap;background:#f4f6fb;padding:12px;border-radius:10px">${esc(r.body)}</p><p style="color:#6b7390">Réservation : ${esc(b.service)}</p>`, adminLink));
        }
      }
    } else if (table === "reviews" && type === "INSERT") {
      await send(ADMIN, `Nouvel avis publié : ${r.author}`, layout("Nouvel avis publié",
        `<p><strong>${esc(r.author)}</strong> — ${esc(r.rating)}/5</p><p style="white-space:pre-wrap">${esc(r.body)}</p><p>Il est déjà visible sur le site. Vous pouvez y répondre, le masquer ou le supprimer depuis votre espace.</p>`, adminLink));
    } else if (table === "quotes" && type === "UPDATE" && r.signed_at) {
      const contrat = r.kind === "contrat";
      const who = r.company || r.client_name || "Un client";
      const adminDoc = { label: "Ouvrir les devis et contrats", url: SITE + "/admin-devis.html" };
      await send(ADMIN, `${contrat ? "Contrat signé" : "Devis accepté"} : ${r.number} (${who})`, layout(contrat ? "Contrat signé" : "Devis accepté",
        `<p><strong>${esc(r.signed_name)}</strong> (${esc(who)}) a ${contrat ? "signé le contrat" : "accepté le devis"} <strong>${esc(r.number)}</strong> en ligne.</p><p>Le ${esc(new Date(r.signed_at).toLocaleString("fr-FR", { timeZone: "Africa/Porto-Novo" }))}.</p>`, adminDoc));
      if (r.client_email) {
        const en = r.lang === "en";
        await send(r.client_email, en ? `${contrat ? "Agreement signed" : "Quote accepted"} — HELORYA SERVICES` : `${contrat ? "Contrat signé" : "Devis accepté"} — HELORYA SERVICES`,
          layout(en ? "Thank you!" : "Merci !",
            en ? `<p>Hello ${esc(r.signed_name)}, we have recorded your ${contrat ? "signature on the agreement" : "acceptance of the quote"} <strong>${esc(r.number)}</strong>. Gaëlle will contact you shortly with the next steps.</p>`
               : `<p>Bonjour ${esc(r.signed_name)}, nous avons bien enregistré votre ${contrat ? "signature du contrat" : "acceptation du devis"} <strong>${esc(r.number)}</strong>. Gaëlle vous écrit très vite pour la suite.</p>`));
      }
    } else if (table === "messages" && type === "INSERT") {
      await send(ADMIN, `Message du site : ${r.name}`, layout("Message depuis le formulaire de contact",
        `<p><strong>${esc(r.name)}</strong> — ${esc(r.email)}</p><p style="white-space:pre-wrap">${esc(r.body)}</p><p>Répondez directement à cet e-mail du client : <a href="mailto:${esc(r.email)}">${esc(r.email)}</a></p>`, adminLink));
    }
    return new Response("ok");
  } catch (e) {
    console.error(e);
    return new Response("error", { status: 500 });
  }
});
