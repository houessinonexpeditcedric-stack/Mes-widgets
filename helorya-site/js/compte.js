/* HELORYA SERVICES — espace client (compte.html) */
(function () {
  "use strict";
  var H = window.HELORYA, C = window.HELORYA_CONFIG || {};
  var root = document.getElementById("acc"); if (!root || !H) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var STEPS = ["Reçue", "Devis envoyé", "À payer", "En cours", "Livrée", "Terminée"], LABEL = { "À payer": "Paiement" };
  var CLABEL = { "Reçue": "Demande envoyée", "Devis envoyé": "Devis à valider", "À payer": "Paiement à faire", "En cours": "Création en cours", "Livrée": "Livraison à valider", "Terminée": "Terminée", "Annulée": "Annulée" };
  var clabel = function (b) { if (b.status === "À payer" && b.payment_terms === "acompte") return b.deposit_paid ? "Solde à régler" : "Acompte à régler"; return CLABEL[b.status] || b.status; };
  var EDIT_H = 24, editLeft = function (b) { return b.status === "Reçue" ? EDIT_H * 36e5 - (Date.now() - new Date(b.created_at).getTime()) : 0; };
  var HELP = { "Reçue": "Votre demande est bien enregistrée. Gaëlle prépare votre devis et vous répond sous 24 h. Vous n'avez rien à faire pour l'instant.", "Devis envoyé": "Gaëlle vous a envoyé votre devis (voir la discussion ci-dessous). C'est à vous de répondre : cliquez sur « J'approuve le devis » pour l'accepter, ou écrivez-lui si vous avez une question.", "À payer": "Réglez le montant indiqué avec les moyens ci-dessous (acompte ou solde selon votre devis), puis cliquez sur « J'ai payé ». Gaëlle confirme ensuite le paiement.", "En cours": "Gaëlle travaille sur votre création. Vous recevrez un e-mail dès qu'elle est prête.", "Livrée": "Votre création est prête : téléchargez-la, puis validez-la ou demandez une retouche.", "Terminée": "Commande terminée. Merci pour votre confiance !", "Annulée": "Cette réservation a été annulée." };
  var state = { tab: "resa", data: [], loading: false };
  var wantReview = /[?&]avis=1/.test(location.search);
  var fmt = function (d) { return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }); };
  var fmtT = function (d) { return new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };
  var esc = H.esc;
  var cls = function (s) { return H.statusClass(s); };

  function guest() {
    root.innerHTML = '<div class="acc-guest"><h2>Votre espace client</h2><p>Connectez-vous pour suivre vos commandes, discuter avec Gaëlle et télécharger vos créations.</p>' +
      '<div class="acc-guest-btns"><button class="btn" type="button" id="g-login">Me connecter</button><button class="btn btn-outline" type="button" id="g-signup">Créer un compte</button></div></div>';
    $("#g-login").onclick = function () { H.authView("login", load); };
    $("#g-signup").onclick = function () { H.authView("signup", load); };
  }

  async function load() {
    if (!H.sb) { root.innerHTML = '<div class="acc-guest"><h2>Service en cours de réglage</h2><p>L\'espace client sera bientôt disponible.</p></div>'; return; }
    if (H.loadSession && (!H.user || !H.profile)) await H.loadSession();
    if (!H.user) { state.key = "guest"; return guest(); }
    state.key = H.user.id;
    if (!state.data) root.innerHTML = '<p class="acc-loading">Chargement de votre espace…</p>';
    var r = await H.sb.from("bookings").select("*, booking_files(*), booking_messages(*)").order("created_at", { ascending: false });
    state.data = r.error ? null : r.data;
    draw();
    if (wantReview) { wantReview = false; H.reviewView(); }
  }

  function stats() {
    var d = state.data || [];
    var open = d.filter(function (b) { return b.status !== "Livrée" && b.status !== "Terminée" && b.status !== "Annulée"; }).length;
    var ready = 0; d.forEach(function (b) { ready += (b.booking_files || []).filter(function (f) { return f.kind === "delivery"; }).length; });
    var todo = d.filter(function (b) { return b.status === "Devis envoyé"; }).length;
    return [["En cours", open, "réservation" + (open > 1 ? "s" : "")], ["Créations prêtes", ready, "à télécharger"], ["À valider", todo, "devis en attente"], ["Mon code", (H.profile && H.profile.referral_code) || "—", "parrainage"]];
  }

  function stepsFor(b) {
    if (b.payment_terms === "apres") return [["Reçue", "Demande envoyée"], ["Devis envoyé", "Devis à valider"], ["En cours", "Création"], ["Livrée", "Livraison"], ["À payer", "Paiement"], ["Terminée"]];
    if (b.payment_terms === "acompte") return [["Reçue", "Demande envoyée"], ["Devis envoyé", "Devis à valider"], ["À payer", "Acompte"], ["En cours", "Création"], ["Livrée", "Livraison"], ["À payer", "Solde"], ["Terminée"]];
    return [["Reçue", "Demande envoyée"], ["Devis envoyé", "Devis à valider"], ["À payer", "Paiement"], ["En cours", "Création"], ["Livrée", "Livraison"], ["Terminée"]];
  }
  function curIndex(b, seq) {
    var cand = seq.map(function (x, i) { return x[0] === b.status ? i : -1; }).filter(function (i) { return i >= 0; });
    if (!cand.length) return -1;
    if (cand.length === 1) return cand[0];
    return b.deposit_paid ? cand[cand.length - 1] : cand[0];
  }
  function invoice(b, pf) { H.docs.invoice(b, pf); }
  function stepper(b) {
    if (b.status === "Annulée") return '<p class="acc-cancel">Réservation annulée</p>';
    var seq = stepsFor(b), cur = curIndex(b, seq);
    return '<ol class="pstep">' + seq.map(function (s, i) { return '<li class="' + (i < cur ? "done" : i === cur ? "now" : "") + '"><span>' + (i < cur ? "✓" : i + 1) + "</span><em>" + (s[1] || s[0]) + "</em></li>"; }).join("") + "</ol>";
  }

  function payBox(b) {
    var P = C.PAYMENT || {}, ref = "HS-" + String(b.id).slice(0, 6).toUpperCase(), rows = "";
    (P.momo || []).forEach(function (m) { if (m.number) rows += '<li><strong>' + esc(m.op) + "</strong> : " + esc(m.number) + (m.name ? " (" + esc(m.name) + ")" : "") + "</li>"; });
    var bk = P.bank || {};
    if (bk.iban) rows += "<li><strong>Virement bancaire</strong> : " + esc(bk.bank || "") + " · titulaire " + esc(bk.holder || "") + " · IBAN " + esc(bk.iban) + (bk.bic ? " · BIC " + esc(bk.bic) : "") + "</li>";
    var sp = H.docs && H.docs.split(b.quote_amount), due = "";
    if (b.payment_terms === "acompte") due = '<p><strong>' + (b.deposit_paid ? "Solde à payer : " + (sp ? esc(sp.rest) : "50 % du devis") : "Acompte à payer : " + (sp ? esc(sp.half) : "50 % du devis")) + '</strong></p>';
    else if (b.quote_amount) due = '<p><strong>Montant à payer : ' + esc(b.quote_amount) + "</strong></p>";
    return '<div class="paybox"><h4>Comment payer</h4>' + due + (rows ? "<ul>" + rows + "</ul>" : '<p>Gaëlle vous donne ses coordonnées de paiement dans la discussion ci-dessous.</p>') +
      (b.payment_terms === "apres" || (b.payment_terms === "acompte" && b.deposit_paid) ? '<p>Règlement sur facture sous ' + (b.pay_days || 15) + ' jours, par virement ou Mobile Money.</p>' : "") + (b.payment_terms !== "avant" || true ? '<button type="button" class="btn btn-small btn-outline" data-invoice>' + (b.payment_terms === "acompte" && !b.deposit_paid ? "Facture d\'acompte" : "Voir la facture") + '</button> ' : "") + '<p class="muted">Indiquez la référence <strong>' + ref + '</strong> avec votre paiement. Depuis l\'étranger, une application de transfert (WorldRemit, Remitly, Sendwave…) vers le numéro Mobile Money est le plus simple. <a href="paiement.html">En savoir plus</a></p>' +
      (b.pay_link && /^https:\/\//i.test(b.pay_link) ? '<a class="btn btn-small" href="' + esc(b.pay_link) + '" target="_blank" rel="noopener noreferrer">Payer en ligne par carte</a> ' : "") +
      '<button type="button" class="btn btn-small" data-paid>J\'ai payé</button></div>';
  }

  function filesBox(b, up) {
    var open = b.status !== "Terminée" && b.status !== "Annulée";
    return '<div class="ubox"><strong>Mes fichiers</strong>' +
      (up.length ? '<div class="ulist">' + up.map(function (f) { return '<button type="button" class="ufile dlbtn" data-path="' + esc(f.path) + '" data-name="' + esc(f.file_name) + '">📎 ' + esc(f.file_name) + "</button>"; }).join("") + "</div>" : '<p class="muted">Aucun fichier envoyé pour le moment.</p>') +
      (open ? '<label class="uadd">+ Ajouter des fichiers (logo, photos, bon de commande…)<input type="file" multiple data-upload accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.zip"></label><p class="form-msg" data-umsg></p>' : "") + "</div>";
  }
  async function uploadFiles(card, input) {
    var id = card.getAttribute("data-id"), m = $("[data-umsg]", card), files = Array.prototype.slice.call(input.files || []);
    if (!files.length) return;
    if (files.length > (C.MAX_FILES || 5)) { H.msg(m, "Maximum " + (C.MAX_FILES || 5) + " fichiers à la fois.", false); input.value = ""; return; }
    if (files.some(function (x) { return x.size > (C.MAX_FILE_MB || 10) * 1048576; })) { H.msg(m, "Chaque fichier doit faire " + (C.MAX_FILE_MB || 10) + " Mo au maximum.", false); input.value = ""; return; }
    var ok = [], bad = 0;
    for (var i = 0; i < files.length; i++) {
      H.msg(m, "Envoi " + (i + 1) + " / " + files.length + "…", true);
      var path = id + "/upload/" + Date.now() + "_" + files[i].name.replace(/[^\w.\-]+/g, "_");
      var up = await H.sb.storage.from("files").upload(path, files[i]);
      if (up.error) { bad++; continue; }
      var ins = await H.sb.from("booking_files").insert({ booking_id: id, kind: "upload", path: path, file_name: files[i].name });
      if (ins.error) bad++; else ok.push(files[i].name);
    }
    if (ok.length) await H.sb.from("booking_messages").insert({ booking_id: id, author: "client", body: "J'ai ajouté " + ok.length + " fichier(s) : " + ok.join(", ") });
    if (bad && !ok.length) { H.msg(m, "Envoi impossible (la commande est peut-être terminée). Réessayez.", false); input.value = ""; return; }
    load();
  }

  function card(b) {
    var th = (b.booking_messages || []).slice().sort(function (x, y) { return new Date(x.created_at) - new Date(y.created_at); });
    var up = (b.booking_files || []).filter(function (f) { return f.kind === "upload"; });
    var dl = (b.booking_files || []).filter(function (f) { return f.kind === "delivery"; });
    var qf = (b.booking_files || []).filter(function (f) { return f.kind === "quote"; });
    return '<article class="rcard" data-id="' + b.id + '"><header><div><h3>' + esc(b.service) + '</h3><p class="muted">Demandée le ' + fmt(b.created_at) + (b.company ? " · " + esc(b.company) : "") + (b.quote_amount ? " · devis " + esc(b.quote_amount) : b.price ? " · " + esc(b.price) : "") + '</p></div>' +
      '<span class="status ' + cls(b.status) + '">' + esc(clabel(b)) + "</span></header>" + stepper(b) +
      '<p class="rhelp">' + esc(HELP[b.status] || "") + "</p>" +
      (b.discount_percent ? '<p class="rdisc">Réduction appliquée : −' + b.discount_percent + " % (" + esc(b.discount_code) + ")</p>" : "") +
      '<details><summary>Voir ma demande</summary><p>' + esc(b.description) + "</p>" + (b.wanted_date ? '<p class="muted">Pour le ' + fmt(b.wanted_date) + "</p>" : "") + "</details>" + filesBox(b, up) +
      (qf.length ? '<div class="rfiles"><strong>Votre devis</strong>' + qf.map(function (f) { return '<button type="button" class="dlbtn" data-path="' + esc(f.path) + '" data-name="' + esc(f.file_name) + '">📄 ' + esc(f.file_name) + "</button>"; }).join("") + "</div>" : "") +
      (b.status === "À payer" ? payBox(b) : "") +
      (["À payer", "En cours", "Livrée", "Terminée"].indexOf(b.status) >= 0 ? '<p><button type="button" class="btn btn-small btn-outline" data-contract>Voir le contrat</button>' + (b.status === "Terminée" || b.status === "Livrée" ? ' <button type="button" class="btn btn-small btn-outline" data-invoice-doc>Facture</button>' : "") + "</p>" : "") +
      (dl.length ? '<div class="rfiles"><strong>Votre création</strong>' + dl.map(function (f) { return '<button type="button" class="dlbtn" data-path="' + esc(f.path) + '" data-name="' + esc(f.file_name) + '">⬇ ' + esc(f.file_name) + "</button>"; }).join("") + "</div>" : "") +
      '<div class="thread">' + (b.admin_message ? '<div class="bub adm"><b>Gaëlle</b><p>' + esc(b.admin_message) + "</p></div>" : "") +
      th.map(function (m) { return '<div class="bub ' + (m.author === "admin" ? "adm" : "me") + '"><b>' + (m.author === "admin" ? "Gaëlle" : "Moi") + " <small>" + fmtT(m.created_at) + "</small></b><p>" + esc(m.body) + "</p></div>"; }).join("") +
      (!th.length && !b.admin_message ? '<p class="muted">Aucun message pour le moment. Écrivez à Gaëlle ci-dessous si besoin.</p>' : "") + "</div>" +
      (editLeft(b) > 0 ? '<p><button type="button" class="btn btn-small btn-outline" data-edit>Modifier ma demande</button> <small class="muted">Possible encore ' + (editLeft(b) > 36e5 ? "environ " + Math.floor(editLeft(b) / 36e5) + " h" : "moins d\'une heure") + ', tant que Gaëlle n\'a pas envoyé le devis.</small></p><div data-editbox></div>' : "") +
      (b.status === "Devis envoyé" ? '<button type="button" class="btn btn-small" data-ok>J\'approuve le devis</button>' + (b.quote_amount ? ' <button type="button" class="btn btn-small btn-outline" data-proforma>Facture proforma</button>' : "") : "") +
      (b.status === "Livrée" ? '<div class="deliv-actions"><button type="button" class="btn btn-small" data-validate>Je valide la livraison</button><button type="button" class="btn btn-small btn-outline" data-rev>Demander une retouche</button></div>' : "") +
      (b.status !== "Annulée" && b.status !== "Terminée" ? '<form class="reply"><textarea rows="2" required placeholder="Écrire à Gaëlle…" aria-label="Écrire à Gaëlle"></textarea><button class="btn btn-small" type="submit">Envoyer</button></form>' : "") + "</article>";
  }

  function tabResa() {
    if (state.data === null) return '<p class="acc-empty">Impossible de charger vos réservations. Rechargez la page.</p>';
    if (!state.data.length) return '<div class="acc-empty"><h3>Aucune réservation pour le moment</h3><p>Choisissez un modèle dans le catalogue ou décrivez votre projet.</p><a class="btn" href="catalogue.html">Voir le catalogue</a> <button class="btn btn-outline" type="button" data-new>Faire une demande</button></div>';
    return '<div class="acc-bar"><h2>Mes réservations</h2><button class="btn btn-small" type="button" data-new>+ Nouvelle réservation</button></div>' + state.data.map(card).join("");
  }
  function tabFiles() {
    var rows = [];
    (state.data || []).forEach(function (b) { (b.booking_files || []).filter(function (f) { return f.kind === "delivery"; }).forEach(function (f) { rows.push([b, f]); }); });
    if (!rows.length) return '<div class="acc-empty"><h3>Pas encore de création livrée</h3><p>Dès que Gaëlle livre votre travail, il apparaît ici, prêt à télécharger.</p></div>';
    return '<div class="acc-bar"><h2>Mes créations</h2></div><div class="fgrid">' + rows.map(function (x) { return '<div class="fcard"><div class="ficon">⬇</div><div><strong>' + esc(x[1].file_name) + '</strong><p class="muted">' + esc(x[0].service) + " · " + fmt(x[1].created_at) + '</p></div><button type="button" class="btn btn-small dlbtn" data-path="' + esc(x[1].path) + '" data-name="' + esc(x[1].file_name) + '">Télécharger</button></div>'; }).join("") + "</div>";
  }
  function tabRef() {
    var code = (H.profile && H.profile.referral_code) || "", link = C.SITE_URL + "/?ref=" + code;
    return '<div class="acc-bar"><h2>Parrainage</h2></div><div class="refcard"><p class="muted">Votre code personnel</p><div class="refcode">' + esc(code || "—") + '</div>' +
      '<p>Partagez-le : votre filleul obtient <strong>10 %</strong> sur sa première commande, et vous profitez aussi d\'une réduction sur la suivante.</p>' +
      '<div class="reflink"><input readonly value="' + esc(link) + '" aria-label="Lien de parrainage"><button class="btn btn-small" type="button" id="cp">Copier le lien</button></div><p class="ok" id="cpm"></p></div>' +
      '<div class="refcard"><h3>Un code de réduction ?</h3><p class="muted">Vous pouvez le saisir dans le formulaire de réservation, puis cliquer sur « Appliquer ».</p><button class="btn btn-small btn-outline" type="button" data-new>Réserver avec un code</button></div>';
  }
  function tabProfile() {
    var p = H.profile || {};
    return '<div class="acc-bar"><h2>Mon profil</h2></div><form class="pcard" id="pf"><label>Nom et prénom<input name="n" required minlength="2" value="' + esc(p.full_name || "") + '" autocomplete="name"></label>' +
      '<label>E-mail<input value="' + esc(H.user.email || "") + '" disabled></label><button class="btn btn-small" type="submit">Enregistrer</button><p class="form-msg" id="pfm"></p></form>' +
      '<form class="pcard" id="pw"><h3>Changer le mot de passe</h3><label>Nouveau mot de passe<input name="p" type="password" required autocomplete="new-password"></label>' + H.PW_HINT +
      '<label>Confirmez le mot de passe<input name="p2" type="password" required autocomplete="new-password"></label><button class="btn btn-small" type="submit">Changer le mot de passe</button><p class="form-msg" id="pwm"></p></form>' +
      '<div class="pcard"><h3>Votre avis compte</h3><p class="muted">Dites ce que vous avez pensé de votre expérience. Il sera publié directement sur le site.</p><button class="btn btn-small btn-outline" type="button" data-review>Laisser un avis</button></div>' +
      '<p><button class="btn btn-small btn-outline" type="button" id="out">Me déconnecter</button></p>';
  }

  var IMGS = ["01", "02", "03", "04", "06", "09", "11", "13", "14", "18"], catalog = null;
  var shop = [];
  fetch("js/boutique-data.json").then(function (r) { return r.json(); }).then(function (j) { shop = j.produits || []; var z = $("#promo", root); if (z && catalog) { z.innerHTML = promoHtml(); bindPromo(); } }).catch(function () {});
  fetch("js/catalogue-data.json").then(function (r) { return r.json(); }).then(function (j) { catalog = j; var z = $("#promo", root); if (z) z.innerHTML = promoHtml(); bindPromo(); }).catch(function () {});
  function promoHtml() {
    if (!catalog) return "";
    var items = catalog.filter(function (x) { return IMGS.indexOf(x.n) >= 0; }).slice(0, 6);
    var shopHtml = shop.length ? '<div class="acc-bar"><h2>Boutique : chaussures, sacs et plus</h2><a class="link" href="boutique.html">Toute la boutique →</a></div><div class="pgrid">' +
      shop.slice(0, 3).map(function (p) { return '<article class="pitem"><img src="boutique/' + esc(p.photo) + '" alt="' + esc(p.nom) + '" loading="lazy"><div class="pbody"><small>' + esc(p.categorie) + "</small><h3>" + esc(p.nom) + '</h3><div class="pfoot"><span>' + esc(p.prix || "Prix sur demande") + '</span><button class="btn btn-small" type="button" data-book="Boutique : ' + esc(p.nom) + '" data-price="' + esc(p.prix || "") + '">Commander</button></div></div></article>'; }).join("") + "</div>" :
      '<div class="promo-banner shopb"><div><strong>Boutique</strong><span>Chaussures, sacs et accessoires : découvrez les articles de Gaëlle.</span></div><a class="btn btn-small" href="boutique.html">Voir la boutique</a></div>';
    return '<section class="promo"><div class="promo-banner"><div><strong>Offre parrainage</strong><span>Parlez de HELORYA SERVICES à un proche : il bénéficie de 10 % sur sa première commande.</span></div><button class="btn btn-small" type="button" data-tab-go="ref">Mon code</button></div>' +
      '' + shopHtml + '<div class="acc-bar"><h2>Nos services à découvrir</h2><a class="link" href="catalogue.html">Tout le catalogue →</a></div><div class="pgrid">' +
      items.map(function (x) { return '<article class="pitem"><img src="catalogue/' + x.n + '.jpg" alt="' + esc(x.title) + '" loading="lazy"><div class="pbody"><small>' + esc(x.cat) + "</small><h3>" + esc(x.title) + '</h3><p>' + esc(x.desc) + '</p><div class="pfoot"><span>Dès ' + esc(x.price) + '</span><button class="btn btn-small" type="button" data-book="' + esc(x.title) + '" data-price="' + esc(x.price) + '">Réserver</button></div></div></article>'; }).join("") + "</div></section>";
  }
  function bindPromo() {
    $$("[data-book]", root).forEach(function (b) { b.onclick = function () { H.bookView(b.getAttribute("data-book"), b.getAttribute("data-price")); }; });
    $$("[data-tab-go]", root).forEach(function (b) { b.onclick = function () { state.tab = b.getAttribute("data-tab-go"); draw(); window.scrollTo({ top: 0 }); }; });
  }

  function draw() {
    var name = (H.profile && H.profile.full_name || "").replace(/\s+/g, " ").trim();
    var tabs = [["resa", "Mes réservations"], ["files", "Mes créations"], ["ref", "Parrainage"], ["profile", "Mon profil"]];
    var body = state.tab === "resa" ? tabResa() : state.tab === "files" ? tabFiles() : state.tab === "ref" ? tabRef() : tabProfile();
    root.innerHTML = '<div class="acc-hero"><div class="acc-id"><span class="avatar avatar-lg" aria-hidden="true">' + esc(H.initials(name || H.user.email)) + '</span><div><p class="eyebrow">Espace client</p><h1>Bonjour' + (name ? " " + esc(name) : "") + '</h1><p class="muted">Suivez vos commandes et échangez avec Gaëlle, sans quitter le site.</p></div></div><button class="btn" type="button" data-new>Nouvelle réservation</button></div>' +
      '<div class="acc-stats">' + stats().map(function (s) { return '<div class="stat"><small>' + s[0] + "</small><strong>" + esc(s[1]) + "</strong><span>" + s[2] + "</span></div>"; }).join("") + "</div>" +
      '<div class="acc-layout"><nav class="acc-tabs" aria-label="Espace client">' + tabs.map(function (t) { return '<button type="button" data-tab="' + t[0] + '" class="' + (t[0] === state.tab ? "active" : "") + '">' + t[1] + "</button>"; }).join("") + '</nav><div class="acc-main">' + body + "</div></div><div id=\"promo\">" + promoHtml() + "</div>";
    bind(); bindPromo();
  }

  function bind() {
    $$("[data-tab]", root).forEach(function (b) { b.onclick = function () { state.tab = b.getAttribute("data-tab"); draw(); window.scrollTo({ top: 0 }); }; });
    $$("[data-new]", root).forEach(function (b) { b.onclick = function () { H.bookView(); }; });
    $$(".dlbtn", root).forEach(function (b) { b.onclick = function () { H.download(b.getAttribute("data-path"), b.getAttribute("data-name")); }; });
    async function post(card, body) {
      var r = await H.sb.from("booking_messages").insert({ booking_id: card.getAttribute("data-id"), author: "client", body: body });
      if (r.error) alert("Envoi impossible. Réessayez."); else load();
    }
    $$(".rcard", root).forEach(function (card) {
      async function act(a, note) {
        var r = await H.sb.rpc("client_action", { p_booking: card.getAttribute("data-id"), p_action: a, p_note: note || null });
        if (r.error) alert("Action impossible : " + (r.error.message || "réessayez.")); else load();
      }
      var ctr = $("[data-contract]", card); if (ctr) ctr.onclick = function () { H.docs.contract(state.data.filter(function (x) { return x.id === card.getAttribute("data-id"); })[0]); };
      var ivd = $("[data-invoice-doc]", card); if (ivd) ivd.onclick = function () { H.docs.invoice(state.data.filter(function (x) { return x.id === card.getAttribute("data-id"); })[0], false); };
      var pfb = $("[data-proforma]", card); if (pfb) pfb.onclick = function () { invoice(state.data.filter(function (x) { return x.id === card.getAttribute("data-id"); })[0], true); };
      var ed = $("[data-edit]", card); if (ed) ed.onclick = function () {
        var bk = state.data.filter(function (x) { return x.id === card.getAttribute("data-id"); })[0] || {}, box = $("[data-editbox]", card);
        if (box.innerHTML) { box.innerHTML = ""; return; }
        box.innerHTML = '<form class="edit-form" style="display:grid;gap:8px;margin:8px 0"><label>Votre demande<textarea name="d" rows="4" required minlength="5" maxlength="4000"></textarea></label><label>Date souhaitée<input name="w" type="date"></label><label>Entreprise (facultatif)<input name="c" maxlength="120"></label><p class="msg" aria-live="polite"></p><div><button class="btn btn-small" type="submit">Enregistrer les changements</button> <button class="btn btn-small btn-outline" type="button" data-cancel>Annuler</button></div></form>';
        var f = $("form", box); f.d.value = bk.description || ""; f.w.value = bk.wanted_date || ""; f.c.value = bk.company || "";
        $("[data-cancel]", box).onclick = function () { box.innerHTML = ""; };
        f.onsubmit = async function (e) {
          e.preventDefault(); var m = $(".msg", f);
          var r = await H.sb.rpc("client_edit_booking", { p_booking: card.getAttribute("data-id"), p_description: f.d.value, p_wanted_date: f.w.value || null, p_company: f.c.value });
          if (r.error) { m.textContent = r.error.message || "Modification impossible."; return; }
          load();
        };
      };
      var ok = $("[data-ok]", card); if (ok) ok.onclick = function () { act("approve"); };
      var inv = $("[data-invoice]", card); if (inv) inv.onclick = function () { invoice(state.data.filter(function (x) { return x.id === card.getAttribute("data-id"); })[0]); };
      var upl = $("[data-upload]", card); if (upl) upl.onchange = function () { uploadFiles(card, upl); };
      var pa = $("[data-paid]", card); if (pa) pa.onclick = function () { var n = prompt("Référence ou numéro de la transaction (facultatif) :", ""); if (n !== null) act("paid", n.trim()); };
      var va = $("[data-validate]", card); if (va) va.onclick = function () { act("validate"); };
      var rv = $("[data-rev]", card); if (rv) rv.onclick = function () { var n = prompt("Que faut-il modifier ?"); if (n && n.trim().length > 2) act("revision", n.trim()); };
      var f = $(".reply", card); if (f) f.onsubmit = function (e) { e.preventDefault(); var v = $("textarea", f).value.trim(); if (v) post(card, v); };
    });
    var cp = $("#cp", root); if (cp) cp.onclick = async function () {
      var inp = $(".reflink input", root);
      try { await navigator.clipboard.writeText(inp.value); $("#cpm", root).textContent = "Lien copié !"; } catch (e) { inp.select(); $("#cpm", root).textContent = "Copiez le lien sélectionné."; }
    };
    var out = $("#out", root); if (out) out.onclick = async function () { await H.sb.auth.signOut(); await H.loadSession(); H.user = null; guest(); };
    var pf = $("#pf", root); if (pf) pf.onsubmit = async function (e) {
      e.preventDefault(); var m = $("#pfm", root), n = pf.n.value.replace(/\s+/g, " ").trim();
      var r = await H.sb.from("profiles").update({ full_name: n }).eq("id", H.user.id);
      if (r.error) return H.msg(m, "Enregistrement impossible.", false);
      H.profile.full_name = n; H.msg(m, "Profil mis à jour.", true);
    };
    var pw = $("#pw", root); if (pw) {
      $$('input[type="password"]', pw).forEach(function (inp) {
        var w = document.createElement("span"); w.className = "pw-wrap"; inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
        var b = document.createElement("button"); b.type = "button"; b.className = "pw-eye"; b.textContent = "Afficher";
        b.onclick = function () { var sh = inp.type === "password"; inp.type = sh ? "text" : "password"; b.textContent = sh ? "Masquer" : "Afficher"; };
        w.appendChild(b);
      });
      H.pwLive(pw.p, $(".pw-rules", pw));
      pw.onsubmit = async function (e) {
        e.preventDefault(); var m = $("#pwm", root), pe = H.pwProblems(pw.p.value);
        if (pe.length) return H.msg(m, "Mot de passe trop faible : il faut " + pe.join(", ") + ".", false);
        if (pw.p.value !== pw.p2.value) return H.msg(m, "Les deux mots de passe ne sont pas identiques.", false);
        var r = await H.sb.auth.updateUser({ password: pw.p.value });
        if (r.error) return H.msg(m, r.error.message, false);
        pw.reset(); H.msg(m, "Mot de passe changé.", true);
      };
    }
  }

  document.addEventListener("helorya:session", function () { var k = H.user ? H.user.id : "guest"; if (k === state.key) return; if (!state.loading) { state.loading = true; load().then(function () { state.loading = false; }); } });
  state.loading = true; load().then(function () { state.loading = false; });
})();
