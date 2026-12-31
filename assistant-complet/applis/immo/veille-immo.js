// Veille appart (cron 6 h 40) : annonces de vente d'appartements dans ta ville (criteres.json) via l'API publique de Bien'ici
// (qui regroupe la plupart des agences ; Leboncoin, SeLoger et PAP bloquent les robots).
// Garde celles qui tiennent dans le budget, calcule la mensualité,
// repère les nouvelles et les baisses de prix, choisit un florilège. Aucun appel à Claude : zéro token.
const fs = require('fs');
const path = require('path');

const ici = __dirname;
const critere = JSON.parse(fs.readFileSync(path.join(ici, 'criteres.json'), 'utf8'));
const prefixe = new RegExp('^' + critere.ville + ' - ', 'i');
const dossier = path.join(ici, 'data');
fs.mkdirSync(dossier, { recursive: true });
const fichierVues = path.join(dossier, 'vues.json');
const lire = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const jour = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });

// Mensualité d'un prêt amortissable + assurance sur le capital initial.
function mensualite(capital) {
  const r = critere.taux / 12, n = critere.duree_ans * 12;
  return capital * (r / (1 - Math.pow(1 + r, -n)) + critere.assurance / 12);
}

// ——— Analyse du marché dans le temps (pépites) ———
// historique.json : chaque annonce de la ville vue un jour, avec son prix au fil du temps (début, fin, baisses).
// tendance.json : un point par jour (nombre d'annonces, médiane €/m², annonces disparues et leur durée en ligne).
// Une annonce est jugée contre deux références :
//  1. les annonces comparables des 90 derniers jours (même secteur, surface ±30 %), qui s'enrichissent chaque jour ;
//  2. les ventes réellement signées (DVF, data/dvf.json, mis à jour par dvf-maj.js) sur les 24 derniers mois publiés.
const JOUR = 864e5;
const ecartJours = (a, b) => Math.round((new Date(a) - new Date(b)) / JOUR);
function distance(a, b) { // mètres, approximation plane suffisante à l'échelle d'une ville
  const x = (b.lon - a.lon) * Math.cos((a.lat + b.lat) / 2 * Math.PI / 180), y = b.lat - a.lat;
  return Math.sqrt(x * x + y * y) * 111320;
}
const mediane = l => { const t = l.slice().sort((x, y) => x - y); return t.length ? t[Math.floor(t.length / 2)] : null; };

function suivreMarche(annonces) {
  const fH = path.join(dossier, 'historique.json'), fT = path.join(dossier, 'tendance.json');
  const histo = lire(fH, {}), tendance = lire(fT, []);
  const dernier = tendance.length ? tendance.at(-1).date : null;
  const vusAujourdhui = new Set();
  for (const a of annonces) {
    if (!a.price || !a.surfaceArea) continue;
    vusAujourdhui.add(a.id);
    const pos = a.blurInfo && a.blurInfo.position;
    const h = histo[a.id] ||= { debut: jour, prix: [] };
    Object.assign(h, {
      fin: jour, s: Math.round(a.surfaceArea), p: a.roomsQuantity || null, neuf: !!a.newProperty, dpe: a.energyClassification || null,
      q: (a.district && a.district.name || '').replace(prefixe, ''),
      lat: pos ? +pos.lat.toFixed(5) : null, lon: pos ? +pos.lon.toFixed(5) : null, precis: !!(a.blurInfo && a.blurInfo.radius <= 300),
    });
    if (!h.prix.length || h.prix.at(-1)[1] !== a.price) h.prix.push([jour, a.price]);
  }
  // Disparues depuis le dernier passage : vendues (ou retirées). Leur durée en ligne mesure la vitesse du marché.
  const disparues = dernier && dernier !== jour ? Object.values(histo).filter(h => h.fin === dernier) : [];
  for (const [id, h] of Object.entries(histo)) if (ecartJours(jour, h.fin) > 400) delete histo[id];
  const pm2 = h => h.prix.at(-1)[1] / h.s;
  const actives = Object.values(histo).filter(h => h.fin === jour && !h.neuf);
  const point = {
    date: jour, annonces: actives.length, mediane_m2: Math.round(mediane(actives.map(pm2)) || 0),
    disparues: disparues.length, duree_disparues: mediane(disparues.map(h => ecartJours(h.fin, h.debut))),
  };
  const t = tendance.filter(x => x.date !== jour).concat(point);
  fs.writeFileSync(fH, JSON.stringify(histo));
  fs.writeFileSync(fT, JSON.stringify(t));

  // Ventes DVF des 24 derniers mois publiés.
  const dvfBrut = lire(path.join(dossier, 'dvf.json'), []);
  const finDvf = dvfBrut.length ? dvfBrut.at(-1)[0] : null;
  const dvf = dvfBrut.filter(r => ecartJours(finDvf, r[0]) <= 730).map(r => ({ date: r[0], m2: r[1] / r[2], s: r[2], lat: r[4], lon: r[5] }));
  // Annonces des 90 derniers jours (dernier prix connu), anciennes seulement.
  const refAnnonces = Object.entries(histo).filter(([, h]) => !h.neuf && h.lat && ecartJours(jour, h.fin) <= 90)
    .map(([id, h]) => ({ id, m2: pm2(h), s: h.s, lat: h.lat, lon: h.lon, q: h.q, p: h.prix.at(-1)[1] }));
  const il90 = t.filter(x => ecartJours(jour, x.date) <= 90);
  return {
    histo, dvf, refAnnonces,
    resume: {
      annonces_actives: actives.length, mediane_m2: point.mediane_m2, jours_suivis: t.length, depuis: t[0].date,
      mediane_m2_il_y_a_90j: il90.length > 1 ? il90[0].mediane_m2 : null,
      disparues_90j: il90.reduce((n, x) => n + x.disparues, 0),
      duree_mediane_en_ligne: mediane(il90.filter(x => x.duree_disparues != null).map(x => x.duree_disparues)),
      dvf_ventes: dvf.length, dvf_periode: dvf.length ? `${dvf[0].date.slice(0, 7)} → ${finDvf.slice(0, 7)}` : null,
      dvf_mediane_m2: Math.round(mediane(dvf.map(r => r.m2)) || 0),
    },
  };
}

// Compare un bien à ses voisins comparables : on élargit le rayon jusqu'à avoir assez de points.
function comparer(b, liste, minimum) {
  for (const rayon of [500, 800, 1200, 2000]) {
    const comp = liste.filter(c => c.id !== b.id && c.s >= b.surface * 0.7 && c.s <= b.surface * 1.3 && distance(b, c) <= rayon);
    if (comp.length >= minimum) {
      const med = mediane(comp.map(c => c.m2));
      return { n: comp.length, rayon, mediane_m2: Math.round(med), ecart: Math.round((b.prix_m2 - med) / med * 100),
        rang: Math.round(comp.filter(c => c.m2 < b.prix_m2).length / comp.length * 100) };
    }
  }
  return null;
}

function jugerPrix(b, marche) {
  const h = marche.histo[b.id];
  // Durée en ligne : date de publication si l'annonce la donne, sinon premier jour où le suivi l'a vue
  // (inconnue pour celles déjà en ligne au démarrage du suivi).
  const debut = b.publie > '2000' && (!h || b.publie < h.debut) ? b.publie : h && h.debut > marche.resume.depuis ? h.debut : null;
  const res = { en_ligne_j: debut ? ecartJours(jour, debut) : null, nb_baisses: h ? h.prix.length - 1 : 0 };
  if (!b.lat || b.neuf) return Object.assign(res, { verdict: null });
  // Un même appartement chez plusieurs agences compterait plusieurs fois : on dédoublonne par surface + prix.
  const vus = new Set();
  const annoncesUniques = marche.refAnnonces.filter(c => { const k = `${c.s}|${c.p}`; if (vus.has(k)) return false; vus.add(k); return true; });
  const vsAnnonces = comparer(b, annoncesUniques, 8);
  const vsVentes = comparer(b, marche.dvf, 15);
  let verdict = null;
  const handicap = b.travaux || ['F', 'G'].includes(b.dpe);
  // Le budget ne retient que des biens déjà bon marché : on juge donc au rang (percentile) parmi les comparables,
  // pas seulement à l'écart à la médiane, pour garder la pépite rare (calibré le 2026-11-14 : ~2 sur 40).
  const rA = vsAnnonces ? vsAnnonces.rang : 50, rV = vsVentes ? vsVentes.rang : 50;
  if (vsAnnonces && vsVentes && rA <= 10 && rV <= 20 && vsVentes.ecart <= -10 && b.precis && !handicap) verdict = 'pepite';
  else if ((rA <= 20 && (!vsVentes || vsVentes.ecart <= 0)) || rV <= 15) verdict = handicap ? 'decote' : 'bon';
  else if (rA >= 70 || (vsVentes && vsVentes.ecart >= 20)) verdict = 'cher';
  return Object.assign(res, { vs_annonces: vsAnnonces, vs_ventes: vsVentes, verdict });
}

async function page(from) {
  const filtres = {
    // Tout le marché (pas seulement le budget) : il sert de référence pour repérer les pépites.
    size: 100, from, filterType: 'buy', propertyType: ['flat'], sortBy: 'publicationDate', sortOrder: 'desc', onTheMarket: [true],
    zoneIdsByTypes: { zoneIds: critere.zones },
  };
  const url = 'https://www.bienici.com/realEstateAds.json?filters=' + encodeURIComponent(JSON.stringify(filtres));
  const rep = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (veille perso)' }, signal: AbortSignal.timeout(30000) });
  if (!rep.ok) throw new Error(`Bien'ici a répondu ${rep.status}`);
  return rep.json();
}

(async () => {
  let annonces = [];
  for (let from = 0; from < 3000; from += 100) {
    const p = await page(from);
    annonces.push(...p.realEstateAds);
    if (annonces.length >= p.total || !p.realEstateAds.length) break;
  }
  const vues = lire(fichierVues, {});
  const marche = suivreMarche(annonces);
  const exclus = new RegExp(critere.mots_exclus.join('|'), 'i');

  let biens = annonces
    .filter(a => a.price && a.surfaceArea && a.price <= critere.prix_max && a.surfaceArea >= critere.surface_min && !exclus.test(`${a.title} ${a.description}`))
    .map(a => {
      const frais = a.newProperty ? critere.frais_neuf : critere.frais_ancien;
      const m = Math.round(mensualite(a.price * (1 + frais)));
      const charges = a.annualCondominiumFees ? Math.round(a.annualCondominiumFees / 12) : null;
      const avant = vues[a.id];
      return {
        id: a.id, titre: a.title, prix: a.price, surface: Math.round(a.surfaceArea), pieces: a.roomsQuantity,
        chambres: a.bedroomsQuantity, quartier: (a.district && a.district.name || '').replace(prefixe, ''),
        etage: a.floor, ascenseur: a.hasElevator, dpe: a.energyClassification, neuf: !!a.newProperty,
        prix_m2: Math.round(a.price / a.surfaceArea), mensualite: m, charges, cout_mois: m + (charges || 0),
        photo: a.photos && a.photos[0] && a.photos[0].url, lien: `https://www.bienici.com/annonce/${a.id}`,
        vendeur: a.accountType === 'agency' ? 'agence' : 'particulier', publie: (a.publicationDate || '').slice(0, 10),
        nouveau: !avant, baisse: avant && a.price < avant.prix ? avant.prix - a.price : 0,
        travaux: /travaux|à rénover|a renover|rafra[iî]chi|à r[ée]nover|r[ée]novation compl/i.test(a.description || ''),
        sureleve: /sur[ée]lev/i.test(a.description || '') && !/rez[- ]de[- ]chauss[ée]e\s+sur[ée]lev/i.test(a.description || ''),
        rdc_texte: /rez[- ]de[- ]chauss[ée]e|\brdc\b|plain[- ]pied/i.test(`${a.title} ${a.description}`),
        lat: a.blurInfo && a.blurInfo.position && a.blurInfo.position.lat, lon: a.blurInfo && a.blurInfo.position && a.blurInfo.position.lon,
        precis: !!(a.blurInfo && a.blurInfo.radius <= 300),
        extrait: (a.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 220),
      };
    })
    .filter(b => b.mensualite <= critere.mensualite_max);

  // Leboncoin : le site bloque le serveur, on lit donc les alertes reçues par mail (lbc-mails.py).
  // Les mails ne donnent ni étage, ni DPE, ni charges, ni position : ces champs restent vides (« à vérifier »).
  try { require('child_process').execFileSync('python3', ['-I', path.join(ici, 'lbc-mails.py')], { stdio: 'inherit', timeout: 120000 }); }
  catch (e) { console.error(`${jour} : lecture des mails Leboncoin impossible — ${e.message}`); }
  const lbc = Object.values(lire(path.join(dossier, 'leboncoin.json'), {}))
    .filter(a => a.type === 'Appartement' && a.prix && a.surface && a.prix <= critere.prix_max && a.surface >= critere.surface_min);
  for (const a of lbc) {
    const m = Math.round(mensualite(a.prix * (1 + critere.frais_ancien)));
    const avant = vues[a.id];
    const memeVille = a.ville.toLowerCase().includes(critere.ville.toLowerCase());
    biens.push({
      id: a.id, titre: `Appartement ${a.pieces || '?'} pièces ${a.surface} m²`, prix: a.prix, surface: a.surface, pieces: a.pieces,
      chambres: a.chambres, quartier: memeVille ? a.quartier : a.ville.replace(/\s*\d{5}$/, ''), etage: null, ascenseur: null, dpe: null,
      neuf: false, prix_m2: Math.round(a.prix / a.surface), mensualite: m, charges: null, cout_mois: m, photo: null, lien: a.lien,
      vendeur: a.pro ? 'agence' : 'particulier', publie: a.premier_mail, source: 'Leboncoin',
      nouveau: !avant, baisse: avant && a.prix < avant.prix ? avant.prix - a.prix : 0, travaux: false, sureleve: false,
      rdc_texte: false, lat: null, lon: null, precis: false,
      extrait: `Leboncoin (alerte mail du ${a.premier_mail})${a.extras.length ? ' · ' + a.extras.join(' · ') : ''} · étage, DPE et charges à vérifier sur l'annonce.`,
    });
  }
  biens = biens.filter(b => b.mensualite <= critere.mensualite_max);

  // Même appartement passé par plusieurs agences : on garde le moins cher.
  const uniques = new Map();
  for (const b of biens) {
    const cle = `${b.quartier}|${b.surface}|${b.pieces}`;
    const deja = uniques.get(cle);
    if (!deja || b.prix < deja.prix) uniques.set(cle, Object.assign(b, { doublons: (deja ? (deja.doublons || 1) : 0) + 1 }));
  }
  biens = [...uniques.values()];

  // Note : prix au m² sous la médiane de SON quartier (sinon de la ville), bonne énergie, charges légères,
  // surface, ascenseur. Comparer au quartier évite de ne remonter que les quartiers les moins chers.
  // Au moins N chambres ; si l'annonce ne les donne pas, N + 1 pièces.
  biens = biens.filter(b => (b.chambres ?? (b.pieces ? b.pieces - 1 : 0)) >= (critere.chambres_min || 0));
  // Étage : jamais de RDC ; 1er seulement s'il est surélevé ; sinon étage_min. Inconnu : gardé sauf RDC dans le texte.
  biens = biens.filter(b => {
    if (b.etage == null) return !b.rdc_texte;
    if (b.etage === 0) return false;
    if (b.etage === 1 && b.etage < (critere.etage_min || 0)) return !!(critere.premier_sureleve_ok && b.sureleve);
    return b.etage >= (critere.etage_min || 0);
  });
  biens = biens.filter(b => !critere.quartiers_exclus.some(q => b.quartier.toLowerCase().includes(q.toLowerCase())));
  const med = l => { const t = l.slice().sort((x, y) => x - y); return t[Math.floor(t.length / 2)] || 1; };
  const medVille = med(biens.map(b => b.prix_m2));
  const parQuartier = {};
  for (const b of biens) (parQuartier[b.quartier] ||= []).push(b.prix_m2);
  for (const b of biens) {
    const ref = parQuartier[b.quartier].length >= 3 ? med(parQuartier[b.quartier]) : medVille;
    b.mediane_quartier = ref;
    let n = 50 + (ref - b.prix_m2) / ref * 100;
    n += { A: 12, B: 10, C: 8, D: 4, E: 0, F: -10, G: -15 }[b.dpe] ?? -3;
    if (b.charges != null) n -= Math.max(0, b.charges - 100) / 10;
    n += Math.min(15, (b.surface - critere.surface_min) / 2);
    if (b.etage >= 3 && !b.ascenseur) n -= 4;
    if (b.baisse) n += 5;
    b.note = Math.round(n);
    b.ecart_quartier = Math.round((b.prix_m2 - ref) / ref * 100);
  }
  for (const b of biens) Object.assign(b, jugerPrix(b, marche));
  biens.sort((x, y) => y.note - x.note);

  const nouveaux = biens.filter(b => b.nouveau || b.baisse);
  const premierPassage = Object.keys(vues).length === 0;
  const florilege = (premierPassage ? biens : nouveaux).slice(0, critere.florilege);

  for (const a of annonces) vues[a.id] = { prix: a.price, vu: (vues[a.id] && vues[a.id].vu) || jour };
  for (const a of lbc) vues[a.id] = { prix: a.prix, vu: (vues[a.id] && vues[a.id].vu) || jour };
  fs.writeFileSync(fichierVues, JSON.stringify(vues));
  fs.writeFileSync(path.join(dossier, `${jour}.json`), JSON.stringify({
    date: jour, source: "Bien'ici + alertes Leboncoin", leboncoin: lbc.length, total_marche: annonces.length, dans_criteres: biens.length,
    nouveaux: nouveaux.length, premier_passage: premierPassage, mediane_m2: medVille, criteres: critere,
    marche: marche.resume, pepites: biens.filter(b => b.verdict === 'pepite').map(b => b.id),
    florilege: florilege.map(b => b.id), biens,
  }, null, 1));
  console.log(`${jour} : ${annonces.length} annonces, ${biens.length} dans les critères, ${nouveaux.length} nouvelles ou en baisse, ${biens.filter(b => b.verdict === 'pepite').length} pépite(s)`);
})().catch(e => { console.error(`${jour} : échec — ${e.message}`); process.exit(1); });
