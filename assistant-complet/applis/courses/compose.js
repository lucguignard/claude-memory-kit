// Propose les plats de la semaine à une personne avec Claude (Sonnet, abonnement du propriétaire).
// Écrit menu.json (les propositions). Les plats gardés sont dans semaine.json, écrit par server.js : une nouvelle
// proposition ne touche donc jamais à la semaine en cours.
// node compose.js <id> [--manuel]   : une personne (--manuel = demandé depuis la page, compte dans le quota)
// node compose.js --tous            : tous les profils complets (tâche du mercredi)
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), { spawnSync } = require("child_process");
const C = require("./commun"), P = require("./public/progres.js");
const { S, slug, auj, DESSINS, plat } = C;
const { CLAUDE } = C;

const EQUIP = [["cookeo","Cookeo"],["mcc","Monsieur Cuisine"],["thermomix","Thermomix"],["four","Four"],["airfryer","Air fryer"],["plaques","Plaques"],["microondes","Micro-ondes"],["mijoteuse","Mijoteuse"],["robot","Robot mixeur"],["plancha","Plancha, grill"]];
const appNom = a => { const e = EQUIP.find(x => x[0] === a); return e ? e[1] : a; };
const RAYONS = ["Légumes", "Boucherie", "Crémerie", "Épicerie", "Surgelés", "Placard"];

// Garde-fou : un plat qui contient un de ces mots est retiré, même si la consigne n'a pas été suivie.
const INTERDITS = {
  "Poisson": /poisson|saumon|thon\b|cabillaud|colin|merlu|truite|sardine|maquereau|anchois|lieu noir|hareng|nuoc|surimi|worcester/,
  "Fruits de mer": /crevette|gambas|moule[s]?\b|calamar|seiche|saint-jacques|crabe|encornet|fruits de mer|surimi/,
  "Champignons": /champignon|cepe|girolle|shiitake|pleurote|morille/,
  "Porc": /\bporc|jambon|lardon|bacon|chorizo|saucisse|saucisson|pancetta|coppa|guanciale/,
  "Viande rouge": /boeuf|agneau|steak|veau|bavette|merguez|canard/,
  "Végétarien": /poulet|dinde|boeuf|agneau|\bporc|veau|jambon|lardon|bacon|chorizo|saucisse|canard|poisson|saumon|thon\b|crevette|merguez|cabillaud/,
  "Œufs": /\boeufs?\b|omelette|mayonnaise/,
  "Arachides": /cacahuete|arachide|satay/,
  "Fruits à coque": /\bnoix\b(?! de (coco|muscade))|noisette|amande|cajou|pistache|pecan/,
  "Gluten": /\bble\b|semoule|boulgour|farine(?! de (riz|mais|pois))|pates?\b(?! de (curry|riz|sesame))|spaghetti|penne|chapelure|pain\b|sauce soja/,
  "Lactose": /creme fraiche|\blait\b(?! de coco)|fromage|beurre\b|mozzarella|feta|parmesan|yaourt|ricotta|chevre/,
  "Sans alcool": /\bvin\b|biere|cognac|rhum|marsala|porto\b/,
};
const OEUF_VISIBLE = /omelette|shakshuka|tortilla (espagnole|de pommes?)|\boeufs? (durs?|mollets?|poches?|au plat|brouilles?|entiers?|coques?)|casse[rz]? (les|un|deux|des|l'|\d)/;

// Appareils qui cuisent presque seuls : quand la personne en a, les plats se font dedans et les plaques ne servent que d'appoint.
const MACHINES = {
  cookeo: "Cookeo : dorer puis cuisson sous pression (compter 10 min de montée en pression dans \"min\" du plat) ou vapeur ; toujours au moins 200 ml de liquide sous pression ; idéal pour mijotés, légumes secs, riz ou pâtes cuits avec le plat ; il compte et sonne tout seul, donc \"min\" vaut toujours 0 dans ses étapes",
  mcc: "Monsieur Cuisine : donner température, vitesse et durée à chaque étape ; panier vapeur, plat en sauce, soupe-repas, risotto, dahl ; bol de 3 litres, sens inverse pour ne pas hacher les morceaux",
  thermomix: "Thermomix : donner température, vitesse et durée à chaque étape ; sens inverse pour ne pas hacher les morceaux",
  airfryer: "Air fryer : donner température et durée, dire quand secouer ou retourner ; morceaux en une couche peu serrée, en deux fournées si besoin (comptées dans \"min\" du plat) ; viandes, boulettes, légumes rôtis, gratins en petit plat ; jamais de liquide ni de pâte liquide dans la cuve",
  mijoteuse: "Mijoteuse : durée et puissance",
};
// Ajouté quand la personne écrit « one pot » dans ses goûts et possède un Cookeo.
const ONEPOT = `   - ONE POT : tous les plats au Cookeo sont de vrais one pot. Viande ou légumineuse, légumes ET féculent (pâtes, riz, semoule, pommes de terre, boulgour, lentilles...) cuisent ensemble dans la cuve : aucune casserole, aucun autre appareil, rien à égoutter. "accroche" commence par « One pot : ». Ordre : dorer, verser le liquide et décoller le fond, ajouter le féculent bien couvert de liquide, les légumes par-dessus, coulis ou concentré de tomate en dernier sans remuer. Donne le liquide en ml (environ 1,5 fois le poids du riz, 2 fois celui des pâtes) et un temps sous pression qui convient au féculent : pâtes courtes la moitié du temps du paquet, riz blanc 5 à 7 min, pommes de terre en cubes 6 à 8 min. Viande en petits morceaux pour cuire dans ce même temps. Crème, fromage, épinards et herbes à la fin, hors pression. Pas de légumes secs non trempés dans un plat de 30 min.\n`;
function consigne(p, pr, inv, histo, palier = 1) {
  const eq = P.ASSIETTE[palier - 1];
  const garde = C.nbPlats(p), n = garde + 4, parts = p.portions;
  const equips = p.equip.map(appNom).concat(p.equipAutre ? [p.equipAutre] : []);
  const mach = p.equip.filter(a => MACHINES[a]), apps = mach.length ? mach : p.equip, chacun = Math.floor(n / (mach.length || 1));
  const stock = inv.map(x => `${x.nom || "code " + x.ean} × ${x.qte}, ${x.lieu}`);
  const vus = histo.flatMap(h => (h.plats || []).map(x => x)), t = f => vus.filter(f).map(x => x.titre).slice(0, 14).join(" ; ");
  const aime = t(x => x.note === "encore"), bof = t(x => x.note === "bof"), recents = t(() => true);
  return `Tu es un cuisinier familial français. Propose ${n} dîners au choix, façon box à cuisiner (date : ${auj()}). La personne en gardera ${garde}.

PROFIL
- ${parts} portion${parts > 1 ? "s" : ""} par plat.
- Équipements : ${equips.join(", ")}. Rien d'autre.
- À éviter strictement, même en petite quantité : ${p.eviter.join(", ") || "rien"}${p.eviterAutre ? " ; " + p.eviterAutre : ""}.
- Goûts : ${p.gouts || "non précisés"}.
- Budget : ${p.budget ? p.budget + " € au plus pour " + garde + " plats" : "le plus bas possible"}.
${aime ? "- A adoré : " + aime + ". Un de ces plats peut revenir, les autres peuvent t'inspirer.\n" : ""}${bof ? "- N'a pas aimé : " + bof + ". Rien qui y ressemble.\n" : ""}${recents ? "- Déjà mangé récemment, à ne pas reproposer sauf plat adoré : " + recents + ".\n" : ""}
RÈGLES
1. ${n} plats très différents entre eux (origine, viande ou légumineuse, féculent, légume principal). Tous prêts en 30 minutes MAXIMUM, épluchage et montée en pression compris, sauf 1 seul mijoté plus long ("long": true).
2. 9 ingrédients au plus, hors huile, sel et poivre. Légumes : ${eq.cible} g par portion en moyenne sur la liste, jamais moins de ${eq.cible - 30} g dans un plat ni plus de ${eq.cible + 40} g : la hausse se fait exprès petit à petit, semaine après semaine (la quantité écrite dans "qte" en grammes, féculents, légumes secs et fruits non comptés). Une vraie source de protéines dans chaque plat. Et aussi : ${eq.regle}.
3. ÉCONOMIES, priorité de la personne : le panier le moins cher possible, sans plat triste. Dans la liste des promos, « REMISE » = vraie réduction, « PRIX » = simple prix du prospectus, sans réduction.
   - Bâtis chaque plat autour d'une REMISE, ou d'un PRIX bas au kilo, surtout pour la viande, qui coûte le plus. Compare au kilo : cuisse, haut de cuisse, porc ou dinde plutôt que filet ou viande déjà découpée ; quelques plats aux légumes secs, sans viande. Une remise sur un produit cher n'est pas une bonne affaire.
   - Un lot (« 2e à -60 % », « 2 achetés + 1 offert », « lot de ») se prend en entier : seulement si le produit se garde (épicerie, surgelé, conserve) ou si plusieurs plats le finissent. Jamais pour une seule unité.
   - Réutilise les mêmes produits d'un plat à l'autre (herbes, crème, légumes, épices) pour finir ce qui est entamé. Pas de pot, sauce ou sachet spécial acheté pour un seul plat. Marque du magasin par défaut ; légumes de saison, bruts ou surgelés.
   - "promo": true seulement si le produit exact figure dans une ligne REMISE. Jamais pour une ligne PRIX. "prix" : le prix payé, celui de la liste des promos quand le produit y est, sinon celui des PRIX RELEVÉS, sinon une estimation prudente.
   - Les PRIX RELEVÉS servent à comparer les ingrédients entre eux et à repérer une fausse promo : une REMISE qui laisse le produit au-dessus de son prix habituel, ou plus cher qu'un équivalent relevé, n'en est pas une.
4. "titre" : nom du plat, 45 caractères max, sans superlatif. "court" : le même en 24 caractères max, sans abréviation (« Poulet à l'orange »). "accroche" : ce qu'on a en bouche, 60 caractères max.
5. 3 à 6 étapes dans l'ordre réel des gestes, en tutoyant, claires pour un débutant, 220 caractères max chacune. "r" : réglage exact de l'appareil (programme, température, vitesse, durée), sinon "". "min" : UNIQUEMENT quand ça cuit tout seul et qu'un minuteur sert ; 0 pour éplucher, couper, mélanger. Précise la cuisson à cœur des volailles.
6. Ingrédients : "nom" sans quantité (le même nom exact d'un plat à l'autre pour le même produit), "qte" = ce qu'il faut pour la recette, "achat" = ce qu'on met dans le panier (« 1 barquette de 500 g », « 1 filet de 2 kg »), "rayon" parmi ${RAYONS.map(r => `"${r}"`).join(", ")}, "prix" = prix estimé en euros de "achat". "Placard" = ce que tout le monde a déjà (huile, sel, épices, farine, sucre, ail, vinaigre, moutarde, bouillon).
7. "dessin" : l'ingrédient végétal le plus présent dans le plat, différent pour chaque plat, parmi : ${Object.keys(DESSINS).join(", ")}. Il doit vraiment être dans les ingrédients.
8. Sers-toi d'abord du stock ci-dessous quand il convient.
${mach.length ? `10. APPAREILS : chaque plat est conçu pour cuire dans ${mach.map(appNom).join(" ou ")}, indiqué dans "app"${mach.length > 1 ? `, avec au moins ${chacun} plats pour chacun` : ""}. Un seul appareil par plat de préférence, un second seulement s'il fait gagner du temps (l'accompagnement cuit pendant ce temps). Pas de plat à la poêle ; une casserole uniquement pour cuire des pâtes, du riz ou de la semoule à côté. Nomme l'appareil dans l'étape où il sert, avec un réglage réaliste pour ${parts} portion${parts > 1 ? "s" : ""}.\n${mach.map(a => "   - " + MACHINES[a] + ".").join("\n")}\n${mach.includes("cookeo") && /one[ -]?pot/i.test(p.gouts || "") ? ONEPOT : ""}` : ""}${pr ? "" : "9. Aucune promo disponible cette semaine : choisis des produits de saison bon marché.\n"}
Réponds uniquement par un objet JSON, sans texte autour :
{"plats":[{"titre":"","court":"","accroche":"","app":${apps.map(c => '"' + c + '"').join("|")},"min":25,"long":false,"dessin":"","ing":[{"nom":"","qte":"","achat":"","rayon":"","prix":0,"promo":false}],"etapes":[{"t":"","r":"","min":0}]}]}

STOCK DE LA PERSONNE
${stock.length ? stock.join("\n") : "vide"}

PRIX RELEVÉS EN RAYON (vrais prix, au jour indiqué)
${C.resumePrix(p).slice(0, 150).join("\n") || "aucun"}

PROMOS DU MAGASIN${pr ? " (valables jusqu'au " + pr.jusqu + ")" : ""}
${pr ? pr.offres.slice(0, 600).join("\n") : "aucune"}`;
}

const tab = v => Array.isArray(v) ? v : [];
const entier = (v, a, b) => Math.min(b, Math.max(a, Math.round(+v) || 0));
// Coupe au dernier mot entier, sans laisser de petit mot de liaison à la fin.
function couper(t, n) {
  if (t.length <= n) return t;
  return t.slice(0, n + 1).replace(/[\s,;:]+\S*$/, "").replace(/(\s(à|au|aux|de|du|des|et|en|la|le|les|l'|d'|sauce))+$/i, "") || t.slice(0, n);
}
const teinte = h => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), d = M - Math.min(r, g, b);
  if (!d) return 0;
  return ((M === r ? (g - b) / d : M === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360;
};
const ecart = (a, b) => { const d = Math.abs(teinte(a) - teinte(b)); return Math.min(d, 360 - d); };

function nettoyer(j, p) {
  const vus = new Set(), libres = new Set(Object.keys(DESSINS)), rejets = [];
  let plats = tab(j && j.plats).slice(0, 12).map(r => ({
    titre: S(r.titre, 80), court: couper(S(r.court || r.titre, 80), 28), accroche: couper(S(r.accroche, 120), 72),
    app: slug(S(r.app, 20)), min: entier(r.min, 5, 240), long: !!r.long, dessin: slug(S(r.dessin, 20)),
    ing: tab(r.ing).slice(0, 16).map(x => { const rayon = RAYONS.find(k => plat(k) === plat(S(x && x.rayon, 20))) || "Épicerie";
      return { nom: S(x && x.nom, 60), qte: S(x && x.qte, 50), achat: S(x && x.achat, 60), rayon, prix: Math.min(80, Math.max(0, Math.round((+(x && x.prix) || 0) * 100) / 100)), promo: !!(x && x.promo) }; }).filter(x => x.nom),
    etapes: tab(r.etapes).slice(0, 8).map(e => ({ t: S(e && e.t, 420), r: S(e && e.r, 140), min: entier(e && e.min, 0, 240) })).filter(e => e.t),
  })).filter(r => {
    if (!r.titre || r.ing.length < 2 || !r.etapes.length || vus.has(slug(r.titre))) return false;
    vus.add(slug(r.titre));
    const texte = plat([r.titre, r.accroche, ...r.ing.map(x => x.nom)].join(" | ")), tout = plat(texte + " " + r.etapes.map(e => e.t).join(" "));
    const faute = p.eviter.find(k => INTERDITS[k] && INTERDITS[k].test(texte)) || (/oeuf/.test(plat(p.eviterAutre)) && OEUF_VISIBLE.test(tout) && /\boeufs?\b|omelette|shakshuka|tortilla (espagnole|de pommes?)/.test(tout) ? "œufs visibles" : "");
    if (faute) { rejets.push(r.titre + " (" + faute + ")"); return false; }
    if (!p.equip.includes(r.app)) { if (p.equipAutre) r.app = "autre"; else { rejets.push(r.titre + " (appareil " + r.app + ")"); return false; } }
    if (r.min > 35) r.long = true;
    return true;
  });
  if (rejets.length) console.error("Plats retirés : " + rejets.join(" ; "));
  // Un dessin par plat : celui choisi s'il est bien dans la recette, sinon le premier ingrédient dessiné encore libre.
  const dans = (r, k) => r.ing.some(x => DESSINS[k][1].test(plat(x.nom)));
  // L'ingrédient nommé dans le titre passe avant : « Poulet à l'orange » montre une orange.
  for (const r of plats) { const k = Object.keys(DESSINS).find(k => DESSINS[k][1].test(plat(r.court || r.titre)) && dans(r, k)); if (k) r.dessin = k; }
  for (const r of plats) { if (DESSINS[r.dessin] && libres.has(r.dessin) && dans(r, r.dessin)) libres.delete(r.dessin); else r.dessin = ""; }
  for (const r of plats) if (!r.dessin) {
    r.dessin = [...libres].find(k => r.ing.some(x => x.rayon !== "Placard" && DESSINS[k][1].test(plat(x.nom)))) || [...libres].find(k => dans(r, k)) || Object.keys(DESSINS).find(k => dans(r, k)) || "oignon";
    libres.delete(r.dessin);
  }
  plats.forEach(r => { r.couleur = DESSINS[r.dessin][0]; });
  plats = plats.slice(0, C.nbPlats(p) + 4);
  if (plats.length < C.nbPlats(p) + 1) throw { code: "format", msg: plats.length + " plat(s) utilisable(s)" };
  // Deux écrans qui se suivent n'ont jamais des couleurs voisines, tant que c'est possible.
  const file = plats.splice(Math.max(0, plats.findIndex(x => !x.long)), 1);
  while (plats.length) {
    const d = file[file.length - 1].couleur;
    plats.sort((a, b) => ecart(d, b.couleur) - ecart(d, a.couleur));
    const i = plats.findIndex(x => !x.long); file.push(plats.splice(i < 0 || file.length > 3 ? 0 : i, 1)[0]);
  }
  return file;
}

function appelClaude(txt) {
  const neutre = fs.mkdtempSync(path.join(os.tmpdir(), "courses-"));
  try {
    const r = spawnSync(CLAUDE, ["-p", "--model", "sonnet", "--strict-mcp-config", "--tools", "", "--setting-sources", "", "--no-session-persistence"],
      { input: txt, cwd: neutre, encoding: "utf8", timeout: 6 * 60e3, maxBuffer: 20e6, env: { ...process.env, HOME: process.env.HOME || os.homedir() } });
    if (r.status !== 0) throw { code: "claude", msg: S(r.stderr || (r.error && r.error.message), 300) };
    const t = r.stdout, a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a < 0 || b <= a) throw { code: "format" };
    try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { throw { code: "format" }; }
  } finally { fs.rmSync(neutre, { recursive: true, force: true }); }
}

// Ancien format (7 recettes imposées) : gardé en résumé dans l'historique avant d'être remplacé.
function archiverAncien(id) {
  try {
    const v = C.lire(C.fichier(id, "menu"));
    if (!v || !v.id || !Array.isArray(v.recettes)) return;
    const fh = C.fichier(id, "historique"), h = tab(C.lire(fh)).filter(x => x && x.id !== v.id);
    h.unshift({ id: v.id, cree: v.cree, fin: new Date().toISOString(), magasin: v.magasin, portions: v.portions, nbRecettes: v.recettes.length, titres: v.recettes.map(r => S(r.titre, 90)), budget: v.budget || "" });
    C.ecrire(fh, h.slice(0, 52));
  } catch (e) { console.error(id + " : archivage impossible (" + e.message + ")"); }
}

function composer(id, manuel) {
  const f = C.fichier(id, "compose"), avant = C.etatCompose(id);
  const p = C.lire(C.fichier(id, "profil"));
  if (!p || !p.equip || !p.equip.length || !p.enseigne) return false;
  C.ecrire(f, { ...avant, etat: "en-cours", debut: new Date().toISOString(), msg: "" });
  try {
    const pr = C.promos(p), inv = tab((C.lire(C.fichier(id, "stock")) || {}).items);
    const sem = C.lire(C.fichier(id, "semaine")), suivi = C.lire(C.fichier(id, "suivi")) || {};
    const encours = sem ? [{ plats: sem.plats.map(x => ({ titre: x.titre, note: suivi.semaine === sem.id ? (suivi.notes || {})[slug(x.titre)] || "" : "" })) }] : [];
    const palier = P.assiette(C.lire(C.fichier(id, "historique")), sem, suivi).prochain, mini = P.ASSIETTE[palier - 1].cible - 30;
    const txt = consigne(p, pr, inv, encours.concat(tab(C.lire(C.fichier(id, "historique"))).slice(0, 4)), palier);
    let plats;
    try { plats = nettoyer(appelClaude(txt), p); }
    catch (e) { console.error(id + " : premier essai raté (" + ((e && (e.code || e.message)) || e) + " " + ((e && e.msg) || "") + "), on recommence"); plats = nettoyer(appelClaude(txt), p); }
    // Pas assez de légumes pour le palier : un seul nouvel essai, et on garde la meilleure des deux listes.
    const leg = P.moyenne(plats, p.portions);
    if (leg && leg < mini) {
      console.error(id + " : " + leg + " g de légumes en moyenne, " + mini + " g voulus, on recommence");
      try { const autres = nettoyer(appelClaude(txt), p); if (P.moyenne(autres, p.portions) > leg) plats = autres; } catch (e) { console.error(id + " : second essai raté, première liste gardée"); }
    }
    archiverAncien(id);
    C.ecrire(C.fichier(id, "menu"), { v: 2, palier, id: "m-" + Date.now(), cree: new Date().toISOString(), garde: C.nbPlats(p), portions: p.portions, enseigne: p.enseigne, magasin: p.enseigne + " " + p.ville, jusqu: pr ? pr.jusqu : "", plats });
    C.ecrire(f, { etat: "libre", semaine: avant.semaine, faites: avant.faites + (manuel ? 1 : 0), msg: "", debut: "", fin: new Date().toISOString() });
    return true;
  } catch (e) {
    C.ecrire(f, { ...avant, etat: "erreur", msg: "Les plats n'ont pas pu être préparés.", fin: new Date().toISOString() });
    console.error(id + " : échec (" + (e && (e.code || e.message)) + ") " + ((e && e.msg) || ""));
    return false;
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === "--tous") {
    const dir = path.join(C.DATA, "users");
    const ids = fs.existsSync(dir) ? fs.readdirSync(dir).filter(C.idOk) : [];
    let ok = 0, ko = 0, vides = 0;
    for (const id of ids) {
      const p = C.lire(C.fichier(id, "profil"));
      if (!p || !p.equip || !p.equip.length || !p.enseigne) { vides++; continue; }
      if (composer(id, false)) ok++; else ko++;
    }
    console.log(`${ok} menu(s) composé(s), ${ko} échec(s), ${vides} profil(s) incomplet(s).`);
    process.exit(ko ? 1 : 0);
  } else if (args[0] && C.idOk(args[0])) {
    process.exit(composer(args[0], args.includes("--manuel")) ? 0 : 1);
  } else {
    console.error("Usage : node compose.js <id> [--manuel] | --tous");
    process.exit(2);
  }
}
module.exports = { nettoyer, consigne };
