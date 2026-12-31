const PLAYERS = ["Alix","Camille","Sacha","Noa","Charlie","Eden","Lou","Robin","Maxime","Andréa"];
const COLORS = {
  "Alix":[.85,.1,.1], "Camille":[.1,.35,.85], "Sacha":[.1,.6,.2], "Noa":[.95,.5,0], "Charlie":[.55,.2,.75],
  "Eden":[0,.6,.65], "Lou":[.9,.2,.6], "Robin":[.6,.35,.1], "Maxime":[.45,.6,0], "Andréa":[.15,.2,.5]
};
// Round 1 of each block is drawn by the server (see server.js), stored as DRAWS[block] = { at, games: { key: pairs } }.
const GAME_DEFS = [
  [["rl","Rocket League","PC"],["cr","Clash Royale","Mobile"]],
  [["bo2","Black Ops 2","PC"],["dart","Fléchettes","IRL"]],
  [["fifa","FIFA","PC 3"],["mc","Minecraft","PC"]],
  [["lol","LoL","PC"],["smash","Smash Bros","Switch"]],
  [["cs2","CS2","PC"],["mk","Mario Kart","Switch"]]
];
const BLOCKS = GAME_DEFS.map((gs, b) => ({
  n: b + 1,
  games: gs.map(([key, name, plat], g) => ({ key, name, plat, block: b + 1 }))
}));
const GAMES = BLOCKS.flatMap(b => b.games);

// ---------- Règlement : à adapter, affiché par l'appli, la régie et l'écran géant ----------
// fmt = format des rondes, final = format de la finale quand il diffère ; rules = règles du jeu.
const COMMON_RULES = [
  ["Retard", "5 minutes après l'appel sur l'écran : forfait, victoire à l'adversaire."],
  ["Absent un bloc entier", "Forfait sur tous ses matchs du bloc ; il revient au bloc suivant."],
  ["Panne, déconnexion", "On reprend au score où on en était ; sinon le match est rejoué en entier. 2e panne du même joueur : défaite."],
  ["Abandon", "Quitter un match en cours (rage quit) : défaite."],
  ["Réglages", "2 minutes maximum une fois assis (sensibilité, touches, perso, deck), puis on lance."],
  ["Pause", "Aucune, sauf panne."],
  ["Matériel", "Souris, manette, casque perso autorisés ; sinon le matériel du poste, sans réclamation."],
  ["Choix du poste", "Shifumi : le gagnant choisit son PC ou sa manette."],
  ["Coaching", "Interdit dans la salle des combats. Les cris de la watch room ne comptent pas."],
  ["Résultat", "Déclaré juste après le match. Plus de contestation une fois le match suivant d'un des deux joueurs lancé."],
  ["Litige", "La manche litigieuse est rejouée. Si ça bloque, l'arbitre tranche ; s'il est concerné, un joueur neutre."],
  ["BO3", "2 manches gagnantes. CS2, LoL et Rocket League : un seul match (BO1) pendant les rondes, BO3 en finale."]
];
const GAME_RULES = {
  rl: { fmt: "BO1", final: "BO3", rules: ["1v1, 5 minutes, prolongation si égalité.", "Terrain standard fixe, voiture libre, aucun mutateur."] },
  cr: { fmt: "2 manches gagnantes", rules: ["Combat amical : niveaux de cartes identiques pour les deux.", "Manche nulle (égalité après prolongation) : rejouée.", "Changement de deck autorisé entre les manches."] },
  bo2: { fmt: "1 partie", rules: ["Nuketown, premier à 20 kills.", "Ballista ou DSR uniquement, couteau autorisé, pas d'arme secondaire.", "Accessoires et atouts au choix ; pas de séries de points, pas de grenades ni d'équipement tactique.", "Hardscope autorisé, mais hué."] },
  dart: { fmt: "1 partie", rules: ["301 sans double, 3 fléchettes par tour ; le plus proche du centre en un lancer commence.", "Dépasser zéro : tour annulé, retour au score d'avant.", "Après 10 tours, le plus bas restant gagne ; égalité : un lancer au centre, le plus proche gagne.", "Fléchette tombée ou rebondie : 0, pas relancée ; sur un fil : le segment où elle est plantée.", "Ligne de tir à 2,37 m de la cible. L'adversaire compte les points à voix haute."] },
  fifa: { fmt: "1 match", rules: ["Mi-temps de 4 minutes ; égalité : prolongation, puis tirs au but (à régler avant de lancer).", "Équipes libres (clubs ou sélections), même équipe autorisée, pas d'Ultimate Team.", "Niveau, caméra et assistances libres."] },
  mc: { fmt: "2 manches gagnantes", rules: ["Version 26.3 du jeu sur tous les PC, comptes gratuits acceptés ; arène unique, la même pour tous les duels.", "Kit : armure complète en fer, épée en fer, arc + 32 flèches, 16 steaks. Pas de bouclier, aucun enchantement.", "Régénération lente : un demi-cœur toutes les 6 secondes, si la barre de faim est presque pleine.", "Mort dans le vide ou la lave : manche perdue."] },
  lol: { fmt: "BO1", final: "BO3", rules: ["1v1 sur l'Abîme hurlant : premier à 3 kills ou à la 1re tourelle détruite (peu importe qui l'achève).", "Toute mort compte, tourelle et sbires compris.", "Choix à l'aveugle, même champion autorisé, sorts d'invocateur libres."] },
  smash: { fmt: "2 manches gagnantes", rules: ["3 vies, 7 minutes, sans objets, jauge de Smash final désactivée, aléas de terrain désactivés.", "1re manche sur Champ de bataille ; ensuite le perdant choisit : Champ de bataille, Destination finale ou Smashville.", "Seul le perdant peut changer de personnage.", "Au temps : le plus de vies gagne, puis le moins de dégâts."] },
  cs2: { fmt: "BO1", final: "BO3", rules: ["aim_map, premier à 10 kills.", "AK-47 seule, gilet et casque, pas de grenades.", "Suicide ou chute : pas de point pour l'adversaire.", "Le PC 1 héberge ; la carte est la même sur les 2 PC."] },
  mk: { fmt: "2 courses gagnantes sur 3", rules: ["150cc, tous les ordinateurs en course, objets normaux ; gagner une course = finir devant l'autre.", "Aides à la conduite interdites.", "Shifumi : le gagnant choisit la 1re course, l'autre la 2e, la 3e avec l'option Aléatoire. Jamais deux fois la même course."] }
};
// "BO1 · finale en BO3" or the single format.
const gameFormat = (key, final) => { const r = GAME_RULES[key]; return final && r.final ? r.final : r.final ? `${r.fmt} · finale en ${r.final}` : r.fmt; };
const PTS_WIN = 5, PTS_FINAL = 5;
// Roi : chaque joueur choisit une fois pour toutes le jeu dont il se dit le roi.
// Sur ce jeu (finale comprise), une victoire rapporte 8 au lieu de 5, une défaite coûte 3 au lieu de 0.
const KING_WIN = 8, KING_LOSS = -3;

// Effectif du tournoi : les 10 par défaut ; la régie peut retirer 1 ou 2 joueurs avant le tirage du bloc 1.
// À effectif impair, à chaque ronde un joueur est exempt : il marque une victoire (5 points, sans effet de roi).
let ROSTER = PLAYERS.slice();
function setRoster(out = []) { ROSTER = PLAYERS.filter(p => !out.includes(p)); return ROSTER; }
const roster = () => ROSTER;
const perRound = () => Math.floor(ROSTER.length / 2);
const matchesPerGame = () => 3 * perRound() + 1;
const totalMatches = () => GAMES.length * matchesPerGame();

const pidx = p => PLAYERS.indexOf(p);
const pairKey = (a, b) => [a, b].sort().join("|");

// Rounds 2-3: highest record first, each player meets the next-ranked one not yet faced;
// backtracking keeps it rematch-free, and an odd score group naturally floats its last player down.
function swissPair(order, played) {
  if (!order.length) return [];
  const [a, ...rest] = order;
  for (let i = 0; i < rest.length; i++) {
    const b = rest[i];
    if (played.has(pairKey(a, b))) continue;
    const sub = swissPair(rest.filter((_, j) => j !== i), played);
    if (sub) return [[a, b], ...sub];
  }
  return null;
}

// A bye counts as a win (it also feeds the Buchholz of the bye player's opponents).
function tally(matches, byes = []) {
  const wins = {}, opps = {};
  ROSTER.forEach(p => { wins[p] = 0; opps[p] = []; });
  for (const m of matches) {
    opps[m.a].push(m.b); opps[m.b].push(m.a);
    if (m.winner) wins[m.winner]++;
  }
  byes.forEach(p => { if (p in wins) wins[p]++; });
  const bh = {};
  ROSTER.forEach(p => { bh[p] = opps[p].reduce((s, o) => s + wins[o], 0); });
  return { wins, bh };
}

// Sort by wins then Buchholz; a two-way tie is settled by head-to-head if they met.
// Anything still level is flagged `tie` so the page can call a decider match.
function rank(matches, byes = []) {
  const { wins, bh } = tally(matches, byes);
  const h2h = {};
  for (const m of matches) if (m.winner) h2h[pairKey(m.a, m.b)] = m.winner;
  const groups = {};
  ROSTER.forEach(p => { (groups[wins[p] + ":" + bh[p]] ||= []).push(p); });
  const rows = [];
  Object.values(groups)
    .sort((g1, g2) => wins[g2[0]] - wins[g1[0]] || bh[g2[0]] - bh[g1[0]])
    .forEach(g => {
      g.sort((a, b) => pidx(a) - pidx(b));
      let tie = g.length > 1;
      if (g.length === 2) {
        const w = h2h[pairKey(g[0], g[1])];
        if (w) { tie = false; if (w === g[1]) g.reverse(); }
      }
      g.forEach(p => rows.push({ p, wins: wins[p], bh: bh[p], tie, group: g }));
    });
  return rows;
}

function readMatch(R, id, a, b) {
  const d = R[id];
  const ok = d && ((d.a === a && d.b === b) || (d.a === b && d.b === a)) && (d.winner === a || d.winner === b);
  return { id, a, b, winner: ok ? d.winner : null, stale: !!d && !ok };
}

// Bye for rounds 2-3 (odd roster): never twice in the same game; first the fewest byes in earlier blocks
// (prior), then the lowest-ranked. Only earlier, finished blocks count, so a bye never changes once played.
function pairWithBye(order, played, had, prior) {
  if (order.length % 2 === 0) return { pairs: swissPair(order, played), bye: null };
  const cands = order.map((p, i) => ({ p, i })).filter(x => !had.has(x.p))
    .sort((x, y) => (prior[x.p] || 0) - (prior[y.p] || 0) || y.i - x.i);
  for (const { p } of cands) {
    const pairs = swissPair(order.filter(x => x !== p), played);
    if (pairs) return { pairs, bye: p };
  }
  return { pairs: null, bye: null };
}

function computeGame(g, R, KINGS = {}, DRAWS = {}, prior = {}) {
  const rounds = [], all = [], played = new Set(), byes = [];
  let pairs = DRAWS[g.block] && DRAWS[g.block].games[g.key] || null;
  // Round 1 bye: whoever the draw left out.
  let bye = pairs ? ROSTER.find(p => !pairs.some(pr => pr.includes(p))) || null : null;
  for (let r = 1; r <= 3; r++) {
    if (!pairs) { rounds.push({ r, matches: null, complete: false, bye: null }); continue; }
    const matches = pairs.map(([a, b], i) => readMatch(R, `${g.key}-r${r}-m${i + 1}`, a, b));
    matches.forEach(m => { played.add(pairKey(m.a, m.b)); all.push(m); });
    const complete = matches.every(m => m.winner);
    if (bye && complete) byes.push(bye);   // the bye's win (and its 5 points) counts once the round is over
    rounds.push({ r, matches, complete, bye });
    pairs = null; bye = null;
    if (complete && r < 3) {
      const order = rank(all, byes).map(x => x.p);
      ({ pairs, bye } = pairWithBye(order, played, new Set(byes), prior));
    }
  }
  const standings = rank(all, byes);
  let final = null, decider = null;
  if (rounds[2].complete) {
    let top = standings.slice(0, 2).map(x => x.p);
    const second = standings[1];
    if (second.tie && second.group.includes(standings[2].p)) {
      const pool = second.group.filter(p => standings.findIndex(x => x.p === p) >= 1);
      const tb = R[`${g.key}-tb`];
      const chosen = tb && pool.includes(tb.winner) && tb.pool === pool.slice().sort().join("|") ? tb.winner : null;
      decider = { id: `${g.key}-tb`, pool, winner: chosen };
      top = chosen ? [standings[0].p, chosen] : null;
    }
    if (top) final = readMatch(R, `${g.key}-final`, top[0], top[1]);
  }
  const pts = {};
  ROSTER.forEach(p => { pts[p] = 0; });
  byes.forEach(p => { pts[p] += PTS_WIN; });
  const king = p => KINGS[p] === g.key;
  all.concat(final ? [final] : []).forEach(m => {
    if (!m.winner) return;
    const lo = m.winner === m.a ? m.b : m.a;
    pts[m.winner] += king(m.winner) ? KING_WIN : PTS_WIN;
    if (king(lo)) pts[lo] += KING_LOSS;
  });
  if (final && final.winner) pts[final.winner] += PTS_FINAL;
  const done = !!(final && final.winner);
  return { game: g, rounds, standings, final, decider, pts, done, byes, stale: all.filter(m => m.stale).concat(final && final.stale ? [final] : []) };
}

// Byes per player in the games of blocks before `block` (all finished by the time `block` is drawn).
function byeCounts(games, block) {
  const c = {};
  games.filter(G => G.game.block < block).forEach(G => G.byes.forEach(p => { c[p] = (c[p] || 0) + 1; }));
  return c;
}

function computeAll(R, KINGS = {}, DRAWS = {}) {
  const games = [];
  for (const b of BLOCKS) {
    // Also count the round-1 byes of this block (fixed by its draw), so the two games spread their byes apart.
    const prior = byeCounts(games, b.n), d = DRAWS[b.n];
    if (d) b.games.forEach(g => { const ps = d.games[g.key] || []; ROSTER.filter(p => !ps.some(pr => pr.includes(p))).forEach(p => { prior[p] = (prior[p] || 0) + 1; }); });
    b.games.forEach(g => games.push(computeGame(g, R, KINGS, DRAWS, prior)));
  }
  const rows = ROSTER.map(p => {
    const per = games.map(G => G.pts[p]);
    return {
      p, per,
      total: per.reduce((a, b) => a + b, 0),
      finals: games.filter(G => G.final && G.final.winner === p).length,
      wins: games.reduce((s, G) => s + (G.standings.find(x => x.p === p).wins), 0)
    };
  }).sort((x, y) => y.total - x.total || y.finals - x.finals || y.wins - x.wins || pidx(x.p) - pidx(y.p));
  return { games, overall: rows };
}


// ---------- Gamification: shared by the page and the server ----------
const BADGES = [
  { k: "first", icon: "🩸", name: "Premier sang", desc: "Première victoire du tournoi" },
  { k: "giant", icon: "🗡️", name: "Tueur de géant", desc: "Battre le leader du classement général" },
  { k: "clean", icon: "💯", name: "Invaincu", desc: "3 victoires sur 3 rondes dans un jeu" },
  { k: "comeback", icon: "🔥", name: "Remontada", desc: "Perdre la ronde 1, gagner les rondes 2 et 3" },
  { k: "streak5", icon: "⚡", name: "Série de 5", desc: "5 victoires d'affilée, tous jeux confondus" },
  { k: "nemesis", icon: "😈", name: "Bête noire", desc: "Battre 4 fois le même adversaire" },
  { k: "champ", icon: "🏆", name: "Champion", desc: "Gagner une finale" },
  { k: "block", icon: "👑", name: "Roi du bloc", desc: "Gagner les deux finales d'un bloc" },
  { k: "poly", icon: "🎮", name: "Polyvalent", desc: "Au moins une victoire dans chacun des 10 jeux" },
  { k: "oracle", icon: "🔮", name: "Oracle", desc: "10 bons pronostics" },
  { k: "regicide", icon: "⚔️", name: "Régicide", desc: "Battre un roi sur son propre jeu" },
  { k: "throne", icon: "🛡️", name: "Trône gardé", desc: "Gagner la finale du jeu dont on est roi" },
  { k: "breaker", icon: "🧱", name: "Briseur de série", desc: "Stopper un joueur qui restait sur 4 victoires ou plus" },
  { k: "revenge", icon: "🥊", name: "Revanche", desc: "Battre en finale celui qui t'avait battu en rondes" },
  { k: "phoenix", icon: "🌋", name: "Réveil", desc: "Gagner enfin, après 4 défaites d'affilée" },
  { k: "triple", icon: "🎩", name: "Coup du chapeau", desc: "Gagner 3 finales" },
  { k: "against", icon: "🙉", name: "Seul contre tous", desc: "Gagner quand 3 pronos ou plus te voyaient tous perdre" }
];

// Side docs (live, pending, bets) carry the pair they were made for; a correction that
// reshuffles pairings silently invalidates them.
const samePair = (d, m) => !!d && !!m && pairKey(d.a, d.b) === pairKey(m.a, m.b);

function findMatch(A, id) {
  const G = A.games.find(G => id.startsWith(G.game.key + "-"));
  if (!G) return null;
  if (G.final && G.final.id === id) return { G, m: G.final };
  for (const rd of G.rounds) if (rd.matches) for (const m of rd.matches) if (m.id === id) return { G, m };
  return null;
}

// The king choice locks for everyone once block 1 is drawn: nobody picks a kingdom knowing their opponents.
const kingLocked = DRAWS => !!DRAWS[1];

// Next block to draw: block 1 once all ten players have a kingdom (or when the referee forces it),
// block n once every game of block n-1 has its champion.
function drawDue(A, KINGS, DRAWS) {
  const b = BLOCKS.find(b => !DRAWS[b.n]);
  if (!b) return null;
  if (b.n === 1) return ROSTER.every(p => KINGS[p]) ? 1 : null;
  return A.games.filter(G => G.game.block === b.n - 1).every(G => G.done) ? b.n : null;
}

// Random first round for both games of a block, never the same pair on the two stations.
// Odd roster: the bye goes to a player with the fewest byes so far (prior = byeCounts of earlier blocks),
// never the same player on the two games of the block.
function drawBlock(n, rnd = Math.random, prior = {}) {
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pairsOf = order => order.reduce((out, p, i) => i % 2 ? out : out.concat([[p, order[i + 1]]]), []);
  const b = BLOCKS[n - 1], games = {}, used = new Set(), byes = [];
  for (const g of b.games) {
    let pool = ROSTER;
    if (ROSTER.length % 2) {
      const free = shuffle(ROSTER.filter(p => !byes.includes(p)));
      const min = Math.min(...free.map(p => prior[p] || 0));
      const bye = free.find(p => (prior[p] || 0) === min);
      byes.push(bye); pool = ROSTER.filter(p => p !== bye);
    }
    let pairs;
    do pairs = pairsOf(shuffle(pool)); while (pairs.some(([x, y]) => used.has(pairKey(x, y))));
    pairs.forEach(([x, y]) => used.add(pairKey(x, y)));
    games[g.key] = pairs;
  }
  return games;
}

// A block can be redrawn by the referee as long as none of its matches has started.
function blockUntouched(n, R, LIVE, PENDING) {
  const keys = BLOCKS[n - 1].games.map(g => g.key + "-");
  return ![R, LIVE, PENDING].some(o => Object.keys(o).some(id => keys.some(k => id.startsWith(k))));
}

// Each king's record on their game and what the crown has earned or cost them compared with the normal scale.
function kingStats(A, KINGS) {
  return Object.entries(KINGS).filter(([p, key]) => ROSTER.includes(p)).map(([p, key]) => {
    const G = A.games.find(G => G.game.key === key);
    if (!G) return null;
    const ms = G.rounds.flatMap(rd => rd.matches || []).concat(G.final ? [G.final] : []).filter(m => m.winner && (m.a === p || m.b === p));
    const w = ms.filter(m => m.winner === p).length, l = ms.length - w;
    return { p, key, game: G.game, w, l, pts: G.pts[p], delta: w * (KING_WIN - PTS_WIN) + l * KING_LOSS };
  }).filter(Boolean);
}

// Paired matches still waiting for an official winner, in play order.
function openMatches(G) {
  const out = [];
  G.rounds.forEach(rd => rd.matches && rd.matches.forEach((m, i) => {
    if (!m.winner) out.push({ id: m.id, a: m.a, b: m.b, game: G.game, label: `N°${(rd.r - 1) * perRound() + i + 1}` });
  }));
  if (G.final && !G.final.winner) out.push({ id: G.final.id, a: G.final.a, b: G.final.b, game: G.game, label: "Finale" });
  return out;
}

// Who plays now: in the current block, each game's station gets the first waiting match whose
// two players are neither playing elsewhere nor already called on the other station.
function callBoard(A, LIVE, PENDING) {
  const cur = BLOCKS.find(b => A.games.some(G => G.game.block === b.n && !G.done));
  if (!cur) return null;
  const all = A.games.flatMap(openMatches);
  const live = all.filter(m => samePair(LIVE[m.id], m)).map(m => ({ ...m, since: LIVE[m.id].at }));
  const busy = new Set(live.flatMap(m => [m.a, m.b]));
  const games = A.games.filter(G => G.game.block === cur.n).map(G => {
    const open = openMatches(G);
    const playing = live.find(m => m.game === G.game) || null;
    const waiting = open.filter(m => !samePair(LIVE[m.id], m) && !samePair(PENDING[m.id], m));
    const next = waiting.find(m => !busy.has(m.a) && !busy.has(m.b)) || null;
    if (next && !playing) { busy.add(next.a); busy.add(next.b); }
    const toConfirm = open.filter(m => samePair(PENDING[m.id], m));
    return { G, playing, next, blocked: !next && waiting.length ? waiting[0] : null, toConfirm, left: open.length };
  });
  return { block: cur, games, live };
}

// Replays official results in time order: badges (with when they were earned), prono scores, streaks.
// Standings before each past result never change once played: kept from one refresh to the next, so phones
// only compute the new result instead of replaying the whole tournament every time.
let FUN_MEMO = { base: "", keys: [], boards: [] };
function computeFun(R, BETS, KINGS = {}, DRAWS = {}) {
  const events = [], badges = {}, pronos = {}, streak = {}, slump = {}, beat = {}, won = {};
  PLAYERS.forEach(p => { slump[p] = 0; badges[p] = {}; pronos[p] = { pts: 0, good: 0, total: 0 }; streak[p] = 0; beat[p] = {}; won[p] = new Set(); });
  const give = (p, k, at, detail) => { badges[p][k] = (badges[p][k] || 0) + 1; events.push({ p, k, at, detail }); };
  const so = {};
  for (const [id, d] of Object.entries(R)) if (id.endsWith("-tb")) so[id] = d;
  const docs = Object.entries(R).filter(([id, d]) => !id.endsWith("-tb") && d && d.winner && d.a && d.b)
    .sort((x, y) => (x[1].at || 0) - (y[1].at || 0));
  const base = JSON.stringify([so, KINGS, DRAWS, ROSTER]);
  if (FUN_MEMO.base !== base) FUN_MEMO = { base, keys: [], boards: [] };
  const memo = FUN_MEMO;
  docs.forEach(([id, d], i) => {
    // boards[i] = standings after the i first results; valid only if those i results are unchanged.
    const mk = i ? JSON.stringify(docs[i - 1]) : "0";
    if (memo.keys[i] !== mk) { memo.keys.length = i; memo.boards.length = i; memo.keys[i] = mk; memo.boards[i] = computeAll(so, KINGS, DRAWS).overall; }
    const before = memo.boards[i];
    const leader = before[0].total > before[1].total ? before[0].p : null;
    so[id] = d;
    const w = d.winner, l = w === d.a ? d.b : d.a, [key, kind] = id.split("-"), at = d.at || 0;
    const g = GAMES.find(x => x.key === key);
    if (i === 0) give(w, "first", at, `contre ${l}`);
    if (l === leader) give(w, "giant", at, `${l} sur ${g.name}`);
    if (KINGS[l] === key) give(w, "regicide", at, `${l} sur ${g.name}`);
    if (streak[l] >= 4) give(w, "breaker", at, `${l} restait sur ${streak[l]} victoires`);
    if (slump[w] >= 4) give(w, "phoenix", at, `${slump[w]} défaites d'affilée`);
    slump[l]++; slump[w] = 0;
    streak[w]++; streak[l] = 0;
    if (streak[w] === 5) give(w, "streak5", at, "");
    beat[w][l] = (beat[w][l] || 0) + 1;
    if (beat[w][l] === 4) give(w, "nemesis", at, `de ${l}`);
    won[w].add(key);
    if (won[w].size === GAMES.length && !badges[w].poly) give(w, "poly", at, "");
    if (kind === "r3") for (const p of [w, l]) {
      const res = [1, 2, 3].map(r => {
        const e = Object.entries(so).find(([k, x]) => k.startsWith(`${key}-r${r}-`) && (x.a === p || x.b === p));
        return e ? e[1].winner === p : null;   // null = exempt that round
      });
      if (res.every(x => x === true)) give(p, "clean", at, g.name);
      else if (res[0] === false && res[1] === true && res[2] === true) give(p, "comeback", at, g.name);
    }
    if (kind === "final") {
      give(w, "champ", at, g.name);
      if (badges[w].champ === 3) give(w, "triple", at, "");
      if (KINGS[w] === key) give(w, "throne", at, g.name);
      if (Object.entries(so).some(([k, x]) => k.startsWith(`${key}-r`) && x.winner === l && (x.a === w || x.b === w))) give(w, "revenge", at, `${l} sur ${g.name}`);
      const other = GAMES.find(x => x.block === g.block && x !== g);
      const of = so[`${other.key}-final`];
      if (of && of.winner === w) give(w, "block", at, `bloc ${g.block}`);
    }
    // Pronos settle with the result: 1 point if right, +1 when you backed the minority pick.
    const valid = Object.entries(BETS[id] || {}).filter(([p, b]) => pronos[p] && samePair(b, d));
    const count = pick => valid.filter(([, b]) => b.pick === pick).length;
    if (count(l) >= 3 && count(w) === 0) give(w, "against", at, `${count(l)} pronos contre`);
    for (const [p, b] of valid) {
      pronos[p].total++;
      if (b.pick !== w) continue;
      pronos[p].good++;
      pronos[p].pts += 1 + (count(w) < count(l) ? 1 : 0);
      if (pronos[p].good === 10) give(p, "oracle", at, "");
    }
  });
  return { events: events.reverse(), badges, pronos, streak };
}

// ---------- Closing ceremony ----------
// The ordered list of reveals, rebuilt from the results: a few statistics, the king of each finished game
// (its final's winner), then 3rd, 2nd and the ultimate king. Each step: k (kind), title, teaser, cands
// (names the suspense roulette cycles through), win (names revealed), value and detail (text under the name).
function ceremonySteps(R, BETS = {}, KINGS = {}, DRAWS = {}) {
  const A = computeAll(R, KINGS, DRAWS), F = computeFun(R, BETS, KINGS, DRAWS), KS = kingStats(A, KINGS);
  const docs = Object.entries(R).filter(([id, d]) => !id.endsWith("-tb") && d && d.winner && d.a && d.b)
    .sort((x, y) => (x[1].at || 0) - (y[1].at || 0));
  const wins = {}, run = {}, best = {}, beat = {}, nbadges = {};
  ROSTER.forEach(p => { wins[p] = 0; run[p] = 0; best[p] = 0; beat[p] = {}; nbadges[p] = 0; });
  for (const [, d] of docs) {
    const w = d.winner, l = w === d.a ? d.b : d.a;
    wins[w]++; run[w]++; run[l] = 0; best[w] = Math.max(best[w], run[w]);
    beat[w][l] = (beat[w][l] || 0) + 1;
  }
  F.events.forEach(e => { if (e.p in nbadges) nbadges[e.p]++; });
  const tops = (score, dir = 1) => {
    const v = Math.max(...ROSTER.map(p => dir * score(p)));
    return { v: dir * v, ps: ROSTER.filter(p => dir * score(p) === v) };
  };
  const plural = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;
  const steps = [];
  const totalPts = A.overall.reduce((s, r) => s + r.total, 0);
  steps.push({ k: "intro", title: "La cérémonie", teaser: "Le week-end en chiffres",
    nums: [[docs.length, "matchs joués"], [totalPts, "points distribués"], [F.events.length, "succès débloqués"],
      [ROSTER.reduce((s, p) => s + F.pronos[p].total, 0), "pronos réglés"]] });
  const stat = (title, teaser, t, value, detail, mood) => {
    if (t.ps.length && t.ps.length <= 3) steps.push({ k: "stat", title, teaser, cands: ROSTER, win: t.ps, value, detail: detail || "", mood: mood || "gold" });
  };
  if (docs.length) {
    const w = tops(p => wins[p]);
    stat("Machine à gagner", "Le plus de victoires du week-end, finales comprises", w, plural(w.v, "victoire"));
    const s = tops(p => best[p]);
    if (s.v >= 3) stat("Inarrêtable", "La plus longue série de victoires d'affilée", s, `${s.v} d'affilée`);
    let bn = null;
    ROSTER.forEach(a => Object.entries(beat[a]).forEach(([b, n]) => { if (!bn || n > bn.n) bn = { a, b, n }; }));
    if (bn && bn.n >= 2) stat("Bête noire", "Celui qui a battu le même adversaire le plus de fois", { ps: [bn.a] }, `${bn.n} fois`, `toujours contre ${bn.b}`);
  }
  const pr = tops(p => F.pronos[p].pts);
  if (pr.v > 0) stat("Nostradamus", "Le meilleur pronostiqueur du week-end", pr, plural(pr.v, "point"), "au classement des pronos");
  const bd = tops(p => nbadges[p]);
  if (bd.v > 0) stat("Chasseur de succès", "Le plus de succès débloqués", bd, plural(bd.v, "succès").replace("succèss", "succès"));
  if (KS.length) {
    const top = KS.reduce((m, k) => k.delta > m.delta ? k : m), low = KS.reduce((m, k) => k.delta < m.delta ? k : m);
    if (top.delta > 0) stat("Roi légitime", "La couronne qui a le plus rapporté", { ps: KS.filter(k => k.delta === top.delta).map(k => k.p) }, `+${top.delta} pts`, KS.filter(k => k.delta === top.delta).length > 1 ? "grâce à leur couronne" : `grâce à sa couronne sur ${top.game.name}`);
    if (low.delta < 0) stat("Roi déchu", "La couronne qui a coûté le plus cher", { ps: KS.filter(k => k.delta === low.delta).map(k => k.p) }, `${low.delta} pts`, KS.filter(k => k.delta === low.delta).length > 1 ? "dans leur propre royaume" : `sur ${low.game.name}, son propre royaume`, "shame");
  }
  if (docs.length) {
    const last = A.overall[A.overall.length - 1];
    stat("Lanterne rouge", "Il en faut bien un. Merci d'être venu.", { ps: [last.p] }, plural(last.total, "point"), `${ROSTER.length}e au classement général`, "shame");
  }
  for (const G of A.games) if (G.done) {
    const w = G.final.winner, l = w === G.final.a ? G.final.b : G.final.a;
    const nw = G.standings.find(x => x.p === w).wins + 1;
    steps.push({ k: "game", title: G.game.name, teaser: `Le roi ${G.game.key === "dart" ? "des" : "de"} ${G.game.name} est…`, plat: G.game.plat, cands: [G.final.a, G.final.b], win: [w], lose: l,
      value: `${nw} victoires · ${G.pts[w]} pts`, detail: `bat ${l} en finale`, crowned: KINGS[w] === G.game.key });
  }
  const o = A.overall;
  if (docs.length) {
    const line = r => `${r.total} pts · ${plural(r.finals, "finale")} gagnée${r.finals > 1 ? "s" : ""}`;
    steps.push({ k: "podium", title: "3e place", teaser: "Sur la troisième marche du podium…", cands: ROSTER, win: [o[2].p], value: line(o[2]), place: 3 });
    steps.push({ k: "podium", title: "2e place", teaser: "Si près du trône…", cands: ROSTER, win: [o[1].p], value: line(o[1]), place: 2 });
    steps.push({ k: "ultime", title: "Le roi ultime", teaser: "Le meilleur du tournoi est…", cands: [o[0].p, o[1].p, o[2].p], win: [o[0].p], value: line(o[0]),
      podium: o.slice(0, 3).map(r => ({ p: r.p, total: r.total })) });
  }
  return steps;
}

// ---------- Direct, commun aux trois pages (navigateur seulement) ----------
// Heure du serveur : un téléphone ou une télé mal réglés ne faussent plus les « x min » ni les comptes à rebours.
let clockShift = 0;
const now = () => Date.now() + clockShift;
// Une attente dure 25 s au plus côté serveur : au-delà de 35 s, la connexion est morte (Wi-Fi coupé, téléphone endormi) et on la relance.
// Au réveil du téléphone ou au retour du réseau, on relance tout de suite sans attendre ce délai.
let pollCtl = null, pollWake = null, hiddenAt = 0;
function pollKick() { if (pollCtl) pollCtl.abort(); if (pollWake) pollWake(); }
async function pollState(ver, headers) {
  const ctl = pollCtl = new AbortController(), t = setTimeout(() => ctl.abort(), 35e3);
  try {
    const r = await fetch(`/api/poll?v=${ver}`, { cache: "no-store", headers: headers || {}, signal: ctl.signal });
    if (!r.ok) throw new Error(r.status);
    const s = await r.json();
    if (s.now) clockShift = s.now - Date.now();
    return s;
  } finally { clearTimeout(t); if (pollCtl === ctl) pollCtl = null; }
}
const pollPause = ms => new Promise(res => { const t = setTimeout(res, ms); pollWake = () => { clearTimeout(t); res(); }; });
// Commande envoyée au serveur, abandonnée au bout de 12 s pour ne jamais laisser un bouton sans réponse.
function send12(url, opts) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12e3);
  return fetch(url, { ...opts, signal: ctl.signal }).finally(() => clearTimeout(t));
}
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 5000) pollKick();
  });
  addEventListener("online", pollKick);
}

if (typeof module !== "undefined") module.exports = { PLAYERS, setRoster, roster, perRound, matchesPerGame, totalMatches, byeCounts, GAMES, BLOCKS, BADGES, COMMON_RULES, GAME_RULES, gameFormat, computeGame, computeAll, swissPair, rank, samePair, findMatch, openMatches, callBoard, computeFun, kingLocked, kingStats, drawDue, drawBlock, blockUntouched, ceremonySteps, KING_WIN, KING_LOSS };
