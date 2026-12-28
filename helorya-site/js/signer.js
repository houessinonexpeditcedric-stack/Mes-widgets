/* HELORYA SERVICES — page de signature (le client relit puis signe devis ou contrat).
   Les textes, tarifs et calculs ci-dessous sont des copies de js/admin-devis.js : en cas de changement, mettre les deux à jour. */
(function () {
  "use strict";
  var C = window.HELORYA_CONFIG, H = window.HELORYA, sb = H && H.sb, esc = H && H.esc;
  var S = [{"n":"01","name":"Affiche d'événement","cat":"Affiches et flyers","price":10.0,"delay":"24 h","en":"Event poster","den":"24 h","xof":6000,"eur":9.0},{"n":"02","name":"Flyer promotionnel","cat":"Affiches et flyers","price":10.0,"delay":"24 h","en":"Promotional flyer","den":"24 h","xof":6000,"eur":9.0},{"n":"03","name":"Affiche de formation","cat":"Affiches et flyers","price":10.0,"delay":"24 h","en":"Training poster","den":"24 h","xof":6000,"eur":9.0},{"n":"04","name":"Flyer mode et couture","cat":"Affiches et flyers","price":10.0,"delay":"24 h","en":"Fashion and tailoring flyer","den":"24 h","xof":6000,"eur":9.0},{"n":"05","name":"Invitation et faire-part","cat":"Affiches et flyers","price":10.0,"delay":"24 h","en":"Invitation card","den":"24 h","xof":6000,"eur":9.0},{"n":"06","name":"Post Instagram ou Facebook","cat":"Réseaux sociaux","price":5.0,"delay":"24 h","en":"Instagram or Facebook post","den":"24 h","xof":3000,"eur":4.5},{"n":"07","name":"Pack 3 visuels réseaux sociaux","cat":"Réseaux sociaux","price":25.0,"delay":"48 h","en":"Pack of 3 social media visuals","den":"48 h","xof":15000,"eur":23.0},{"n":"08","name":"Statut et story WhatsApp","cat":"Réseaux sociaux","price":5.0,"delay":"24 h","en":"WhatsApp status and story","den":"24 h","xof":3000,"eur":4.5},{"n":"09","name":"Bannière de page","cat":"Réseaux sociaux","price":5.0,"delay":"24 h","en":"Page banner","den":"24 h","xof":3000,"eur":4.5},{"n":"10","name":"Logo simple","cat":"Identité visuelle","price":35.0,"delay":"3 jours","en":"Simple logo","den":"3 days","xof":21000,"eur":32.0},{"n":"11","name":"Carte de visite recto-verso","cat":"Identité visuelle","price":13.0,"delay":"48 h","en":"Double-sided business card","den":"48 h","xof":8000,"eur":12.0},{"n":"12","name":"Kit identité : logo et carte","cat":"Identité visuelle","price":48.0,"delay":"4 jours","en":"Identity kit: logo and card","den":"4 days","xof":29000,"eur":44.0},{"n":"13","name":"Menu de restaurant","cat":"Print et mise en page","price":15.0,"delay":"48 h","en":"Restaurant menu","den":"48 h","xof":9000,"eur":13.5},{"n":"14","name":"Dépliant 3 volets","cat":"Print et mise en page","price":30.0,"delay":"3 jours","en":"Tri-fold brochure","den":"3 days","xof":18000,"eur":27.5},{"n":"15","name":"Liste de prix de boutique","cat":"Print et mise en page","price":15.0,"delay":"48 h","en":"Shop price list","den":"48 h","xof":9000,"eur":13.5},{"n":"16","name":"Détourage de produit","cat":"Retouche et IA","price":3.0,"delay":"24 h","en":"Product cut-out","den":"24 h","xof":2000,"eur":3.0},{"n":"17","name":"Retouche de portrait","cat":"Retouche et IA","price":3.0,"delay":"24 h","en":"Portrait retouching","den":"24 h","xof":2000,"eur":3.0},{"n":"18","name":"Retouche photo avant / après","cat":"Retouche et IA","price":10.0,"delay":"48 h","en":"Before / after photo retouching","den":"48 h","xof":6000,"eur":9.0},{"n":"19","name":"Montage photo publicitaire","cat":"Retouche et IA","price":10.0,"delay":"48 h","en":"Advertising photo composite","den":"48 h","xof":6000,"eur":9.0},{"n":"20","name":"Mise en page de CV","cat":"Secrétariat","price":11.0,"delay":"24 h","en":"CV layout","den":"24 h","xof":6500,"eur":10.0},{"n":"21","name":"Mise en forme de document","cat":"Secrétariat","price":11.0,"delay":"24 h","en":"Document formatting","den":"24 h","xof":6500,"eur":10.0},{"n":"22","name":"Saisie de données","cat":"Secrétariat","price":10.0,"delay":"48 h","en":"Data entry","den":"48 h","xof":6000,"eur":9.0},{"n":"23","name":"Assistance virtuelle","cat":"Secrétariat","price":12.0,"delay":"Selon besoin","en":"Virtual assistance","den":"As needed","xof":7000,"eur":10.5}];
  var LG = {
  fr: { quote: "DEVIS", no: "N°", date: "Date", prov: "PRESTATAIRE", where: "Cotonou, Bénin · à distance", tag: "GRAPHISME · SECRÉTARIAT VIRTUEL", client: "CLIENT", name: "Nom", co: "Entreprise", email: "E-mail", proj: "Projet", ph1: "Prénom Nom", ph2: "Nom de l'entreprise", ph3: "adresse e-mail", ph4: "Ex. Menu et affiche",
    svc: "SERVICE", desc: "DESCRIPTION", qty: "QTÉ", price: "PRIX ($)", tot: "TOTAL", det: "Détail (facultatif)", pick: "— Choisir un service —", other: "Autre (sur mesure)", custom: "Sur mesure", sub: "Sous-total", rush: "Urgence (+50 %)", disc: "Remise", dv: "DÉLAI ET VALIDITÉ", dl: "Délai de livraison :", v1: "Devis valable", v2: "jours.", rev: "Retouches incluses dans le prix.", pay: "PAIEMENT", pm: "Les moyens de paiement sont indiqués à l'acceptation du devis.",
    acc1: "Pour accepter ce devis", acc2: ", répondez simplement à l'e-mail qui l'accompagne en écrivant « Devis accepté ». Nous commençons dès la confirmation du paiement convenu.", fusd: "Prix en dollars US", feur: "Prix en euros (1 € = 655,957 FCFA, taux fixe)", fxof: function (r) { return "Prix en FCFA, convertis des tarifs en dollars US au taux de " + r + " FCFA pour 1 $"; }, nolines: "Sur mesure" },
  en: { quote: "QUOTE", no: "No.", date: "Date", prov: "PROVIDER", where: "Cotonou, Benin · remote", tag: "GRAPHIC DESIGN · VIRTUAL ASSISTANCE", client: "CLIENT", name: "Name", co: "Company", email: "E-mail", proj: "Project", ph1: "First and last name", ph2: "Company name", ph3: "e-mail address", ph4: "E.g. Menu and poster",
    svc: "SERVICE", desc: "DESCRIPTION", qty: "QTY", price: "PRICE ($)", tot: "TOTAL", det: "Details (optional)", pick: "— Select a service —", other: "Other (custom)", custom: "Custom work", sub: "Subtotal", rush: "Rush delivery (+50 %)", disc: "Discount", dv: "DELIVERY AND VALIDITY", dl: "Delivery time:", v1: "Quote valid for", v2: "days.", rev: "Revisions included in the price.", pay: "PAYMENT", pm: "Payment methods are provided once the quote is accepted.",
    acc1: "To accept this quote", acc2: ", simply reply to the e-mail it came with and write “Quote accepted”. We start as soon as the agreed payment is confirmed.", fusd: "Prices in US dollars", feur: "Prices in euros (1 € = 655.957 CFA francs, fixed rate)", fxof: function (r) { return "Prices in CFA francs (FCFA), converted from our US dollar rates at " + r + " FCFA per $1"; } }
};
var TERMS_EN = ["100 % upfront, before work starts", "50 % deposit on acceptance, balance on delivery", "100 % after delivery"];
  var TERMS = ["100 % avant le début du travail", "Acompte de 50 % à l'accord, solde à la livraison", "100 % après la livraison"];
  function conv(usd, cur, rate) {
    if (cur === "USD") return Math.round(usd * 100) / 100;
    if (cur === "EUR") return Math.round(usd * (rate || 600) / 655.957 * 100) / 100;
    return Math.round(usd * (rate || 600) / 10) * 10;
  }
  function fmt(v, cur, lang) {
    var en = lang === "en", loc = en ? "en-US" : "fr-FR";
    if (cur === "USD") return (en ? "$" : "") + v.toLocaleString(loc, { maximumFractionDigits: 2 }) + (en ? "" : " $");
    if (cur === "EUR") { var e = v.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return en ? "€" + e : e + " €"; }
    return v.toLocaleString(loc) + " FCFA";
  }
  function money(usd, cur, rate, lang) { return fmt(conv(usd, cur, rate), cur, lang); }
  function toUsd(v, cur, rate) { rate = +rate || 600; return cur === "USD" ? v : cur === "EUR" ? v * 655.957 / rate : v / rate; }
  function gridPrice(svc, cur) { return cur === "XOF" ? svc.xof : cur === "EUR" ? svc.eur : svc.price; }
  function totals(d) {
    var sub = 0; (d.lines || []).forEach(function (l) { sub += (+l.qty || 0) * (+l.price || 0); });
    var ex = d.urgent ? sub * 0.5 : 0, ds = (sub + ex) * Math.min(100, Math.max(0, +d.discount || 0)) / 100;
    return { sub: sub, ex: ex, ds: ds, total: sub + ex - ds };
  }
  var LK = {
    fr: { fac: "FACTURE", ctr: "CONTRAT DE PRESTATION DE SERVICES", due: "Échéance", dueh: "ÉCHÉANCE", link: "Devis lié", addr: "Adresse", paid: "Déjà payé", rest: "RESTE À PAYER", how: "MOYENS DE PAIEMENT",
      ref: "Indiquez le numéro de la facture en référence du paiement.", nopay: "Coordonnées de paiement communiquées sur demande.", bank: "Virement", thanks: "Merci pour votre confiance.",
      cl: "LE CLIENT", pr: "LE PRESTATAIRE", svcs: "PRESTATIONS ET PRIX", sched: ["Règlement intégral avant le démarrage du travail.", "Acompte de 50 % avant le démarrage ; solde de 50 % à la livraison.", "Règlement intégral sur facture, sous 15 jours après la livraison."],
      c: [["OBJET", "Le Prestataire réalise pour le Client les prestations décrites dans le tableau « Prestations et prix » ci-dessus, qui fait partie du contrat. Toute demande hors de ce tableau fait l'objet d'un nouveau devis."],
        ["RÉMUNÉRATION", "Prix convenu : <strong id=\"ctot\"></strong>. <span id=\"csched\"></span> Frais de transfert à la charge du Client. Retard de paiement : pénalités possibles."],
        ["DURÉE", "Délai de livraison : <strong id=\"cdelay\"></strong>, à compter de la signature du contrat et de la réception du premier paiement convenu. Le contrat prend fin à la livraison, à la validation du Client et au paiement intégral."],
        ["OBLIGATIONS DU PRESTATAIRE", "Exécuter la prestation avec soin et de bonne foi, dans le délai convenu ; informer le Client de toute difficulté ; livrer les fichiers finaux dans les formats convenus ; inclure les retouches prévues dans le devis."],
        ["OBLIGATIONS DU CLIENT", "Fournir en temps utile les éléments nécessaires (textes, images, logos) dont il détient les droits, et garantir le Prestataire contre toute réclamation de tiers liée à ces éléments ; valider la livraison ou demander ses retouches dans un délai raisonnable ; payer le prix aux échéances prévues."],
        ["PROPRIÉTÉ INTELLECTUELLE", "À réception du paiement intégral, le Prestataire cède au Client les droits d'utilisation de la création livrée, pour l'usage prévu. Le Prestataire peut présenter la réalisation dans son portfolio, sauf opposition écrite du Client."],
        ["CONFIDENTIALITÉ ET DONNÉES", "Les informations échangées restent confidentielles. Les données personnelles servent uniquement à exécuter la commande, selon la politique de confidentialité du site (heloryaservices.com)."],
        ["ANNULATION", "Avant le démarrage du travail : sans frais. Après le démarrage : le travail déjà réalisé reste dû au prorata de son avancement, et l'acompte versé reste acquis à due concurrence."],
        ["RESPONSABILITÉ", "La responsabilité du Prestataire est limitée au montant de la prestation. Il ne répond pas du contenu fourni par le Client ni de l'usage de la création livrée."],
        ["DROIT APPLICABLE ET LITIGES", "Le présent contrat est soumis au droit béninois. En cas de litige, les parties recherchent d'abord une solution amiable ; à défaut, les tribunaux compétents de Cotonou sont seuls compétents."]],
      sig: "Fait à Cotonou, le", sigp: "Le Prestataire", sigc: "Le Client", appr: "Lu et approuvé" },
    en: { fac: "INVOICE", ctr: "SERVICE AGREEMENT", due: "Due date", dueh: "DUE DATE", link: "Related quote", addr: "Address", paid: "Already paid", rest: "BALANCE DUE", how: "HOW TO PAY",
      ref: "Please quote the invoice number as the payment reference.", nopay: "Payment details available on request.", bank: "Bank transfer", thanks: "Thank you for your trust.",
      cl: "THE CLIENT", pr: "THE PROVIDER", svcs: "SERVICES AND PRICES", sched: ["Full payment before work starts.", "50 % deposit before work starts; 50 % balance on delivery.", "Full payment on invoice, within 15 days after delivery."],
      c: [["SUBJECT", "The Provider carries out for the Client the services described in the “Services and prices” table above, which forms part of this agreement. Any request outside that table is the subject of a new quote."],
        ["PRICE", "Agreed price: <strong id=\"ctot\"></strong>. <span id=\"csched\"></span> Transfer fees are borne by the Client. Late payment: penalties may apply."],
        ["DURATION", "Delivery time: <strong id=\"cdelay\"></strong>, counted from signature of the agreement and receipt of the first agreed payment. The agreement ends on delivery, approval by the Client and full payment."],
        ["PROVIDER'S OBLIGATIONS", "To perform the service with care and in good faith, within the agreed time; to inform the Client of any difficulty; to deliver the final files in the agreed formats; to include the revisions planned in the quote."],
        ["CLIENT'S OBLIGATIONS", "To provide in good time the necessary materials (texts, images, logos) for which the Client holds the rights, and to hold the Provider harmless from any third-party claim relating to them; to approve the delivery or request revisions within a reasonable time; to pay the price when due."],
        ["INTELLECTUAL PROPERTY", "Upon receipt of full payment, the Provider grants the Client the right to use the delivered work for its intended purpose. The Provider may show the work in their portfolio unless the Client objects in writing."],
        ["CONFIDENTIALITY AND DATA", "Information exchanged remains confidential. Personal data is used only to carry out the order, in line with the privacy policy of the website (heloryaservices.com)."],
        ["CANCELLATION", "Before work starts: free of charge. After work has started: work already done remains due in proportion to its progress, and any deposit paid is kept up to that amount."],
        ["LIABILITY", "The Provider's liability is limited to the amount of the service. The Provider is not liable for content supplied by the Client or for how the delivered work is used."],
        ["GOVERNING LAW AND DISPUTES", "This agreement is governed by the law of Benin. In case of dispute, the parties first seek an amicable solution; failing that, the competent courts of Cotonou have sole jurisdiction."]],
      sig: "Done in Cotonou, on", sigp: "The Provider", sigc: "The Client", appr: "Read and approved" }
  };

  var SG = {
    fr: { ttlQ: "Accepter ce devis", ttlC: "Signer ce contrat", chkQ: "J'ai lu ce devis et je l'accepte.", chkC: "J'ai lu ce contrat et j'accepte ses conditions.", name: "Votre nom complet", draw: "Votre signature (au doigt ou à la souris)", drawOpt: " — facultatif", clear: "Effacer", btnQ: "Accepter le devis", btnC: "Signer le contrat",
      eName: "Indiquez votre nom complet.", eChk: "Cochez la case pour confirmer que vous avez lu le document.", eSig: "Dessinez votre signature dans le cadre.", legal: "En validant, vous acceptez ce document. La date, l'heure et votre nom sont enregistrés comme preuve.",
      done: "Merci ! Votre accord a bien été enregistré le", signedBy: "Signé en ligne par", print: "Enregistrer / imprimer une copie (PDF)", expired: "Ce devis a expiré. Merci de demander un nouveau devis.", notfound: "Ce lien n'est plus valable ou le document n'est pas disponible. Merci de contacter HELORYA SERVICES.", loading: "Chargement du document…", fail: "L'enregistrement a échoué : ", valid: "Valable jusqu'au", unit: "Prix unit.", on: "le", signhere: "Signature" },
    en: { ttlQ: "Accept this quote", ttlC: "Sign this agreement", chkQ: "I have read this quote and I accept it.", chkC: "I have read this agreement and I accept its terms.", name: "Your full name", draw: "Your signature (with your finger or mouse)", drawOpt: " — optional", clear: "Clear", btnQ: "Accept the quote", btnC: "Sign the agreement",
      eName: "Please enter your full name.", eChk: "Please tick the box to confirm you have read the document.", eSig: "Please draw your signature in the box.", legal: "By confirming, you accept this document. The date, time and your name are recorded as proof.",
      done: "Thank you! Your agreement has been recorded on", signedBy: "Signed online by", print: "Save / print a copy (PDF)", expired: "This quote has expired. Please ask for a new quote.", notfound: "This link is no longer valid or the document is unavailable. Please contact HELORYA SERVICES.", loading: "Loading the document…", fail: "Saving failed: ", valid: "Valid until", unit: "Unit price", on: "on", signhere: "Signature" }
  };
  var root = document.getElementById("root"), token = new URLSearchParams(location.search).get("t") || "";
  var q = function (s) { return document.querySelector(s); };
  var p2 = function (x) { return ("0" + x).slice(-2); };
  var frDate = function (d, lang) { d = new Date(d); return lang === "en" ? p2(d.getDate()) + "/" + p2(d.getMonth() + 1) + "/" + d.getFullYear() : p2(d.getDate()) + "/" + p2(d.getMonth() + 1) + "/" + d.getFullYear(); };
  var frTime = function (d) { d = new Date(d); return p2(d.getDate()) + "/" + p2(d.getMonth() + 1) + "/" + d.getFullYear() + " " + p2(d.getHours()) + ":" + p2(d.getMinutes()); };
  var logo = (window.HS_ASSETS || {}).logoNavy || "assets/logo-navy.png";
  var doc = null, drawn = false;

  function svcName(n, lang) { if (lang !== "en") return n; var m = S.filter(function (s) { return s.name === n; })[0]; return m ? m.en : n; }
  function render() {
    var d = doc, lang = d.lang === "en" ? "en" : "fr", L = LG[lang], X = LK[lang], G = SG[lang], k = d.kind, t = totals(d), cu = d.currency, r = +d.rate || 600;
    var ti = TERMS.indexOf(d.terms); if (ti < 0) ti = 0;
    var title = k === "contrat" ? X.ctr : L.quote, mf = function (v) { return money(v, cu, r, lang); };
    var exp = k === "devis" && !d.signed_at && new Date(d.created_at).getTime() + (+d.valid_days || 30) * 864e5 < Date.now();
    var until = new Date(new Date(d.created_at).getTime() + (+d.valid_days || 30) * 864e5);
    var rows = (d.lines || []).map(function (l) {
      return "<tr><td><b>" + esc(svcName(l.svc, lang)) + "</b></td><td>" + esc(l.desc || "") + '</td><td class="n q">' + (+l.qty || 1) + '</td><td class="n pu">' + mf(+l.price || 0) + '</td><td class="n tt">' + mf((+l.qty || 1) * (+l.price || 0)) + "</td></tr>";
    }).join("");
    var sub = '<div class="tot"><div><span>' + L.sub + "</span><span>" + mf(t.sub) + "</span></div>" + (t.ex ? "<div><span>" + L.rush + "</span><span>+ " + mf(t.ex) + "</span></div>" : "") + (+d.discount ? "<div><span>" + L.disc + " (" + (+d.discount) + " %)</span><span>− " + mf(t.ds) + "</span></div>" : "") + '<div class="g"><span>' + L.tot + "</span><span>" + mf(t.total) + "</span></div></div>";
    var termsTxt = lang === "en" ? TERMS_EN[ti] : TERMS[ti];
    var cond = '<div class="cond"><div><h3>' + L.dv + "</h3><ul><li>" + L.dl + " <b>" + esc(d.delay || "—") + "</b></li>" + (k === "devis" ? "<li>" + G.valid + " <b>" + frDate(until, lang) + "</b></li><li>" + L.rev + "</li>" : "") + "</ul></div><div><h3>" + L.pay + "</h3><p>" + esc(termsTxt) + "</p>" + (k === "devis" ? "<p style=\"margin-top:6px\">" + L.pm + "</p>" : "") + "</div></div>";
    var clauses = "";
    if (k === "contrat") {
      clauses = '<div class="clauses">' + X.c.map(function (c, i) {
        var txt = c[1].replace('<strong id="ctot"></strong>', "<strong>" + mf(t.total) + "</strong>").replace('<span id="csched"></span>', X.sched[ti]).replace('<strong id="cdelay"></strong>', "<strong>" + esc(d.delay || "—") + "</strong>");
        return '<div class="cl"><h4>' + (i + 1) + ". " + c[0] + "</h4><p>" + txt + "</p></div>";
      }).join("") + "</div>";
    }
    var sigBlock;
    if (k === "contrat") sigBlock = '<div class="sig"><div><b>' + X.sigp + "</b><br><small>Gaëlle Lawson</small>" + (d.provider_signature ? '<br><img src="' + d.provider_signature + '" alt="" style="height:60px;margin-top:4px">' : "") + "</div><div><b>" + X.sigc + "</b><br><small>" + esc(d.company || d.client_name || "") + "</small>" + (d.signed_at ? '<br>' + (d.signature_data ? '<img src="' + d.signature_data + '" alt="" style="height:60px;margin-top:4px">' : "") + "<br><small>" + G.signedBy + " <b>" + esc(d.signed_name) + "</b> " + G.on + " " + frTime(d.signed_at) + "</small>" : "") + "</div></div>";
    else sigBlock = d.signed_at ? '<div class="acc" style="border-color:#2e9b57"><b>✔ ' + G.signedBy + " " + esc(d.signed_name) + "</b> " + G.on + " " + frTime(d.signed_at) + (d.signature_data ? '<br><img src="' + d.signature_data + '" alt="" style="height:60px;margin-top:6px">' : "") + "</div>" : "";
    var sel = k === "contrat" ? '<h3 style="font-size:11px;letter-spacing:3px;color:#8a6a1c;margin:18px 0 0">' + X.svcs + "</h3>" : "";
    var html =
      '<div class="page"><div class="top"><div class="brand"><img src="' + logo + '" alt=""><div><b>HELORYA SERVICES</b><span>' + L.tag + '</span></div></div><div class="doc"><h1 style="' + (k === "contrat" ? "font-size:18px;max-width:300px" : "") + '">' + title + "</h1><div>" + L.no + " <b>" + esc(d.number) + "</b></div><div>" + L.date + " : " + frDate(d.created_at, lang) + "</div></div></div>" +
      '<div class="meta"><div class="box"><h3>' + (k === "contrat" ? X.pr : L.prov) + "</h3><b>Gaëlle Lawson</b><br>HELORYA SERVICES<br>" + L.where + "<br>" + esc((C.COMPANY && C.COMPANY.email) || C.ADMIN_EMAIL) + "<br>heloryaservices.com" + ((C.COMPANY || {}).ifu ? "<br>IFU : " + esc(C.COMPANY.ifu) : "") + ((C.COMPANY || {}).rccm ? "<br>RCCM : " + esc(C.COMPANY.rccm) : "") + "</div>" +
      '<div class="box"><h3>' + (k === "contrat" ? X.cl : L.client) + "</h3>" + [[L.name, d.client_name], [L.co, d.company], [X.addr, d.client_address], [L.email, d.client_email], [L.proj, d.project]].filter(function (x) { return x[1]; }).map(function (x) { return "<div>" + x[0] + " : <b>" + esc(x[1]) + "</b></div>"; }).join("") + "</div></div>" + sel +
      '<table><thead><tr><th style="width:31%">' + L.svc + "</th><th>" + L.desc + '</th><th class="n q">' + L.qty + '</th><th class="n pu">' + G.unit + '</th><th class="n tt">' + L.tot + "</th></tr></thead><tbody>" + rows + "</tbody></table>" + sub + cond + clauses + sigBlock +
      '<div class="ft">HELORYA SERVICES · ' + (lang === "en" ? "Cotonou, Benin" : "Cotonou, Bénin") + " · heloryaservices.com</div></div>";
    var panel = "";
    if (exp) panel = '<div class="panel err">' + G.expired + "</div>";
    else if (d.signed_at) panel = '<div class="panel ok"><b>' + G.done + " " + frTime(d.signed_at) + '.</b><p style="margin-top:8px"><button type="button" id="print">' + G.print + "</button></p></div>";
    else panel = '<div class="panel"><h2>' + (k === "contrat" ? G.ttlC : G.ttlQ) + '</h2><label class="chk"><input type="checkbox" id="chk"> ' + (k === "contrat" ? G.chkC : G.chkQ) + '</label>' +
      '<label class="lb">' + G.name + '<input id="nm" type="text" autocomplete="name" maxlength="120"></label>' +
      '<label class="lb">' + G.draw + (k === "contrat" ? "" : G.drawOpt) + '</label><canvas id="cv" width="600" height="200"></canvas><p><button type="button" class="o" id="clr">' + G.clear + '</button></p>' +
      '<p class="legal">' + G.legal + '</p><p id="er" class="er"></p><button type="button" id="go" class="big">' + (k === "contrat" ? G.btnC : G.btnQ) + "</button></div>";
    root.innerHTML = '<div class="wrap2">' + html + panel + "</div>";
    if (q("#go")) initSign(k, G);
    if (q("#print")) q("#print").addEventListener("click", function () { window.print(); });
    document.title = d.number + " — HELORYA SERVICES";
  }
  function initSign(k, G) {
    var cv = q("#cv"), ctx = cv.getContext("2d"), down = false;
    ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#101A4A";
    var pos = function (e) { var b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) * cv.width / b.width, y: (e.clientY - b.top) * cv.height / b.height }; };
    cv.addEventListener("pointerdown", function (e) { down = true; cv.setPointerCapture(e.pointerId); var p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 0.1, p.y + 0.1); ctx.stroke(); drawn = true; e.preventDefault(); });
    cv.addEventListener("pointermove", function (e) { if (!down) return; var p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); e.preventDefault(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { cv.addEventListener(n, function () { down = false; }); });
    q("#clr").addEventListener("click", function () { ctx.clearRect(0, 0, cv.width, cv.height); drawn = false; });
    q("#go").addEventListener("click", async function () {
      var er = q("#er"), nm = q("#nm").value.trim(); er.textContent = "";
      if (!q("#chk").checked) { er.textContent = G.eChk; return; }
      if (nm.length < 2) { er.textContent = G.eName; return; }
      if (k === "contrat" && !drawn) { er.textContent = G.eSig; return; }
      var btn = q("#go"); btn.disabled = true;
      var r = await sb.rpc("sign_document", { p_token: token, p_name: nm, p_signature: drawn ? cv.toDataURL("image/png") : null });
      if (r.error) { btn.disabled = false; er.textContent = /expir/i.test(r.error.message) ? G.expired : G.fail + r.error.message; return; }
      var g = await sb.rpc("get_signing_doc", { p_token: token }); if (g.data) doc = g.data; render(); window.scrollTo(0, 0);
    });
  }
  async function start() {
    if (!/^[0-9a-f-]{36}$/i.test(token)) { root.innerHTML = '<div class="wrap2"><div class="panel err">' + SG.fr.notfound + "</div></div>"; return; }
    var r = await sb.rpc("get_signing_doc", { p_token: token });
    if (r.error || !r.data) { root.innerHTML = '<div class="wrap2"><div class="panel err">' + SG.fr.notfound + "<br><small>" + SG.en.notfound + "</small></div></div>"; return; }
    doc = r.data; render();
  }
  start();
})();
