/* HELORYA SERVICES — espace Gaëlle (accès réservé à l'e-mail administrateur) */
(function () {
  "use strict";
  var C = window.HELORYA_CONFIG, H = window.HELORYA, sb = H.sb, esc = H.esc;
  var root = document.getElementById("admin-root"), STATUS = ["Reçue", "Devis envoyé", "À payer", "En cours", "Livrée", "Terminée", "Annulée"];
  var data = [], codes = [], msgs = [], revs = [];
  var q = function (s, r) { return (r || document).querySelector(s); };
  var qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  if (!sb) { root.innerHTML = "<p>Renseignez d'abord js/config.js (Supabase).</p>"; return; }
  q("#logout").addEventListener("click", async function () { await sb.auth.signOut(); location.reload(); });

  function loginForm(err) {
    root.innerHTML = '<div class="panel" style="max-width:420px"><h2>Espace Gaëlle</h2><form id="lf"><label>E-mail<input name="e" type="email" required autocomplete="email"></label><label>Mot de passe<input name="p" type="password" required autocomplete="current-password"></label><button class="btn" type="submit">Me connecter</button><p class="form-msg err">' + esc(err || "") + '</p></form></div>';
    q("#lf").addEventListener("submit", async function (e) {
      e.preventDefault();
      var r = await sb.auth.signInWithPassword({ email: e.target.e.value.trim(), password: e.target.p.value });
      if (r.error) return loginForm("E-mail ou mot de passe incorrect."); start();
    });
  }
  async function start() {
    var s = (await sb.auth.getSession()).data.session;
    if (!s) return loginForm();
    q("#logout").hidden = false;
    if ((s.user.email || "").toLowerCase() !== C.ADMIN_EMAIL.toLowerCase()) { root.innerHTML = '<p class="err">Accès réservé à l\'administratrice.</p>'; return; }
    await reload(); render();
  }
  async function reload() {
    var b = await sb.from("bookings").select("*, booking_files(*), booking_messages(*)").order("created_at", { ascending: false });
    data = b.data || [];
    codes = (await sb.from("discount_codes").select("*").order("code")).data || [];
    revs = (await sb.from("reviews").select("*").order("created_at", { ascending: false })).data || [];
    msgs = (await sb.from("messages").select("*").order("created_at", { ascending: false }).limit(30)).data || [];
  }
  function thread(b) {
    var th = (b.booking_messages || []).slice().sort(function (x, y) { return new Date(x.created_at) - new Date(y.created_at); });
    if (!th.length) return "";
    return '<div>' + th.map(function (m) { return '<p class="' + (m.author === "admin" ? "mine" : "adm") + '" style="margin:6px 0"><strong>' + (m.author === "admin" ? "Moi" : esc(b.contact_name)) + " :</strong> " + esc(m.body) + "</p>"; }).join("") + "</div>";
  }
  function render() {
    var count = function (s) { return data.filter(function (b) { return b.status === s; }).length; };
    var refs = {}; data.forEach(function (b) { if (b.referral_code) refs[b.referral_code] = (refs[b.referral_code] || 0) + 1; });
    root.innerHTML =
      '<h2>Espace Gaëlle</h2><p style="margin:0 0 14px"><a class="btn" href="admin-devis.html">Faire un devis · Historique des devis</a></p><div class="counters">' + [["Reçue", "Nouvelles"], ["Devis envoyé", "Devis envoyés"], ["À payer", "À payer"], ["En cours", "En cours"], ["Livrée", "Livrées"], ["Terminée", "Terminées"]].map(function (x) { return '<div class="counter" data-st="' + x[0] + '" style="cursor:pointer" role="button" tabindex="0" title="Voir ces commandes"><strong>' + count(x[0]) + "</strong>" + x[1] + "</div>"; }).join("") + "</div>" +
      '<div class="panel"><h3>Parrainages</h3>' + (Object.keys(refs).length ? Object.keys(refs).map(function (k) { return "<span class=\"status\" style=\"margin:2px\">" + esc(k) + " : " + refs[k] + "</span>"; }).join(" ") : '<p class="muted">Aucun parrainage pour le moment.</p>') + "</div>" +
      '<div class="panel"><h3>Mes codes QR (à mettre sur vos devis et documents)</h3><p class="muted">Faites un clic droit ou un appui long sur l\'image pour l\'enregistrer, ou ouvrez le fichier.</p><div style="display:flex;gap:24px;flex-wrap:wrap"><figure style="margin:0;text-align:center"><img src="assets/qr-site.png" alt="QR du site" width="120" height="120"><figcaption><a href="assets/qr-site.png" target="_blank" rel="noopener">QR du site (pour les devis)</a></figcaption></figure><figure style="margin:0;text-align:center"><img src="assets/qr-avis.png" alt="QR des avis" width="120" height="120"><figcaption><a href="assets/qr-avis.png" target="_blank" rel="noopener">QR des avis (pour les factures)</a></figcaption></figure></div></div>' +
      '<div class="toolbar"><input id="search" type="search" placeholder="Rechercher un client, un service, un code"><select id="fstatus"><option value="">Tous les statuts</option>' + STATUS.map(function (s) { return "<option>" + s + "</option>"; }).join("") + "</select></div>" +
      '<div id="list"></div>' +
      '<div class="panel"><h3>Codes de réduction</h3><div id="codes"></div><form id="cf" class="toolbar" style="grid-template-columns:1fr"><input name="code" placeholder="Nom du code" required><input name="percent" type="number" min="1" max="100" placeholder="Pourcentage" required><input name="applies" placeholder="S\'applique à (ex. Tous les services)"><label>Date de fin<input name="ends" type="date"></label><button class="btn" type="submit">Ajouter le code</button></form></div>' +
      '<div class="panel"><h3>Avis des clients</h3><div id="revs"></div></div>' +
      '<div class="panel"><h3>Messages reçus</h3>' + (msgs.length ? msgs.map(function (m) { return '<div class="res"><strong>' + esc(m.name) + "</strong> " + esc(m.email || "") + '<p style="white-space:pre-wrap">' + esc(m.body) + "</p></div>"; }).join("") : '<p class="muted">Aucun message.</p>') + "</div>";
    q("#search").addEventListener("input", list); q("#fstatus").addEventListener("change", list);
    qa(".counter[data-st]").forEach(function (c) { var go = function () { q("#fstatus").value = c.getAttribute("data-st"); list(); q("#search").scrollIntoView({ behavior: "smooth", block: "start" }); }; c.addEventListener("click", go); c.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); }); });
    q("#cf").addEventListener("submit", addCode); renderCodes(); renderRevs(); list();
  }
  function renderCodes() {
    var box = q("#codes");
    box.innerHTML = codes.length ? codes.map(function (c) { return '<div class="res"><strong>' + esc(c.code) + "</strong> — " + c.percent + " % — " + esc(c.applies_to || "") + (c.ends_on ? " — jusqu'au " + esc(c.ends_on) : "") + ' <button class="dl" data-del="' + c.id + '" type="button">Supprimer</button></div>'; }).join("") : '<p class="muted">Aucun code.</p>';
    qa("[data-del]", box).forEach(function (b) { b.addEventListener("click", async function () { if (!confirm("Supprimer ce code ?")) return; await sb.from("discount_codes").delete().eq("id", b.getAttribute("data-del")); await reload(); renderCodes(); }); });
  }
  function renderRevs() {
    var box = q("#revs");
    box.innerHTML = revs.length ? revs.map(function (v) {
      return '<div class="res"><strong>' + esc(v.author) + "</strong> — " + v.rating + "/5 — " + (v.approved ? "<span class=\"status livree\">Publié</span>" : "<span class=\"status\">À valider</span>") +
        '<p style="white-space:pre-wrap">' + esc(v.body) + '</p>' +
        '<label class="muted" style="display:block;margin-top:8px">Votre réponse (affichée sous l\'avis une fois publié)</label><textarea data-rtext="' + v.id + '" rows="2" maxlength="600" style="width:100%">' + esc(v.reply || "") + '</textarea>' +
        '<div class="row-actions"><button class="btn btn-small btn-outline" data-rrep="' + v.id + '" type="button">Enregistrer la réponse</button>' +
        '<button class="btn btn-small' + (v.approved ? " btn-outline" : "") + '" data-rv="' + v.id + '" data-ok="' + (v.approved ? "0" : "1") + '" type="button">' + (v.approved ? "Masquer" : "Publier") + '</button>' +
        '<button class="btn btn-small btn-outline" data-rvdel="' + v.id + '" type="button">Supprimer</button></div></div>';
    }).join("") : '<p class="muted">Aucun avis pour le moment.</p>';
    qa("[data-rv]", box).forEach(function (b) { b.addEventListener("click", async function () { await sb.from("reviews").update({ approved: b.getAttribute("data-ok") === "1" }).eq("id", b.getAttribute("data-rv")); await reload(); renderRevs(); }); });
    qa("[data-rrep]", box).forEach(function (b) { b.addEventListener("click", async function () {
      var id = b.getAttribute("data-rrep"); var t = q('[data-rtext="' + id + '"]').value.trim(); var old = b.textContent;
      b.disabled = true; b.textContent = "Enregistrement…";
      var r = await sb.from("reviews").update({ reply: t || null }).eq("id", id).select("id, reply");
      b.disabled = false;
      if (r.error) { b.textContent = old; alert("Réponse non enregistrée.\n\nDétail : " + (r.error.message || r.error.code || "erreur inconnue")); return; }
      if (!r.data || !r.data.length) { b.textContent = old; alert("Réponse non enregistrée : la base a refusé la modification (aucune ligne modifiée). Déconnectez-vous puis reconnectez-vous avec l'e-mail de Gaëlle."); return; }
      var rv = revs.filter(function (x) { return String(x.id) === String(id); })[0]; if (rv) rv.reply = r.data[0].reply;
      b.textContent = "✓ Réponse enregistrée"; setTimeout(function () { b.textContent = old; }, 2500);
    }); });
    qa("[data-rvdel]", box).forEach(function (b) { b.addEventListener("click", async function () { if (!confirm("Supprimer cet avis ?")) return; await sb.from("reviews").delete().eq("id", b.getAttribute("data-rvdel")); await reload(); renderRevs(); }); });
  }
  async function addCode(e) {
    e.preventDefault(); var f = e.target;
    var r = await sb.from("discount_codes").insert({ code: f.code.value.trim().toUpperCase(), percent: +f.percent.value, applies_to: f.applies.value.trim() || "Tous les services", ends_on: f.ends.value || null });
    if (r.error) return alert("Erreur : " + r.error.message);
    f.reset(); await reload(); renderCodes();
  }
  function list() {
    var t = q("#search").value.toLowerCase(), st = q("#fstatus").value;
    var rows = data.filter(function (b) {
      return (!st || b.status === st) && (!t || [b.contact_name, b.contact_email, b.service, b.referral_code].join(" ").toLowerCase().indexOf(t) >= 0);
    });
    var box = q("#list");
    if (!rows.length) { box.innerHTML = '<p class="muted">Aucune réservation.</p>'; return; }
    box.innerHTML = rows.map(function (b) {
      var up = (b.booking_files || []).filter(function (f) { return f.kind === "upload"; }), dl = (b.booking_files || []).filter(function (f) { return f.kind === "delivery"; });
      var quote = C.QUOTE_URL + (C.QUOTE_URL.indexOf("?") < 0 ? "?" : "&") + "client=" + encodeURIComponent(b.contact_name || "") + "&service=" + encodeURIComponent(b.service) + (b.discount_percent ? "&reduction=" + b.discount_percent : "") + "&email=" + encodeURIComponent(b.contact_email || "");
      return '<div class="admin-card" data-id="' + b.id + '"><div><h3>' + esc(b.service) + (b.price ? " <small class=\"muted\">(" + esc(b.price) + ")</small>" : "") + '</h3><span class="status ' + H.statusClass(b.status) + '">' + esc(b.status) + '</span> <small class="muted">' + new Date(b.created_at).toLocaleString("fr-FR") + "</small></div>" +
        "<div>" + esc(b.contact_name) + (b.company ? " (" + esc(b.company) + ")" : "") + " · " + esc(b.contact_email || "") + "<br><small class=\"muted\">" + (b.wanted_date ? "pour le " + esc(b.wanted_date) : "") + (b.referral_code ? " · code saisi : " + esc(b.referral_code) : "") + (b.discount_percent ? " · <strong>réduction −" + b.discount_percent + " % (" + esc(b.discount_code) + ")</strong>" : "") + "</small></div>" +
        '<p style="white-space:pre-wrap">' + esc(b.description) + "</p>" +
        (up.length ? "<div>" + up.map(function (f) { return '<button class="dl" type="button" data-path="' + esc(f.path) + '" data-name="' + esc(f.file_name) + '">⬇ ' + esc(f.file_name) + "</button> "; }).join("") + "</div>" : "") +
        '<label>Lien de paiement en ligne par carte (facultatif)<input data-f="paylink" type="url" placeholder="https://… (lien créé chez FedaPay, Kkiapay, etc.)" value="' + esc(b.pay_link || "") + '"></label>' +
        '<label>Statut<select data-f="status">' + STATUS.map(function (s) { return "<option" + (s === b.status ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>" +
        thread(b) +
        '<label>Répondre au client<textarea data-f="msg" rows="2" placeholder="Votre message (devis, question, livraison…)"></textarea></label>' +
        '<div class="row-actions"><button class="btn btn-small" data-act="save" type="button">Enregistrer</button> <button class="btn btn-small btn-outline" data-doc="proforma" type="button">Proforma</button> <button class="btn btn-small btn-outline" data-doc="contract" type="button">Contrat</button> <button class="btn btn-small btn-outline" data-doc="invoice" type="button">Facture</button></div>' +
        (b.status === "À payer" ? '<div class="pay-alert"><strong>En attente de paiement.</strong> Quand l\'argent est bien arrivé (Mobile Money ou compte bancaire) — conditions choisies : ' + (b.payment_terms === "apres" ? "facture après livraison" : b.payment_terms === "acompte" ? (b.deposit_paid ? "solde de 50 % à la livraison" : "acompte de 50 %") : "paiement avant démarrage") + ' :<br><button class="btn btn-small" type="button" data-act="paid">Paiement reçu</button></div>' : "") +
        '<details class="quote-box"' + (b.status === "Reçue" ? " open" : "") + '><summary>Émettre le devis</summary><div class="quote-form">' +
        '<label>Montant<input data-q="amount" placeholder="Ex. 25 $ ou 15 000 FCFA"></label>' +
        '<label>Délai de livraison<input data-q="delay" placeholder="Ex. 48 h"></label>' +
        '<label>Conditions de paiement<select data-q="terms"><option value="avant"' + (b.payment_terms !== "apres" ? " selected" : "") + '>Paiement avant le démarrage (particuliers)</option><option value="acompte"' + (b.payment_terms === "acompte" ? " selected" : "") + '>Acompte de 50 % avant, solde de 50 % à la livraison</option><option value="apres"' + (b.payment_terms === "apres" ? " selected" : "") + '>Sur facture, après la livraison (entreprises)</option></select></label>' +
        '<label>Délai de règlement de la facture<select data-q="days"><option value="7">7 jours</option><option value="15" selected>15 jours</option><option value="30">30 jours</option></select></label>' +
        '<label>Détail (facultatif)<textarea data-q="detail" rows="2" placeholder="Ce qui est inclus, nombre de retouches…"></textarea></label>' +
        '<label>Devis fait sur un autre logiciel ? Joignez-le ici (PDF)<input type="file" data-q="file" accept=".pdf,.doc,.docx,image/*"></label>' +
        (b.discount_percent ? '<p class="muted">Réduction à appliquer : −' + b.discount_percent + " % (" + esc(b.discount_code) + ")</p>" : "") +
        '<button class="btn btn-small" type="button" data-act="quote">Envoyer le devis au client</button></div></details>' +
        (dl.length ? "<div>Livrés : " + dl.map(function (f) { return esc(f.file_name); }).join(", ") + "</div>" : "") +
        '<label>Déposer les fichiers finaux (statut → Livrée)<input type="file" multiple data-f="deliver"></label>' +
        '<p><button class="btn btn-small btn-outline" data-act="del" type="button" style="border-color:#e07a7a;color:#ffb3b3">Supprimer la commande</button></p></div>';
    }).join("");
    qa(".admin-card", box).forEach(function (card) {
      var id = card.getAttribute("data-id");
      var delb = q("[data-act=del]", card); if (delb) delb.addEventListener("click", async function () {
        var bk = data.filter(function (x) { return x.id === id; })[0] || {};
        if (!confirm("Supprimer définitivement la commande « " + (bk.service || "") + " » de " + (bk.contact_name || "") + ", avec ses messages et ses fichiers ?\nCette action est irréversible.")) return;
        var paths = (bk.booking_files || []).map(function (f) { return f.path; });
        var r = await sb.from("bookings").delete().eq("id", id);
        if (r.error) { alert("Suppression impossible : " + r.error.message); return; }
        if (paths.length) await sb.storage.from("files").remove(paths);
        await reload(); render();
      });
      qa("[data-path]", card).forEach(function (b) { b.addEventListener("click", function () { H.download(b.getAttribute("data-path"), b.getAttribute("data-name")); }); });
      q("[data-act=save]", card).addEventListener("click", async function () {
        var txt = q("[data-f=msg]", card).value.trim();
        var pl = q("[data-f=paylink]", card).value.trim();
        if (pl && !/^https:\/\//i.test(pl)) { alert("Le lien de paiement doit commencer par https://"); return; }
        var r = await sb.from("bookings").update({ status: q("[data-f=status]", card).value, pay_link: pl || null }).eq("id", id);
        if (!r.error && txt) r = await sb.from("booking_messages").insert({ booking_id: id, author: "admin", body: txt });
        if (r.error) alert("Erreur : " + r.error.message); else { await reload(); render(); }
      });
      qa("[data-doc]", card).forEach(function (btn) {
        btn.addEventListener("click", function () {
          var bk = data.filter(function (x) { return x.id === id; })[0], k = btn.getAttribute("data-doc");
          if (k === "contract") H.docs.contract(bk); else H.docs.invoice(bk, k === "proforma");
        });
      });
      var pd = q("[data-act=paid]", card); if (pd) pd.addEventListener("click", async function () {
        var bk0 = data.filter(function (x) { return x.id === id; })[0] || {}, t0 = bk0.payment_terms;
        var finalPay = t0 === "apres" || (t0 === "acompte" && bk0.deposit_paid);
        var msgTxt = finalPay ? "Règlement bien reçu, merci ! Commande terminée." : t0 === "acompte" ? "Acompte bien reçu, merci ! Je commence votre création." : "Paiement bien reçu, merci ! Je commence votre création.";
        var r = await sb.from("booking_messages").insert({ booking_id: id, author: "admin", body: msgTxt });
        if (!r.error) r = await sb.from("bookings").update(finalPay ? { status: "Terminée" } : { status: "En cours", deposit_paid: t0 === "acompte" }).eq("id", id);
        if (r.error) alert("Erreur : " + r.error.message); else { await reload(); render(); }
      });
      q("[data-act=quote]", card).addEventListener("click", async function () {
        var amount = q("[data-q=amount]", card).value.trim(), delay = q("[data-q=delay]", card).value.trim(), detail = q("[data-q=detail]", card).value.trim();
        if (!amount) { alert("Indiquez le montant du devis."); return; }
        var terms = q("[data-q=terms]", card).value, days = parseInt(q("[data-q=days]", card).value, 10) || 15;
        var condTxt = terms === "acompte" ? "Acompte de 50 % avant le démarrage, solde de 50 % à la livraison." : terms === "apres" ? "Règlement sur facture, par virement ou Mobile Money, sous " + days + " jours après la livraison." : "Règlement après votre accord, avant le démarrage du travail.";
        var body = "DEVIS\nMontant : " + amount + (delay ? "\nDélai : " + delay : "") + "\nConditions : " + condTxt + (detail ? "\n" + detail : "") + "\n\nSi cela vous convient, cliquez sur « J'approuve le devis » : je commence" + (terms === "apres" ? " tout de suite." : terms === "acompte" ? " dès réception de l'acompte." : " dès réception du paiement.");
        var qf = q("[data-q=file]", card).files[0];
        if (qf) {
          if (qf.size > 10 * 1048576) { alert("Le fichier du devis dépasse 10 Mo."); return; }
          var qpath = id + "/quote/" + Date.now() + "_" + qf.name.replace(/[^\w.\-]+/g, "_");
          var qu = await sb.storage.from("files").upload(qpath, qf);
          if (qu.error) { alert("Envoi du fichier du devis impossible : " + qu.error.message); return; }
          var qi = await sb.from("booking_files").insert({ booking_id: id, kind: "quote", path: qpath, file_name: qf.name });
          if (qi.error) { alert("Erreur : " + qi.error.message); return; }
          body += "\n\nLe devis détaillé est joint : téléchargez-le depuis votre espace client.";
        }
        var r = await sb.from("booking_messages").insert({ booking_id: id, author: "admin", body: body });
        if (!r.error) r = await sb.from("bookings").update({ status: "Devis envoyé", quote_amount: amount, quote_delay: delay || null, payment_terms: terms, pay_days: days }).eq("id", id);
        if (r.error) alert("Erreur : " + r.error.message); else { await reload(); render(); }
      });
      q("[data-f=deliver]", card).addEventListener("change", async function (e) {
        var files = Array.prototype.slice.call(e.target.files); if (!files.length) return;
        for (var i = 0; i < files.length; i++) {
          var path = id + "/delivery/" + Date.now() + "_" + files[i].name.replace(/[^\w.\-]+/g, "_");
          var up = await sb.storage.from("files").upload(path, files[i]);
          if (up.error) { alert("Échec : " + files[i].name); continue; }
          await sb.from("booking_files").insert({ booking_id: id, kind: "delivery", path: path, file_name: files[i].name });
        }
        await sb.from("bookings").update({ status: "Livrée" }).eq("id", id);
        await reload(); render();
      });
    });
  }
  start();
})();
