// TOURNOI Live, version serveur : sert la page, garde l'état du tournoi dans data/state.json
// et pousse chaque changement à tous les navigateurs ouverts (Server-Sent Events).
// Lecture libre. Chaque joueur a son code (déclarer ses matchs, confirmer, pronostiquer) ;
// le code d'arbitre peut tout faire, y compris corriger. Codes dans .codes.json, hors dépôt.
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const L = require("./public/logic.js");

const PORT = +process.env.PORT || 8787;
const DIR = __dirname;
const DATA = path.join(DIR, "data", "state.json");
fs.mkdirSync(path.join(DIR, "data"), { recursive: true });
const JS = "text/javascript; charset=utf-8", HTML = "text/html; charset=utf-8";
const STATIC = {
  "/": ["index.html", HTML], "/logic.js": ["logic.js", JS], "/app.js": ["app.js", JS], "/sw.js": ["sw.js", JS],
  "/ecran": ["ecran.html", HTML], "/ecran.js": ["ecran.js", JS], "/regie": ["regie.html", HTML], "/regie.js": ["regie.js", JS],
  "/manifest.webmanifest": ["manifest.webmanifest", "application/manifest+json"],
  "/icon.svg": ["icon.svg", "image/svg+xml"], "/icon-192.png": ["icon-192.png", "image/png"],
  "/icon-512.png": ["icon-512.png", "image/png"], "/apple-touch-icon.png": ["apple-touch-icon.png", "image/png"],
  "/qrcode.min.js": ["qrcode.min.js", JS], "/fonts.css": ["fonts.css", "text/css; charset=utf-8"],
  ...Object.fromEntries(fs.readdirSync(path.join(DIR, "public", "fonts")).filter(f => f.endsWith(".woff2")).map(f => [`/fonts/${f}`, [`fonts/${f}`, "font/woff2"]]))
};
const ID = /^(rl|cr|bo2|dart|fifa|mc|lol|smash|cs2|mk)-(r[1-3]-m[1-5]|final|tb)$/;

const CODES = JSON.parse(fs.readFileSync(path.join(DIR, ".codes.json"), "utf8"));
const BY_CODE = new Map([[CODES.arb.toLowerCase(), { role: "arb" }], ...Object.entries(CODES.players).map(([name, c]) => [c.toLowerCase(), { role: "player", name }])]);

// ceremony: closing show on the big screen, driven from /regie (step index, revealed or still in suspense).
let S = { results: {}, pending: {}, live: {}, bets: {}, kings: {}, draws: {}, ceremony: { on: false, step: 0, shown: false, at: 0 }, screen: {}, out: [] };
// out: joueurs retirés du tournoi par la régie avant le tirage du bloc 1 (effectif de 8 à 10).
// screen: orders from the régie to the big screen: msg = flash message { text, sec, at }, qr / demo = { at } (show the QR code, play the demo).
// Si state.json est illisible, on repart de la dernière ligne valable de l'historique au lieu d'un tournoi vide.
if (fs.existsSync(DATA)) {
  try { S = { ...S, ...JSON.parse(fs.readFileSync(DATA, "utf8")) }; }
  catch (e) {
    fs.copyFileSync(DATA, DATA + ".illisible-" + Date.now());
    let lines = [];
    try { lines = fs.readFileSync(path.join(DIR, "data", "historique.log"), "utf8").trimEnd().split("\n"); } catch (e2) {}
    for (const l of lines.reverse()) {
      try { S = { ...S, ...JSON.parse(l.slice(l.indexOf(" ") + 1)) }; break; } catch (e2) {}
    }
    console.error("state.json illisible : état repris depuis l'historique");
  }
}
L.setRoster(S.out || []);

// Tirages au sort faits ici (jamais dans le navigateur) : le bloc 1 sur ordre de l'arbitre (/api/draw), pour pouvoir retirer
// des absents jusqu'au dernier moment, chaque bloc suivant dès que le précédent a ses deux champions.
const rnd = () => crypto.randomInt(2 ** 32) / 2 ** 32;
function draw(n) { S.draws[n] = { at: Date.now(), games: L.drawBlock(n, rnd, L.byeCounts(L.computeAll(S.results, S.kings, S.draws).games, n)) }; }
function autoDraw() {
  for (let n; (n = L.drawDue(L.computeAll(S.results, S.kings, S.draws), S.kings, S.draws)) && n > 1;) draw(n);
}

function save() {
  autoDraw();
  fs.writeFileSync(DATA + ".tmp", JSON.stringify(S));
  fs.renameSync(DATA + ".tmp", DATA);
  // Historique horodaté : on peut revenir en arrière si une saisie tourne mal.
  fs.appendFileSync(path.join(DIR, "data", "historique.log"), new Date().toISOString() + " " + JSON.stringify(S) + "\n");
}

// Direct : les tunnels Cloudflare rapides retiennent les flux SSE, donc les pages font du long polling :
// GET /api/poll?v=N répond tout de suite si l'état a changé depuis la version N, sinon au prochain changement (ou après 25 s).
let VER = Date.now();
// b = empreinte des fichiers de la page : quand elle change, les pages ouvertes se rechargent toutes seules
// (une appli installée sur iPhone ne recharge jamais d'elle-même).
const build = () => Object.values(STATIC).map(([f]) => { try { return fs.statSync(path.join(DIR, "public", f)).mtimeMs; } catch (e) { return 0; } }).join("-");
// now = heure du serveur (les pages recalent leurs comptes à rebours dessus) ; seen = secondes depuis le dernier signe de vie de chaque joueur.
const seen = new Map();
const seenAges = () => Object.fromEntries([...seen].map(([n, t]) => [n, Math.round((Date.now() - t) / 1000)]));
const snapshot = () => JSON.stringify({ ...S, v: VER, b: build(), now: Date.now(), seen: seenAges() });
const clients = new Set(), waiters = new Set();
function broadcast() {
  VER++;
  const msg = `data: ${JSON.stringify(S)}\n\n`;
  for (const res of clients) res.write(msg);
  const body = snapshot();
  for (const res of waiters) { clearTimeout(res.pollTimer); send(res, 200, body); }
  waiters.clear();
}

// Anti-devinette des codes : 150 essais ratés par adresse et par quart d'heure. Large exprès : sur place, tous les
// téléphones sortent par la même box, et un blocage coupe aussi l'arbitre. Reste très loin des 60 millions de codes possibles.
// L'adresse réelle est donnée par Tailscale Funnel ; on ne la croit que si la requête vient bien de cette machine.
const MAX_FAILS = 150;
const clientIp = req => {
  const ra = req.socket.remoteAddress || "";
  const local = ra === "127.0.0.1" || ra === "::1" || ra === "::ffff:127.0.0.1";
  return (local && String(req.headers["x-forwarded-for"] || "").split(",").pop().trim()) || ra;
};
const fails = new Map();
function who(req) {
  const ip = clientIp(req);
  const f = fails.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - f.t > 15 * 60e3) { f.n = 0; f.t = Date.now(); }
  if (f.n >= MAX_FAILS) return "blocked";
  const given = Buffer.from(String(req.headers["x-code"] || "").trim().toLowerCase());
  for (const [c, id] of BY_CODE) {
    const want = Buffer.from(c);
    if (given.length === want.length && crypto.timingSafeEqual(given, want)) {
      if (id.name) seen.set(id.name, Date.now());
      return id;
    }
  }
  if (fails.size > 5000) fails.clear();
  f.n++; fails.set(ip, f);
  return null;
}

function send(res, code, body, type = "application/json") {
  res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readBody(req, cb) {
  let body = "";
  req.on("data", c => { body += c; if (body.length > 2000) req.destroy(); });
  req.on("end", () => { let d = null; try { d = JSON.parse(body || "null"); } catch (e) {} cb(d); });
}

function official(m, winner, by) {
  S.results[m.id] = { a: m.a, b: m.b, winner, at: Date.now(), by };
  delete S.pending[m.id]; delete S.live[m.id];
}

// Actions des joueurs (et de l'arbitre) sur un match : le serveur recalcule lui-même l'appariement
// en cours, on ne peut donc agir que sur un vrai match, avec les bons joueurs.
function act(u, d) {
  const id = d && String(d.id || "");
  if (!ID.test(id)) return [400, "match inconnu"];
  const f = L.findMatch(L.computeAll(S.results, S.kings, S.draws), id);
  if (!f) return [400, "match pas encore apparié"];
  const m = f.m, arb = u.role === "arb", me = u.name, mine = me === m.a || me === m.b;
  if (m.winner) return [409, "résultat déjà validé"];
  const p = S.pending[id], pend = L.samePair(p, m), isLive = L.samePair(S.live[id], m);
  switch (d.op) {
    case "declare":
      if (!arb && !mine) return [403, "ce n'est pas ton match"];
      if (d.winner !== m.a && d.winner !== m.b) return [400, "vainqueur invalide"];
      // Reconnaître sa défaite suffit ; se déclarer vainqueur attend la confirmation de l'adversaire.
      if (arb || d.winner !== me) official(m, d.winner, arb ? "arbitre" : me);
      else S.pending[id] = { a: m.a, b: m.b, winner: d.winner, by: me, at: Date.now() };
      break;
    case "confirm":
      if (!pend) return [404, "rien à confirmer"];
      if (!arb && !(mine && me !== p.by)) return [403, "c'est à ton adversaire de confirmer"];
      official(m, p.winner, arb ? "arbitre" : me);
      break;
    case "reject":
      if (!pend) return [404, "rien à contester"];
      if (!arb && !mine) return [403, "ce n'est pas ton match"];
      delete S.pending[id];
      break;
    case "start":
      if (!arb && !mine) return [403, "ce n'est pas ton match"];
      S.live[id] = { a: m.a, b: m.b, at: Date.now() };
      break;
    case "stop":
      if (!arb && !mine) return [403, "ce n'est pas ton match"];
      delete S.live[id];
      break;
    case "bet":
      if (arb) return [403, "l'arbitre ne parie pas"];
      if (mine) return [403, "pas de prono sur ton propre match"];
      if (isLive || pend) return [409, "pronos fermés : le match a commencé"];
      if (d.pick !== m.a && d.pick !== m.b) return [400, "choix invalide"];
      (S.bets[id] ||= {})[me] = { a: m.a, b: m.b, pick: d.pick, at: Date.now() };
      break;
    default:
      return [400, "action inconnue"];
  }
  return [200, "ok"];
}

// Une requête bizarre (robot, page mal chargée) ne doit jamais arrêter le tournoi.
process.on("uncaughtException", e => console.error("erreur rattrapée :", e));
const HOST = process.env.HOST || "0.0.0.0";
http.createServer((req, res) => {
  try { handle(req, res); }
  catch (e) {
    console.error("requête en erreur :", req.method, e.message);
    if (!res.headersSent) send(res, 400, { error: "requête invalide" }); else res.end();
  }
}).listen(PORT, HOST, () => console.log(`TOURNOI Live sur http://${HOST}:${PORT}`));

function handle(req, res) {
  const url = new URL("http://x" + (req.url.startsWith("/") ? req.url : "/"));
  if (req.method === "GET" && STATIC[url.pathname]) {
    const [file, type] = STATIC[url.pathname];
    const body = fs.readFileSync(path.join(DIR, "public", file));
    if (type !== "font/woff2") return send(res, 200, body, type);
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "public, max-age=604800" });   // les polices ne changent pas : gardées une semaine
    return res.end(body);
  }
  if (req.method === "GET" && url.pathname === "/api/stream") {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", "X-Accel-Buffering": "no" });
    res.write(`retry: 3000\ndata: ${JSON.stringify(S)}\n\n`);
    clients.add(res);
    const ping = setInterval(() => res.write(": ping\n\n"), 25e3);
    req.on("close", () => { clearInterval(ping); clients.delete(res); });
    return;
  }
  if (req.method === "GET" && url.pathname === "/api/poll") {
    if (req.headers["x-code"]) who(req);
    if (+url.searchParams.get("v") !== VER) return send(res, 200, snapshot());
    waiters.add(res);
    res.pollTimer = setTimeout(() => { if (waiters.delete(res)) send(res, 200, snapshot()); }, 25e3);
    req.on("close", () => { clearTimeout(res.pollTimer); waiters.delete(res); });
    return;
  }
  if (req.method !== "POST" && req.method !== "PUT" && req.method !== "DELETE") return send(res, 404, { error: "introuvable" });

  const u = who(req);
  if (u === "blocked") return send(res, 429, { error: "trop d'essais, attends un quart d'heure" });
  if (!u) return send(res, 403, { error: "code" });
  if (req.method === "POST" && url.pathname === "/api/me") return send(res, 200, u);

  // Roi d'un jeu : choix définitif du joueur, tant que son premier match n'a pas commencé.
  // L'arbitre peut attribuer ou retirer une couronne à tout moment ({ player, game: null }).
  if (req.method === "POST" && url.pathname === "/api/king") {
    return readBody(req, d => {
      const arb = u.role === "arb", p = arb ? d && d.player : u.name, game = d && d.game;
      if (!L.roster().includes(p)) return send(res, 400, { error: "joueur inconnu ou retiré du tournoi" });
      if (!(game === null && arb) && !L.GAMES.some(g => g.key === game)) return send(res, 400, { error: "jeu inconnu" });
      if (!arb && S.kings[p]) return send(res, 409, { error: "choix définitif : tu es déjà roi" });
      if (!arb && L.kingLocked(S.draws)) return send(res, 409, { error: "trop tard : le tirage du bloc 1 est fait" });
      if (game) S.kings[p] = game; else delete S.kings[p];
      save(); broadcast();
      send(res, 200, { ok: true });
    });
  }

  // Arbitre : lancer le tirage du bloc 1, forcer celui du prochain bloc,
  // ou refaire celui d'un bloc tant qu'aucun de ses matchs n'a commencé.
  if (req.method === "POST" && url.pathname === "/api/draw") {
    if (u.role !== "arb") return send(res, 403, { error: "réservé à l'arbitre" });
    return readBody(req, d => {
      const n = d && +d.block;
      if (!L.BLOCKS.some(b => b.n === n)) return send(res, 400, { error: "bloc inconnu" });
      if (S.draws[n] && !L.blockUntouched(n, S.results, S.live, S.pending)) return send(res, 409, { error: "des matchs de ce bloc ont déjà commencé" });
      if (!S.draws[n] && L.BLOCKS.some(b => b.n < n && !S.draws[b.n])) return send(res, 409, { error: "tire d'abord les blocs précédents" });
      draw(n);
      save(); broadcast();
      send(res, 200, { ok: true });
    });
  }

  // Arbitre : pilote la cérémonie de clôture affichée sur l'écran géant.
  if (req.method === "POST" && url.pathname === "/api/ceremony") {
    if (u.role !== "arb") return send(res, 403, { error: "réservé à l'arbitre" });
    return readBody(req, d => {
      if (!d) return send(res, 400, { error: "données" });
      const n = L.ceremonySteps(S.results, S.bets, S.kings, S.draws).length, c = S.ceremony;
      if (typeof d.on === "boolean") c.on = d.on;
      if (Number.isInteger(d.step)) c.step = Math.max(0, Math.min(n - 1, d.step));
      if (typeof d.shown === "boolean") c.shown = d.shown;
      c.at = Date.now();
      save(); broadcast();
      send(res, 200, { ok: true });
    });
  }

  // Arbitre : effectif du tournoi (retirer ou remettre un joueur), seulement avant le tirage du bloc 1.
  if (req.method === "POST" && url.pathname === "/api/roster") {
    if (u.role !== "arb") return send(res, 403, { error: "réservé à l'arbitre" });
    return readBody(req, d => {
      const out = d && Array.isArray(d.out) ? [...new Set(d.out)] : null;
      if (!out || !out.every(p => L.PLAYERS.includes(p))) return send(res, 400, { error: "joueur inconnu" });
      if (L.PLAYERS.length - out.length < 8) return send(res, 400, { error: "8 joueurs minimum" });
      if (S.draws[1]) return send(res, 409, { error: "trop tard : le tirage du bloc 1 est fait" });
      S.out = out; L.setRoster(out);
      save(); broadcast();
      send(res, 200, { ok: true });
    });
  }

  // Arbitre (régie générale) : message flash, QR code ou démo sur l'écran géant.
  if (req.method === "POST" && url.pathname === "/api/screen") {
    if (u.role !== "arb") return send(res, 403, { error: "réservé à l'arbitre" });
    return readBody(req, d => {
      const op = d && d.op, sc = S.screen ||= {};
      if (op === "msg") {
        const text = String(d.text || "").trim().slice(0, 80), sec = Math.max(0, Math.min(3600, +d.sec || 0));
        if (!text) return send(res, 400, { error: "message vide" });
        sc.msg = { text, sec, at: Date.now() };
      } else if (op === "clear") delete sc.msg;
      else if (op === "qr" || op === "demo") sc[op] = { at: Date.now() };
      else return send(res, 400, { error: "action inconnue" });
      save(); broadcast();
      send(res, 200, { ok: true });
    });
  }

  if (req.method === "POST" && url.pathname === "/api/act") {
    return readBody(req, d => {
      const [code, msg] = act(u, d);
      if (code === 200) { save(); broadcast(); }
      send(res, code, code === 200 ? { ok: true } : { error: msg });
    });
  }

  // Écriture directe d'un résultat : corrections de l'arbitre, et désignation du qualifié
  // d'un départage (arbitre ou joueur concerné).
  const m = url.pathname.match(/^\/api\/results\/([\w-]+)$/);
  if (!m || !ID.test(m[1]) || req.method === "POST") return send(res, 404, { error: "introuvable" });
  const id = m[1], tb = id.endsWith("-tb");
  const A = L.computeAll(S.results, S.kings, S.draws);
  const G = A.games.find(G => id.startsWith(G.game.key + "-"));
  const inPool = tb && u.role === "player" && G.decider && G.decider.pool.includes(u.name);
  if (u.role !== "arb" && !inPool) return send(res, 403, { error: "réservé à l'arbitre" });
  if (req.method === "DELETE") {
    delete S.results[id]; delete S.pending[id]; delete S.live[id];
    save(); broadcast();
    return send(res, 200, { ok: true });
  }
  readBody(req, d => {
    const names = v => L.PLAYERS.includes(v);
    if (tb) {
      if (!d || !names(d.winner) || typeof d.pool !== "string" || d.pool.length > 200) return send(res, 400, { error: "données" });
      S.results[id] = { pool: d.pool, winner: d.winner, at: Date.now() };
    } else {
      if (!d || !names(d.a) || !names(d.b) || (d.winner !== d.a && d.winner !== d.b)) return send(res, 400, { error: "données" });
      S.results[id] = { a: d.a, b: d.b, winner: d.winner, at: Date.now(), by: "arbitre" };
      delete S.pending[id]; delete S.live[id];
    }
    save(); broadcast();
    send(res, 200, { ok: true });
  });
}
