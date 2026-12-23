/* HELORYA SERVICES — documents imprimables : facture, facture d'acompte, proforma, contrat.
   Utilisé par l'espace client (compte.html) et par l'espace admin.
   Le logo et les codes QR sont intégrés dans js/doc-assets.js : ils s'impriment toujours. */
(function () {
  "use strict";
  var H = window.HELORYA, C = window.HELORYA_CONFIG || {};
  if (!H) return;
  var esc = H.esc, A = window.HS_ASSETS || {};
  var SITE = C.SITE_URL || "https://heloryaservices.com";
  var K = C.COMPANY || {};
  var logoNavy = A.logoNavy || SITE + "/assets/logo-navy.png";
  var qrSite = A.qrSite || SITE + "/assets/qr-site.svg", qrAvis = A.qrAvis || SITE + "/assets/qr-avis.svg";

  var CSS = [
    "*{box-sizing:border-box}",
    "body{font:13.5px/1.55 Arial,Helvetica,sans-serif;color:#101A4A;max-width:800px;margin:24px auto;padding:0 24px;-webkit-print-color-adjust:exact;print-color-adjust:exact}",
    "h1{margin:0;font-size:19px;letter-spacing:.02em}h2{font-size:14px;margin:0 0 6px;color:#101A4A}p{margin:0 0 8px}",
    ".btn{padding:10px 18px;border:0;background:#E9B44C;color:#101A4A;font-weight:700;border-radius:8px;cursor:pointer;margin-bottom:10px}",
    ".head{text-align:center;margin-bottom:6px}.head img{width:96px;height:96px}.head .wm{font-weight:800;letter-spacing:.32em;font-size:17px;margin-top:2px}.head .tg{letter-spacing:.2em;font-size:10px;color:#6b7390;margin-top:2px}",
    ".gl{height:3px;background:#E9B44C;border-radius:3px;margin:12px 0 16px}",
    ".mut{color:#5b6480}.small{font-size:11px;color:#5b6480}",
    ".two{display:flex;gap:30px;margin:14px 0 18px}.two>div{flex:1}.two .lb{font-weight:700;color:#8a6210;margin-bottom:2px}",
    "table{width:100%;border-collapse:collapse}",
    "table.items th{background:#101A4A;color:#fff;padding:9px 10px;text-align:left;font-size:12px}",
    "table.items td{border:1px solid #dfe3ef;padding:9px 10px}table.items tr.band td{background:#E8EBF5;font-weight:700;border-color:#E8EBF5}",
    ".r{text-align:right}.c{text-align:center}",
    ".under{display:flex;gap:24px;margin-top:16px;align-items:flex-start}.under .legal{flex:1;font-size:10.5px;color:#5b6480}",
    "table.recap{width:290px;border-collapse:collapse}table.recap th{background:#101A4A;color:#fff;padding:8px;text-align:center}table.recap td{border:1px solid #dfe3ef;padding:7px 9px}table.recap tr.tot td{background:#E9B44C;font-weight:800;border-color:#E9B44C}",
    ".pay{margin-top:16px;padding:12px 14px;border:1px solid #dfe3ef;border-radius:10px;background:#f6f7fb}.pay ul{margin:4px 0 0;padding-left:18px}",
    ".qr{display:flex;gap:16px;align-items:center;margin-top:20px;page-break-inside:avoid}.qr img{width:100px;height:100px}",
    ".foot{background:#101A4A;color:#fff;font-size:10.5px;text-align:center;padding:11px 14px;border-radius:10px;margin-top:22px}",
    /* contrat */
    ".parties{display:flex;gap:18px;margin:14px 0 4px}.party{flex:1;border:2px solid;border-radius:18px;padding:22px 16px 12px;position:relative}.party .tab{position:absolute;top:-11px;left:50%;transform:translateX(-50%);background:#fff;padding:0 14px;font-weight:800;letter-spacing:.12em;font-size:11px}",
    ".party.cl{border-color:#E9B44C;background:#FFF7E3}.party.cl .tab{color:#8a6210}.party.pr{border-color:#101A4A;background:#E8EBF5}.party.pr .tab{color:#101A4A}",
    ".cards{display:flex;gap:12px;margin:12px 0}.card{flex:1;border:1px solid #cfd5e8;border-radius:18px 18px 18px 18px;background:#E8EBF5;padding:12px 13px;page-break-inside:avoid;font-size:12px}.card.full{flex:none;width:100%;background:#fff;margin:12px 0}.card h3{margin:0 0 6px;font-size:11.5px;letter-spacing:.1em;color:#8a6210;display:flex;align-items:center;gap:8px}",
    ".ic{display:inline-flex;width:26px;height:26px;border-radius:50%;background:#E9B44C;align-items:center;justify-content:center;flex:none}.ic svg{width:15px;height:15px;stroke:#101A4A;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}",
    ".grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0}.grid2 .card{flex:none}",
    ".sig{display:flex;gap:40px;margin-top:26px;page-break-inside:avoid}.sig div{flex:1;border-top:1px solid #101A4A;padding-top:6px;min-height:78px}",
    "@media print{.btn{display:none}body{margin:0 auto}}"
  ].join("");

  function open(title, html) {
    var w = window.open("", "_blank");
    if (!w) { alert("Autorisez l'ouverture de fenêtres pour voir le document."); return; }
    w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>' + esc(title) + "</title><style>" + CSS + '</style></head><body><button class="btn" onclick="print()">Imprimer / Enregistrer en PDF</button>' + header() + html + footerBand() + "</body></html>");
    w.document.close();
  }
  function header() {
    return '<div class="head"><img src="' + logoNavy + '" alt="HELORYA SERVICES"><div class="wm">' + esc((K.name || "HELORYA SERVICES").toUpperCase()) + '</div><div class="tg">GRAPHISTE &amp; SECRÉTAIRE VIRTUELLE</div></div><div class="gl"></div>';
  }
  function footerBand() {
    return '<div class="foot">' + esc(K.name || "HELORYA SERVICES") + " · " + esc(K.address || "Cotonou, Bénin") + (K.ifu ? " · IFU " + esc(K.ifu) : "") + (K.rccm ? " · RCCM " + esc(K.rccm) : "") + (K.email ? " · " + esc(K.email) : "") + " · " + SITE.replace("https://", "") + "</div>";
  }
  function sellerLines() {
    return "<strong>" + esc(K.name || "HELORYA SERVICES") + "</strong>" + (K.owner ? "<br>" + esc(K.owner) : "") + (K.address ? "<br>" + esc(K.address) : "") + (K.ifu ? "<br>IFU : " + esc(K.ifu) : "") + (K.rccm ? "<br>RCCM : " + esc(K.rccm) : "") + (K.email ? "<br>" + esc(K.email) : "");
  }
  function buyerLines(b) {
    return "<strong>" + esc(b.company || b.contact_name || "—") + "</strong>" + (b.company ? "<br>Représentée par " + esc(b.contact_name || "") : "") + (b.contact_email ? "<br>" + esc(b.contact_email) : "");
  }
  function qrBlock(kind) {
    return kind === "avis"
      ? '<div class="qr"><img src="' + qrAvis + '" alt="QR code"><div><strong>Votre avis compte.</strong><br>Scannez ce code pour donner votre avis sur notre travail.<br><span class="mut">' + SITE.replace("https://", "") + "/compte.html</span></div></div>"
      : '<div class="qr"><img src="' + qrSite + '" alt="QR code"><div><strong>Retrouvez-nous en ligne.</strong><br>Scannez ce code pour accéder au site, suivre votre commande et échanger avec nous.<br><span class="mut">' + SITE.replace("https://", "") + "</span></div></div>";
  }
  function ref(prefix, b) { return prefix + "-" + new Date(b.created_at).getFullYear() + "-" + String(b.id).slice(0, 6).toUpperCase(); }
  function payLines() {
    var P = C.PAYMENT || {}, bk = P.bank || {}, momo = (P.momo || []).filter(function (m) { return m.number; });
    return "<ul>" + (bk.iban ? "<li>Virement : " + esc(bk.bank || "") + " · titulaire " + esc(bk.holder || "") + " · IBAN " + esc(bk.iban) + (bk.bic ? " · BIC " + esc(bk.bic) : "") + "</li>" : "<li>Coordonnées de paiement : communiquées dans la discussion de la commande.</li>") +
      momo.map(function (m) { return "<li>" + esc(m.op) + " : " + esc(m.number) + (m.name ? " (" + esc(m.name) + ")" : "") + "</li>"; }).join("") + "</ul>";
  }
  function termsText(b) {
    if (b.payment_terms === "acompte") return "acompte de 50 % avant le démarrage du travail, solde de 50 % à la livraison";
    if (b.payment_terms === "apres") return "règlement sur facture, par virement ou Mobile Money, sous " + (b.pay_days || 15) + " jours après la livraison";
    return "règlement avant le démarrage du travail";
  }
  var fr = function (d) { return new Date(d).toLocaleDateString("fr-FR"); };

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
    var n = ref(kind === "pf" ? "PF" : kind === "acompte" ? "HS-A" : "HS", b), due = fr(Date.now() + (b.pay_days || 15) * 86400000);
    var sp = split(b.quote_amount), total = b.quote_amount || "voir devis";
    var title = kind === "pf" ? "FACTURE PROFORMA" : kind === "acompte" ? "FACTURE D'ACOMPTE" : "FACTURE";
    var line = esc(b.service), amount = esc(total), recap;
    if (kind === "acompte") {
      line = esc(b.service) + " — acompte de 50 %"; amount = sp ? esc(sp.half) : "50 % du devis";
      recap = [["Montant du devis", sp ? sp.total : total], ["Acompte de 50 %", sp ? sp.half : "50 %"]];
    } else if (kind === "final" && b.payment_terms === "acompte" && b.deposit_paid) {
      recap = [["Montant du devis", sp ? sp.total : total], ["Acompte déjà versé", sp ? "− " + sp.half : "− 50 %"]];
    } else recap = [["Montant total", total]];
    var net = kind === "acompte" ? (sp ? sp.half : "50 % du devis") : (kind === "final" && b.payment_terms === "acompte" && b.deposit_paid ? (sp ? sp.rest : "50 % du devis") : total);
    var netLabel = kind === "pf" ? "Total proposé" : kind === "acompte" ? "Acompte à payer" : (b.payment_terms === "acompte" && b.deposit_paid ? "Solde à payer" : "Total à payer");
    open(title + " " + n,
      "<h1>" + title + " N° " + n + " du " + fr(Date.now()) + "</h1>" +
      '<p class="mut">' + (kind === "pf" ? "Valable 30 jours. Document établi avant la prestation, à titre d'accord préalable ou de bon de commande ; il ne vaut pas facture définitive." : kind === "acompte" ? "À régler avant le démarrage du travail." : "Échéance : " + due) + "</p>" +
      '<div class="two"><div>' + sellerLines() + '</div><div><div class="lb">Adresse de facturation</div>' + buyerLines(b) + "</div></div>" +
      '<table class="items"><tr><th>Désignation</th><th class="c">Qté</th><th class="r">Prix unitaire</th><th class="r">Montant</th></tr><tr class="band"><td colspan="4">Prestation</td></tr><tr><td>' + line + '</td><td class="c">1</td><td class="r">' + amount + '</td><td class="r">' + amount + "</td></tr></table>" +
      (b.discount_percent ? '<p class="small" style="margin-top:6px">Réduction appliquée dans le devis : −' + b.discount_percent + " % (" + esc(b.discount_code || "") + ")</p>" : "") +
      '<div class="under"><div class="legal">' + (kind === "final" ? "Tout retard de paiement peut entraîner des pénalités de retard et des frais de recouvrement. " : "") + (K.vatNote ? esc(K.vatNote) : "") + '</div><table class="recap"><tr><th colspan="2">Récapitulatif</th></tr>' +
      recap.map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + "</td></tr>"; }).join("") + '<tr class="tot"><td>' + netLabel + '</td><td class="r">' + esc(net) + "</td></tr></table></div>" +
      '<div class="pay"><strong>Règlement</strong> — ' + (kind === "pf" ? esc(termsText(b)) + "." : kind === "final" ? "avant le " + due + "," : "à l'accord du devis,") + (kind === "pf" ? "" : " en indiquant la référence <strong>" + n + "</strong>.") + payLines() +
      '<p class="small" style="margin-top:6px">Les frais bancaires ou de transfert de l\'envoi sont à la charge du client, afin que le montant net indiqué soit reçu en totalité. Ces coordonnées ne sont communiquées que dans l\'espace client ou sur ce document : ne payez jamais sur un numéro reçu par un autre moyen.</p></div>' +
      '<div class="pay"><strong>Conditions</strong><p class="small" style="margin-top:4px">' + (kind === "pf" ? "Cette proforma n\'est valable que sous réserve de l\'accord du devis." : "Tout retard de paiement peut entraîner la suspension des livraisons en cours. Les fichiers sources restent la propriété de " + esc(K.name || "HELORYA SERVICES") + " jusqu\'au paiement intégral. Les retouches prévues dans le devis sont incluses ; toute demande supplémentaire fait l\'objet d\'un nouveau devis.") + "</p></div>" +
      qrBlock(kind === "final" ? "avis" : "site"));
  }

  function approvalDate(b) {
    var m = (b.booking_messages || []).filter(function (x) { return x.author === "client" && /^Devis approuvé/.test(x.body); })[0];
    return m ? new Date(m.created_at).toLocaleString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : null;
  }
  var ICONS = {
    doc: '<svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z"/><path d="M9 12h6M9 16h6"/></svg>',
    euro: '<svg viewBox="0 0 24 24"><path d="M17 6a7 7 0 1 0 0 12"/><path d="M5 10h8M5 14h8"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5L16 9.5"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>'
  };
  function card(ic, t, body, cls) { return '<div class="card' + (cls ? " " + cls : "") + '"><h3><span class="ic">' + ICONS[ic] + "</span>" + t + "</h3>" + body + "</div>"; }

  function contract(b) {
    var n = ref("HS-C", b), ad = approvalDate(b), sp = split(b.quote_amount);
    var start = b.payment_terms === "avant" ? "la réception du paiement" : b.payment_terms === "acompte" ? "la réception de l'acompte" : "l'approbation du devis";
    var sched = b.payment_terms === "acompte"
      ? "Acompte de 50 %" + (sp ? " (" + esc(sp.half) + ")" : "") + " avant le démarrage ; solde de 50 %" + (sp ? " (" + esc(sp.rest) + ")" : "") + " à la livraison."
      : b.payment_terms === "apres" ? "Règlement intégral sur facture, par virement ou Mobile Money, sous " + (b.pay_days || 15) + " jours après la livraison." : "Règlement intégral avant le démarrage du travail.";
    open("Contrat " + n,
      '<h1 style="text-align:center;font-size:21px;letter-spacing:.05em">CONTRAT DE PRESTATION DE SERVICES</h1><p class="mut" style="text-align:center;margin-top:4px">N° ' + n + " · établi le " + fr(Date.now()) + "</p>" +
      '<div class="parties"><div class="party cl"><span class="tab">LE CLIENT</span>' + buyerLines(b) + '</div><div class="party pr"><span class="tab">LE PRESTATAIRE</span>' + sellerLines() + "</div></div>" +
      '<div class="gl" style="margin-top:18px"></div>' +
      '<div class="cards">' +
      card("doc", "OBJET", "Le Prestataire réalise pour le Client : <strong>" + esc(b.service) + "</strong>. Le détail figure en annexe 1 et dans le devis approuvé, qui fait partie du contrat. Toute demande hors devis fait l'objet d'un nouveau devis.") +
      card("euro", "RÉMUNÉRATION", "Prix convenu : <strong>" + esc(b.quote_amount || "voir devis") + "</strong>" + (b.discount_percent ? " (après réduction de " + b.discount_percent + " %)" : "") + ".<br>" + sched + " Frais de transfert à la charge du Client. Retard de paiement : pénalités possibles.") +
      card("clock", "DURÉE", "Délai de livraison : " + esc(b.quote_delay || "précisé dans le devis") + ", à compter de " + start + ". Le contrat prend effet à l'acceptation du devis et prend fin à la livraison, à la validation du Client et au paiement intégral.") +
      "</div>" +
      card("check", "OBLIGATIONS DU PRESTATAIRE", "Exécuter la prestation avec soin et de bonne foi, dans le délai convenu ; informer le Client de toute difficulté ; livrer les fichiers finaux depuis l'espace client ; inclure les retouches prévues dans le devis.", "full") +
      card("user", "OBLIGATIONS DU CLIENT", "Fournir en temps utile les éléments nécessaires (textes, images, logos) dont il détient les droits, et garantir le Prestataire contre toute réclamation de tiers liée à ces éléments ; valider la livraison ou demander ses retouches depuis son espace client ; payer le prix aux échéances prévues.", "full") +
      '<div class="grid2">' +
      card("doc", "PROPRIÉTÉ INTELLECTUELLE", "À réception du paiement intégral, le Prestataire cède au Client les droits d'utilisation de la création livrée, pour l'usage prévu. Le Prestataire peut présenter la réalisation dans son portfolio, sauf opposition écrite du Client.") +
      card("check", "CONFIDENTIALITÉ ET DONNÉES", "Les informations échangées restent confidentielles. Les données personnelles servent uniquement à exécuter la commande, selon la politique de confidentialité du site (" + SITE.replace("https://", "") + ").") +
      card("clock", "ANNULATION", "Avant le démarrage du travail : sans frais. Après le démarrage : le travail déjà réalisé reste dû au prorata de son avancement, et l'acompte versé reste acquis à due concurrence.") +
      card("euro", "RESPONSABILITÉ", "La responsabilité du Prestataire est limitée au montant de la prestation. Il ne répond pas du contenu fourni par le Client ni de l'usage de la création livrée.") +
      "</div>" +
      card("doc", "DROIT APPLICABLE ET LITIGES", "Le présent contrat est soumis au droit béninois. En cas de litige, les parties recherchent d'abord une solution amiable ; à défaut, les tribunaux compétents de Cotonou sont seuls compétents.", "full") +
      card("check", "ACCEPTATION ÉLECTRONIQUE", "Le Client accepte le présent contrat en approuvant le devis dans son espace client. " + (ad ? "<strong>Devis approuvé électroniquement le " + esc(ad) + ".</strong>" : "<strong>Acceptation en attente.</strong>") + " Cette approbation vaut signature.", "full") +
      '<div class="sig"><div>Le Prestataire<br><span class="mut">' + esc(K.owner || "") + '</span></div><div>Le Client<br><span class="mut">' + esc(b.contact_name || "") + (ad ? " · accepté en ligne" : "") + "</span></div></div>" +
      '<div style="page-break-inside:avoid;margin-top:20px"><h2>Annexe 1 — Description de la prestation</h2><table class="items"><tr><th>Prestation</th><th>Description de la demande</th><th class="r">Prix</th><th>Délai</th></tr><tr><td>' + esc(b.service) + "</td><td>" + esc((b.description || "").slice(0, 700)) + ((b.description || "").length > 700 ? "…" : "") + '</td><td class="r">' + esc(b.quote_amount || "voir devis") + "</td><td>" + esc(b.quote_delay || "voir devis") + "</td></tr></table></div>" +
      qrBlock("site"));
  }

  H.docs = { invoice: invoice, contract: contract, split: split };
})();
