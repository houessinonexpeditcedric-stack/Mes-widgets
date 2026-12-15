/* HELORYA SERVICES — documents imprimables : facture, facture proforma, contrat.
   Utilisé par l'espace client (compte.html) et par l'espace admin. */
(function () {
  "use strict";
  var H = window.HELORYA, C = window.HELORYA_CONFIG || {};
  if (!H) return;
  var esc = H.esc;
  var SITE = C.SITE_URL || "https://heloryaservices.com";
  var CSS = "body{font:14px/1.55 Arial,sans-serif;color:#101A4A;max-width:780px;margin:28px auto;padding:0 22px}h1{margin:0 0 4px;font-size:24px}h2{font-size:15px;margin:18px 0 4px}table{width:100%;border-collapse:collapse;margin:20px 0}td,th{border-bottom:1px solid #ccd;padding:9px;text-align:left}.r{text-align:right}.tot{font-size:19px;font-weight:700}.mut{color:#556}.btn{padding:10px 18px;border:0;background:#E9B44C;font-weight:700;border-radius:8px;cursor:pointer;margin-bottom:14px}.qr{display:flex;gap:18px;align-items:center;margin-top:28px;padding-top:14px;border-top:1px solid #ccd;page-break-inside:avoid}.qr img{width:104px;height:104px}.sig{display:flex;gap:40px;margin-top:34px;page-break-inside:avoid}.sig div{flex:1;border-top:1px solid #101A4A;padding-top:6px;min-height:80px}.pg{page-break-inside:avoid}.lh{background:#101A4A;color:#fff;padding:16px 22px;border-radius:12px;display:flex;gap:16px;align-items:center;margin-bottom:18px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.lh img{width:64px;height:64px}.lh strong{font-size:20px;letter-spacing:.06em}.lh small{color:#c9cfe3;display:block}.parties{display:flex;gap:30px;flex-wrap:wrap}.parties>div{flex:1;min-width:240px}.lbl{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#8a6210;font-weight:700;margin:0}@media print{.btn{display:none}body{margin:0}}";

  function open(title, html) {
    var w = window.open("", "_blank");
    if (!w) { alert("Autorisez l'ouverture de fenêtres pour voir le document."); return; }
    w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>' + esc(title) + "</title><style>" + CSS + '</style></head><body><button class="btn" onclick="print()">Imprimer / Enregistrer en PDF</button>' + letterhead() + html + "</body></html>");
    w.document.close();
  }
  function letterhead() {
    var K = C.COMPANY || {};
    return '<div class="lh"><img src="' + SITE + '/assets/logo-mark.png" alt="HELORYA"><div><strong>' + esc((K.name || "HELORYA SERVICES").toUpperCase()) + "</strong><small>Graphiste &amp; secrétaire virtuelle</small><small>" + esc(K.address || "Cotonou, Bénin") + " · " + SITE.replace("https://", "") + (K.email ? " · " + esc(K.email) : "") + "</small></div></div>";
  }
  function seller() {
    var K = C.COMPANY || {};
    return '<p class="lbl">Émetteur</p><p><strong>' + esc(K.name || "") + "</strong>" + (K.owner ? "<br>" + esc(K.owner) : "") + (K.address ? "<br>" + esc(K.address) : "") + (K.ifu ? "<br>IFU : " + esc(K.ifu) : "") + (K.rccm ? "<br>RCCM : " + esc(K.rccm) : "") + (K.email ? "<br>" + esc(K.email) : "") + "</p>";
  }
  function buyer(b) {
    return '<p class="lbl">Client</p><p><strong>' + esc(b.company || b.contact_name || "—") + "</strong>" + (b.company ? "<br>Représentée par " + esc(b.contact_name || "") : "") + (b.contact_email ? "<br>" + esc(b.contact_email) : "") + "</p>";
  }
  function qrBlock(kind) {
    return kind === "avis"
      ? '<div class="qr"><img src="' + SITE + '/assets/qr-avis.svg" alt="QR code"><div><strong>Votre avis compte.</strong><br>Scannez ce code pour donner votre avis sur notre travail.<br><span class="mut">' + SITE.replace("https://", "") + "/compte.html</span></div></div>"
      : '<div class="qr"><img src="' + SITE + '/assets/qr-site.svg" alt="QR code"><div><strong>Retrouvez-nous en ligne.</strong><br>Scannez ce code pour accéder au site, suivre votre commande et échanger avec nous.<br><span class="mut">' + SITE.replace("https://", "") + "</span></div></div>";
  }
  function ref(prefix, b) { return prefix + "-" + new Date(b.created_at).getFullYear() + "-" + String(b.id).slice(0, 6).toUpperCase(); }
  function payLines() {
    var P = C.PAYMENT || {}, bk = P.bank || {}, momo = (P.momo || []).filter(function (m) { return m.number; });
    return "<ul>" + (bk.iban ? "<li>Virement : " + esc(bk.bank || "") + " · titulaire " + esc(bk.holder || "") + " · IBAN " + esc(bk.iban) + (bk.bic ? " · BIC " + esc(bk.bic) : "") + "</li>" : "<li>Coordonnées bancaires : à demander dans la discussion de la commande.</li>") +
      momo.map(function (m) { return "<li>" + esc(m.op) + " : " + esc(m.number) + (m.name ? " (" + esc(m.name) + ")" : "") + "</li>"; }).join("") + "</ul>";
  }
  function termsText(b) {
    return b.payment_terms === "apres" ? "règlement sur facture, par virement bancaire, sous " + (b.pay_days || 15) + " jours après la livraison" : "règlement avant le démarrage du travail";
  }

  function invoice(b, pf) {
    var n = ref(pf ? "PF" : "HS", b), due = new Date(Date.now() + (b.pay_days || 15) * 86400000).toLocaleDateString("fr-FR");
    open((pf ? "Facture proforma " : "Facture ") + n,
      "<h1>" + (pf ? "FACTURE PROFORMA " : "FACTURE ") + n + '</h1><p class="mut">Date : ' + new Date().toLocaleDateString("fr-FR") + (pf ? " · Valable 30 jours" : " · Échéance : " + due) + "</p>" +
      (pf ? '<p class="mut">Document établi avant la prestation, à titre d\'accord préalable ou de bon de commande. Il ne vaut pas facture définitive.</p>' : "") +
      '<div class="parties"><div>' + seller() + "</div><div>" + buyer(b) + "</div></div>" +
      '<table><tr><th>Désignation</th><th class="r">Montant</th></tr><tr><td>' + esc(b.service) + '</td><td class="r">' + esc(b.quote_amount || "voir devis") + "</td></tr></table>" +
      (b.discount_percent ? '<p class="mut">Réduction appliquée : −' + b.discount_percent + " % (" + esc(b.discount_code || "") + ")</p>" : "") +
      '<p class="tot">' + (pf ? "Total proposé : " : "Total à payer : ") + esc(b.quote_amount || "voir devis") + "</p>" +
      (pf ? "<p><strong>Conditions :</strong> " + esc(termsText(b)) + ".</p>" : "<p><strong>Règlement</strong> avant le " + due + ", en indiquant la référence " + n + ".</p>") +
      payLines() + qrBlock(pf ? "site" : "avis"));
  }

  function approvalDate(b) {
    var m = (b.booking_messages || []).filter(function (x) { return x.author === "client" && /^Devis approuvé/.test(x.body); })[0];
    return m ? new Date(m.created_at).toLocaleString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : null;
  }

  function contract(b) {
    var n = ref("HS-C", b), K = C.COMPANY || {}, ad = approvalDate(b), d = new Date().toLocaleDateString("fr-FR");
    var start = b.payment_terms === "apres" ? "l'approbation du devis" : "la réception du paiement";
    var art = function (t, body) { return '<div class="pg"><h2>' + t + "</h2><p>" + body + "</p></div>"; };
    open("Contrat " + n,
      "<h1>CONTRAT DE PRESTATION DE SERVICES</h1><p class=\"mut\">N° " + n + " · établi le " + d + "</p>" +
      "<p><strong>ENTRE :</strong><br>" + esc(K.name || "HELORYA SERVICES") + (K.owner ? ", représentée par " + esc(K.owner) : "") + (K.address ? ", " + esc(K.address) : "") + (K.ifu ? ", IFU " + esc(K.ifu) : "") + (K.rccm ? ", RCCM " + esc(K.rccm) : "") + ', ci-après « le Prestataire »,</p>' +
      "<p><strong>ET :</strong><br>" + esc(b.company || b.contact_name || "") + (b.company ? ", représentée par " + esc(b.contact_name || "") : "") + (b.contact_email ? ", " + esc(b.contact_email) : "") + ', ci-après « le Client ».</p>' +
      art("Article 1 — Objet", "Le Prestataire réalise pour le Client la prestation suivante : <strong>" + esc(b.service) + "</strong>. Description de la demande : " + esc((b.description || "").slice(0, 600)) + ((b.description || "").length > 600 ? "…" : "") + " Le devis approuvé fait partie du présent contrat.") +
      art("Article 2 — Prix", "Le prix convenu est de <strong>" + esc(b.quote_amount || "voir devis") + "</strong>" + (b.discount_percent ? ", après réduction de " + b.discount_percent + " % (" + esc(b.discount_code || "") + ")" : "") + ". Toute demande hors du cadre du devis fait l'objet d'un nouveau devis.") +
      art("Article 3 — Délai", "Délai de livraison : " + esc(b.quote_delay || "précisé dans le devis") + ", à compter de " + start + ", et sous réserve que le Client fournisse les éléments nécessaires (textes, images, logos) en temps utile.") +
      art("Article 4 — Paiement", "Modalités : " + esc(termsText(b)) + ". Le paiement s'effectue par virement bancaire ou Mobile Money, en indiquant la référence de la commande. Les frais de transfert sont à la charge du Client.") +
      art("Article 5 — Retouches", "Les retouches prévues dans le devis sont incluses. Les modifications supplémentaires peuvent faire l'objet d'un devis complémentaire.") +
      art("Article 6 — Obligations du Client", "Le Client fournit des éléments dont il détient les droits et garantit le Prestataire contre toute réclamation de tiers liée à ces éléments. Il valide la livraison ou signale ses demandes de retouche depuis son espace client.") +
      art("Article 7 — Propriété intellectuelle", "À la réception du paiement intégral, le Prestataire cède au Client les droits d'utilisation de la création livrée, pour l'usage prévu. Le Prestataire peut présenter la réalisation dans son portfolio, sauf opposition écrite du Client.") +
      art("Article 8 — Confidentialité et données", "Les informations échangées restent confidentielles. Les données personnelles sont utilisées uniquement pour exécuter la commande, conformément à la politique de confidentialité du site (" + SITE.replace("https://", "") + ").") +
      art("Article 9 — Annulation", "Avant le démarrage du travail, l'annulation est sans frais. Après le démarrage, le travail déjà réalisé reste dû au prorata de son avancement.") +
      art("Article 10 — Responsabilité", "La responsabilité du Prestataire est limitée au montant de la prestation. Il ne répond pas du contenu fourni par le Client ni de l'usage qui est fait de la création livrée.") +
      art("Article 11 — Droit applicable et litiges", "Le présent contrat est soumis au droit béninois. En cas de litige, les parties recherchent d'abord une solution amiable ; à défaut, les tribunaux compétents de Cotonou sont seuls compétents.") +
      art("Article 12 — Acceptation électronique", "Le Client accepte le présent contrat en approuvant le devis dans son espace client. " + (ad ? "<strong>Devis approuvé électroniquement le " + esc(ad) + ".</strong>" : "<strong>Acceptation en attente.</strong>") + " Cette approbation vaut signature.") +
      '<div class="sig"><div>Le Prestataire<br><span class="mut">' + esc(K.owner || "") + "</span></div><div>Le Client<br><span class=\"mut\">" + esc(b.contact_name || "") + (ad ? " · accepté en ligne" : "") + "</span></div></div>" +
      qrBlock("site"));
  }

  H.docs = { invoice: invoice, contract: contract };
})();
