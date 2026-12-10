#!/usr/bin/env python3
"""Construit le site d'une école à partir du code commun (index.html) et de son dossier ecoles/<slug>/.

Usage :
  python3 tools/build.py <slug> [--out DOSSIER] [--brouillon] [--sync-source]

  ecoles/<slug>/ecole.json   identité, couleurs, formations, adresse Supabase publique, clé push publique
  ecoles/<slug>/logo.png     logo de l'école (carré de préférence)
  ecoles/<slug>/icon-*.png   facultatif : icônes 180/192/512 px (générées depuis le logo sinon)

Résultat (par défaut dist/<slug>/) : index.html (site connecté à Supabase), demo.html (démonstration),
manifest.webmanifest, sw.js, logo.png, icônes, .nojekyll. Rien de secret n'est écrit : seules les valeurs
publiques (adresse Supabase, clé « publishable », clé push publique) figurent dans le résultat.

--sync-source  réécrit le bloc ECOLE de index.html (à n'utiliser que pour l'école de référence, « excellentia »).
--brouillon    autorise les valeurs « À_REMPLIR » (aperçu d'une école pas encore configurée).
"""
import json, re, sys, os, base64, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEF = {"p": "#176e6a", "p2": "#0f5753", "pl": "#e2f3f2", "teal": "#39aaa6", "or": "#fe9d2a", "gold": "#f2b400"}
REQUIS = ["app", "court", "nom", "slogan", "description", "signataire", "annees", "formations", "adresse", "mentions", "tel", "email"]


def fail(msg):
    print("ERREUR : " + msg)
    sys.exit(1)


def charger(slug):
    d = os.path.join(ROOT, "ecoles", slug)
    f = os.path.join(d, "ecole.json")
    if not os.path.isfile(f):
        fail("dossier introuvable : ecoles/%s/ecole.json (créez-le avec ./nouvelle-ecole.sh %s)" % (slug, slug))
    cfg = json.load(open(f, encoding="utf-8"))
    for k in REQUIS:
        if k not in cfg or cfg[k] in ("", [], None):
            fail("champ manquant dans ecole.json : " + k)
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", cfg.get("slug", slug)):
        fail("« slug » : lettres minuscules, chiffres et tirets seulement")
    cfg["slug"] = cfg.get("slug", slug)
    cfg["couleurs"] = {**DEF, **cfg.get("couleurs", {})}
    for k, v in cfg["couleurs"].items():
        if not re.fullmatch(r"#[0-9a-fA-F]{6}", v):
            fail("couleur invalide (%s) : attendu #rrggbb" % k)
    return d, cfg


def a_remplir(o):
    if isinstance(o, str):
        return "À_REMPLIR" in o
    if isinstance(o, list):
        return any(a_remplir(x) for x in o)
    if isinstance(o, dict):
        return any(a_remplir(x) for x in o.values())
    return False


def bloc(cfg, logo_b64):
    o = {k: cfg[k] for k in ["slug", "app", "court", "nom", "slogan", "description", "signataire", "annees", "formations", "adresse", "mentions", "tel", "email"]}
    o["siteUrl"] = cfg.get("siteUrl", "")
    o["cfa"] = cfg.get("cfa", "")
    o["vapidPublic"] = cfg.get("vapidPublic", "")
    o["logo"] = "data:image/png;base64," + logo_b64
    j = json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    return "/*ECOLE:DEBUT*/const ECOLE=" + j + ";/*ECOLE:FIN*/"


def rgb(h):
    h = h.lstrip("#")
    return "%d,%d,%d" % (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def habiller(html, cfg, logo_b64):
    new, n = re.subn(r"/\*ECOLE:DEBUT\*/.*?/\*ECOLE:FIN\*/", lambda m: bloc(cfg, logo_b64), html, count=1, flags=re.S)
    if n != 1:
        fail("bloc ECOLE introuvable dans index.html")
    html = new
    app = cfg["app"]
    html = re.sub(r"<title>.*?</title>", lambda m: "<title>%s — Espace en ligne</title>" % app, html, count=1)
    c = cfg["couleurs"]
    for k in DEF:
        if c[k].lower() != DEF[k].lower():
            html = re.sub(re.escape(DEF[k]), c[k], html, flags=re.I)
    if c["p"].lower() != DEF["p"].lower():
        html = re.sub(r"rgba\(23, *110, *106,", "rgba(" + rgb(c["p"]) + ",", html)
    return html


def icones(d, cfg, out, logo_path):
    from PIL import Image
    for size in (180, 192, 512):
        nom = "icon-%d.png" % size
        src = os.path.join(d, nom)
        if os.path.isfile(src):
            shutil.copy(src, os.path.join(out, nom))
            continue
        bg = Image.new("RGBA", (size, size), cfg["couleurs"]["p"])
        lg = Image.open(logo_path).convert("RGBA")
        t = int(size * 0.74)
        lg.thumbnail((t, t))
        bg.paste(lg, ((size - lg.width) // 2, (size - lg.height) // 2), lg)
        bg.convert("RGB").save(os.path.join(out, nom))


def main():
    args = sys.argv[1:]
    if not args or args[0].startswith("-"):
        print(__doc__)
        sys.exit(1)
    slug = args[0]
    out = os.path.join(ROOT, "dist", slug)
    if "--out" in args:
        out = os.path.abspath(args[args.index("--out") + 1])
    d, cfg = charger(slug)
    if a_remplir(cfg) and "--brouillon" not in args:
        fail("ecole.json contient encore des valeurs « À_REMPLIR ». Complétez-les (ou utilisez --brouillon pour un aperçu).")
    logo_path = os.path.join(d, "logo.png")
    if not os.path.isfile(logo_path):
        fail("logo manquant : ecoles/%s/logo.png" % slug)
    logo_b64 = base64.b64encode(open(logo_path, "rb").read()).decode()
    src = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    html = habiller(src, cfg, logo_b64)
    if "--sync-source" in args:
        if slug != "excellentia":
            fail("--sync-source est réservé à l'école de référence (excellentia)")
        open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8").write(html)
        print("index.html resynchronisé")
    os.makedirs(out, exist_ok=True)
    sb = cfg.get("supabase", {})
    url, key = sb.get("url", ""), sb.get("key", "")
    if "service_role" in key or key.startswith("sb_secret") or not (key == "" or key.startswith("sb_publishable") or key.startswith("eyJ")):
        fail("la clé Supabase doit être la clé PUBLIQUE (« publishable » ou « anon »), jamais une clé secrète / service_role")
    if key.startswith("eyJ"):
        import base64 as b
        try:
            pl = json.loads(b.urlsafe_b64decode(key.split(".")[1] + "=="))
            if pl.get("role") == "service_role":
                fail("clé service_role refusée : utilisez la clé publique (anon / publishable)")
        except Exception:
            pass
    if not (url and key):
        print("AVERTISSEMENT : supabase.url / supabase.key absents : le site sera construit sans base de données (mode local).")
    site = html.replace("const SB_URL='',SB_KEY='';", "const SB_URL='%s',SB_KEY='%s';" % (url.replace("'", ""), key.replace("'", "")), 1)
    demo = html.replace("const DEMO=false;", "const DEMO=true;", 1)
    demo = re.sub(r"<title>.*?</title>", lambda m: "<title>%s — Démonstration</title>" % cfg["app"], demo, count=1)
    open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(site)
    open(os.path.join(out, "demo.html"), "w", encoding="utf-8").write(demo)
    shutil.copy(logo_path, os.path.join(out, "logo.png"))
    ocr_src = os.path.join(ROOT, "ocr")
    if os.path.isdir(ocr_src):
        shutil.rmtree(os.path.join(out, "ocr"), ignore_errors=True)
        shutil.copytree(ocr_src, os.path.join(out, "ocr"))
    swp = os.path.join(ROOT, "sw.js")
    sw = open(swp, encoding="utf-8").read().replace("Excellentia Campus", cfg["app"])
    open(os.path.join(out, "sw.js"), "w", encoding="utf-8").write(sw)
    man = {"name": cfg["app"], "short_name": cfg["court"], "start_url": "./", "scope": "./", "display": "standalone",
           "background_color": "#ffffff", "theme_color": cfg["couleurs"]["p"], "lang": "fr",
           "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"}]}
    with open(os.path.join(out, "manifest.webmanifest"), "w", encoding="utf-8") as mf:
        json.dump(man, mf, ensure_ascii=False, separators=(",", ":"))
        mf.write("\n")
    icones(d, cfg, out, logo_path)
    open(os.path.join(out, ".nojekyll"), "w").close()
    print("Site généré pour « %s » : %s" % (cfg["nom"], os.path.relpath(out, ROOT) if out.startswith(ROOT) else out))


if __name__ == "__main__":
    main()
