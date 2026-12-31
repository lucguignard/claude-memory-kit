// Rappels sur le téléphone (Web Push, sans dépendance) : chiffrement RFC 8291, signature VAPID RFC 8292.
// Clés dans .push.json (droits 600, hors dépôt), abonnements dans data/users/<id>/push.json.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const C = require("./commun"), P = require("./public/progres.js");
const b64 = b => Buffer.from(b).toString("base64url"), deb = t => Buffer.from(String(t || ""), "base64url");
const tab = v => Array.isArray(v) ? v : [];
const FCLE = path.join(C.DIR, ".push.json"), ESSAI = process.env.COURSES_PUSH_ESSAI || "";
// Seuls les services d'envoi des navigateurs : le serveur n'appelle jamais une adresse choisie par la page.
const HOTES = [/(^|\.)push\.apple\.com$/, /^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];

let cles = null;
function lireCles() {
  if (cles) return cles;
  try { cles = JSON.parse(fs.readFileSync(FCLE, "utf8")); }
  catch (e) {
    if (e.code !== "ENOENT") throw e;
    cles = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey.export({ format: "jwk" });
    fs.writeFileSync(FCLE, JSON.stringify(cles), { mode: 0o600 });
  }
  return cles;
}
const publique = () => { const c = lireCles(); return b64(Buffer.concat([Buffer.from([4]), deb(c.x), deb(c.y)])); };

function chiffrer(texte, p256dh, auth, sel = crypto.randomBytes(16), prive = null) {
  const e = crypto.createECDH("prime256v1"); if (prive) e.setPrivateKey(prive); else e.generateKeys();
  const ua = deb(p256dh), as = e.getPublicKey(), h = (s, k, i, n) => Buffer.from(crypto.hkdfSync("sha256", k, s, i, n));
  const ikm = h(deb(auth), e.computeSecret(ua), Buffer.concat([Buffer.from("WebPush: info\0"), ua, as]), 32);
  const cek = h(sel, ikm, Buffer.from("Content-Encoding: aes128gcm\0"), 16), nonce = h(sel, ikm, Buffer.from("Content-Encoding: nonce\0"), 12);
  const c = crypto.createCipheriv("aes-128-gcm", cek, nonce), corps = Buffer.concat([c.update(Buffer.concat([Buffer.from(texte), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([sel, rs, Buffer.from([as.length]), as, corps]);
}
function jeton(origine) {
  const c = lireCles(), t = b64(JSON.stringify({ typ: "JWT", alg: "ES256" })) + "." + b64(JSON.stringify({ aud: origine, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "mailto:noreply@example.com" }));
  return t + "." + b64(crypto.sign("sha256", Buffer.from(t), { key: crypto.createPrivateKey({ key: c, format: "jwk" }), dsaEncoding: "ieee-p1363" }));
}

// Abonnement envoyé par la page : null s'il n'est pas utilisable.
function abonnement(s) {
  try {
    const u = new URL(s.endpoint), p = deb(s.keys.p256dh), a = deb(s.keys.auth);
    if (u.protocol !== "https:" || u.port || u.username || s.endpoint.length > 1000 || !HOTES.some(h => h.test(u.hostname))) return null;
    if (p.length !== 65 || p[0] !== 4 || a.length !== 16) return null;
    const e = crypto.createECDH("prime256v1"); e.generateKeys(); e.computeSecret(p);
    return { endpoint: u.href, p256dh: b64(p), auth: b64(a) };
  } catch (e) { return null; }
}
const fpush = id => C.fichier(id, "push");
const lirePush = id => { const p = C.lire(fpush(id)) || {}; return { abos: tab(p.abos), envoyes: p.envoyes || {} }; };
function abonner(id, s) {
  const a = abonnement(s); if (!a) return false;
  const p = lirePush(id), menu = C.lire(C.fichier(id, "menu"));
  // Les plats déjà là au moment où l'on dit oui ne sont pas une nouveauté.
  if (!p.abos.length && menu && menu.id) p.envoyes.menu = menu.id;
  p.abos = [a, ...p.abos.filter(x => x.endpoint !== a.endpoint)].slice(0, 5);
  C.ecrire(fpush(id), p); return true;
}
function retirer(id, endpoint) { const p = lirePush(id); p.abos = p.abos.filter(x => x.endpoint !== endpoint); C.ecrire(fpush(id), p); }

async function envoyerUn(a, msg) {
  const u = new URL(a.endpoint);
  try {
    const r = await fetch(ESSAI || a.endpoint, { method: "POST", redirect: "error", signal: AbortSignal.timeout(15e3), body: chiffrer(JSON.stringify(msg), a.p256dh, a.auth),
      headers: { "Content-Type": "application/octet-stream", "Content-Encoding": "aes128gcm", TTL: "10800", Urgency: "high", Authorization: `vapid t=${jeton(u.origin)}, k=${publique()}` } });
    const t = r.ok ? "" : (await r.text().catch(() => "")).slice(0, 200);
    return { ok: r.ok, statut: r.status, hote: u.hostname, detail: t };
  } catch (e) { return { ok: false, statut: 0, hote: u.hostname, detail: e.name }; }
}
async function envoyer(id, msg) {
  const r = await Promise.all(lirePush(id).abos.map(async a => ({ a, ...(await envoyerUn(a, msg)) })));
  for (const x of r) { if (x.statut === 404 || x.statut === 410) retirer(id, x.a.endpoint); if (!x.ok) console.error(`Rappel ${id} : ${x.hote} répond ${x.statut} ${x.detail}`); }
  return r.map(({ a, ...x }) => x);
}

function texteSeance(p) {
  const s = P.SPORT[p - 1];
  return `${s.tours} tours : ` + s.ex.map(([k, n]) => { const nom = P.EX[k].nom; return P.EX[k].s ? `${n} s de ${nom.toLowerCase()}` : `${n} ${nom.toLowerCase()}`; }).join(", ") + ".";
}
// Ce qu'il faut envoyer maintenant à une personne : fonction pure, essayée dans outils/essai-rappels.js.
function aEnvoyer({ sport, menu, semaine, envoyes, encours }, maintenant) {
  const r = [], auj = P.jour(maintenant), min = maintenant.getHours() * 60 + maintenant.getMinutes();
  if (sport && sport.rappels && /^\d\d:\d\d$/.test(sport.heure || "")) {
    const [h, m] = sport.heure.split(":").map(Number), t = h * 60 + m, s = P.sport(sport, auj), hier = P.plus(auj, -1);
    const alheure = min >= t && min < t + 120, prevu = j => j >= sport.debut && tab(sport.jours).includes(P.numero(j)), faitLe = j => tab(sport.seances).some(x => x.d === j);
    if (alheure && !s.faitAuj && s.faites < s.objectif) {
      if (prevu(auj) && envoyes.seance !== auj) r.push({ cle: "seance", val: auj, msg: { titre: `Ta séance : ${P.minutes(s.palier)} minutes`, texte: texteSeance(s.palier), vue: "bouger", tag: "sport" } });
      // Une seule relance, le lendemain, et plus du tout après deux semaines sans séance.
      else if (!prevu(auj) && prevu(hier) && !faitLe(hier) && envoyes.relance !== auj) {
        const actif = [sport.debut, ...tab(sport.seances).map(x => x.d)].some(j => j >= P.plus(auj, -14));
        if (actif) r.push({ cle: "relance", val: auj, msg: { titre: "On rattrape celle d'hier ?", texte: `${P.minutes(s.palier)} minutes et ta semaine est toujours bonne.`, vue: "bouger", tag: "sport" } });
      }
    }
  }
  if ((!sport || sport.menus !== false) && menu && menu.v === 2 && !encours && (!semaine || semaine.menu !== menu.id) && envoyes.menu !== menu.id
    && min >= 9 * 60 && min < 21 * 60 && maintenant - Date.parse(menu.cree) < 4 * 864e5)
    r.push({ cle: "menu", val: menu.id, msg: { titre: `${tab(menu.plats).length} nouveaux plats à choisir`, texte: tab(menu.plats).slice(0, 3).map(x => x.court || x.titre).join(", ") + "…", vue: "choix", tag: "menu" } });
  return r;
}
const rates = new Map(); let occupe = false;
async function tour(maintenant = new Date()) {
  if (occupe) return; occupe = true;
  try {
    const dir = path.join(C.DATA, "users"), ids = fs.existsSync(dir) ? fs.readdirSync(dir).filter(C.idOk) : [];
    for (const id of ids) try {
      const p = lirePush(id); if (!p.abos.length) continue;
      const L = k => C.lire(C.fichier(id, k));
      for (const x of aEnvoyer({ sport: L("sport"), menu: L("menu"), semaine: L("semaine"), envoyes: p.envoyes, encours: C.etatCompose(id).etat === "en-cours" }, maintenant)) {
        const k = id + x.cle + x.val, n = rates.get(k) || 0; if (n >= 4) continue;
        const r = await envoyer(id, x.msg);
        if (r.some(y => y.ok)) { const q = lirePush(id); q.envoyes[x.cle] = x.val; C.ecrire(fpush(id), q); rates.delete(k); } else rates.set(k, n + 1);
      }
    } catch (e) { console.error("Rappels " + id + " : " + e.message); }
  } finally { occupe = false; }
}
const demarrer = () => { lireCles(); setInterval(tour, 60e3).unref(); setTimeout(tour, 5e3).unref(); };
module.exports = { publique, chiffrer, abonnement, abonner, retirer, envoyer, aEnvoyer, texteSeance, tour, demarrer, lirePush };
