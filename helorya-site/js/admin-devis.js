/* HELORYA SERVICES — devis : création, historique, impression (réservé à l'administratrice) */
(function () {
  "use strict";
  var C = window.HELORYA_CONFIG, H = window.HELORYA, sb = H && H.sb, esc = H && H.esc;
  var root = document.getElementById("root");
  var S = [{"n":"01","name":"Affiche d'événement","cat":"Affiches et flyers","price":10.0,"delay":"24 h","en":"Event poster","den":"24 h"},{"n":"02","name":"Flyer promotionnel","cat":"Affiches et flyers","price":10.0,"delay":"24 h","en":"Promotional flyer","den":"24 h"},{"n":"03","name":"Affiche de formation","cat":"Affiches et flyers","price":10.0,"delay":"24 h","en":"Training poster","den":"24 h"},{"n":"04","name":"Flyer mode et couture","cat":"Affiches et flyers","price":10.0,"delay":"24 h","en":"Fashion and tailoring flyer","den":"24 h"},{"n":"05","name":"Invitation et faire-part","cat":"Affiches et flyers","price":10.0,"delay":"24 h","en":"Invitation card","den":"24 h"},{"n":"06","name":"Post Instagram ou Facebook","cat":"Réseaux sociaux","price":5.0,"delay":"24 h","en":"Instagram or Facebook post","den":"24 h"},{"n":"07","name":"Pack 3 visuels réseaux sociaux","cat":"Réseaux sociaux","price":25.0,"delay":"48 h","en":"Pack of 3 social media visuals","den":"48 h"},{"n":"08","name":"Statut et story WhatsApp","cat":"Réseaux sociaux","price":5.0,"delay":"24 h","en":"WhatsApp status and story","den":"24 h"},{"n":"09","name":"Bannière de page","cat":"Réseaux sociaux","price":5.0,"delay":"24 h","en":"Page banner","den":"24 h"},{"n":"10","name":"Logo simple","cat":"Identité visuelle","price":35.0,"delay":"3 jours","en":"Simple logo","den":"3 days"},{"n":"11","name":"Carte de visite recto-verso","cat":"Identité visuelle","price":13.0,"delay":"48 h","en":"Double-sided business card","den":"48 h"},{"n":"12","name":"Kit identité : logo et carte","cat":"Identité visuelle","price":48.0,"delay":"4 jours","en":"Identity kit: logo and card","den":"4 days"},{"n":"13","name":"Menu de restaurant","cat":"Print et mise en page","price":15.0,"delay":"48 h","en":"Restaurant menu","den":"48 h"},{"n":"14","name":"Dépliant 3 volets","cat":"Print et mise en page","price":30.0,"delay":"3 jours","en":"Tri-fold brochure","den":"3 days"},{"n":"15","name":"Liste de prix de boutique","cat":"Print et mise en page","price":15.0,"delay":"48 h","en":"Shop price list","den":"48 h"},{"n":"16","name":"Détourage de produit","cat":"Retouche et IA","price":3.0,"delay":"24 h","en":"Product cut-out","den":"24 h"},{"n":"17","name":"Retouche de portrait","cat":"Retouche et IA","price":3.0,"delay":"24 h","en":"Portrait retouching","den":"24 h"},{"n":"18","name":"Retouche photo avant / après","cat":"Retouche et IA","price":10.0,"delay":"48 h","en":"Before / after photo retouching","den":"48 h"},{"n":"19","name":"Montage photo publicitaire","cat":"Retouche et IA","price":10.0,"delay":"48 h","en":"Advertising photo composite","den":"48 h"},{"n":"20","name":"Mise en page de CV","cat":"Secrétariat","price":11.0,"delay":"24 h","en":"CV layout","den":"24 h"},{"n":"21","name":"Mise en forme de document","cat":"Secrétariat","price":11.0,"delay":"24 h","en":"Document formatting","den":"24 h"},{"n":"22","name":"Saisie de données","cat":"Secrétariat","price":10.0,"delay":"48 h","en":"Data entry","den":"48 h"},{"n":"23","name":"Assistance virtuelle","cat":"Secrétariat","price":12.0,"delay":"Selon besoin","en":"Virtual assistance","den":"As needed"}];
  var LG = {
  fr: { quote: "DEVIS", no: "N°", date: "Date", prov: "PRESTATAIRE", where: "Cotonou, Bénin · à distance", tag: "GRAPHISME · SECRÉTARIAT VIRTUEL", client: "CLIENT", name: "Nom", co: "Entreprise", email: "E-mail", proj: "Projet", ph1: "Prénom Nom", ph2: "Nom de l'entreprise", ph3: "adresse e-mail", ph4: "Ex. Menu et affiche",
    svc: "SERVICE", desc: "DESCRIPTION", qty: "QTÉ", price: "PRIX ($)", tot: "TOTAL", det: "Détail (facultatif)", pick: "— Choisir un service —", other: "Autre (sur mesure)", custom: "Sur mesure", sub: "Sous-total", rush: "Urgence (+50 %)", disc: "Remise", dv: "DÉLAI ET VALIDITÉ", dl: "Délai de livraison :", v1: "Devis valable", v2: "jours.", rev: "Retouches incluses dans le prix.", pay: "PAIEMENT", pm: "Les moyens de paiement sont indiqués à l'acceptation du devis.",
    acc1: "Pour accepter ce devis", acc2: ", répondez simplement à l'e-mail qui l'accompagne en écrivant « Devis accepté ». Nous commençons dès la confirmation du paiement convenu.", fusd: "Prix en dollars US", feur: "Prix en euros (1 € = 655,957 FCFA, taux fixe)", fxof: function (r) { return "Prix en FCFA, convertis des tarifs en dollars US au taux de " + r + " FCFA pour 1 $"; }, nolines: "Sur mesure" },
  en: { quote: "QUOTE", no: "No.", date: "Date", prov: "PROVIDER", where: "Cotonou, Benin · remote", tag: "GRAPHIC DESIGN · VIRTUAL ASSISTANCE", client: "CLIENT", name: "Name", co: "Company", email: "E-mail", proj: "Project", ph1: "First and last name", ph2: "Company name", ph3: "e-mail address", ph4: "E.g. Menu and poster",
    svc: "SERVICE", desc: "DESCRIPTION", qty: "QTY", price: "PRICE ($)", tot: "TOTAL", det: "Details (optional)", pick: "— Select a service —", other: "Other (custom)", custom: "Custom work", sub: "Subtotal", rush: "Rush delivery (+50 %)", disc: "Discount", dv: "DELIVERY AND VALIDITY", dl: "Delivery time:", v1: "Quote valid for", v2: "days.", rev: "Revisions included in the price.", pay: "PAYMENT", pm: "Payment methods are provided once the quote is accepted.",
    acc1: "To accept this quote", acc2: ", simply reply to the e-mail it came with and write “Quote accepted”. We start as soon as the agreed payment is confirmed.", fusd: "Prices in US dollars", feur: "Prices in euros (1 € = 655.957 CFA francs, fixed rate)", fxof: function (r) { return "Prices in CFA francs (FCFA), converted from our US dollar rates at " + r + " FCFA per $1"; } }
};
var TERMS_EN = ["100 % upfront, before work starts", "50 % deposit on acceptance, balance on delivery", "100 % after delivery"];
var STAT = ["Brouillon", "Envoyé", "Accepté", "Refusé"];
  var TERMS = ["100 % avant le début du travail", "Acompte de 50 % à l'accord, solde à la livraison", "100 % après la livraison"];
  var quotes = [], cur = null;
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
    var r = await sb.from("quotes").select("*").order("created_at", { ascending: false });
    if (r.error) { quotes = []; root.dataset.err = r.error.message; } else { quotes = r.data || []; delete root.dataset.err; }
  }
  function note(t, err) { var m = q("#msg"); if (!m) return; m.textContent = t; m.className = "msg" + (err ? " err" : ""); m.style.display = "block"; clearTimeout(note.t); note.t = setTimeout(function () { m.style.display = "none"; }, 5000); }

  /* ---------- calculs ---------- */
  function money(usd, cur, rate, lang) {
    var en = lang === "en", loc = en ? "en-US" : "fr-FR";
    if (cur === "USD") return (en ? "$" : "") + (Math.round(usd * 100) / 100).toLocaleString(loc, { maximumFractionDigits: 2 }) + (en ? "" : " $");
    if (cur === "EUR") { var ev = (Math.round(usd * (rate || 600) / 655.957 * 100) / 100).toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return en ? "€" + ev : ev + " €"; }
    return (Math.round(usd * (rate || 600) / 50) * 50).toLocaleString(loc) + " FCFA";
  }
  function totals(d) {
    var sub = 0; (d.lines || []).forEach(function (l) { sub += (+l.qty || 0) * (+l.price || 0); });
    var ex = d.urgent ? sub * 0.5 : 0, ds = (sub + ex) * Math.min(100, Math.max(0, +d.discount || 0)) / 100;
    return { sub: sub, ex: ex, ds: ds, total: sub + ex - ds };
  }
  function nextNumber() {
    var y = new Date().getFullYear(), mx = 0;
    quotes.forEach(function (x) { var m = /^DEV-(\d{4})-(\d+)$/.exec(x.number || ""); if (m && +m[1] === y) mx = Math.max(mx, +m[2]); });
    return "DEV-" + y + "-" + ("00" + (mx + 1)).slice(-3);
  }

  /* ---------- historique ---------- */
  function showHistory() {
    cur = null;
    var sum = function (st) { return quotes.filter(function (x) { return x.status === st; }).length; };
    var accepted = quotes.filter(function (x) { return x.status === "Accepté"; }).reduce(function (a, x) { return a + (+x.total_usd || 0); }, 0);
    root.innerHTML =
      '<div class="bar"><b>Devis — HELORYA SERVICES</b><a class="btn o" href="admin.html">← Espace Gaëlle</a><button class="s" id="new" type="button">+ Nouveau devis</button></div>' +
      '<div class="msg" id="msg"></div><div class="wrap"><div id="hist" class="panel">' +
      (root.dataset.err ? '<p style="color:#b33"><b>La table des devis n\'existe pas encore.</b> Lancez le fichier supabase-devis.sql dans Supabase (SQL Editor).<br><small>' + esc(root.dataset.err) + "</small></p>" : "") +
      '<div class="cnt"><div><b>' + quotes.length + "</b>Devis</div><div><b>" + sum("Envoyé") + "</b>Envoyés</div><div><b>" + sum("Accepté") + "</b>Acceptés</div><div><b>" + esc(money(accepted, "XOF", 600)) + "</b>Acceptés (≈)</div></div>" +
      '<div class="tb"><input id="srch" type="search" placeholder="Rechercher un client, une entreprise, un projet, un numéro"><select id="fst"><option value="">Tous</option>' + STAT.map(function (s) { return "<option>" + s + "</option>"; }).join("") + '</select></div><div id="lst"></div></div></div>';
    q("#new").addEventListener("click", function () { edit(null); });
    q("#srch").addEventListener("input", renderList); q("#fst").addEventListener("change", renderList);
    renderList();
  }
  function renderList() {
    var t = (q("#srch").value || "").toLowerCase(), st = q("#fst").value, box = q("#lst");
    var rows = quotes.filter(function (x) {
      return (!st || x.status === st) && (!t || [x.number, x.client_name, x.company, x.project].join(" ").toLowerCase().indexOf(t) >= 0);
    });
    box.innerHTML = rows.length ? rows.map(function (x) {
      return '<div class="hq" data-id="' + x.id + '"><div class="t"><div><b>' + esc(x.number) + "</b> · " + esc(x.company || x.client_name || "Sans nom") + '</div><div><b>' + esc(money(totals(x).total, x.currency, x.rate, x.lang)) + "</b></div></div>" +
        '<div class="m">' + frDate(x.created_at) + (x.project ? " · " + esc(x.project) : "") + ' · <span class="pill ' + esc(x.status) + '">' + esc(x.status) + '</span></div>' +
        '<div class="a"><button class="sm" data-a="open">Ouvrir / imprimer</button><button class="sm o" data-a="dup">Dupliquer</button><select data-a="st">' + STAT.map(function (s) { return "<option" + (s === x.status ? " selected" : "") + ">" + s + "</option>"; }).join("") + '</select><button class="sm o" data-a="del" style="margin-left:auto;color:#b33">Supprimer</button></div></div>';
    }).join("") : '<p style="color:#5a6170">Aucun devis pour le moment. Cliquez sur « Nouveau devis ».</p>';
    qa(".hq", box).forEach(function (el) {
      var id = el.getAttribute("data-id"), x = quotes.filter(function (y) { return y.id === id; })[0];
      q("[data-a=open]", el).addEventListener("click", function () { edit(x); });
      q("[data-a=dup]", el).addEventListener("click", function () { var c = JSON.parse(JSON.stringify(x)); delete c.id; c.number = nextNumber(); c.status = "Brouillon"; c.created_at = new Date().toISOString(); edit(c, true); });
      q("[data-a=st]", el).addEventListener("change", async function (e) { var r = await sb.from("quotes").update({ status: e.target.value, updated_at: new Date().toISOString() }).eq("id", id); if (r.error) return note("Erreur : " + r.error.message, 1); x.status = e.target.value; var keep = [q("#srch").value, q("#fst").value]; showHistory(); q("#srch").value = keep[0]; q("#fst").value = keep[1]; renderList(); });
      q("[data-a=del]", el).addEventListener("click", async function () { if (!confirm("Supprimer le devis " + x.number + " ?")) return; var r = await sb.from("quotes").delete().eq("id", id); if (r.error) return note("Erreur : " + r.error.message, 1); await load(); showHistory(); });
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
  function edit(d, isCopy) {
    var isNew = !d || isCopy;
    cur = d ? JSON.parse(JSON.stringify(d)) : { number: nextNumber(), created_at: new Date().toISOString(), currency: "XOF", rate: 600, urgent: false, discount: 0, valid_days: 30, terms: TERMS[0], status: "Brouillon", lines: [{}, {}] };
    if (isCopy) delete cur.id;
    var lg = (window.HS_ASSETS || {}).logoNavy || "assets/logo-navy.png", lang = cur.lang === "en" ? "en" : "fr", L = LG[lang];
    root.innerHTML =
      '<div class="bar"><button class="o" id="back" type="button">← Historique</button><button id="save" type="button">Enregistrer</button><button class="s" id="print" type="button">Enregistrer et imprimer / PDF</button>' +
      '<label>Devise <select id="cur"><option value="XOF">FCFA</option><option value="EUR">Euros (€)</option><option value="USD">Dollars ($)</option></select></label><label>1 $ = <input id="rate" type="number" style="width:70px" readonly title="Taux verrouillé pour éviter les erreurs"> FCFA <button class="o sm" id="unlock" type="button">🔒 Modifier</button> <small id="eur" style="color:#5a6170"></small></label><label>Langue <select id="lang"><option value="fr">Français</option><option value="en">English</option></select></label><label><input type="checkbox" id="urg"> Urgence (+50 %)</label><label>État <select id="stt">' + STAT.map(function (s) { return "<option>" + s + "</option>"; }).join("") + "</select></label></div>" +
      '<div class="msg" id="msg"></div><div class="help">Choisissez un service dans chaque ligne : le prix du site se remplit tout seul, vous pouvez le modifier. « Enregistrer » garde le devis dans l\'historique.</div>' +
      '<div class="page"><div class="top"><div class="brand"><img src="' + lg + '" alt=""><div><b>HELORYA SERVICES</b><span>' + L.tag + '</span></div></div><div class="doc"><h1>' + L.quote + '</h1><div>' + L.no + ' <input class="f" id="num" style="width:150px;text-align:right"></div><div>' + L.date + ' : <span id="dt"></span></div></div></div>' +
      '<div class="meta"><div class="box"><h3>' + L.prov + '</h3><b>Gaëlle Lawson</b><br>HELORYA SERVICES<br>' + L.where + '<br>' + esc(C.ADMIN_EMAIL) + '<br>heloryaservices.com</div>' +
      '<div class="box"><h3>' + L.client + '</h3><div class="r"><span>' + L.name + '</span><input class="f" id="cn" placeholder="' + L.ph1 + '"></div><div class="r"><span>' + L.co + '</span><input class="f" id="co" placeholder="' + L.ph2 + '"></div><div class="r"><span>' + L.email + '</span><input class="f" id="ce" placeholder="' + L.ph3 + '"></div><div class="r"><span>' + L.proj + '</span><input class="f" id="pj" placeholder="' + L.ph4 + '"></div></div></div>' +
      '<table><thead><tr><th style="width:31%">' + L.svc + '</th><th>' + L.desc + '</th><th class="n q">' + L.qty + '</th><th class="n pu">' + L.price + '</th><th class="n tt">' + L.tot + '</th><th class="nop"></th></tr></thead><tbody id="rows"></tbody></table><button class="o sm nop" id="add" type="button" style="margin-top:8px">+ Ajouter une ligne</button>' +
      '<div class="tot"><div><span>' + L.sub + '</span><span id="sub"></span></div><div id="exr" style="display:none"><span>' + L.rush + '</span><span id="exa"></span></div><div><span>' + L.disc + ' <input id="disc" type="number" min="0" max="100"> %</span><span id="dsa"></span></div><div class="g"><span>' + L.tot + '</span><span id="tot"></span></div></div>' +
      '<div class="cond"><div><h3>' + L.dv + '</h3><ul><li>' + L.dl + ' <input class="f" id="delay" style="width:140px"></li><li>' + L.v1 + ' <input class="f" id="valid" type="number" style="width:46px;text-align:center"> ' + L.v2 + '</li><li>' + L.rev + '</li></ul></div>' +
      '<div><h3>' + L.pay + '</h3><select class="f" id="terms">' + TERMS.map(function (t, i) { return '<option value="' + esc(t) + '">' + esc(lang === "en" ? TERMS_EN[i] : t) + "</option>"; }).join("") + '</select><ul style="margin-top:6px"><li>' + L.pm + '</li></ul></div></div>' +
      '<div class="acc"><b>' + L.acc1 + '</b>' + L.acc2 + '</div>' +
      '<div class="ft">HELORYA SERVICES · ' + (lang === "en" ? "Cotonou, Benin" : "Cotonou, Bénin") + ' · heloryaservices.com · <span id="fnote"></span></div></div>';

    q("#lang").value = lang; q("#cur").value = cur.currency; q("#rate").value = cur.rate; q("#urg").checked = !!cur.urgent; q("#stt").value = cur.status;
    q("#num").value = cur.number; q("#dt").textContent = frDate(cur.created_at);
    q("#cn").value = cur.client_name || ""; q("#co").value = cur.company || ""; q("#ce").value = cur.client_email || ""; q("#pj").value = cur.project || "";
    q("#disc").value = cur.discount || 0; q("#delay").value = cur.delay || ""; if (cur.delay) q("#delay").dataset.manual = 1;
    q("#valid").value = cur.valid_days || 30; q("#terms").value = cur.terms || TERMS[0];
    (cur.lines && cur.lines.length ? cur.lines : [{}, {}]).forEach(addRow);
    q("#back").addEventListener("click", async function () { await load(); showHistory(); });
    q("#add").addEventListener("click", function () { addRow({}); });
    q("#save").addEventListener("click", function () { save(); });
    q("#print").addEventListener("click", async function () { if (await save()) window.print(); });
    ["cur", "rate", "urg", "disc"].forEach(function (i) { q("#" + i).addEventListener("input", calc); q("#" + i).addEventListener("change", calc); });
    q("#delay").addEventListener("input", function () { this.dataset.manual = 1; });
    q("#unlock").addEventListener("click", function () { var r = q("#rate"); if (r.readOnly) { if (!confirm("Modifier le taux de conversion $ → FCFA ? Il change tous les montants en FCFA et en euros de ce devis.")) return; r.readOnly = false; r.focus(); this.textContent = "🔓 Verrouiller"; } else { r.readOnly = true; this.textContent = "🔒 Modifier"; } });
    q("#lang").addEventListener("change", function () {
      var d = collect(), nl = q("#lang").value; d.lang = nl; d.id = cur.id; d.created_at = cur.created_at;
      d.delay = nl === "en" ? d.delay.replace(/jours/g, "days").replace(/jour/g, "day").replace("Selon besoin", "As needed") : d.delay.replace(/days/g, "jours").replace(/day/g, "jour").replace("As needed", "Selon besoin");
      edit(d);
    });
    calc();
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
    if (l.price !== undefined && l.price !== "") q(".pr", tr).value = l.price;
    sel.addEventListener("change", function () {
      var v = sel.value; delete tr.dataset.custom;
      if (v !== "" && v !== "x") { q(".pr", tr).value = S[v].price; } else if (v === "") { q(".pr", tr).value = ""; }
      delays(); calc();
    });
    qa("input", tr).forEach(function (i) { i.addEventListener("input", calc); });
    q(".x button", tr).addEventListener("click", function () { tr.remove(); delays(); calc(); });
  }
  function delays() {
    var el = q("#delay"); if (el.dataset.manual) return;
    var rank = function (d) { var m = /(\d+)\s*(h|jour|day)/.exec(d); return m ? (m[2] === "h" ? +m[1] / 24 : +m[1]) : 99; }, o = [];
    qa("#rows .sv").forEach(function (s) { if (s.value !== "" && s.value !== "x") o.push(cur.lang === "en" ? S[s.value].den : S[s.value].delay); });
    if (o.length) { o.sort(function (a, b) { return rank(b) - rank(a); }); el.value = o[0]; }
  }
  function collect() {
    var lines = qa("#rows tr").map(function (tr) {
      var v = q(".sv", tr).value, name = v === "" ? "" : v === "x" ? (tr.dataset.custom || "Sur mesure") : S[v].name;
      return { svc: name, desc: q(".ds", tr).value.trim(), qty: +q(".qt", tr).value || 1, price: +q(".pr", tr).value || 0 };
    }).filter(function (l) { return l.svc || l.price; });
    var d = { number: q("#num").value.trim(), client_name: q("#cn").value.trim(), company: q("#co").value.trim(), client_email: q("#ce").value.trim(), project: q("#pj").value.trim(),
      lines: lines, currency: q("#cur").value, rate: +q("#rate").value || 600, urgent: q("#urg").checked, discount: +q("#disc").value || 0,
      lang: q("#lang").value, delay: q("#delay").value.trim(), valid_days: +q("#valid").value || 30, terms: q("#terms").value, status: q("#stt").value };
    d.total_usd = Math.round(totals(d).total * 100) / 100; return d;
  }
  function calc() {
    var d = collect(), t = totals(d), cu = d.currency, r = d.rate, lg = d.lang, L = LG[lg];
    qa("#rows tr").forEach(function (tr) { var v = (+q(".qt", tr).value || 0) * (+q(".pr", tr).value || 0); q(".tt", tr).textContent = v ? money(v, cu, r, lg) : ""; });
    q("#sub").textContent = money(t.sub, cu, r, lg); q("#exr").style.display = t.ex ? "flex" : "none"; q("#exa").textContent = "+ " + money(t.ex, cu, r, lg);
    q("#eur").textContent = "(= " + (Math.round(r / 655.957 * 1000) / 1000).toLocaleString(lg === "en" ? "en-US" : "fr-FR") + " €)";
    q("#fnote").textContent = cu === "USD" ? L.fusd : cu === "EUR" ? L.feur : L.fxof(r);
    q("#dsa").textContent = d.discount ? "− " + money(t.ds, cu, r, lg) : "—"; q("#tot").textContent = money(t.total, cu, r, lg);
  }
  async function save() {
    var d = collect();
    if (!d.number) { note("Le numéro du devis est vide.", 1); return false; }
    if (!d.lines.length) { note("Ajoutez au moins une ligne de service.", 1); return false; }
    d.updated_at = new Date().toISOString();
    var r;
    var fell = false, run = function (x) { return cur.id ? sb.from("quotes").update(x).eq("id", cur.id).select().single() : sb.from("quotes").insert(x).select().single(); };
    r = await run(d);
    if (r.error && /lang/i.test(r.error.message)) { var d2 = Object.assign({}, d); delete d2.lang; r = await run(d2); if (!r.error) { fell = true; note("Enregistré, mais la langue n'est pas mémorisée : lancez la mise à jour SQL des devis (supabase-devis.sql).", 1); } }
    if (r.error) { note(/duplicate|unique/i.test(r.error.message) ? "Ce numéro existe déjà : changez-le." : "Erreur : " + r.error.message, 1); return false; }
    cur = r.data; cur.lang = d.lang; if (!fell) note("Devis " + d.number + " enregistré dans l'historique."); return true;
  }
  start();
})();
