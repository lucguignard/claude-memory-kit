// Outils partagés par server.js, compose.js et ajoute.js.
"use strict";
const fs = require("fs"), path = require("path");
const DIR = __dirname, DATA = path.join(DIR, "data");
const CONF = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIR, "config.json"), "utf8")); } catch (e) { return {}; } })();
const PROPRIO = CONF.proprio || "moi", QUOTA = 1, CLAUDE = CONF.claude || "claude";

const S = (v, n) => String(v ?? "").trim().slice(0, n);
const slug = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const auj = () => new Date().toISOString().slice(0, 10);
const idOk = id => /^[a-z0-9-]{2,30}$/.test(id);

function fichier(id, k) {
  if (!idOk(id)) throw new Error("id");
  return path.join(DATA, "users", id, k + ".json");
}
function lire(f) { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return null; } }
function ecrire(f, v) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const t = f + "." + process.pid + ".tmp";
  fs.writeFileSync(t, JSON.stringify(v));
  fs.renameSync(t, f);
}

// Semaine ISO (AAAA-Snn) : le quota repart chaque lundi.
function semaine(d = new Date()) {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const j = x.getUTCDay() || 7; x.setUTCDate(x.getUTCDate() + 4 - j);
  const a = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return x.getUTCFullYear() + "-S" + String(Math.ceil(((x - a) / 864e5 + 1) / 7)).padStart(2, "0");
}
// État de composition, remis à zéro chaque semaine ; une composition bloquée plus de 15 min est abandonnée.
function etatCompose(id) {
  const e = lire(fichier(id, "compose")) || {}, s = semaine();
  const r = { etat: e.etat || "libre", semaine: s, faites: e.semaine === s ? (e.faites || 0) : 0, msg: e.msg || "", debut: e.debut || "", fin: e.fin || "" };
  if (r.etat === "en-cours" && Date.now() - Date.parse(r.debut || 0) > 15 * 60e3) { r.etat = "erreur"; r.msg = "La composition n'a pas abouti : relance-la."; }
  return r;
}

// État du panier Intermarché (propriétaire seulement), sans le détail des choix ; une tâche muette depuis plus de 12 min est abandonnée.
function etatPanier(id) {
  const { choix, saute, ...e } = lire(fichier(id, "panier")) || {}, s = lire(fichier(id, "semaine"));
  if (!e.etat || (e.etat !== "en-cours" && (!s || e.semaine !== s.id))) return { etat: "libre" };
  if (e.etat === "en-cours" && Date.now() - Date.parse(e.debut || 0) > 12 * 60e3) return { ...e, etat: "erreur", msg: "Ça n'a pas abouti. Relance." };
  if (e.verif && Date.now() - Date.parse(e.verif) > 100e3) delete e.verif;   // relecture qui n'a pas abouti
  return e;
}

const clePromos = p => slug(p.enseigne) + "-" + slug(p.ville);
function promos(p) {
  if (!p || !p.enseigne || !p.ville) return null;
  const d = lire(path.join(DATA, "promos", clePromos(p) + ".json"));
  return d && Array.isArray(d.offres) && d.offres.length && (!d.jusqu || d.jusqu >= auj()) ? d : null;
}
/* ---------- Mémoire des prix (relevés pendant le remplissage du panier, un fichier par magasin) ---------- */
// produits[code] = { nom, r: [[date, prix, prix au kilo]] } ; articles[clé] = { nom, code } : le dernier produit retenu pour cet article.
const fichierPrix = p => p && p.enseigne && p.ville ? path.join(DATA, "prix", clePromos(p) + ".json") : "";
function notePrix(p, vus, choix) {
  const f = fichierPrix(p); if (!f) return;
  const d = lire(f) || {}, produits = d.produits || {}, articles = d.articles || {}, j = auj(), limite = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10);
  for (const x of vus) {
    const v = produits[x.code] || { nom: "", r: [] };
    v.nom = x.nom; v.r = v.r.filter(y => y[0] !== j).concat([[j, x.prix, x.kg || ""]]).slice(-60);
    produits[x.code] = v;
  }
  for (const k in choix) articles[k] = { nom: choix[k].nom, code: choix[k].code };
  for (const c in produits) if (produits[c].r[produits[c].r.length - 1][0] < limite) delete produits[c];
  fs.mkdirSync(path.dirname(f), { recursive: true });
  ecrire(f, { maj: j, articles, produits });
}
// Une ligne par article déjà acheté. Le prix habituel (médiane) n'est donné qu'à partir de 3 relevés à des dates différentes.
function resumePrix(p) {
  const f = fichierPrix(p), d = f && lire(f); if (!d || !d.articles) return [];
  const e = n => n.toFixed(2).replace(".", ",") + " €";
  return Object.values(d.articles).flatMap(a => {
    const v = (d.produits || {})[a.code]; if (!v || !v.r.length) return [];
    const [date, prix, kg] = v.r[v.r.length - 1], tri = v.r.map(y => y[1]).sort((x, y) => x - y);
    const suite = tri.length < 3 ? "" : ` ; habituel ${e(tri[tri.length >> 1])}, plus bas ${e(tri[0])}`;
    return [`${a.nom} : ${e(prix)}${kg ? " (" + kg + ")" : ""}, ${v.nom}, relevé le ${date}${suite}`];
  });
}
function resumePromos(p) {
  const d = promos(p);
  return d ? { magasin: d.magasin || "", jusqu: d.jusqu || "", n: d.offres.length } : null;
}


// Dessins d'ingrédients (public/d/<clé>.webp) : couleur de fond (contraste vérifié avec #1a0d05) et mots qui y mènent.
const DESSINS = {
  aubergine: ["#b9a0dc", /aubergine/], avocat: ["#d3d94a", /avocat/], betterave: ["#f28cb1", /betterave/], brocoli: ["#f7a8c0", /brocoli/],
  carotte: ["#ffa64d", /carotte/], chourouge: ["#c9a3e6", /chou rouge/], chou: ["#8fc36b", /chou(?! rouge|-fleur| fleur)/], citronvert: ["#f7d648", /citrons? verts?/],
  citron: ["#8fc9d9", /citron(?!s? vert)/], concombre: ["#7cc9a0", /concombre/], courgette: ["#f4c542", /courgette/], courge: ["#5fb3a1", /courge(?!tte)|butternut|potimarron|potiron/],
  epinard: ["#f3c9a0", /epinard|blette/], fenouil: ["#8cc6b0", /fenouil|celeri/], haricotblanc: ["#e58f6a", /haricots? blancs?|coco|mogette/], haricot: ["#f3a6b0", /haricots? rouges?/],
  lentilleverte: ["#e3c06a", /lentilles? vertes?|lentilles? du puy/], lentille: ["#f27a5e", /lentille/], mais: ["#5fb0d6", /mais/], navet: ["#c6a2d8", /navet/],
  orange: ["#f08a1d", /orange/], pamplemousse: ["#f79c86", /pamplemousse/], patatedouce: ["#f2b33d", /patates? douces?/], poireau: ["#7fb86a", /poireau/],
  poischiche: ["#6fb7b0", /pois chiche/], pois: ["#b8dc5a", /petits? pois|pois casse/], poivron: ["#ff8f70", /poivron/], pomme: ["#a8cc5c", /pommes?(?! de terre)/],
  pommedeterre: ["#d9945c", /pommes? de terre|grenaille/], radis: ["#f58aa8", /radis/], tomate: ["#ea5a49", /tomate/], oignon: ["#f0a3bf", /oignon|echalote/],
};
const plat = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/œ/g, "oe");

// Nombre de plats gardés chaque semaine (2 à 6) ; on en propose 4 de plus.
const nbPlats = p => Math.min(6, Math.max(2, Math.round(+(p && p.plats)) || 4));

module.exports = { DESSINS, plat, nbPlats, DIR, DATA, CONF, CLAUDE, PROPRIO, QUOTA, S, slug, auj, idOk, fichier, lire, ecrire, semaine, etatCompose, etatPanier, notePrix, resumePrix, clePromos, promos, resumePromos };
