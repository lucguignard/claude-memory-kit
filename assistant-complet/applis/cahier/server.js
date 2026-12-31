// Le cahier : formulaire public et anonyme pour collecter les souvenirs d'un groupe (anniversaire, départ, jeu…).
// Écriture seule : aucune route ne relit les réponses, elles restent dans data/refs.jsonl sur le serveur.
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = +process.env.PORT || 8789;
const PAGE = path.join(__dirname, "public", "index.html");
const REFS = path.join(__dirname, "data", "refs.jsonl");
fs.mkdirSync(path.dirname(REFS), { recursive: true });
const QUESTIONS = ["vanne", "anecdote", "phrase", "surnom", "vendu", "lieu", "derape", "gag", "honte", "ligne"];
const hits = new Map();

function send(res, code, body, type = "application/json") {
  res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function saveRefs(req, res) {
  // Chaque réponse part toute seule, anonyme (ni auteur ni adresse enregistrés). Anti-spam : 120 envois par heure et par connexion, 5 Mo au total.
  const ip = req.headers["cf-connecting-ip"] || req.socket.remoteAddress;
  const h = hits.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - h.t > 60 * 60e3) { h.n = 0; h.t = Date.now(); }
  if (++h.n > 120) return send(res, 429, { error: "trop d'envois, réessaie dans une heure" });
  hits.set(ip, h);
  let body = "";
  req.on("data", c => { body += c; if (body.length > 12000) req.destroy(); });
  req.on("end", () => {
    let d = null; try { d = JSON.parse(body); } catch (e) {}
    if (!d || !QUESTIONS.includes(d.q)) return send(res, 400, { error: "question inconnue" });
    const rep = { at: new Date().toISOString(), q: d.q, prenom: String(d.prenom || "").trim().slice(0, 40), texte: String(d.texte || "").trim().slice(0, 4000) };
    if (!rep.texte) return send(res, 400, { error: "réponse vide" });
    try { if (fs.statSync(REFS).size > 5e6) return send(res, 507, { error: "cahier plein, préviens la personne qui t'a envoyé le lien" }); } catch (e) {}
    fs.appendFileSync(REFS, JSON.stringify(rep) + "\n", { mode: 0o600 });
    send(res, 200, { ok: true });
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (req.method === "GET" && url.pathname === "/") return send(res, 200, fs.readFileSync(PAGE), "text/html; charset=utf-8");
  if (req.method === "POST" && url.pathname === "/api/refs") return saveRefs(req, res);
  send(res, 404, { error: "introuvable" });
}).listen(PORT, "127.0.0.1", () => console.log("Cahier sur http://127.0.0.1:" + PORT));
