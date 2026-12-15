/* HELORYA SERVICES — documents imprimables : facture, facture d'acompte, proforma, contrat.
   Utilisé par l'espace client (compte.html) et par l'espace admin. */
(function () {
  "use strict";
  var H = window.HELORYA, C = window.HELORYA_CONFIG || {};
  if (!H) return;
  var esc = H.esc;
  var SITE = C.SITE_URL || "https://heloryaservices.com";
  var K = C.COMPANY || {};
  var CSS = "body{font:14px/1.55 Arial,sans-serif;color:#101A4A;max-width:790px;margin:26px auto;padding:0 22px}h1{margin:0 0 4px;font-size:23px}h2{font-size:15px;margin:16px 0 4px}table{width:100%;border-collapse:collapse;margin:18px 0}th{background:#101A4A;color:#fff;padding:9px;text-align:left;-webkit-print-color-adjust:exact;print-color-adjust:exact}td{border-bottom:1px solid #ccd;padding:10px 9px}.r{text-align:right}.c{text-align:center}.tot{font-size:19px;font-weight:700}.mut{color:#556}.small{font-size:12px;color:#556}.btn{padding:10px 18px;border:0;background:#E9B44C;font-weight:700;border-radius:8px;cursor:pointer;margin-bottom:14px}.qr{display:flex;gap:18px;align-items:center;margin-top:24px;padding-top:14px;border-top:1px solid #ccd;page-break-inside:avoid}.qr img{width:104px;height:104px}.sig{display:flex;gap:40px;margin-top:30px;page-break-inside:avoid}.sig div{flex:1;border-top:1px solid #101A4A;padding-top:6px;min-height:80px}.pg{page-break-inside:avoid}.lh{background:#101A4A;color:#fff;padding:16px 22px;border-radius:12px;display:flex;gap:16px;align-items:center;margin-bottom:18px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.lh img{width:64px;height:64px}.lh strong{font-size:20px;letter-spacing:.06em}.lh small{color:#c9cfe3;display:block}.parties{display:flex;gap:18px;flex-wrap:wrap}.parties>div{flex:1;min-width:240px}.box{border:2px solid #101A4A;border-radius:14px;padding:12px 16px;margin:0}.box.cl{border-color:#E9B44C}.lbl{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#8a6210;font-weight:700;margin:0 0 4px}.recap{margin-left:auto;width:290px;border-collapse:collapse}.recap td{padding:7px 9px;border:1px solid #ccd}.recap tr:last-child td{background:#101A4A;color:#fff;font-weight:700;-webkit-print-color-adjust:exact;print-color-adjust:exact}.foot{background:#101A4A;color:#c9cfe3;font-size:11px;text-align:center;padding:10px 14px;border-radius:10px;margin-top:26px;-webkit-print-color-adjust:exact;print-color-adjust:exact}@media print{.btn{display:none}body{margin:0}}";

  function open(title, html) {
    var w = window.open("", "_blank");
    if (!w) { alert("Autorisez l'ouverture de fenêtres pour voir le document."); return; }
    w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>' + esc(title) + "</title><style>" + CSS + '</style></head><body><button class="btn" onclick="print()">Imprimer / Enregistrer en PDF</button>' + letterhead() + html + footerBand() + "</body></html>");
    w.document.close();
  }
  function letterhead() {
    return '<div class="lh"><img src="' + SITE + '/assets/logo-mark.png" alt="HELORYA"><div><strong>' + esc((K.name || "HELORYA SERVICES").toUpperCase()) + "</strong><small>Graphiste &amp; secrétaire virtuelle</small><small>" + esc(K.address || "Cotonou, Bénin") + " · " + SITE.replace("https://", "") + (K.email ? " · " + esc(K.email) : "") + "</small></div></div>";
  }
  function footerBand() {
    return '<div class="foot">' + esc(K.name || "HELORYA SERVICES") + " · " + esc(K.address || "Cotonou, Bénin") + (K.ifu ? " · IFU " + esc(K.ifu) : "") + (K.rccm ? " · RCCM " + esc(K.rccm) : "") + (K.email ? " · " + esc(K.email) : "") + " · " + SITE.replace("https://", "") + "</div>";
  }
  function seller() {
    return '<div class="box"><p class="lbl">Émetteur</p><strong>' + esc(K.name || "") + "</strong>" + (K.owner ? "<br>" + esc(K.owner) : "") + (K.address ? "<br>" + esc(K.address) : "") + (K.ifu ? "<br>IFU : " + esc(K.ifu) : "") + (K.rccm ? "<br>RCCM : " + esc(K.rccm) : "") + (K.email ? "<br>" + esc(K.email) : "") + "</div>";
  }
  function buyer(b) {
    return '<div class="box cl"><p class="lbl">Client</p><strong>' + esc(b.company || b.contact_name || "—") + "</strong>" + (b.company ? "<br>Représentée par " + esc(b.contact_name || "") : "") + (b.contact_email ? "<br>" + esc(b.contact_email) : "") + "</div>";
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
    if (b.payment_terms === "acompte") return "acompte de 50 % avant le démarrage du travail, solde de 50 % à la livraison";
    if (b.payment_terms === "apres") return "règlement sur facture, par virement bancaire, sous " + (b.pay_days || 15) + " jours après la livraison";
    return "règlement avant le démarrage du travail";
  }

  /* ---- montants : « 25 $ », « 15 000 FCFA », « 120 EUR » */
  function parseAmount(t) {
    var m = String(t || "").match(/^\s*([\d][\d\s.,]*)\s*(.*)$/); if (!m) return null;
    var raw = m[1].replace(/\s/g, "");
    if (raw.indexOf(",") >= 0 && raw.indexOf(".") >= 0) raw = raw.replace(/,/g, "");
    else raw = raw.replace(",", ".");
    var n = parseFloat(raw); if (isNaN(n)) return null;
    return { n: n, cur: m[2].trim() };
  }
  function fmt(n, cur) { return (Math.round(n * 100) / 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + (cur ? " " + cur : ""); }
  function split(t) {
    var a = parseAmount(t); if (!a) return null;
    var half = Math.round(a.n / 2 * 100) / 100;
    return { total: fmt(a.n, a.cur), half: fmt(half, a.cur), rest: fmt(a.n - half, a.cur) };
  }

  /* kind : "pf" (proforma) | "acompte" | "final" */
  function invoice(b, pf, kind) {
    kind = kind || (pf === true ? "pf" : (b.payment_terms === "acompte" && !b.deposit_paid ? "acompte" : "final"));
    var n = ref(kind === "pf" ? "PF" : kind === "acompte" ? "HS-A" : "HS", b), due = new Date(Date.now() + (b.pay_days || 15) * 86400000).toLocaleDateString("fr-FR");
    var sp = split(b.quote_amount), total = b.quote_amount || "voir devis";
    var title = kind === "pf" ? "FACTURE PROFORMA " : kind === "acompte" ? "FACTURE D'ACOMPTE " : "FACTURE ";
    var line = esc(b.service), pu = esc(total), tt = esc(total), recap = "";
    if (kind === "acompte") {
      line = esc(b.service) + " — acompte de 50 %"; tt = sp ? esc(sp.half) : "50 % du devis"; pu = tt;
      recap = [["Montant du devis", sp ? sp.total : total], ["Acompte de 50 % à payer", sp ? sp.half : "50 %"]];
    } else if (kind === "final" && b.payment_terms === "acompte" && b.deposit_paid) {
      line = esc(b.service); tt = esc(total);
      recap = [["Montant du devis", sp ? sp.total : total], ["Acompte déjà versé", sp ? "− " + sp.half : "− 50 %"], ["Solde à payer", sp ? sp.rest : "50 %"]];
    } else {
      recap = [[kind === "pf" ? "Total proposé" : "Total à payer", total]];
    }
    var due2 = kind === "final" || kind === "acompte";
    open(title + n,
      "<h1>" + title + n + '</h1><p class="mut">Date : ' + new Date().toLocaleDateString("fr-FR") + (kind === "pf" ? " · Valable 30 jours" : kind === "acompte" ? " · À régler avant le démarrage" : " · Échéance : " + due) + "</p>" +
      (kind === "pf" ? '<p class="mut">Document établi avant la prestation, à titre d\'accord préalable ou de bon de commande. Il ne vaut pas facture définitive.</p>' : "") +
      '<div class="parties"><div>' + seller() + "</div><div>" + buyer(b) + "</div></div>" +
      '<table><tr><th>Désignation</th><th class="c">Qté</th><th class="r">Prix unitaire</th><th class="r">Montant</th></tr><tr><td>' + line + '</td><td class="c">1</td><td class="r">' + pu + '</td><td class="r">' + tt + "</td></tr></table>" +
      (b.discount_percent ? '<p class="small">Réduction appliquée dans le devis : −' + b.discount_percent + " % (" + esc(b.discount_code || "") + ")</p>" : "") +
      '<table class="recap">' + recap.map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + "</td></tr>"; }).join("") + "</table>" +
      (K.vatNote ? '<p class="small">' + esc(K.vatNote) + "</p>" : "") +
      (kind === "pf" ? "<p><strong>Conditions :</strong> " + esc(termsText(b)) + ".</p>" : "<p><strong>Règlement</strong> " + (due2 && kind === "final" ? "avant le " + due : "à l'accord du devis") + ", en indiquant la référence " + n + ".</p>") +
      payLines() +
      (kind === "final" ? '<p class="small">Tout retard de paiement peut entraîner des pénalités de retard et des frais de recouvrement.</p>' : "") +
      qrBlock(kind === "final" ? "avis" : "site"));
  }

  function approvalDate(b) {
    var m = (b.booking_messages || []).filter(function (x) { return x.author === "client" && /^Devis approuvé/.test(x.body); })[0];
    return m ? new Date(m.created_at).toLocaleString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : null;
  }

  function contract(b) {
    var n = ref("HS-C", b), ad = approvalDate(b), d = new Date().toLocaleDateString("fr-FR"), sp = split(b.quote_amount);
    var start = b.payment_terms === "avant" ? "la réception du paiement" : b.payment_terms === "acompte" ? "la réception de l'acompte" : "l'approbation du devis";
    var art = function (t, body) { return '<div class="pg"><h2>' + t + "</h2><p>" + body + "</p></div>"; };
    var sched = b.payment_terms === "acompte"
      ? "Acompte de 50 %" + (sp ? " (" + esc(sp.half) + ")" : "") + " avant le démarrage ; solde de 50 %" + (sp ? " (" + esc(sp.rest) + ")" : "") + " à la livraison."
      : b.payment_terms === "apres" ? "Règlement intégral sur facture, par virement bancaire, sous " + (b.pay_days || 15) + " jours après la livraison." : "Règlement intégral avant le démarrage du travail.";
    open("Contrat " + n,
      "<h1>CONTRAT DE PRESTATION DE SERVICES</h1><p class=\"mut\">N° " + n + " · établi le " + d + "</p>" +
      '<div class="parties"><div>' + seller().replace("Émetteur", "Le Prestataire") + "</div><div>" + buyer(b).replace(">Client<", ">Le Client<") + "</div></div>" +
      art("Article 1 — Objet", "Le Prestataire réalise pour le Client la prestation suivante : <strong>" + esc(b.service) + "</strong>. Le détail figure en annexe 1 et dans le devis approuvé, qui font partie du présent contrat.") +
      art("Article 2 — Prix", "Le prix convenu est de <strong>" + esc(b.quote_amount || "voir devis") + "</strong>" + (b.discount_percent ? ", après réduction de " + b.discount_percent + " % (" + esc(b.discount_code || "") + ")" : "") + ". Toute demande hors du cadre du devis fait l'objet d'un nouveau devis.") +
      art("Article 3 — Délai", "Délai de livraison : " + esc(b.quote_delay || "précisé dans le devis") + ", à compter de " + start + ", et sous réserve que le Client fournisse les éléments nécessaires (textes, images, logos) en temps utile.") +
      art("Article 4 — Paiement", "Modalités : " + esc(sched) + " Le paiement s'effectue par virement bancaire ou Mobile Money, en indiquant la référence de la commande. Les frais de transfert sont à la charge du Client. Tout retard de paiement peut entraîner des pénalités de retard.") +
      art("Article 5 — Durée et fin du contrat", "Le contrat prend effet à l'acceptation du devis. Il prend fin à la livraison de la création, à sa validation par le Client et au paiement intégral du prix. Les articles relatifs à la propriété intellectuelle, à la confidentialité et aux litiges restent applicables après la fin du contrat.") +
      art("Article 6 — Retouches", "Les retouches prévues dans le devis sont incluses. Les modifications supplémentaires peuvent faire l'objet d'un devis complémentaire.") +
      art("Article 7 — Obligations du Prestataire", "Le Prestataire exécute la prestation avec soin et de bonne foi, dans le délai convenu, informe le Client de toute difficulté, et livre les fichiers finaux depuis l'espace client.") +
      art("Article 8 — Obligations du Client", "Le Client fournit des éléments dont il détient les droits et garantit le Prestataire contre toute réclamation de tiers liée à ces éléments. Il valide la livraison ou signale ses demandes de retouche depuis son espace client, dans un délai raisonnable.") +
      art("Article 9 — Propriété intellectuelle", "À la réception du paiement intégral, le Prestataire cède au Client les droits d'utilisation de la création livrée, pour l'usage prévu. Le Prestataire peut présenter la réalisation dans son portfolio, sauf opposition écrite du Client.") +
      art("Article 10 — Confidentialité et données", "Les informations échangées restent confidentielles. Les données personnelles sont utilisées uniquement pour exécuter la commande, conformément à la politique de confidentialité du site (" + SITE.replace("https://", "") + ").") +
      art("Article 11 — Annulation", "Avant le démarrage du travail, l'annulation est sans frais. Après le démarrage, le travail déjà réalisé reste dû au prorata de son avancement, et l'acompte versé n'est pas remboursable à hauteur de ce travail.") +
      art("Article 12 — Responsabilité", "La responsabilité du Prestataire est limitée au montant de la prestation. Il ne répond pas du contenu fourni par le Client ni de l'usage qui est fait de la création livrée.") +
      art("Article 13 — Droit applicable et litiges", "Le présent contrat est soumis au droit béninois. En cas de litige, les parties recherchent d'abord une solution amiable ; à défaut, les tribunaux compétents de Cotonou sont seuls compétents.") +
      art("Article 14 — Acceptation électronique", "Le Client accepte le présent contrat en approuvant le devis dans son espace client. " + (ad ? "<strong>Devis approuvé électroniquement le " + esc(ad) + ".</strong>" : "<strong>Acceptation en attente.</strong>") + " Cette approbation vaut signature.") +
      '<div class="sig"><div>Le Prestataire<br><span class="mut">' + esc(K.owner || "") + '</span></div><div>Le Client<br><span class="mut">' + esc(b.contact_name || "") + (ad ? " · accepté en ligne" : "") + "</span></div></div>" +
      '<div class="pg"><h2>Annexe 1 — Description de la prestation</h2><table><tr><th>Prestation</th><th>Description de la demande</th><th class="r">Prix</th><th>Délai</th></tr><tr><td>' + esc(b.service) + "</td><td>" + esc((b.description || "").slice(0, 700)) + ((b.description || "").length > 700 ? "…" : "") + '</td><td class="r">' + esc(b.quote_amount || "voir devis") + "</td><td>" + esc(b.quote_delay || "voir devis") + "</td></tr></table></div>" +
      qrBlock("site"));
  }

  H.docs = { invoice: invoice, contract: contract, split: split };
})();
