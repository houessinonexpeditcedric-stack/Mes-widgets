/* HELORYA SERVICES — script commun à toutes les pages */
(function () {
  "use strict";
  var C = window.HELORYA_CONFIG || {};
  var H = (window.HELORYA = {});
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  H.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  H.statusClass = function (s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s.*$/, function (m) { return m; }).toLowerCase().replace(/\s/g, "").replace("devisenvoye", "devis"); };
  H.configured = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY && C.SUPABASE_URL.indexOf("VOTRE") < 0 && window.supabase);
  H.sb = H.configured ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY) : null;
  H.user = null; H.profile = null;

  /* année, menu */
  var y = $("#year"); if (y) y.textContent = new Date().getFullYear();
  var tg = $(".menu-toggle"), nav = $("#menu");
  if (tg && nav) {
    tg.addEventListener("click", function () { var o = nav.classList.toggle("open"); tg.setAttribute("aria-expanded", o); });
    $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("open"); }); });
  }

  /* apparition au défilement */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: 0.08 });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else $$(".reveal").forEach(function (el) { el.classList.add("in"); });

  /* images facultatives : catalogue/NN.(webp|jpg|jpeg|png) */
  function tryImg(el) {
    var base = el.getAttribute("data-img"), exts = ["webp", "jpg", "jpeg", "png"], i = 0;
    (function next() {
      if (i >= exts.length) return;
      var im = new Image(), url = base + "." + exts[i++];
      im.onload = function () { if (im.naturalWidth / im.naturalHeight > 0.9) el.style.backgroundSize = "contain"; el.style.backgroundImage = "url(" + url + ")"; el.classList.add("has-img"); el.setAttribute("data-src", url); };
      im.onerror = next; im.src = url;
    })();
  }
  $$("[data-img]").forEach(tryImg);

  /* parrainage : ?ref=CODE gardé dans le navigateur */
  try {
    var ref = new URLSearchParams(location.search).get("ref");
    if (ref && /^[A-Za-z0-9_-]{3,20}$/.test(ref)) localStorage.setItem("helorya_ref", ref.toUpperCase());
  } catch (e) {}
  var getRef = function () { try { return localStorage.getItem("helorya_ref") || ""; } catch (e) { return ""; } };

  /* filtres + agrandissement du catalogue */
  $$(".chip").forEach(function (c) {
    c.addEventListener("click", function () {
      $$(".chip").forEach(function (x) { x.classList.toggle("active", x === c); });
      var f = c.getAttribute("data-filter");
      $$("#catalogue .item").forEach(function (it) { it.hidden = !(f === "all" || it.getAttribute("data-cat") === f); });
    });
  });
  var lb = document.createElement("div"); lb.className = "lightbox"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true");
  document.body.appendChild(lb);
  lb.addEventListener("click", function () { lb.classList.remove("open"); });
  $$(".thumb").forEach(function (t) {
    t.addEventListener("click", function () {
      var ph = $(".ph", t), src = ph && ph.getAttribute("data-src"), title = $("h3", t.parentNode).textContent;
      lb.innerHTML = (src ? '<img src="' + H.esc(src) + '" alt="' + H.esc(title) + '">' : '<div class="lb-ph">Exemple à venir</div>') + "<p>" + H.esc(title) + " — toucher pour fermer</p>";
      lb.classList.add("open");
    });
  });
  $$(".shot-btn").forEach(function (t) {
    t.addEventListener("click", function () {
      var im = $("img", t);
      lb.innerHTML = '<img src="' + H.esc(im.getAttribute("src")) + '" alt="' + H.esc(im.alt) + '"><p>' + H.esc(im.alt) + " — toucher pour fermer</p>";
      lb.classList.add("open");
    });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { lb.classList.remove("open"); closeModal(); } });

  /* ---------- fenêtres ---------- */
  var modal = document.createElement("div"); modal.className = "modal"; modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true");
  modal.innerHTML = '<div class="modal-box"><button class="modal-close" type="button" aria-label="Fermer">×</button><div id="modal-body"></div></div>';
  document.body.appendChild(modal);
  var mb = $("#modal-body", modal);
  function openModal(html) { mb.innerHTML = html; modal.classList.add("open"); document.body.style.overflow = "hidden"; var f = $("input,select,textarea,button:not(.modal-close)", mb);
    mb.querySelectorAll('input[type="password"]').forEach(function (inp) {
      var w = document.createElement("span"); w.className = "pw-wrap";
      inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
      var b = document.createElement("button"); b.type = "button"; b.className = "pw-eye"; b.textContent = "Afficher"; b.setAttribute("aria-label", "Afficher le mot de passe");
      b.addEventListener("click", function () { var show = inp.type === "password"; inp.type = show ? "text" : "password"; b.textContent = show ? "Masquer" : "Afficher"; });
      w.appendChild(b);
    });
  }
  function closeModal() { modal.classList.remove("open"); document.body.style.overflow = ""; }
  $(".modal-close", modal).addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  H.openModal = openModal; H.closeModal = closeModal;
  var pwProblems = function (p) {
    var e = [];
    if (p.length < 8) e.push("8 caractères minimum");
    if (!/[a-z]/.test(p)) e.push("une minuscule");
    if (!/[A-Z]/.test(p)) e.push("une majuscule");
    if (!/[0-9]/.test(p)) e.push("un chiffre");
    return e;
  };
  var PW_HINT = '<ul class="pw-rules" aria-live="polite"></ul>';
  function pwLive(inp, ul) {
    var rules = [["8 caractères minimum", function (p) { return p.length >= 8; }], ["une minuscule", function (p) { return /[a-z]/.test(p); }], ["une majuscule", function (p) { return /[A-Z]/.test(p); }], ["un chiffre", function (p) { return /[0-9]/.test(p); }]];
    function draw() { ul.innerHTML = rules.map(function (r) { var ok = r[1](inp.value); return '<li class="' + (ok ? "ok" : "") + '">' + (ok ? "✓ " : "○ ") + r[0] + "</li>"; }).join(""); }
    inp.addEventListener("input", draw); draw();
  }
  var msg = function (el, t, ok) { el.textContent = t; el.className = "form-msg " + (ok ? "ok" : "err"); };
  var needSb = function () { return '<h3>Service en cours de réglage</h3><p class="muted">La réservation en ligne sera bientôt disponible. En attendant, écrivez-moi par e-mail.</p><a class="btn" href="mailto:' + C.ADMIN_EMAIL + '">Écrire par e-mail</a>'; };

  /* ---------- session ---------- */
  async function loadSession() {
    if (!H.sb) return;
    var r = await H.sb.auth.getSession();
    H.user = r.data.session ? r.data.session.user : null;
    if (H.user) {
      var p = await H.sb.from("profiles").select("*").eq("id", H.user.id).maybeSingle();
      H.profile = p.data;
      var d = await H.sb.from("bookings").select("id", { count: "exact", head: true }).eq("status", "Livrée");
      if (d.count > 0) setBtn("Ma création est prête", true);
      else setBtn("Mon compte", false);
    } else { H.profile = null; setBtn("Mon compte", false); }
    document.dispatchEvent(new CustomEvent("helorya:session"));
  }
  function setBtn(t, ready) { var b = $("#account-btn"); if (!b) return; b.textContent = t; b.classList.toggle("btn-outline", !ready); }
  if (H.sb) {
    H.sb.auth.onAuthStateChange(function (ev) {
      if (ev === "PASSWORD_RECOVERY") showNewPassword();
      else setTimeout(loadSession, 0);
    });
    loadSession();
  }

  /* ---------- compte ---------- */
  function authView(tab, then) {
    var login = tab !== "signup";
    openModal('<h3>Mon compte</h3><p class="muted">' + (then ? "Pour continuer, connectez-vous ou créez un compte : vous suivrez votre projet, échangerez avec Gaëlle et téléchargerez votre création ici." : "Créez votre compte pour réserver et suivre vos commandes.") + '</p>' +
      '<div class="tabs"><button type="button" data-t="login" class="' + (login ? "active" : "") + '">Connexion</button><button type="button" data-t="signup" class="' + (login ? "" : "active") + '">Créer un compte</button></div>' +
      '<form id="auth-form" novalidate>' +
      (login ? "" : '<label>Nom et prénom<input name="full_name" required autocomplete="name"></label>') +
      '<label>E-mail<input name="email" type="email" required autocomplete="email"></label>' +
      '<label>Mot de passe' + (login ? "" : "") + '<input name="password" type="password" ' + (login ? "" : 'minlength="8" ') + 'required autocomplete="' + (login ? "current-password" : "new-password") + '"></label>' +
      (login ? "" : PW_HINT + '<label>Confirmez le mot de passe<input name="password2" type="password" required autocomplete="new-password"></label>') +
      '<button class="btn" type="submit">' + (login ? "Me connecter" : "Créer mon compte") + '</button>' +
      (login ? '<button class="dl" type="button" id="forgot">Mot de passe oublié ?</button>' : "") +
      '<p class="form-msg" role="status"></p></form>');
    $$(".tabs button", mb).forEach(function (b) { b.addEventListener("click", function () { authView(b.getAttribute("data-t"), then); }); });
    var f = $("#auth-form", mb), m = $(".form-msg", mb);
    if (!login) pwLive(f.password, $(".pw-rules", mb));
    if (login) $("#forgot", mb).addEventListener("click", async function () {
      var em = f.email.value.trim(); if (!em) return msg(m, "Entrez d'abord votre e-mail.");
      var r = await H.sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + "/index.html" });
      msg(m, r.error ? "Impossible d'envoyer l'e-mail. Réessayez." : "E-mail envoyé : ouvrez-le pour choisir un nouveau mot de passe.", !r.error);
    });
    f.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var d = Object.fromEntries(new FormData(f));
      if (!login) {
        var pe = pwProblems(d.password);
        if (pe.length) return msg(m, "Mot de passe trop faible : il faut " + pe.join(", ") + ".");
        if (d.password !== d.password2) return msg(m, "Les deux mots de passe ne sont pas identiques.");
      }
      msg(m, "Un instant…", true);
      if (login) {
        var r = await H.sb.auth.signInWithPassword({ email: d.email.trim(), password: d.password });
        if (r.error) return msg(m, r.error.message.indexOf("not confirmed") >= 0 ? "Confirmez d'abord votre e-mail (lien reçu par e-mail)." : "E-mail ou mot de passe incorrect.");
        await loadSession(); if (then) then(); else accountView();
      } else {
        var s = await H.sb.auth.signUp({ email: d.email.trim(), password: d.password, options: { data: { full_name: d.full_name.replace(/\s+/g, " ").trim() }, emailRedirectTo: location.origin + "/index.html" } });
        if (s.error) return msg(m, "Création impossible : " + s.error.message);
        mb.innerHTML = '<h3>Compte créé.</h3><p>Ouvrez l\'e-mail de confirmation, cliquez sur le lien, puis connectez-vous.</p><button class="btn" type="button" id="to-login">Me connecter</button>';
        $("#to-login", mb).addEventListener("click", function () { authView("login", then); });
      }
    });
  }
  function showNewPassword() {
    openModal('<h3>Nouveau mot de passe</h3><form id="np"><label>Nouveau mot de passe<input name="p" type="password" required autocomplete="new-password"></label>' + PW_HINT + '<label>Confirmez le mot de passe<input name="p2" type="password" required autocomplete="new-password"></label><button class="btn" type="submit">Enregistrer</button><p class="form-msg"></p></form>');
    pwLive($("#np", mb).p, $(".pw-rules", mb));
    $("#np", mb).addEventListener("submit", async function (e) {
      e.preventDefault(); var m = $(".form-msg", mb);
      var pe = pwProblems(e.target.p.value);
      if (pe.length) return msg(m, "Mot de passe trop faible : il faut " + pe.join(", ") + ".");
      if (e.target.p.value !== e.target.p2.value) return msg(m, "Les deux mots de passe ne sont pas identiques.");
      var r = await H.sb.auth.updateUser({ password: e.target.p.value });
      if (r.error) msg(m, r.error.message); else { msg(m, "Mot de passe changé.", true); setTimeout(accountView, 800); }
    });
  }
  async function accountView() {
    var first = (H.profile && H.profile.full_name || "").replace(/\s+/g, " ").trim();
    openModal('<h3>Bonjour ' + H.esc(first) + '</h3><h4>Mes réservations</h4><p class="muted">Quand votre création est prête, elle apparaît ici, prête à télécharger.</p><div id="res">Chargement…</div><div id="refzone"></div><p><button class="dl" id="logout" type="button">Me déconnecter</button></p>');
    $("#logout", mb).addEventListener("click", async function () { await H.sb.auth.signOut(); await loadSession(); closeModal(); });
    var code = H.profile && H.profile.referral_code;
    if (code) {
      var link = C.SITE_URL + "/?ref=" + code;
      $("#refzone", mb).innerHTML = '<div class="refbox"><p>Votre code : <strong>' + H.esc(code) + '</strong></p><p class="muted">Partagez-le : votre filleul et vous bénéficiez d\'une réduction sur votre prochaine commande.</p><button class="btn btn-small" type="button" id="share">Copier mon lien de parrainage</button> <small id="shared" class="ok"></small></div>';
      $("#share", mb).addEventListener("click", async function () {
        try { if (navigator.share) await navigator.share({ title: "HELORYA SERVICES", url: link }); else { await navigator.clipboard.writeText(link); $("#shared", mb).textContent = "Lien copié !"; } } catch (e) { $("#shared", mb).textContent = link; }
      });
    }
    var r = await H.sb.from("bookings").select("*, booking_files(*), booking_messages(*)").order("created_at", { ascending: false });
    var box = $("#res", mb); if (!box) return;
    if (r.error) { box.textContent = "Impossible de charger vos réservations."; return; }
    if (!r.data.length) { box.innerHTML = '<p class="muted">Aucune réservation pour le moment.</p>'; return; }
    box.innerHTML = r.data.map(function (b) {
      var files = (b.booking_files || []).filter(function (f) { return f.kind === "delivery"; });
      var th = (b.booking_messages || []).sort(function (x, y) { return new Date(x.created_at) - new Date(y.created_at); });
      return '<div class="res" data-id="' + b.id + '"><h4>' + H.esc(b.service) + '</h4><span class="status ' + H.statusClass(b.status) + '">' + H.esc(b.status) + '</span> <small class="muted">' + new Date(b.created_at).toLocaleDateString("fr-FR") + '</small>' +
        (b.discount_percent ? ' <span class="status" style="background:var(--gold)">−' + b.discount_percent + ' % (' + H.esc(b.discount_code) + ')</span>' : "") +
        (b.admin_message ? '<p class="adm">Message de Gaëlle : ' + H.esc(b.admin_message) + '</p>' : "") +
        th.map(function (m) { return '<p class="' + (m.author === "admin" ? "adm" : "mine") + '"><strong>' + (m.author === "admin" ? "Gaëlle" : "Moi") + ' :</strong> ' + H.esc(m.body) + '</p>'; }).join("") +
        files.map(function (f) { return '<div><button type="button" class="dl" data-path="' + H.esc(f.path) + '" data-name="' + H.esc(f.file_name) + '">⬇ ' + H.esc(f.file_name) + '</button></div>'; }).join("") +
        (b.status === "Devis envoyé" ? '<button type="button" class="btn btn-small" data-ok>Lu et approuvé</button> ' : "") +
        (b.status !== "Annulée" ? '<form class="reply"><label>Écrire à Gaëlle<textarea rows="2" required></textarea></label><button class="btn btn-small btn-outline" type="submit">Envoyer</button></form>' : "") + '</div>';
    }).join("");
    $$("[data-path]", box).forEach(function (b) { b.addEventListener("click", function () { H.download(b.getAttribute("data-path"), b.getAttribute("data-name")); }); });
    async function post(card, body) {
      var r = await H.sb.from("booking_messages").insert({ booking_id: card.getAttribute("data-id"), author: "client", body: body });
      if (r.error) alert("Envoi impossible. Réessayez."); else accountView();
    }
    $$(".res", box).forEach(function (card) {
      var ok = $("[data-ok]", card); if (ok) ok.addEventListener("click", function () { post(card, "Lu et approuvé"); });
      var f = $(".reply", card); if (f) f.addEventListener("submit", function (e) { e.preventDefault(); post(card, $("textarea", f).value.trim()); });
    });
  }
  H.download = async function (path, name) {
    var r = await H.sb.storage.from("files").createSignedUrl(path, 3600, { download: name });
    if (r.error) return alert("Téléchargement impossible. Réessayez.");
    window.open(r.data.signedUrl, "_blank", "noopener");
  };
  var ab = $("#account-btn");
  if (ab) ab.addEventListener("click", function () { if (!H.sb) return openModal(needSb()); if (H.user) accountView(); else authView("login"); });

  /* ---------- réservation ---------- */
  function bookView(service, price) {
    if (!H.sb) return openModal(needSb());
    var p = H.profile || {}, u = H.user || {};
    var today = new Date().toISOString().slice(0, 10);
    openModal('<h3>Réserver</h3><p class="muted">Décrivez votre projet. Gaëlle vous répond avec un devis gratuit sous 24 h.</p>' +
      '<form id="bk"><label>Service<input name="service" required value="' + H.esc(service || "") + '" placeholder="Ex. Affiche d\'événement, ou projet sur mesure"></label>' +
      (price ? '<p class="muted" style="margin:-6px 0 0">Prix de départ : ' + H.esc(price) + '</p>' : "") +
      '<label>Nom et prénom<input name="name" required autocomplete="name" value="' + H.esc(p.full_name || "") + '"></label>' +
      '<label>E-mail<input name="email" type="email" required autocomplete="email" value="' + H.esc(u.email || "") + '"></label>' +
      '<label>Votre projet<textarea name="description" rows="4" required placeholder="Texte à mettre, couleurs, public visé…"></textarea></label>' +
      '<label>Pour quand ?<input name="wanted" type="date" min="' + today + '"></label>' +
      '<p class="muted" style="margin:0">Vous recevrez votre création dans votre espace client, et vous échangerez avec Gaëlle sous votre réservation.</p>' +
      '<label>Ajouter des fichiers (logo, photos) — ' + C.MAX_FILES + ' max, ' + C.MAX_FILE_MB + ' Mo chacun<input name="files" type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"></label>' +
      '<label>Code de réduction ou de parrainage (facultatif)<span style="display:flex;gap:8px"><input name="ref" value="' + H.esc(getRef()) + '" maxlength="30" autocapitalize="characters" style="flex:1"><button class="btn btn-small btn-outline" type="button" id="apply" style="flex:none">Appliquer</button></span></label><p class="form-msg" id="code-msg" style="margin:-6px 0 0"></p>' +
      '<button class="btn" type="submit">Envoyer ma réservation</button><p class="form-msg" id="bk-msg" role="status"></p></form>');
    var f = $("#bk", mb), m = $("#bk-msg", mb), btn = $("button[type=submit]", f);
    var cm = $("#code-msg", f);
    async function checkCode() {
      var v = f.ref.value.trim();
      if (!v) { cm.textContent = ""; return; }
      var r = await H.sb.rpc("check_code", { c: v, svc: f.service.value.trim() });
      if (r.error || !r.data) { msg(cm, "Ce code n'est pas valable pour ce service.", false); return; }
      var n = parseFloat(String(price || "").replace(",", "."));
      var after = isNaN(n) ? "" : " Prix de départ après réduction : " + (Math.round(n * (100 - r.data.percent)) / 100) + " $.";
      msg(cm, "Code valable : −" + r.data.percent + " %." + after + " Le devis en tiendra compte.", true);
    }
    $("#apply", f).addEventListener("click", checkCode);
    if (f.ref.value) checkCode();
    f.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var files = Array.prototype.slice.call(f.files.files);
      if (files.length > C.MAX_FILES) return msg(m, "Maximum " + C.MAX_FILES + " fichiers.");
      if (files.some(function (x) { return x.size > C.MAX_FILE_MB * 1048576; })) return msg(m, "Chaque fichier doit faire " + C.MAX_FILE_MB + " Mo au maximum.");
      btn.disabled = true; msg(m, "Envoi en cours…", true);
      var id = crypto.randomUUID(), uid = H.user ? H.user.id : null;
      var ins = await H.sb.from("bookings").insert({ id: id, user_id: uid, contact_name: f.name.value.trim(), contact_email: f.email.value.trim(), service: f.service.value.trim(), price: price || null, description: f.description.value.trim(), wanted_date: f.wanted.value || null, delivery_mode: "site", referral_code: f.ref.value.trim().toUpperCase() || null });
      if (ins.error) { btn.disabled = false; return msg(m, "Envoi impossible. Réessayez dans un instant."); }
      var failed = 0;
      for (var i = 0; i < files.length; i++) {
        var safe = files[i].name.replace(/[^\w.\-]+/g, "_"), path = id + "/upload/" + Date.now() + "_" + safe;
        var up = await H.sb.storage.from("files").upload(path, files[i]);
        if (up.error) { failed++; continue; }
        await H.sb.from("booking_files").insert({ booking_id: id, kind: "upload", path: path, file_name: files[i].name });
      }
      mb.innerHTML = '<h3>Réservation envoyée !</h3><p>Gaëlle vous répond sous 24 h avec votre devis. Suivez votre projet et écrivez-lui dans « Mon compte ».</p>' + (failed ? '<p class="err">' + failed + " fichier(s) n'ont pas pu être envoyés : écrivez-moi pour les ajouter à votre réservation.</p>" : "") +
        '<button class="btn" type="button" id="mk">Voir mes réservations</button>';
      var mk = $("#mk", mb); if (mk) mk.addEventListener("click", function () { accountView(); });
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-book]"); if (!b) return;
    e.preventDefault();
    var svc = b.getAttribute("data-service"), pr = b.getAttribute("data-price");
    if (!H.sb) return openModal(needSb());
    if (!H.user) return authView("signup", function () { bookView(svc, pr); });
    bookView(svc, pr);
  });

  /* ---------- avis des clients ---------- */
  var stars = function (n) { return "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n); };
  async function loadReviews() {
    var box = $("#reviews"); if (!box || !H.sb) return;
    var r = await H.sb.from("reviews").select("author, rating, body, created_at").eq("approved", true).order("created_at", { ascending: false }).limit(9);
    if (r.error || !r.data.length) return;
    box.innerHTML = '<div class="grid">' + r.data.map(function (v) {
      return '<blockquote class="review"><div class="stars" aria-label="' + v.rating + ' sur 5">' + stars(v.rating) + '</div><p>« ' + H.esc(v.body) + ' »</p><cite>' + H.esc(v.author) + '</cite></blockquote>';
    }).join("") + "</div>";
  }
  loadReviews();
  function reviewView() {
    var p = H.profile || {};
    openModal('<h3>Laisser un avis</h3><p class="muted">Votre avis sera publié après validation par Gaëlle.</p>' +
      '<form id="rv"><label>Nom affiché<input name="author" required minlength="2" maxlength="60" value="' + H.esc(p.full_name || "") + '"></label>' +
      '<label>Note<select name="rating"><option value="5">★★★★★ — Excellent</option><option value="4">★★★★☆ — Très bien</option><option value="3">★★★☆☆ — Bien</option><option value="2">★★☆☆☆ — Moyen</option><option value="1">★☆☆☆☆ — Décevant</option></select></label>' +
      '<label>Votre commentaire<textarea name="body" rows="4" required minlength="5" maxlength="800" placeholder="Votre expérience avec HELORYA SERVICES…"></textarea></label>' +
      '<button class="btn" type="submit">Envoyer mon avis</button><p class="form-msg" role="status"></p></form>');
    var f = $("#rv", mb), m = $(".form-msg", f);
    f.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var r = await H.sb.from("reviews").insert({ user_id: H.user.id, author: f.author.value.trim(), rating: +f.rating.value, body: f.body.value.trim() });
      if (r.error) return msg(m, r.error.code === "23505" ? "Vous avez déjà laissé un avis. Merci !" : "Envoi impossible. Réessayez.", false);
      mb.innerHTML = "<h3>Merci !</h3><p>Votre avis sera publié après validation par Gaëlle.</p>";
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-review]"); if (!b) return;
    if (!H.sb) return openModal(needSb());
    if (!H.user) return authView("signup", reviewView);
    reviewView();
  });

  /* ---------- formulaire de contact ---------- */
  var cf = $("#contact-form");
  if (cf) cf.addEventListener("submit", async function (e) {
    e.preventDefault(); var m = $(".form-msg", cf);
    if (!H.sb) return msg(m, "Formulaire bientôt disponible : écrivez-moi par e-mail.");
    var r = await H.sb.from("messages").insert({ name: cf.name.value.trim(), email: cf.email.value.trim(), body: cf.body.value.trim() });
    if (r.error) msg(m, "Envoi impossible. Réessayez dans un instant."); else { msg(m, "Message envoyé. Je vous réponds vite !", true); cf.reset(); }
  });
})();
