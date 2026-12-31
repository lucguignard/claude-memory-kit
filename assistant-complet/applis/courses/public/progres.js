// Progression du sport et de l'assiette : calcul pur, partagé par la page, le serveur (rappels) et compose.js (menus).
// Rien n'est stocké comme « palier » : il se recalcule toujours depuis les séances et les semaines de plats réelles.
"use strict";
(function (racine, faire) { if (typeof module === "object" && module.exports) module.exports = faire(); else racine.P = faire(); })(this, () => {
  const EX = {
    marche: { nom: "Marche sur place", s: 1, dit: "Monte bien les genoux, bras souples." },
    bras: { nom: "Cercles de bras", s: 1, dit: "Grands cercles lents, vers l'avant puis vers l'arrière." },
    squat: { nom: "Squats", dit: "Assieds-toi dans le vide, dos droit, talons au sol." },
    pompeplan: { nom: "Pompes sur le plan de travail", dit: "Mains au bord, corps droit. Descends la poitrine, puis repousse." },
    pompegenoux: { nom: "Pompes sur les genoux", dit: "Genoux au sol, dos droit, mains sous les épaules." },
    pompe: { nom: "Pompes", dit: "Corps droit de la tête aux talons. Trop dur ? Pose les genoux." },
    gainagegenoux: { nom: "Gainage sur les genoux", s: 1, dit: "Avant-bras au sol, ventre serré, respire." },
    gainage: { nom: "Gainage", s: 1, dit: "Avant-bras et pointes de pieds au sol, dos plat, respire." },
    pont: { nom: "Ponts", dit: "Sur le dos, pieds à plat : monte les fesses, redescends doucement." },
    fente: { nom: "Fentes", dit: "Un grand pas en avant, genou arrière vers le sol. Change de jambe à chaque fois." },
  };
  const CHAUFFE = [["marche", 30], ["bras", 30]];
  // 12 paliers : d'abord des répétitions, puis un exercice de plus, puis un tour de plus.
  const SPORT = [
    [2, 45, ["squat", 8], ["pompeplan", 6], ["gainagegenoux", 15]],
    [3, 45, ["squat", 8], ["pompeplan", 6], ["gainagegenoux", 15]],
    [3, 45, ["squat", 10], ["pompeplan", 8], ["gainagegenoux", 20]],
    [3, 45, ["squat", 12], ["pompeplan", 10], ["pont", 10], ["gainage", 20]],
    [3, 45, ["squat", 12], ["pompegenoux", 8], ["pont", 12], ["gainage", 25]],
    [3, 40, ["squat", 14], ["pompegenoux", 10], ["pont", 14], ["gainage", 30]],
    [3, 40, ["squat", 12], ["fente", 10], ["pompegenoux", 8], ["pont", 12], ["gainage", 30]],
    [3, 40, ["squat", 15], ["fente", 12], ["pompegenoux", 10], ["pont", 15], ["gainage", 30]],
    [4, 40, ["squat", 12], ["fente", 8], ["pompegenoux", 8], ["pont", 10], ["gainage", 30]],
    [4, 35, ["squat", 14], ["fente", 10], ["pompe", 5], ["pont", 14], ["gainage", 35]],
    [4, 30, ["squat", 15], ["fente", 12], ["pompe", 6], ["pont", 15], ["gainage", 40]],
    [4, 30, ["squat", 16], ["fente", 12], ["pompe", 8], ["pont", 16], ["gainage", 45]],
  ].map(([tours, pause, ...ex]) => ({ tours, pause, ex }));
  const REP = 3.5, PLACE = 10, MAX = SPORT.length;
  const borne = (v, a, b) => Math.min(b, Math.max(a, v));
  const tab = v => Array.isArray(v) ? v : [];
  const secondes = p => { const s = SPORT[p - 1]; return CHAUFFE.reduce((a, x) => a + x[1], 0) + s.tours * s.ex.reduce((a, [k, n]) => a + PLACE + (EX[k].s ? n : n * REP), 0) + (s.tours - 1) * s.pause; };
  const minutes = p => Math.round(secondes(p) / 60);
  // Déroulé d'une séance : une étape par écran.
  function etapes(p) {
    const s = SPORT[p - 1], r = CHAUFFE.map(([k, n]) => ({ k, n, chauffe: 1 }));
    for (let t = 1; t <= s.tours; t++) { for (const [k, n] of s.ex) r.push({ k, n, tour: t }); if (t < s.tours) r.push({ k: "pause", n: s.pause, tour: t }); }
    return r;
  }

  /* Jours : texte AAAA-MM-JJ à l'heure de la personne ; une semaine porte la date de son lundi. */
  const d2 = n => String(n).padStart(2, "0");
  const jour = (d = new Date()) => d.getFullYear() + "-" + d2(d.getMonth() + 1) + "-" + d2(d.getDate());
  const versDate = t => { const [a, m, j] = t.split("-").map(Number); return new Date(a, m - 1, j, 12); };
  const plus = (t, n) => { const d = versDate(t); d.setDate(d.getDate() + n); return jour(d); };
  const numero = t => versDate(t).getDay() || 7; // lundi = 1
  const lundi = t => plus(t, 1 - numero(t));
  const estJour = t => /^\d{4}-\d\d-\d\d$/.test(t || "") && jour(versDate(t)) === t;

  /* Sport. Une semaine tenue fait monter d'un palier ; trop dur fait redescendre ; deux semaines vides de suite aussi. */
  function sport(doc, auj = jour()) {
    const jours = [...new Set(tab(doc && doc.jours).map(Number))].filter(j => j >= 1 && j <= 7).sort((a, b) => a - b);
    const S = tab(doc && doc.seances).filter(x => x && estJour(x.d) && x.d <= auj).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
    const but0 = jours.length || 2, depart = doc && estJour(doc.debut) ? doc.debut : auj;
    const debut = S.length && S[0].d < depart ? S[0].d : depart, cette = lundi(auj);
    const semaines = [];
    let p = 1, vides = 0;
    for (let l = lundi(debut); l <= cette; l = plus(l, 7)) {
      const s = S.filter(x => lundi(x.d) === l), pleins = [...new Set(s.filter(x => x.f >= 1).map(x => x.d))].length;
      const prevus = l === lundi(depart) ? jours.filter(j => plus(l, j - 1) >= depart).length : l < lundi(depart) ? 0 : but0;
      const o = Math.max(1, s.length ? Math.max(...s.map(x => borne(x.o || but0, 1, 7))) : prevus);
      const dur = s.length > 0 && s.every(x => x.r === "dur"), tenue = pleins >= o;
      const w = { lundi: l, p, o, n: pleins, seances: s.length, min: Math.round(s.reduce((a, x) => a + (x.m || 0), 0)), tenue, dur, prevus };
      const avant = p;
      if (dur) p--; else if (tenue) p++;
      if (s.length || !prevus) { if (s.length) vides = 0; } else if (++vides % 2 === 0) p--;
      p = borne(p, 1, MAX);
      w.apres = p; semaines.push(w);
      if (l === cette) p = avant;
    }
    const w = semaines[semaines.length - 1] || { lundi: cette, p: 1, o: but0, n: 0, seances: 0, min: 0, apres: 1, prevus: 0 };
    const faitAuj = S.some(x => x.d === auj);
    let prochain = "";
    for (let i = faitAuj ? 1 : 0; i < 15 && !prochain; i++) { const t = plus(auj, i); if (t >= depart && jours.includes(numero(t))) prochain = t; }
    if (!prochain && jours.length) for (let i = 0; i < 8 && !prochain; i++) { const t = plus(depart, i); if (jours.includes(numero(t))) prochain = t; }
    return { palier: w.p, demain: w.apres, objectif: w.o, faites: w.n, semaine: w, semaines, faitAuj, prochain, total: S.length };
  }
  // Suite si le rythme est tenu : un palier par semaine, jusqu'au dernier.
  function suiteSport(s, seancesParSemaine, max = 26) {
    const r = []; let p = s.palier, l = s.semaine.lundi;
    // Reprise pas encore commencée : la courbe part de la première semaine prévue.
    if (!s.semaine.prevus && !s.semaine.tenue && s.prochain) {
      for (l = lundi(s.prochain), p = s.demain; r.length < max; l = plus(l, 7), p++) { r.push({ lundi: l, p, min: minutes(p) * seancesParSemaine }); if (p >= MAX) break; }
      return r;
    }
    r.push({ lundi: l, p, min: minutes(p) * s.objectif });
    p = s.semaine.tenue || s.faites < s.objectif ? Math.min(MAX, p + 1) : s.demain;
    for (let i = 1; i < max; i++) { l = plus(l, 7); r.push({ lundi: l, p, min: minutes(p) * seancesParSemaine }); if (p === MAX) break; p++; }
    return r;
  }

  /* Assiette : 6 paliers. « cible » = grammes de légumes par personne et par dîner, en moyenne sur la semaine. */
  const ASSIETTE = [
    { cible: 250, neuf: "Des légumes dans chaque dîner", regle: "féculent en quantité modérée (70 g secs par portion au plus) ; au moins 2 plats sans viande sur la liste ; charcuterie et plats en sauce riche : 2 plats au plus" },
    { cible: 260, neuf: "Un seul plat riche dans le choix", regle: "féculent 70 g secs par portion au plus ; au moins 2 plats sans viande ; charcuterie et plats en sauce riche : 1 plat au plus" },
    { cible: 270, neuf: "Des légumes secs", regle: "féculent 65 g secs par portion au plus ; au moins 2 plats sans viande ; au moins 2 plats avec lentilles, pois chiches ou haricots ; charcuterie et plats en sauce riche : 1 plat au plus" },
    { cible: 280, neuf: "Des féculents complets", regle: "féculent 65 g secs par portion au plus, complet ou semi-complet dans au moins 2 plats ; au moins 2 plats avec légumes secs ; au moins 2 plats sans viande ; charcuterie et plats en sauce riche : 1 plat au plus" },
    { cible: 290, neuf: "Un plat sans viande de plus", regle: "féculent 60 g secs par portion au plus, complet ou semi-complet dans au moins 3 plats ; au moins 2 plats avec légumes secs ; au moins 3 plats sans viande ; charcuterie et plats en sauce riche : 1 plat au plus" },
    { cible: 300, neuf: "La moitié de l'assiette en légumes, partout", regle: "féculent 60 g secs par portion au plus, complet ou semi-complet dans au moins 3 plats ; au moins 3 plats avec légumes secs ; au moins 3 plats sans viande ; aucune charcuterie, aucun plat en sauce riche" },
  ];
  const sansAccent = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const PAS_LEGUME = /pommes? de terre|grenaille|patate|citron|orange|pamplemousse|pommes?\b|poires?\b|mangue|raisin|\bail\b|gingembre|persil|coriandre|basilic|menthe|ciboulette|aneth|thym|romarin|laurier|herbe|citronnelle|piment|lentille|pois chiche|pois casse|haricots? (rouge|blanc)|coco\b|mogette|tofu|frites?|noix|amande|poisson|poulet|crevette/;
  const PIECES = [[/oignon/, 100], [/echalote/, 30], [/carotte/, 100], [/poireau/, 150], [/courgette/, 200], [/poivron/, 180], [/tomates? cerise/, 15], [/tomate/, 110], [/aubergine/, 250], [/fenouil/, 250], [/brocoli|chou/, 500], [/navet/, 120], [/betterave/, 150], [/avocat/, 140], [/concombre/, 300], [/courge(?!tte)|butternut|potimarron/, 900], [/salade|laitue|scarole/, 250], [/epinard|blette/, 400], [/radis/, 200], [/celeri/, 80]];
  function grammes(nom, q) {
    const t = sansAccent(q).replace(",", "."), kg = t.match(/([\d.]+)\s*kg\b/), g = t.match(/([\d.]+)\s*g\b/);
    if (kg) return +kg[1] * 1000 || 0;
    if (g) return +g[1] || 0;
    const f = t.match(/(\d+)\s*\/\s*(\d+)/), n = f ? f[1] / f[2] : parseFloat(t), u = (PIECES.find(x => x[0].test(nom)) || [0, 0])[1];
    return n > 0 && n < 50 && !/cuill|pinc|brin|cl\b|ml\b/.test(t) ? n * u : 0;
  }
  const legumes = (plat, portions) => Math.round(tab(plat && plat.ing).reduce((a, x) => {
    const nom = sansAccent(x.nom), ok = /legume|surgele/.test(sansAccent(x.rayon)) || /tomates? (concassee|pelee|en des)|pulpe de tomate/.test(nom);
    return ok && !PAS_LEGUME.test(nom) ? a + grammes(nom, x.qte) : a;
  }, 0) / Math.max(1, +portions || 1));
  const moyenne = (plats, portions) => tab(plats).length ? Math.round(plats.reduce((a, x) => a + legumes(x, portions), 0) / plats.length) : 0;
  // Une série de dîners compte quand au moins 60 % des plats gardés ont été cuisinés ; une montée par semaine au plus, jamais de baisse.
  function assiette(historique, semaine, suivi) {
    const H = tab(historique).filter(h => h && Array.isArray(h.plats) && h.plats.length && h.cree).map(h => ({ cree: h.cree, leg: +h.leg || 0, n: h.plats.length, faits: h.plats.filter(x => x && x.fait).length })).sort((a, b) => new Date(a.cree) - new Date(b.cree));
    if (semaine && tab(semaine.plats).length) H.push({ cree: semaine.cree, leg: moyenne(semaine.plats, semaine.portions), n: semaine.plats.length, faits: suivi && suivi.semaine === semaine.id ? Math.min(semaine.plats.length, tab(suivi.faits).length) : 0, encours: 1 });
    let p = 1, vue = "";
    const semaines = H.map(h => {
      const l = lundi(jour(new Date(h.cree))), tenue = h.faits >= Math.ceil(h.n * .6), w = { ...h, lundi: l, p, tenue, faut: Math.ceil(h.n * .6) };
      if (tenue && vue !== l) { p = Math.min(ASSIETTE.length, p + 1); vue = l; }
      return w;
    });
    const w = semaines[semaines.length - 1];
    return { palier: w && w.encours ? w.p : p, prochain: p, semaines, encours: w && w.encours ? w : null };
  }
  function suiteAssiette(a, auj = jour()) {
    const r = []; let p = a.palier, l = a.encours ? a.encours.lundi : lundi(auj);
    r.push({ lundi: l, p, leg: a.encours && a.encours.leg || ASSIETTE[p - 1].cible });
    // Une semaine déjà au-dessus de la cible ne fait pas redescendre la suite.
    while (p < ASSIETTE.length) { p++; l = plus(l, 7); r.push({ lundi: l, p, leg: Math.max(ASSIETTE[p - 1].cible, r[r.length - 1].leg) }); }
    return r;
  }
  return { EX, SPORT, ASSIETTE, MAX, secondes, minutes, etapes, jour, versDate, plus, numero, lundi, estJour, sport, suiteSport, grammes, legumes, moyenne, assiette, suiteAssiette };
});
