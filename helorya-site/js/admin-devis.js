/* HELORYA SERVICES — devis : création, historique, impression (réservé à l'administratrice) */
(function () {
  "use strict";
  var C = window.HELORYA_CONFIG, H = window.HELORYA, sb = H && H.sb, esc = H && H.esc;
  var root = document.getElementById("root");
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
var KINDS = {
    devis: { pre: "DEV", one: "devis", new: "Nouveau devis", stat: ["Brouillon", "Envoyé", "Accepté", "Refusé"] },
    facture: { pre: "FAC", one: "facture", new: "Nouvelle facture", stat: ["Brouillon", "Envoyée", "Payée", "Annulée"] },
    contrat: { pre: "CTR", one: "contrat", new: "Nouveau contrat", stat: ["Brouillon", "Envoyé", "Signé", "Annulé"] }
  };
  var kindOf = function (x) { return KINDS[x && x.kind] ? x.kind : "devis"; };
  var TERMS = ["100 % avant le début du travail", "Acompte de 50 % à l'accord, solde à la livraison", "100 % après la livraison"];
  var quotes = [], cur = null, provSig = "";
  var q = function (s, r) { return (r || document).querySelector(s); };
  var qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var p2 = function (x) { return ("0" + x).slice(-2); };
  var frDate = function (d) { d = new Date(d); return p2(d.getDate()) + "/" + p2(d.getMonth() + 1) + "/" + d.getFullYear(); };

  if (!sb) { root.innerHTML = "<p>Renseignez d'abord js/config.js (Supabase).</p>"; return; }

  function loginForm(err) {
    root.innerHTML = '<div class="panel" style="max-width:420px;margin:40px auto"><h2>Espace Gaëlle</h2><form id="lf" style="display:grid;gap:10px;margin-top:10px"><input name="e" type="email" required placeholder="E-mail" autocomplete="email" style="padding:10px;border:1px solid #c5c9d3;border-radius:8px"><input name="p" type="password" required placeholder="Mot de passe" autocomplete="current-password" style="padding:10px;border:1px solid #c5c9d3;border-radius:8px"><button type="submit">Me connecter</button>' + (err ? '<p style="color:#b33">' + esc(err) + "</p>" : "") + "</form></div>";
    q("#lf").addEventListener("submit", async function (e) {
      e.preventDefault();
      var r = await sb.auth.signInWithPassword({ email: e.target.e.value.trim(), password: e.target.p.value });
      if (r.error) return loginForm("E-mail ou mot de passe incorrect."); start();
    });
  }
  async function start() {
    var s = (await sb.auth.getSession()).data.session;
    if (!s) return loginForm();
    if ((s.user.email || "").toLowerCase() !== C.ADMIN_EMAIL.toLowerCase()) { root.innerHTML = '<p style="text-align:center;color:#b33">Accès réservé à l\'administratrice.</p>'; return; }
    await load(); showHistory();
  }
  async function load() {
    var st = await sb.from("app_settings").select("*").eq("key", "provider_signature"); provSig = (st.data && st.data[0] && st.data[0].value) || "";
    var r = await sb.from("quotes").select("*").order("created_at", { ascending: false });
    if (r.error) { quotes = []; root.dataset.err = r.error.message; } else { quotes = r.data || []; delete root.dataset.err; }
  }
  function note(t, err) { var m = q("#msg"); if (!m) return; m.textContent = t; m.className = "msg" + (err ? " err" : ""); m.style.display = "block"; clearTimeout(note.t); note.t = setTimeout(function () { m.style.display = "none"; }, 5000); }

  /* ---------- calculs ---------- */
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
  function nextNumber(kind) {
    var pre = KINDS[kind || "devis"].pre, y = new Date().getFullYear(), mx = 0;
    quotes.forEach(function (x) { var m = /^([A-Z]+)-(\d{4})-(\d+)$/.exec(x.number || ""); if (m && m[1] === pre && +m[2] === y) mx = Math.max(mx, +m[3]); });
    return pre + "-" + y + "-" + ("00" + (mx + 1)).slice(-3);
  }

  /* ---------- historique ---------- */
  var KL = { devis: "Devis", facture: "Facture", contrat: "Contrat" };
  var signUrl = function (x) { return "https://heloryaservices.com/signer.html?t=" + x.sign_token; };
  async function copyLink(x) {
    var u = signUrl(x);
    try { await navigator.clipboard.writeText(u); note("Lien de signature copié. Collez-le dans votre e-mail."); } catch (e) { window.prompt("Copiez ce lien (Ctrl+C) :", u); }
  }
  function remaining(x) { var t = conv(totals(x).total, x.currency, x.rate); return Math.max(0, t - (+x.paid || 0)); }
  function showHistory() {
    cur = null;
    var n = function (k) { return quotes.filter(function (x) { return kindOf(x) === k; }).length; };
    var due = quotes.filter(function (x) { return kindOf(x) === "facture" && x.status === "Envoyée"; }).reduce(function (a, x) { return a + (remaining(x) / (x.currency === "XOF" ? (+x.rate || 600) : x.currency === "EUR" ? (+x.rate || 600) / 655.957 : 1)); }, 0);
    root.innerHTML =
      '<div class="bar"><b>Devis · Factures · Contrats</b><a class="btn o" href="admin.html">← Espace Gaëlle</a><button class="s" data-new="devis" type="button">+ Devis</button><button class="s" data-new="facture" type="button">+ Facture</button><button class="s" data-new="contrat" type="button">+ Contrat</button></div>' +
      '<div class="msg" id="msg"></div><div class="wrap"><div id="hist" class="panel">' +
      (root.dataset.err ? '<p style="color:#b33"><b>La table n\'existe pas encore ou n\'est pas à jour.</b> Lancez le fichier supabase-devis.sql dans Supabase (SQL Editor).<br><small>' + esc(root.dataset.err) + "</small></p>" : "") +
      '<div class="cnt"><div><b>' + n("devis") + "</b>Devis</div><div><b>" + n("facture") + "</b>Factures</div><div><b>" + n("contrat") + "</b>Contrats</div><div><b>" + esc(money(due, "XOF", 600)) + "</b>À encaisser (≈)</div></div>" +
      '<div class="tb"><input id="srch" type="search" placeholder="Rechercher un client, une entreprise, un projet, un numéro"><select id="fk"><option value="">Tout</option><option value="devis">Devis</option><option value="facture">Factures</option><option value="contrat">Contrats</option></select></div><div id="lst"></div></div></div>';
    qa("[data-new]").forEach(function (b) { b.addEventListener("click", function () { edit(null, false, b.getAttribute("data-new")); }); });
    q("#srch").addEventListener("input", renderList); q("#fk").addEventListener("change", renderList);
    renderList();
  }
  function renderList() {
    var t = (q("#srch").value || "").toLowerCase(), fk = q("#fk").value, box = q("#lst");
    var rows = quotes.filter(function (x) {
      return (!fk || kindOf(x) === fk) && (!t || [x.number, x.client_name, x.company, x.project].join(" ").toLowerCase().indexOf(t) >= 0);
    });
    box.innerHTML = rows.length ? rows.map(function (x) {
      var k = kindOf(x), st = KINDS[k].stat;
      var lien = k !== "facture" && x.sign_token ? '<button class="sm o" data-a="link">🔗 Lien de signature</button>' : "";
      var conv2 = lien + (k === "devis" ? '<button class="sm o" data-a="tofac">→ Facture</button><button class="sm o" data-a="toctr">→ Contrat</button>' : "");
      return '<div class="hq" data-id="' + x.id + '"><div class="t"><div><span class="pill k' + k + '">' + KL[k] + "</span> <b>" + esc(x.number) + "</b> · " + esc(x.company || x.client_name || "Sans nom") + '</div><div><b>' + esc(money(totals(x).total, x.currency, x.rate, x.lang)) + "</b></div></div>" +
        '<div class="m">' + frDate(x.created_at) + (x.project ? " · " + esc(x.project) : "") + (k === "facture" && x.due_date ? " · échéance " + frDate(x.due_date) : "") + ' · <span class="pill s' + esc(x.status) + '">' + esc(x.status) + '</span>' + (x.signed_at ? ' · <span style="color:#1f7a45">✔ signé en ligne par ' + esc(x.signed_name) + " le " + frDate(x.signed_at) + "</span>" : "") + '</div>' +
        '<div class="a"><button class="sm" data-a="open">Ouvrir / imprimer</button><button class="sm o" data-a="dup">Dupliquer</button>' + conv2 + '<select data-a="st">' + st.map(function (s) { return "<option" + (s === x.status ? " selected" : "") + ">" + s + "</option>"; }).join("") + '</select><button class="sm o" data-a="del" style="margin-left:auto;color:#b33">Supprimer</button></div></div>';
    }).join("") : '<p style="color:#5a6170">Rien pour le moment. Utilisez les boutons « + Devis », « + Facture » ou « + Contrat ».</p>';
    qa(".hq", box).forEach(function (el) {
      var id = el.getAttribute("data-id"), x = quotes.filter(function (y) { return y.id === id; })[0];
      var copy = function (kind) { var c = JSON.parse(JSON.stringify(x)); delete c.id; delete c.sign_token; delete c.signed_at; delete c.signed_name; delete c.signature_data; delete c.signed_hash; delete c.signed_meta; c.kind = kind; c.number = nextNumber(kind); c.status = "Brouillon"; c.created_at = new Date().toISOString(); c.paid = 0; c.link_number = kind !== kindOf(x) ? x.number : ""; edit(c, true, kind); };
      q("[data-a=open]", el).addEventListener("click", function () { edit(x); });
      q("[data-a=dup]", el).addEventListener("click", function () { copy(kindOf(x)); });
      var lk = q("[data-a=link]", el); if (lk) lk.addEventListener("click", function () { copyLink(x); });
      var tf = q("[data-a=tofac]", el), tc = q("[data-a=toctr]", el);
      if (tf) tf.addEventListener("click", function () { copy("facture"); });
      if (tc) tc.addEventListener("click", function () { copy("contrat"); });
      q("[data-a=st]", el).addEventListener("change", async function (e) { var r = await sb.from("quotes").update({ status: e.target.value, updated_at: new Date().toISOString() }).eq("id", id); if (r.error) return note("Erreur : " + r.error.message, 1); x.status = e.target.value; var keep = [q("#srch").value, q("#fk").value]; showHistory(); q("#srch").value = keep[0]; q("#fk").value = keep[1]; renderList(); });
      q("[data-a=del]", el).addEventListener("click", async function () { if (!confirm("Supprimer " + x.number + " ?")) return; var r = await sb.from("quotes").delete().eq("id", id); if (r.error) return note("Erreur : " + r.error.message, 1); await load(); showHistory(); });
    });
  }

  /* ---------- éditeur ---------- */
  function svcOpts(lg) {
    var L = LG[lg || "fr"];
    var cats = {}; S.forEach(function (s, i) { (cats[s.cat] = cats[s.cat] || []).push([i, s]); });
    var h = '<option value="">' + L.pick + '</option>';
    Object.keys(cats).forEach(function (c) { h += '<optgroup label="' + esc(c) + '">' + cats[c].map(function (p) { return '<option value="' + p[0] + '">' + esc(lg === "en" ? p[1].en : p[1].name) + "</option>"; }).join("") + "</optgroup>"; });
    return h + '<option value="x">' + L.other + "</option>";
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
  function payHtml(lang) {
    var P = C.PAYMENT || {}, bk = P.bank || {}, K = LK[lang], out = [];
    (P.momo || []).forEach(function (m) { if (m.number) out.push(esc(m.op) + " : " + esc(m.number) + (m.name ? " (" + esc(m.name) + ")" : "")); });
    if (bk.iban) out.push(K.bank + " : " + esc(bk.bank || "") + " · " + esc(bk.holder || "") + " · IBAN " + esc(bk.iban) + (bk.bic ? " · BIC " + esc(bk.bic) : ""));
    return out.length ? "<ul>" + out.map(function (o) { return "<li>" + o + "</li>"; }).join("") + "</ul>" : "<p>" + K.nopay + "</p>";
  }
  function edit(d, isCopy, kind) {
    cur = d ? JSON.parse(JSON.stringify(d)) : { kind: kind || "devis", number: nextNumber(kind), created_at: new Date().toISOString(), currency: "XOF", rate: 600, urgent: false, discount: 0, valid_days: 30, terms: TERMS[0], status: "Brouillon", lines: [{}, {}] };
    if (isCopy) delete cur.id;
    cur.kind = kind || kindOf(cur);
    var k = cur.kind, lg = (window.HS_ASSETS || {}).logoNavy || "assets/logo-navy.png", lang = cur.lang === "en" ? "en" : "fr", L = LG[lang], X = LK[lang];
    if (k === "facture" && !cur.due_date) { var dd = new Date(); dd.setDate(dd.getDate() + 15); cur.due_date = dd.getFullYear() + "-" + p2(dd.getMonth() + 1) + "-" + p2(dd.getDate()); }
    var title = k === "facture" ? X.fac : k === "contrat" ? X.ctr : L.quote;
    var addr = k === "devis" ? "" : '<div class="r"><span>' + X.addr + '</span><input class="f" id="ca"></div>';
    var cond;
    if (k === "facture") cond = '<div class="cond"><div><h3>' + X.dueh + '</h3><ul><li>' + X.due + ' : <input class="f" id="due" type="date" style="width:150px"></li><li>' + X.link + ' : <input class="f" id="link" style="width:150px" placeholder="DEV-2026-001"></li></ul></div><div><h3>' + X.how + '</h3>' + payHtml(lang) + '<p style="margin-top:4px">' + X.ref + '</p></div></div>';
    else cond = '<div class="cond"><div><h3>' + L.dv + '</h3><ul><li>' + L.dl + ' <input class="f" id="delay" style="width:140px"></li>' + (k === "devis" ? '<li>' + L.v1 + ' <input class="f" id="valid" type="number" style="width:46px;text-align:center"> ' + L.v2 + '</li><li>' + L.rev + '</li>' : '<li>' + X.link + ' : <input class="f" id="link" style="width:150px" placeholder="DEV-2026-001"></li>') + '</ul></div>' +
      '<div><h3>' + L.pay + '</h3><select class="f" id="terms">' + TERMS.map(function (t, i) { return '<option value="' + esc(t) + '">' + esc(lang === "en" ? TERMS_EN[i] : t) + "</option>"; }).join("") + '</select>' + (k === "devis" ? '<ul style="margin-top:6px"><li>' + L.pm + '</li></ul>' : "") + '</div></div>';
    var tail = k === "devis" ? '<div class="acc"><b>' + L.acc1 + '</b>' + L.acc2 + '</div>' :
      k === "facture" ? '<p style="margin-top:22px;font-weight:600">' + X.thanks + '</p>' :
      '<div class="clauses">' + X.c.map(function (c, i) { return '<div class="cl"><h4>' + (i + 1) + ". " + c[0] + "</h4><p>" + c[1] + "</p></div>"; }).join("") + '</div><div class="sig"><div><b>' + X.sigp + '</b><br><small>Gaëlle Lawson</small><br><img id="psimg" alt="" style="height:60px;margin-top:4px;display:none"></div><div><b>' + X.sigc + '</b><br><small id="sigc"></small></div></div><p class="mut" style="margin-top:8px;font-size:12px">' + X.sig + ' <span id="sigd"></span> · ' + X.appr + '</p>';
    var paidRows = k === "facture" ? '<div><span>' + X.paid + ' <input id="paid" type="number" min="0"></span><span id="pdv"></span></div>' : "";
    var restRow = k === "facture" ? '<div class="g" id="restrow" style="display:none"><span>' + X.rest + '</span><span id="rest"></span></div>' : "";
    var svcTitle = k === "contrat" ? '<h3 style="font-size:11px;letter-spacing:3px;color:#8a6a1c;margin:18px 0 0">' + X.svcs + '</h3>' : "";
    root.innerHTML =
      '<div class="bar"><button class="o" id="back" type="button">← Historique</button><button id="save" type="button">Enregistrer</button><button class="s" id="print" type="button">Enregistrer et imprimer / PDF</button>' + (cur.id && k !== "facture" && cur.sign_token ? '<button class="o" id="lnk" type="button">🔗 Lien de signature</button>' : "") +
      '<label>Devise <select id="cur"><option value="XOF">FCFA</option><option value="EUR">Euros (€)</option><option value="USD">Dollars ($)</option></select></label><label>1 $ = <input id="rate" type="number" style="width:70px" readonly title="Taux verrouillé pour éviter les erreurs"> FCFA <button class="o sm" id="unlock" type="button">🔒 Modifier</button> <small id="eur" style="color:#5a6170"></small></label>' +
      '' + (k === "contrat" ? '<label><input type="checkbox" id="psig"> Apposer ma signature</label><button class="o sm" id="mysig" type="button">✍ Ma signature</button>' : "") + '<label>Langue <select id="lang"><option value="fr">Français</option><option value="en">English</option></select></label><label><input type="checkbox" id="urg"> Urgence (+50 %)</label><label>État <select id="stt">' + KINDS[k].stat.map(function (s) { return "<option>" + s + "</option>"; }).join("") + "</select></label></div>" +
      (cur.signed_at ? '<div class="msg" style="display:block;background:#d6f3df">✔ Signé en ligne par <b>' + esc(cur.signed_name) + "</b> le " + frDate(cur.signed_at) + " : le contenu n'est plus modifiable (dupliquez le document pour en faire une nouvelle version).</div>" : "") + '<div class="msg" id="msg"></div><div class="help">' + (k === "devis" ? "Choisissez un service dans chaque ligne : le prix du site se remplit tout seul, vous pouvez le modifier. " : k === "facture" ? "Pour facturer un devis : dans l'historique, bouton « → Facture » (les lignes sont reprises). Notez ce qui a déjà été payé dans « Déjà payé ». " : "Pour faire un contrat à partir d'un devis : dans l'historique, bouton « → Contrat ». ") + "« Enregistrer » garde le document dans l'historique.</div>" +
      '<div class="page"><div class="top"><div class="brand"><img src="' + lg + '" alt=""><div><b>HELORYA SERVICES</b><span>' + L.tag + '</span></div></div><div class="doc"><h1 style="' + (k === "contrat" ? "font-size:18px;max-width:300px" : "") + '">' + title + '</h1><div>' + L.no + ' <input class="f" id="num" style="width:150px;text-align:right"></div><div>' + L.date + ' : <span id="dt"></span></div></div></div>' +
      '<div class="meta"><div class="box"><h3>' + (k === "contrat" ? X.pr : L.prov) + '</h3><b>Gaëlle Lawson</b><br>HELORYA SERVICES<br>' + L.where + '<br>' + esc((C.COMPANY && C.COMPANY.email) || C.ADMIN_EMAIL) + '<br>heloryaservices.com' + (((C.COMPANY || {}).ifu) ? "<br>IFU : " + esc(C.COMPANY.ifu) : "") + (((C.COMPANY || {}).rccm) ? "<br>RCCM : " + esc(C.COMPANY.rccm) : "") + '</div>' +
      '<div class="box"><h3>' + (k === "contrat" ? X.cl : L.client) + '</h3><div class="r"><span>' + L.name + '</span><input class="f" id="cn" placeholder="' + L.ph1 + '"></div><div class="r"><span>' + L.co + '</span><input class="f" id="co" placeholder="' + L.ph2 + '"></div>' + addr + '<div class="r"><span>' + L.email + '</span><input class="f" id="ce" placeholder="' + L.ph3 + '"></div><div class="r"><span>' + L.proj + '</span><input class="f" id="pj" placeholder="' + L.ph4 + '"></div></div></div>' + svcTitle +
      '<table><thead><tr><th style="width:31%">' + L.svc + '</th><th>' + L.desc + '</th><th class="n q">' + L.qty + '</th><th class="n pu" id="phead">' + L.price + '</th><th class="n tt">' + L.tot + '</th><th class="nop"></th></tr></thead><tbody id="rows"></tbody></table><button class="o sm nop" id="add" type="button" style="margin-top:8px">+ Ajouter une ligne</button>' +
      '<div class="tot"><div><span>' + L.sub + '</span><span id="sub"></span></div><div id="exr" style="display:none"><span>' + L.rush + '</span><span id="exa"></span></div><div><span>' + L.disc + ' <input id="disc" type="number" min="0" max="100"> %</span><span id="dsa"></span></div><div class="g"><span>' + L.tot + '</span><span id="tot"></span></div>' + paidRows + restRow + '</div>' +
      cond + tail +
      '<div class="ft">HELORYA SERVICES · ' + (lang === "en" ? "Cotonou, Benin" : "Cotonou, Bénin") + ' · heloryaservices.com · <span id="fnote"></span></div></div>';

    var set = function (id, v) { var e = q(id); if (e) e.value = v; };
    q("#lang").value = lang; q("#cur").value = cur.currency; q("#rate").value = cur.rate; q("#urg").checked = !!cur.urgent; q("#stt").value = cur.status;
    q("#num").value = cur.number; q("#dt").textContent = frDate(cur.created_at); document.title = cur.number + " — HELORYA SERVICES";
    set("#cn", cur.client_name || ""); set("#co", cur.company || ""); set("#ce", cur.client_email || ""); set("#pj", cur.project || ""); set("#ca", cur.client_address || "");
    if (q("#psig")) q("#psig").checked = !!cur.provider_signed;
    set("#disc", cur.discount || 0); set("#due", cur.due_date || ""); set("#link", cur.link_number || ""); set("#paid", cur.paid || 0);
    if (q("#delay")) { q("#delay").value = cur.delay || ""; if (cur.delay) q("#delay").dataset.manual = 1; }
    set("#valid", cur.valid_days || 30); set("#terms", cur.terms || TERMS[0]);
    (cur.lines && cur.lines.length ? cur.lines : [{}, {}]).forEach(addRow);
    q("#back").addEventListener("click", async function () { document.title = "Devis, factures, contrats — HELORYA SERVICES"; await load(); showHistory(); });
    q("#add").addEventListener("click", function () { addRow({}); });
    if (q("#lnk")) q("#lnk").addEventListener("click", function () { copyLink(cur); });
    q("#save").addEventListener("click", function () { save(); });
    q("#print").addEventListener("click", async function () { if (await save()) window.print(); });
    var repr = function () { var cu1 = q("#cur").value, rt = +q("#rate").value; qa("#rows tr").forEach(function (tr) {
      var v = q(".sv", tr).value;
      if (v !== "" && v !== "x" && !tr.dataset.manual) { var gp = gridPrice(S[v], cu1); q(".pr", tr).value = gp; tr.dataset.usd = toUsd(gp, cu1, rt); }
      else if (tr.dataset.usd !== undefined && tr.dataset.usd !== "") q(".pr", tr).value = conv(+tr.dataset.usd, cu1, rt);
    }); };
    q("#cur").addEventListener("change", repr); q("#rate").addEventListener("change", repr);
    if (q("#psig")) q("#psig").addEventListener("change", function () { if (this.checked && !provSig) { this.checked = false; openPad(); return; } calc(); });
    if (q("#mysig")) q("#mysig").addEventListener("click", openPad);
    ["cur", "rate", "urg", "disc", "paid", "terms", "cn", "co", "delay"].forEach(function (i) { var e = q("#" + i); if (e) { e.addEventListener("input", calc); e.addEventListener("change", calc); } });
    if (q("#delay")) q("#delay").addEventListener("input", function () { this.dataset.manual = 1; });
    q("#unlock").addEventListener("click", function () { var r = q("#rate"); if (r.readOnly) { if (!confirm("Modifier le taux de conversion $ → FCFA ? Il change tous les montants en FCFA et en euros de ce document.")) return; r.readOnly = false; r.focus(); this.textContent = "🔓 Verrouiller"; } else { r.readOnly = true; this.textContent = "🔒 Modifier"; } });
    q("#lang").addEventListener("change", function () {
      var d2 = collect(), nl = q("#lang").value; d2.lang = nl; d2.id = cur.id; d2.created_at = cur.created_at;
      d2.delay = nl === "en" ? (d2.delay || "").replace(/jours/g, "days").replace(/jour/g, "day").replace("Selon besoin", "As needed") : (d2.delay || "").replace(/days/g, "jours").replace(/day/g, "jour").replace("As needed", "Selon besoin");
      edit(d2, false, d2.kind);
    });
    calc();
  }
  function openPad() {
    var ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;background:#0009;display:grid;place-items:center;z-index:99;padding:16px";
    ov.innerHTML = '<div style="background:#fff;border-radius:12px;padding:18px;max-width:640px;width:100%"><h3 style="margin-bottom:6px">Ma signature</h3><p style="font-size:13px;color:#5a6170;margin-bottom:8px">Dessinez votre signature une seule fois. Elle sera enregistrée et utilisée sur les contrats où vous cochez « Apposer ma signature ».</p><canvas id="pad" width="600" height="200" style="width:100%;aspect-ratio:3/1;border:2px dashed #b9bfcc;border-radius:8px;touch-action:none;background:#fafbfd"></canvas><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="o" id="pc" type="button">Effacer</button><button class="o" id="px" type="button">Annuler</button><button id="ps" type="button" style="margin-left:auto">Enregistrer ma signature</button></div>' + (provSig ? '<p style="margin-top:8px;font-size:12px">Signature actuelle : <img src="' + provSig + '" alt="" style="height:36px;vertical-align:middle"></p>' : "") + "</div>";
    document.body.appendChild(ov);
    var cv = ov.querySelector("#pad"), ctx = cv.getContext("2d"), down = false, drawn = false;
    ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#101A4A";
    var pos = function (e) { var b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) * cv.width / b.width, y: (e.clientY - b.top) * cv.height / b.height }; };
    cv.addEventListener("pointerdown", function (e) { down = true; cv.setPointerCapture(e.pointerId); var p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 0.1, p.y + 0.1); ctx.stroke(); drawn = true; e.preventDefault(); });
    cv.addEventListener("pointermove", function (e) { if (!down) return; var p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); e.preventDefault(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { cv.addEventListener(n, function () { down = false; }); });
    ov.querySelector("#pc").addEventListener("click", function () { ctx.clearRect(0, 0, cv.width, cv.height); drawn = false; });
    ov.querySelector("#px").addEventListener("click", function () { ov.remove(); });
    ov.querySelector("#ps").addEventListener("click", async function () {
      if (!drawn) { alert("Dessinez d'abord votre signature."); return; }
      var data = cv.toDataURL("image/png");
      var r = await sb.from("app_settings").upsert({ key: "provider_signature", value: data });
      if (r.error) { alert("Erreur : " + r.error.message + "\n(Relancez supabase-devis.sql si ce n'est pas fait.)"); return; }
      provSig = data; ov.remove(); var c = q("#psig"); if (c) c.checked = true; calc(); note("Signature enregistrée.");
    });
  }
  function addRow(l) {
    l = l || {}; var lang = cur && cur.lang === "en" ? "en" : "fr", L = LG[lang];
    var tr = document.createElement("tr");
    tr.innerHTML = '<td><select class="sv">' + svcOpts(lang) + '</select></td><td><input class="ds" placeholder="' + L.det + '"></td><td class="n q"><input class="qt" type="number" min="1" value="1" style="text-align:right"></td><td class="n pu"><input class="pr" type="number" step="0.5" style="text-align:right"></td><td class="n tt"></td><td class="x"><button type="button" title="Supprimer la ligne">✕</button></td>';
    q("#rows").appendChild(tr);
    var sel = q(".sv", tr), idx = "";
    if (l.svc) { S.forEach(function (s, i) { if (s.name === l.svc) idx = String(i); }); sel.value = idx !== "" ? idx : "x"; if (idx === "") tr.dataset.custom = l.svc; }
    if (l.desc) q(".ds", tr).value = l.desc;
    if (l.qty) q(".qt", tr).value = l.qty;
    if (l.price !== undefined && l.price !== "") { tr.dataset.usd = l.price; tr.dataset.manual = 1; q(".pr", tr).value = conv(+l.price, q("#cur").value, +q("#rate").value); }
    sel.addEventListener("change", function () {
      var v = sel.value; delete tr.dataset.custom;
      if (v !== "" && v !== "x") { var cu0 = q("#cur").value, gp = gridPrice(S[v], cu0); q(".pr", tr).value = gp; tr.dataset.usd = toUsd(gp, cu0, +q("#rate").value); } else if (v === "") { q(".pr", tr).value = ""; tr.dataset.usd = ""; }
      delays(); calc();
    });
    qa("input", tr).forEach(function (i) { i.addEventListener("input", function () { if (i.classList.contains("pr")) tr.dataset.manual = 1; if (i.classList.contains("pr")) tr.dataset.usd = i.value === "" ? "" : toUsd(+i.value, q("#cur").value, +q("#rate").value); calc(); }); });
    q(".x button", tr).addEventListener("click", function () { tr.remove(); delays(); calc(); });
  }
  function delays() {
    var el = q("#delay"); if (!el || el.dataset.manual) return;
    var rank = function (d) { var m = /(\d+)\s*(h|jour|day)/.exec(d); return m ? (m[2] === "h" ? +m[1] / 24 : +m[1]) : 99; }, o = [];
    qa("#rows .sv").forEach(function (s) { if (s.value !== "" && s.value !== "x") o.push(cur.lang === "en" ? S[s.value].den : S[s.value].delay); });
    if (o.length) { o.sort(function (a, b) { return rank(b) - rank(a); }); el.value = o[0]; }
  }
  function collect() {
    var lines = qa("#rows tr").map(function (tr) {
      var v = q(".sv", tr).value, name = v === "" ? "" : v === "x" ? (tr.dataset.custom || "Sur mesure") : S[v].name;
      return { svc: name, desc: q(".ds", tr).value.trim(), qty: +q(".qt", tr).value || 1, price: Math.round((+tr.dataset.usd || 0) * 1e6) / 1e6 };
    }).filter(function (l) { return l.svc || l.price; });
    var v = function (id, def) { var e = q(id); return e ? e.value : def; };
    var d = { provider_signed: !!(q("#psig") && q("#psig").checked), kind: cur.kind || "devis", client_address: v("#ca", "").trim(), due_date: v("#due", "") || null, link_number: v("#link", "").trim(), paid: +v("#paid", 0) || 0,
      number: q("#num").value.trim(), client_name: q("#cn").value.trim(), company: q("#co").value.trim(), client_email: q("#ce").value.trim(), project: q("#pj").value.trim(),
      lines: lines, currency: q("#cur").value, rate: +q("#rate").value || 600, urgent: q("#urg").checked, discount: +q("#disc").value || 0,
      lang: q("#lang").value, delay: v("#delay", "").trim(), valid_days: +v("#valid", 30) || 30, terms: v("#terms", TERMS[0]), status: q("#stt").value };
    d.total_usd = Math.round(totals(d).total * 100) / 100; return d;
  }
  function calc() {
    var d = collect(), t = totals(d), cu = d.currency, r = d.rate, lg = d.lang, L = LG[lg];
    qa("#rows tr").forEach(function (tr) { var v = (+q(".qt", tr).value || 0) * (+tr.dataset.usd || 0); q(".tt", tr).textContent = v ? money(v, cu, r, lg) : ""; });
    var ph = q("#phead"); if (ph) ph.textContent = lg === "en" ? "PRICE (" + (cu === "XOF" ? "FCFA" : cu === "EUR" ? "€" : "$") + ")" : "PRIX (" + (cu === "XOF" ? "FCFA" : cu === "EUR" ? "€" : "$") + ")";
    q("#sub").textContent = money(t.sub, cu, r, lg); q("#exr").style.display = t.ex ? "flex" : "none"; q("#exa").textContent = "+ " + money(t.ex, cu, r, lg);
    q("#eur").textContent = "(= " + (Math.round(r / 655.957 * 1000) / 1000).toLocaleString(lg === "en" ? "en-US" : "fr-FR") + " €)";
    q("#fnote").textContent = cu === "USD" ? L.fusd : cu === "EUR" ? L.feur : L.fxof(r);
    q("#dsa").textContent = d.discount ? "− " + money(t.ds, cu, r, lg) : "—"; q("#tot").textContent = money(t.total, cu, r, lg);
    if (q("#restrow")) {
      var tv = conv(t.total, cu, r), pd = Math.min(+d.paid || 0, tv);
      q("#pdv").textContent = pd ? "− " + fmt(pd, cu, lg) : "—"; q("#restrow").style.display = pd ? "flex" : "none"; q("#rest").textContent = fmt(Math.max(0, tv - pd), cu, lg);
    }
    if (q("#psimg")) { var on = q("#psig") && q("#psig").checked && provSig; q("#psimg").style.display = on ? "inline-block" : "none"; if (on) q("#psimg").src = provSig; }
    if (q("#ctot")) {
      var X = LK[lg], ti = TERMS.indexOf(d.terms); q("#ctot").textContent = money(t.total, cu, r, lg); q("#csched").textContent = X.sched[ti < 0 ? 0 : ti];
      q("#cdelay").textContent = d.delay || "—"; q("#sigc").textContent = d.company || d.client_name || ""; q("#sigd").textContent = frDate(cur.created_at);
    }
  }
  async function save() {
    var d = collect();
    if (!d.number) { note("Le numéro est vide.", 1); return false; }
    if (!d.lines.length) { note("Ajoutez au moins une ligne de service.", 1); return false; }
    var KN = { devis: "Devis", facture: "Facture", contrat: "Contrat" }[d.kind];
    d.updated_at = new Date().toISOString();
    var r;
    var fell = false, run = function (x) { return cur.id ? sb.from("quotes").update(x).eq("id", cur.id).select().single() : sb.from("quotes").insert(x).select().single(); };
    r = await run(d);
    if (r.error && /lang/i.test(r.error.message)) { var d2 = Object.assign({}, d); delete d2.lang; r = await run(d2); if (!r.error) { fell = true; note("Enregistré, mais la langue n'est pas mémorisée : lancez la mise à jour SQL des devis (supabase-devis.sql).", 1); } }
    if (r.error && /kind|due_date|paid|client_address|link_number|provider_signed/i.test(r.error.message)) { note("La base n'est pas à jour : lancez le fichier supabase-devis.sql (SQL Editor), puis réessayez.", 1); return false; }
    if (r.error && /sign/i.test(r.error.message) && /modifiable/i.test(r.error.message)) { note("Ce document est signé : il n'est plus modifiable. Dupliquez-le pour faire une nouvelle version.", 1); return false; }
    if (r.error) { note(/duplicate|unique/i.test(r.error.message) ? "Ce numéro existe déjà : changez-le." : "Erreur : " + r.error.message, 1); return false; }
    cur = r.data; cur.lang = d.lang; cur.kind = d.kind; if (!fell) note(KN + " " + d.number + " enregistré dans l'historique."); return true;
  }
  start();
})();
