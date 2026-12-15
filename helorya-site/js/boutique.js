/* HELORYA SERVICES — boutique : articles lus dans js/boutique-data.json */
(function () {
  "use strict";
  var H = window.HELORYA; if (!H) return;
  var grid = document.getElementById("bgrid"); if (!grid) return;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var items = [], f = "all";
  function card(p) {
    return '<article class="pitem"><img src="boutique/' + H.esc(p.photo) + '" alt="' + H.esc(p.nom) + '" loading="lazy"><div class="pbody"><small>' + H.esc(p.categorie) + "</small><h3>" + H.esc(p.nom) + "</h3>" +
      (p.details ? "<p>" + H.esc(p.details) + "</p>" : "") + '<div class="pfoot"><span>' + H.esc(p.prix || "Prix sur demande") + '</span><button class="btn btn-small" type="button" data-prod="' + H.esc(p.nom) + '" data-price="' + H.esc(p.prix || "") + '">Commander</button></div></div></article>';
  }
  function draw() {
    var l = items.filter(function (p) { return f === "all" || p.categorie === f; });
    if (!items.length) { grid.innerHTML = '<div class="bempty"><h3>La boutique arrive bientôt</h3><p>Chaussures, sacs et autres articles seront présentés ici avec leurs photos et leurs prix. Livraison en Europe et en Afrique. En attendant, faites-moi une demande : je vous réponds depuis votre espace client.</p></div>'; return; }
    grid.innerHTML = l.length ? l.map(card).join("") : '<p class="muted">Aucun article dans cette catégorie pour le moment.</p>';
    $$("[data-prod]", grid).forEach(function (b) { b.onclick = function () { H.bookView("Boutique : " + b.getAttribute("data-prod"), b.getAttribute("data-price")); }; });
  }
  $$("[data-bf]").forEach(function (b) { b.onclick = function () { f = b.getAttribute("data-bf"); $$("[data-bf]").forEach(function (x) { x.classList.toggle("active", x === b); }); draw(); }; });
  fetch("js/boutique-data.json").then(function (r) { return r.json(); }).then(function (j) { items = j.produits || []; draw(); }).catch(function () { draw(); });
})();
