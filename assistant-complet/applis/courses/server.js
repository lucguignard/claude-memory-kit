// Menus de la semaine : appli à partager avec ses proches (port 8790 en local, publiée par Tailscale Funnel).
// Codes d'accès dans .codes.json ({code: id}), hors dépôt. Données privées dans data/users/<id>/.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto"), { spawn } = require("child_process");
const C = require("./commun"), P = require("./public/progres.js"), R = require("./rappels.js");
const PORT = +process.env.COURSES_PORT || 8790, DIR = __dirname;

const STATIC = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/sw.js": ["sw.js", "text/javascript; charset=utf-8"],
  "/progres.js": ["progres.js", "text/javascript; charset=utf-8"],
  "/icon-192.png": ["icon-192.png", "image/png"],
  "/icon-512.png": ["icon-512.png", "image/png"],
  "/apple-touch-icon.png": ["apple-touch-icon.png", "image/png"],
  "/titre.woff2": ["titre.woff2", "font/woff2", 1],
  "/texte.woff2": ["texte.woff2", "font/woff2", 1],
};
for (const k of Object.keys(C.DESSINS)) STATIC["/d/" + k + ".webp"] = ["d/" + k + ".webp", "image/webp", 1];
// L'icône posée sur l'écran d'accueil d'un iPhone n'a pas la mémoire de Safari : l'adresse de départ porte donc
// le code (après #, jamais envoyé sur le réseau) quand le manifeste est demandé par une page déjà ouverte avec ce code.
const manifeste = code => JSON.stringify({
  name: "Mes dîners", short_name: "Mes dîners", lang: "fr", display: "standalone", orientation: "portrait", id: "/", scope: "/",
  start_url: code ? "/#c=" + code : "/", background_color: "#f08a1d", theme_color: "#f08a1d",
  icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
});
const build = () => Object.values(STATIC).map(([f]) => { try { return fs.statSync(path.join(DIR, "public", f)).mtimeMs; } catch (e) { return 0; } }).join("-");

// Codes : relus quand le fichier change (ajout d'un proche sans redémarrer).
let codes = {}, codesT = 0;
function lireCodes() {
  try { const t = fs.statSync(path.join(DIR, ".codes.json")).mtimeMs; if (t !== codesT) { codes = JSON.parse(fs.readFileSync(path.join(DIR, ".codes.json"), "utf8")); codesT = t; } } catch (e) {}
  return codes;
}
function qui(code) {
  if (typeof code !== "string" || code.length < 8 || code.length > 64) return null;
  const a = Buffer.from(code);
  for (const [k, id] of Object.entries(lireCodes())) {
    const b = Buffer.from(k);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return id;
  }
  return null;
}
// Anti-devinette : 20 échecs par adresse et par quart d'heure.
const echecs = new Map();
const bloque = ip => { const e = echecs.get(ip); return e && e.n >= 20 && Date.now() - e.t < 15 * 60e3; };
const echec = ip => { const e = echecs.get(ip); if (!e || Date.now() - e.t > 15 * 60e3) echecs.set(ip, { n: 1, t: Date.now() }); else e.n++; };

function envoyer(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
}
function corps(req, max) {
  return new Promise((ok, ko) => {
    let n = 0; const b = [];
    req.on("data", d => { n += d.length; if (n > max) { ko(new Error("trop")); req.destroy(); } else b.push(d); });
    req.on("end", () => { try { ok(JSON.parse(Buffer.concat(b).toString("utf8") || "{}")); } catch (e) { ko(e); } });
    req.on("error", ko);
  });
}

// Validation des documents écrits par la page.
const S = C.S, tab = v => Array.isArray(v) ? v : [], borne = (v, a, b) => Math.min(b, Math.max(a, Math.round(+v) || 0));
const VALIDE = {
  profil: p => ({
    plats: C.nbPlats(p), portions: Math.min(12, Math.max(1, Math.round(+p.portions) || 2)),
    budget: p.budget === "" || p.budget == null ? "" : String(Math.max(0, +p.budget || 0)),
    equip: tab(p.equip).slice(0, 20).map(x => S(x, 30)), equipAutre: S(p.equipAutre, 200),
    eviter: tab(p.eviter).slice(0, 30).map(x => S(x, 40)), eviterAutre: S(p.eviterAutre, 300),
    gouts: S(p.gouts, 500), enseigne: S(p.enseigne, 40), ville: S(p.ville, 60), adresse: S(p.adresse, 100),
  }),
  stock: s => ({ items: tab(s.items).slice(0, 500).map(x => ({ ean: S(x && x.ean, 20), nom: S(x && x.nom, 100), marque: S(x && x.marque, 60), lieu: S(x && x.lieu, 20), qte: Math.min(99, Math.max(0, Math.round(+(x && x.qte)) || 1)) })) }),
  // Suivi de la semaine : plats faits, avis, articles cochés (clés = titres et produits simplifiés).
  suivi: c => ({ semaine: S(c.semaine, 40), faits: tab(c.faits).slice(0, 10).map(x => S(x, 90)), coches: tab(c.coches).slice(0, 300).map(x => S(x, 90)),
    notes: Object.fromEntries(Object.entries(c.notes && typeof c.notes === "object" ? c.notes : {}).slice(0, 10).filter(([, v]) => ["encore", "bien", "bof"].includes(v)).map(([k, v]) => [S(k, 90), v])) }),
  // Sport : jours et heure choisis, séances faites (f = part faite, r = ressenti, m = minutes).
  sport: s => ({ debut: P.estJour(s.debut) ? s.debut : P.jour(), jours: [...new Set(tab(s.jours).map(Number))].filter(j => Number.isInteger(j) && j >= 1 && j <= 7).sort(),
    heure: /^([01]\d|2[0-3]):[0-5]\d$/.test(s.heure) ? s.heure : "18:30", rappels: s.rappels === true, menus: s.menus !== false,
    seances: tab(s.seances).filter(x => x && P.estJour(x.d)).slice(-400).map(x => ({ d: x.d, p: borne(x.p, 1, P.MAX), o: borne(x.o, 1, 7), f: Math.min(1, Math.max(0, Math.round(+x.f * 100) / 100 || 0)), r: ["facile", "bien", "dur"].includes(x.r) ? x.r : "", m: borne(x.m, 0, 60) })) }),
};

function moi(id) {
  const lire = k => C.lire(C.fichier(id, k));
  const profil = lire("profil"), compose = C.etatCompose(id), menu = lire("menu");
  return { id, proprio: id === C.PROPRIO, b: build(), profil, menu: menu && menu.v === 2 ? menu : null, semaine: lire("semaine"), suivi: lire("suivi"), stock: lire("stock"),
    sport: lire("sport"), historique: tab(lire("historique")).filter(h => h && h.v === 2), push: { cle: R.publique(), n: R.lirePush(id).abos.length },
    compose: { ...compose, quota: id === C.PROPRIO ? null : C.QUOTA, reste: id === C.PROPRIO ? null : Math.max(0, C.QUOTA - compose.faites) },
    promos: profil ? C.resumePromos(profil) : null, panier: id === C.PROPRIO && C.CONF.panier === true ? C.etatPanier(id) : null };
}

// Les plats gardés deviennent la semaine en cours ; la précédente passe dans l'historique.
// Même proposition choisie à nouveau : on garde les cases, les plats faits et les avis qui valent encore.
function garder(id, menuId, gardes) {
  const menu = C.lire(C.fichier(id, "menu"));
  if (!menu || menu.v !== 2 || menu.id !== menuId) return null;
  const idx = [...new Set(tab(gardes).map(Number))].filter(i => Number.isInteger(i) && menu.plats[i]).slice(0, 6);
  if (!idx.length) return null;
  const avant = C.lire(C.fichier(id, "semaine")), sv = C.lire(C.fichier(id, "suivi")) || {}, suivi = avant && sv.semaine === avant.id ? sv : {};
  const plats = idx.map(i => menu.plats[i]), cles = plats.map(x => C.slug(x.titre));
  const sem = { v: 2, id: "s-" + Date.now(), menu: menu.id, cree: new Date().toISOString(), portions: menu.portions, magasin: menu.magasin, jusqu: menu.jusqu || "", plats };
  let neuf = { semaine: sem.id, faits: [], notes: {}, coches: [] };
  if (avant && avant.menu === menu.id) {
    neuf = { ...neuf, faits: tab(suivi.faits).filter(k => cles.includes(k)), notes: Object.fromEntries(Object.entries(suivi.notes || {}).filter(([k]) => cles.includes(k))), coches: tab(suivi.coches) };
  } else if (avant) {
    const fh = C.fichier(id, "historique"), h = tab(C.lire(fh)).filter(x => x && x.id !== avant.id);
    h.unshift({ v: 2, id: avant.id, cree: avant.cree, fin: new Date().toISOString(), magasin: avant.magasin, portions: avant.portions, leg: P.moyenne(avant.plats, avant.portions),
      plats: avant.plats.map(x => { const k = C.slug(x.titre); return { titre: x.titre, fait: tab(suivi.faits).includes(k), note: (suivi.notes || {})[k] || "" }; }) });
    C.ecrire(fh, h.slice(0, 52));
  }
  C.ecrire(C.fichier(id, "semaine"), sem);
  C.ecrire(C.fichier(id, "suivi"), neuf);
  return { semaine: sem, suivi: neuf };
}

const essais = new Map();
const cookie = req => { const m = /(?:^|;\s*)__Secure-courses=([^;]+)/.exec(req.headers.cookie || ""); return m ? m[1] : ""; };

const serveur = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x"), p = url.pathname.replace(/^\/+/, "/");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress;
  if (p === "/manifest.webmanifest" && req.method === "GET") {
    const c = url.searchParams.get("c");
    let bon = "";
    if (c && !bloque(ip)) { if (qui(c)) bon = c; else echec(ip); }
    res.writeHead(200, { "Content-Type": "application/manifest+json", "Cache-Control": "no-store" });
    return res.end(manifeste(bon));
  }
  if (!p.startsWith("/api/")) {
    const s = STATIC[p];
    if (!s || req.method !== "GET") { res.writeHead(404); return res.end(); }
    return fs.readFile(path.join(DIR, "public", s[0]), (e, d) => {
      if (e) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "Content-Type": s[1], "Cache-Control": s[2] ? "public, max-age=2592000" : "no-cache" }); res.end(d);
    });
  }
  if (bloque(ip)) return envoyer(res, 429, { erreur: "Trop d'essais : réessaie dans un quart d'heure." });
  // Code donné par la page, ou gardé par le navigateur dans un cookie que la page ne voit pas (accepté avec l'en-tête
  // x-app seulement : un autre site ne peut pas l'ajouter).
  const donne = req.headers["x-code"], code = donne || (req.headers["x-app"] === "1" ? cookie(req) : "");
  const id = qui(code);
  if (!id) { if (code) echec(ip); return envoyer(res, 401, { erreur: "Code inconnu." }); }
  res.setHeader("Set-Cookie", "__Secure-courses=" + code + "; Path=/api; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax");
  try {
    if (p === "/api/moi" && req.method === "GET") return envoyer(res, 200, { ...moi(id), code });
    const m = p.match(/^\/api\/doc\/(profil|stock|suivi|sport)$/);
    if (m && req.method === "PUT") {
      const v = VALIDE[m[1]](await corps(req, 300e3));
      v.maj = new Date().toISOString();
      C.ecrire(C.fichier(id, m[1]), v);
      return envoyer(res, 200, { ok: true, promos: m[1] === "profil" ? C.resumePromos(v) : undefined });
    }
    if (p === "/api/semaine" && req.method === "POST") {
      const b = await corps(req, 5e3), v = garder(id, S(b.menu, 40), b.gardes);
      return v ? envoyer(res, 200, v) : envoyer(res, 409, { erreur: "Ces plats ont été remplacés par de nouveaux." });
    }
    if (p === "/api/push" && req.method === "POST") {
      const b = await corps(req, 5e3);
      if (b.retirer) { R.retirer(id, S(b.retirer, 1000)); return envoyer(res, 200, { ok: true }); }
      return R.abonner(id, b.sub) ? envoyer(res, 200, { ok: true }) : envoyer(res, 400, { erreur: "Ce navigateur ne sait pas recevoir les rappels." });
    }
    if (p === "/api/push/essai" && req.method === "POST") {
      if (Date.now() - (essais.get(id) || 0) < 10e3) return envoyer(res, 429, { erreur: "Attends dix secondes avant un nouvel essai." });
      essais.set(id, Date.now());
      return envoyer(res, 200, { envois: await R.envoyer(id, { titre: "Les rappels marchent", texte: "Tu recevras tes séances ici, à l'heure que tu as choisie.", vue: "bouger", tag: "essai" }) });
    }
    if (p === "/api/composer" && req.method === "POST") {
      const profil = C.lire(C.fichier(id, "profil")), etat = C.etatCompose(id);
      if (!profil || !profil.equip.length || !profil.enseigne) return envoyer(res, 400, { erreur: "Remplis d'abord ton profil." });
      if (etat.etat === "en-cours") return envoyer(res, 409, { erreur: "C'est déjà en cours." });
      if (id !== C.PROPRIO && etat.faites >= C.QUOTA) return envoyer(res, 429, { erreur: "Tu as déjà demandé d'autres plats cette semaine : les prochains arrivent jeudi." });
      C.ecrire(C.fichier(id, "compose"), { ...etat, etat: "en-cours", debut: new Date().toISOString(), msg: "" });
      spawn(process.execPath, [path.join(DIR, "compose.js"), id, "--manuel"], { cwd: DIR, detached: true, stdio: "ignore" }).unref();
      return envoyer(res, 202, { ok: true });
    }
    // Le panier Intermarché : réservé au propriétaire, c'est son compte, et seulement si config.json dit "panier": true. La tâche s'arrête au panier, la validation reste humaine.
    if (p === "/api/panier" && req.method === "POST" && id === C.PROPRIO && C.CONF.panier === true) {
      const b = await corps(req, 1e3), F = C.fichier(id, "panier"), sem = C.lire(C.fichier(id, "semaine"));
      if (!sem) return envoyer(res, 400, { erreur: "Choisis d'abord tes plats." });
      const la = C.etatPanier(id), e = C.lire(F) || {};
      if (la.etat === "en-cours" || la.verif) return envoyer(res, 409, { erreur: "C'est déjà en cours." });
      if (b && b.controle === true) {   // relecture seule : l'état affiché reste en place pendant ce temps
        if (la.etat !== "fini") return envoyer(res, 400, { erreur: "Rien à relire." });
        C.ecrire(F, { ...e, verif: new Date().toISOString() });
        spawn(process.execPath, [path.join(DIR, "panier.js"), id, "--controle"], { cwd: DIR, detached: true, stdio: "ignore" }).unref();
        return envoyer(res, 202, { ok: true });
      }
      C.ecrire(F, { etat: "en-cours", semaine: sem.id, debut: new Date().toISOString(), etape: "J'ouvre Intermarché", choix: e.semaine === sem.id ? e.choix : {}, saute: e.semaine === sem.id ? e.saute : {} });
      spawn(process.execPath, [path.join(DIR, "panier.js"), id, ...(b && b.tout === true ? ["--tout"] : [])], { cwd: DIR, detached: true, stdio: "ignore" }).unref();
      return envoyer(res, 202, { ok: true });
    }
    envoyer(res, 404, { erreur: "Inconnu." });
  } catch (e) { envoyer(res, 400, { erreur: "Requête refusée." }); }
});
serveur.listen(PORT, "127.0.0.1", () => { console.log("Menus de la semaine sur 127.0.0.1:" + PORT); R.demarrer(); });
