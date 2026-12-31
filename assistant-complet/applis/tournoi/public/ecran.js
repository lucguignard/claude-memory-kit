// Écran géant : récap du tournoi en temps réel, pensé pour une télé ou un vidéoprojecteur.
// Lecture seule ; chaque nouveau résultat, succès ou changement de leader déclenche une annonce plein écran.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const col = p => { const c = COLORS[p]; return `rgb(${c.map(v => Math.round(v * 255)).join(",")})`; };
const sw = p => `<i class="sw" style="background:${col(p)}"></i>`;
const GAME_BY_KEY = Object.fromEntries(GAMES.map(g => [g.key, g]));
const BADGE_BY_KEY = Object.fromEntries(BADGES.map(b => [b.k, b]));
const SHORT = { rl: "RL", cr: "CR", bo2: "BO2", dart: "DART", fifa: "FIFA", mc: "MC", lol: "LOL", smash: "SMASH", cs2: "CS2", mk: "MK" };
const roundLabel = kind => kind === "final" ? "Grande finale" : `Ronde ${kind[1]}`;
const ago = at => { const m = Math.max(0, Math.round((now() - at) / 60e3)); return m < 1 ? "à l'instant" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`; };
const played = G => G.rounds.reduce((t, r) => t + (r.matches ? r.matches.filter(m => m.winner).length : 0), 0) + (G.final && G.final.winner ? 1 : 0);

let R = {}, P = {}, LV = {}, BETS = {}, KINGS = {}, DRAWS = {};
let A = computeAll(R), F = computeFun(R, BETS), CB = callBoard(A, LV, P), KS = [];
const crown = (p, key) => KINGS[p] === key ? "👑 " : "";
const signed = n => n > 0 ? `+${n}` : String(n);
let prev = null; // previous snapshot, to spot what just happened

// ---------- Rendu ----------
function renderTop() {
  const total = A.games.reduce((s, G) => s + played(G), 0);
  $("#played").innerHTML = `${total}<small>/ ${totalMatches()} matchs</small>`;
  $("#pbar").style.width = `${100 * total / totalMatches()}%`;
  $("#now").innerHTML = CB ? `Bloc ${CB.block.n} · <b>${CB.block.games.map(g => esc(g.name)).join(" & ")}</b>` : "<b>Tournoi terminé</b>";
  $("#blk").textContent = CB ? `Bloc ${CB.block.n}` : "";
}

const duel = (a, b, key) => `<div class="duel" style="--a:${col(a)};--b:${col(b)}"><div class="p" style="--c:${col(a)}">${crown(a, key)}${esc(a)}<i></i></div><span class="v">VS</span><div class="p" style="--c:${col(b)}">${crown(b, key)}${esc(b)}<i></i></div></div>`;

function renderStations() {
  if (!CB) {
    const [p1, p2, p3] = A.overall;
    $("#stations").innerHTML = `<div class="st" style="grid-row:1/-1;--a:${col(p1.p)};--b:${col(p2.p)}"><div class="sth"><b>Vainqueur du tournoi</b><span class="tag">${p1.total} pts</span></div><div class="champ"><small>Champion toutes catégories</small><span class="gold">${esc(p1.p)}</span></div><div class="stf">Puis <b>${esc(p2.p)}</b> (${p2.total} pts) et <b>${esc(p3.p)}</b> (${p3.total} pts)</div></div>`;
    return;
  }
  $("#stations").innerHTML = CB.games.map(x => {
    const g = x.G.game;
    const head = tag => `<div class="sth"><b>${esc(g.name)}<span>${esc(g.plat)}</span></b><span class="tag">${tag}</span></div>`;
    if (!x.G.rounds[0].matches) {
      const missing = ROSTER.filter(p => !KINGS[p]);
      return `<div class="st">${head("Tirage au sort")}<div class="champ"><small>${CB.block.n === 1 ? `Royaumes choisis : ${ROSTER.length - missing.length}/${ROSTER.length}` : "Bientôt"}</small>🎲</div><div class="stf">${CB.block.n === 1 ? (missing.length ? `En attente de <b>${missing.map(esc).join(", ")}</b>` : "L'arbitre lance le tirage") : "Les matchs tombent au tirage"}</div></div>`;
    }
    if (x.G.done) return `<div class="st" style="--a:${col(x.G.final.winner)};--b:${col(x.G.final.winner)}">${head("Terminé")}<div class="champ"><small>Champion</small><span class="gold">🏆 ${esc(x.G.final.winner)}</span></div><div class="stf">L'autre poste termine son jeu.</div></div>`;
    const then = m => m ? ` · ensuite <b>${esc(m.a)}</b> vs <b>${esc(m.b)}</b>` : "";
    const fmt = m => esc(gameFormat(g.key, m.label === "Finale").split(" · ")[0]);
    if (x.playing) return `<div class="st playing" style="--a:${col(x.playing.a)};--b:${col(x.playing.b)}">${head(`En cours · ${ago(x.playing.since)}`)}${duel(x.playing.a, x.playing.b, g.key)}<div class="stf">Match ${x.playing.label} · ${fmt(x.playing)}${then(x.next)}</div></div>`;
    if (x.next) return `<div class="st call" style="--a:${col(x.next.a)};--b:${col(x.next.b)}">${head("Appel")}${duel(x.next.a, x.next.b, g.key)}<div class="stf"><b>${esc(x.next.a)}</b> et <b>${esc(x.next.b)}</b>, au poste ! · match ${x.next.label} · ${fmt(x.next)}</div></div>`;
    if (x.toConfirm.length) { const m = x.toConfirm[0]; return `<div class="st" style="--a:${col(m.a)};--b:${col(m.b)}">${head("À confirmer")}${duel(m.a, m.b, g.key)}<div class="stf"><b>${esc(P[m.id].winner)}</b> annonce sa victoire, en attente de confirmation</div></div>`; }
    if (x.blocked) return `<div class="st" style="--a:${col(x.blocked.a)};--b:${col(x.blocked.b)}">${head("En attente")}${duel(x.blocked.a, x.blocked.b, g.key)}<div class="stf">Un des deux joue sur l'autre poste</div></div>`;
    return `<div class="st">${head("Patience")}<div class="champ"><small>Départage en cours</small>…</div><div class="stf">Les joueurs à égalité se départagent</div></div>`;
  }).join("");
}

let shownRecent = null;
function renderRecent() {
  const rec = Object.entries(R).filter(([id, d]) => !id.endsWith("-tb") && d && d.winner && d.a && d.b)
    .sort((x, y) => (y[1].at || 0) - (x[1].at || 0)).slice(0, 9);
  $("#recent").innerHTML = rec.length ? rec.map(([id, d]) => {
    const [key, kind] = id.split("-"), lo = d.winner === d.a ? d.b : d.a;
    const fresh = shownRecent && !shownRecent.has(id + d.winner);
    return `<div class="rc${kind === "final" ? " fin" : ""}${fresh ? " new" : ""}" style="--pc:${col(d.winner)}"><span class="g">${SHORT[key]}<small>${kind === "final" ? "🏆 Finale" : roundLabel(kind)}</small></span><span class="m">${crown(d.winner, key)}${esc(d.winner)}<span class="x">${KINGS[lo] === key ? "détrône" : "bat"}</span><span class="lo">${crown(lo, key)}${esc(lo)}</span></span><span class="t">${ago(d.at || 0)}</span></div>`;
  }).join("") : `<div class="none">Aucun résultat pour l'instant. Le premier à gagner débloque « Premier sang » 🩸</div>`;
  shownRecent = new Set(rec.map(([id, d]) => id + d.winner));
}

function renderTicker() {
  const res = Object.entries(R).filter(([id, d]) => !id.endsWith("-tb") && d && d.winner && d.a && d.b).map(([id, d]) => {
    const [key, kind] = id.split("-"), lo = d.winner === d.a ? d.b : d.a;
    return { at: d.at || 0, html: `<span><b class="g">${esc(GAME_BY_KEY[key].name)}${kind === "final" ? " · Finale" : ""}</b>${sw(d.winner)}<b class="w">${crown(d.winner, key)}${esc(d.winner)}</b><span class="x" style="padding:0">${KINGS[lo] === key ? "détrône" : "bat"}</span>${crown(lo, key)}${esc(lo)}</span>` };
  });
  const ach = F.events.map(e => { const b = BADGE_BY_KEY[e.k]; return { at: e.at + 1, html: `<span><b class="g">${b.icon} Succès</b>${sw(e.p)}<b class="w">${esc(e.p)}</b> ${esc(b.name)}</span>` }; });
  const items = res.concat(ach).sort((x, y) => y.at - x.at).slice(0, 18).map(x => x.html);
  const base = items.length ? items : [`<span><b class="g">En attente du coup d'envoi</b> Bloc 1 : Rocket League &amp; Clash Royale</span>`, `<span><b class="g">${ROSTER.length} joueurs</b> 10 jeux · jusqu'à 250 points chacun (hors rois)</span>`, `<span><b class="g">🏅 ${BADGES.length} succès</b> à débloquer pendant le week-end</span>`];
  let loop = base; while (loop.length < 6) loop = loop.concat(base);
  const html = loop.concat(loop).join("");
  const t = $("#ticker");
  if (t.innerHTML !== html) { t.innerHTML = html; t.style.animationDuration = `${Math.max(30, loop.length * 6)}s`; }
}

// General ranking: one persistent row per player, moved with transforms so overtakes slide visibly.
const rowEls = {};
let shownOrder = null;
function countUp(el, from, to) {
  if (from === to) { el.textContent = to; return; }
  const t0 = performance.now();
  const step = t => { const k = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function renderRank() {
  const box = $("#rank"), max = Math.max(1, A.overall[0].total);
  // A player taken out of the tournament leaves the ranking.
  for (const p of Object.keys(rowEls)) if (!ROSTER.includes(p)) { rowEls[p].remove(); delete rowEls[p]; }
  box.style.setProperty("--rows", ROSTER.length);
  A.overall.forEach((r, i) => {
    let el = rowEls[r.p];
    if (!el) {
      el = rowEls[r.p] = document.createElement("div");
      el.className = "rr"; el.style.setProperty("--pc", col(r.p)); el.dataset.v = "0";
      el.innerHTML = `<div><span class="k"></span><span class="n">${esc(r.p)}</span><span class="x"></span><span class="b"><i></i></span><b class="pt">0</b></div>`;
      box.appendChild(el);
    }
    el.style.transform = `translateY(${i * 100}%)`;
    el.classList.toggle("r1", i === 0 && r.total > 0);
    el.querySelector(".k").textContent = String(i + 1).padStart(2, "0");
    const nb = Object.values(F.badges[r.p]).reduce((s, n) => s + n, 0);
    el.querySelector(".x").textContent = [r.finals ? `🏆${r.finals}` : "", F.streak[r.p] >= 2 ? `🔥${F.streak[r.p]}` : "", nb ? `🏅${nb}` : ""].filter(Boolean).join(" ");
    el.querySelector(".b i").style.width = `${100 * r.total / max}%`;
    countUp(el.querySelector(".pt"), +el.dataset.v, r.total); el.dataset.v = r.total;
    if (shownOrder && shownOrder.indexOf(r.p) > i) { el.classList.remove("up"); void el.offsetWidth; el.classList.add("up"); }
  });
  shownOrder = A.overall.map(r => r.p);
}

function gameSlide(G) {
  const fin = G.final ? [G.final.a, G.final.b] : [];
  const cur = G.rounds.find(r => r.matches && !r.complete);
  const st = G.done ? `Terminé · champion ${esc(G.final.winner)}` : G.final ? `Finale : ${esc(G.final.a)} vs ${esc(G.final.b)}` : G.decider ? "Départage pour la finale" : cur ? `Ronde ${cur.r} en cours · ${played(G)}/${matchesPerGame()} matchs${cur.bye ? ` · ${esc(cur.bye)} exempt` : ""}` : "À venir";
  return `<p class="sub">${st} · les 2 premiers vont en finale</p><div class="tbl"><div class="th"><span>#</span><span>Joueur</span><span>V</span><span>Bh</span><span>Pts</span></div>${G.standings.map((r, i) =>
    `<div class="${fin.includes(r.p) || (!G.final && i < 2 && r.wins) ? "fin" : ""}"><span>${String(i + 1).padStart(2, "0")}</span><span><i style="background:${col(r.p)}"></i>${crown(r.p, G.game.key)}${esc(r.p)}</span><span>${r.wins}</span><span>${r.bh}</span><span>${G.pts[r.p]}</span></div>`).join("")}</div>`;
}

function renderSlides() {
  if (!busy) renderRank();
  if (CB) CB.games.forEach((x, i) => { $(`.slide[data-s="g${i}"]`).innerHTML = gameSlide(x.G); });
  const pr = ROSTER.map(p => ({ p, ...F.pronos[p] })).filter(r => r.total).sort((x, y) => y.pts - x.pts || y.good - x.good);
  $('.slide[data-s="pronos"]').innerHTML = `<p class="sub">1 point par bon prono, +1 contre la majorité</p><div class="tbl"><div class="th"><span>#</span><span>Pronostiqueur</span><span>Bons</span><span></span><span>Pts</span></div>${pr.map((r, i) =>
    `<div class="${i === 0 ? "fin" : ""}"><span>${String(i + 1).padStart(2, "0")}</span><span><i style="background:${col(r.p)}"></i>${esc(r.p)}</span><span>${r.good}/${r.total}</span><span></span><span>${r.pts}</span></div>`).join("")}</div>`;
  const ks = KS.slice().sort((x, y) => y.delta - x.delta || y.pts - x.pts || x.l - y.l);
  $('.slide[data-s="kings"]').innerHTML = `<p class="sub">Sur leur jeu : +8 par victoire, −3 par défaite · bonus = gain ou perte par rapport au barème normal</p><div class="tbl kt"><div class="th"><span>#</span><span>Roi</span><span>Jeu</span><span>V-D</span><span>Bonus</span></div>${ks.map((k, i) =>
    `<div class="${k.delta > 0 && i === 0 ? "fin" : ""}"><span>${String(i + 1).padStart(2, "0")}</span><span><i style="background:${col(k.p)}"></i>👑 ${esc(k.p)}</span><span>${SHORT[k.key]}</span><span>${k.w}-${k.l}</span><span class="${k.delta < 0 ? "neg" : ""}">${signed(k.delta)}</span></div>`).join("")}</div>`;
  $('.slide[data-s="badges"]').innerHTML = `<div class="feed">${F.events.slice(0, 7).map(e => { const b = BADGE_BY_KEY[e.k]; return `<div class="fe" style="--pc:${col(e.p)}"><span class="i">${b.icon}</span><div><b>${esc(e.p)} · ${esc(b.name)}</b><small>${esc(e.detail || b.desc)}</small></div></div>`; }).join("")}</div>`;
}

// ---------- Panneau tournant ----------
const SLIDE_MS = { overall: 20000, join: 10000 };
let slideIdx = 0, slideTimer = null;
function slideList() {
  const out = ["overall"];
  if (Object.keys(R).length) out.push("recent");
  if (CB) CB.games.forEach((x, i) => out.push(`g${i}`));
  if (KS.length) out.push("kings");
  if (ROSTER.some(p => F.pronos[p].total)) out.push("pronos");
  if (F.events.length) out.push("badges");
  if (!$("#qr").hidden) out.push("join");
  return out;
}
function slideTitle(s) {
  if (s === "overall") return "Classement général";
  if (s === "pronos") return "Pronostiqueurs";
  if (s === "kings") return "👑 Les rois";
  if (s === "recent") return "Derniers résultats";
  if (s === "join") return "Rejoins le live";
  if (s === "badges") return "Derniers succès";
  return CB ? CB.games[+s[1]].G.game.name : "";
}
function applySlide() {
  const list = slideList();
  if (slideIdx >= list.length) slideIdx = 0;
  const cur = list[slideIdx], d = SLIDE_MS[cur] || 13000;
  document.querySelectorAll(".slide").forEach(s => s.classList.toggle("on", s.dataset.s === cur));
  $("#rotTitle").textContent = slideTitle(cur);
  $("#dots").innerHTML = list.map((s, i) => `<i class="${i === slideIdx ? "on" : i < slideIdx ? "done" : ""}" style="--d:${d}ms"></i>`).join("");
  clearTimeout(slideTimer);
  slideTimer = setTimeout(() => { slideIdx++; applySlide(); }, d);
}
function showSlide(name) { slideIdx = Math.max(0, slideList().indexOf(name)); applySlide(); }

function render() { renderTop(); renderStations(); renderRecent(); renderTicker(); renderSlides(); }

// ---------- Son (synthétisé, activé au premier clic : les navigateurs l'exigent) ----------
let AC = null, master = null;
function audioOn() {
  if (AC) return AC.resume();
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .7; master.connect(AC.destination); } catch (e) { AC = null; }
}
function osc(type, f0, f1, t, dur, vol) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + .05);
}
function noise(t, dur, vol, f0, f1) {
  const n = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  src.buffer = buf; f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(f).connect(g).connect(master); src.start(t);
}
const boom = t => { osc("sine", 140, 38, t, .7, .9); noise(t, .25, .5, 900, 120); };
const notes = (t, fs, step, len, type = "triangle", vol = .22) => fs.forEach((f, i) => osc(type, f, 0, t + i * step, len, vol));
function sfx(kind) {
  if (!AC || AC.state !== "running") return;
  const t = AC.currentTime + .02;
  if (kind === "win") { noise(t, .9, .35, 300, 4000); boom(t + .95); notes(t + 2.35, [523, 659, 784, 1047], .1, .35); }
  else if (kind === "final") { noise(t, .9, .35, 300, 4000); boom(t + .95); notes(t + 1.2, [392, 523, 659], .16, .5); [523, 659, 784, 1047].forEach(f => osc("triangle", f, 0, t + 1.75, 1.6, .16)); }
  else if (kind === "badge") { notes(t + .45, [1319, 1568, 2093, 2637], .07, .4, "sine", .18); boom(t + 1.3); }
  else if (kind === "regicide") { noise(t, .9, .35, 300, 4000); boom(t + .95); notes(t + 1.6, [784, 740, 698, 659], .14, .3, "sawtooth", .07); boom(t + 2.2); notes(t + 2.6, [523, 659, 784, 1047], .1, .35); }
  else if (kind === "draw") { for (let i = 0; i < 10; i++) { osc("square", 180, 0, t + .1 + i * .06, .05, .05); } boom(t + 1); for (let i = 0; i < 10; i++) notes(t + 1.6 + i * .9, [660 + i * 40], 0, .18, "triangle", .14); }
  else if (kind === "lead") { boom(t + .3); notes(t + .9, [392, 587], .25, .6, "sawtooth", .08); }
  else if (kind === "kick") { notes(t, [880, 880, 1320], .22, .18, "square", .07); }
  else if (kind === "champion") { boom(t + .3); notes(t + .8, [392, 523, 659, 784], .18, .6); [523, 659, 784, 1047].forEach(f => osc("triangle", f, 0, t + 1.6, 2.5, .16)); boom(t + 3.2); }
}

// ---------- Confettis ----------
let confettiRun = 0;
function confetti(colors, ms = 6000) {
  const cv = $("#confetti"), cx = cv.getContext("2d"), W = cv.width = innerWidth, H = cv.height = innerHeight, run = ++confettiRun;
  const parts = Array.from({ length: 260 }, () => ({ x: Math.random() * W, y: -Math.random() * H * .8, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 4, r: Math.random() * Math.PI, vr: (Math.random() - .5) * .3, w: 6 + Math.random() * 10, h: 4 + Math.random() * 6, c: colors[Math.floor(Math.random() * colors.length)] }));
  const t0 = performance.now();
  const frame = t => {
    if (run !== confettiRun) return;
    cx.clearRect(0, 0, W, H);
    const fade = Math.min(1, Math.max(0, (ms - (t - t0)) / 1000));
    for (const p of parts) {
      p.x += p.vx + Math.sin((t + p.r * 999) / 400); p.y += p.vy; p.r += p.vr;
      if (p.y > H + 20 && t - t0 < ms - 1500) { p.y = -20; p.x = Math.random() * W; }
      cx.save(); cx.globalAlpha = fade; cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); cx.restore();
    }
    if (t - t0 < ms) requestAnimationFrame(frame); else cx.clearRect(0, 0, W, H);
  };
  requestAnimationFrame(frame);
}
function confettiStop() { confettiRun++; const cv = $("#confetti"); cv.getContext("2d").clearRect(0, 0, cv.width, cv.height); }
const GOLDS = ["#FBEAB8", "#D9B877", "#B8975A", "#FFFFFF"];

// ---------- Annonces ----------
const ordinal = n => n === 1 ? "1er" : `${n}e`;
// Kings: wk = the winner is king of this game, lk = the loser was (and pays 3 points).
const kingTag = a => a.wk && a.lk ? "👑 Duel de rois · " : a.lk ? "👑 Roi déchu · " : a.wk ? "👑 Le roi · " : "";
const kingLoss = a => a.lk ? `<span class="neg">👑 ${esc(a.l)} −3 pts</span>` : "";
// Braises qui montent : le vainqueur est sur une série de 3 victoires ou plus.
const embers = n => n >= 3 ? Array.from({ length: Math.min(46, 14 + n * 4) }, () => `<i class="ember" style="--x:${(Math.random() * 100).toFixed(1)}%;--s:${(1 + Math.random() * 2.4).toFixed(1)}rem;--t:${(2.4 + Math.random() * 2.6).toFixed(1)}s;--dl:${(Math.random() * 2.5).toFixed(1)}s;--dx:${(Math.random() * 16 - 8).toFixed(1)}rem"></i>`).join("") : "";
const annWin = a => ({
  cls: `win shake${a.lk ? " regicide" : ""}${a.wk ? " crowned" : ""}`, pc: col(a.w), sound: a.lk ? "regicide" : "win", dur: a.lk ? 8000 : 6500, confetti: a.lk ? [col(a.w), ...GOLDS] : null,
  html: `<div class="rays"></div>${embers(a.streak)}<div class="wipe"></div><div class="in"><div class="ak">${kingTag(a)}${esc(a.game)} · ${esc(a.round)}</div>${a.wk ? '<div class="acrown">👑</div>' : ""}<div class="aw gold">${esc(a.w)}</div><div class="ab">${a.lk ? "détrône" : "bat"}</div><div class="al">${a.lk ? '<span class="fall">👑</span>' : ""}${esc(a.l)}</div><div class="af"><span class="pts">+${a.pts} pts${a.wk ? " 👑" : ""}</span>${kingLoss(a)}<span>${ordinal(a.rank)} au général${a.delta > 0 ? ` <b class="up">▲${a.delta}</b>` : ""}</span>${a.streak >= 3 ? `<span>🔥 ${a.streak} victoires d'affilée</span>` : ""}</div></div>`
});
const annFinal = a => ({
  cls: "final shake", pc: col(a.w), sound: "final", dur: 9000, confetti: [col(a.w), ...GOLDS],
  html: `<div class="rays"></div><div class="wipe"></div><div class="in"><div class="ak">${kingTag(a)}Grande finale · ${esc(a.game)}</div><div class="crown">${a.wk ? "👑" : "🏆"}</div><div class="aw gold">${esc(a.w)}</div><div class="ab">champion</div><div class="af"><span class="pts">+${a.pts} pts</span>${kingLoss(a)}<span>${a.lk ? "détrône" : "bat"} ${esc(a.l)} en finale</span><span>${ordinal(a.rank)} au général${a.delta > 0 ? ` <b class="up">▲${a.delta}</b>` : ""}</span></div></div>`
});
const annBadge = a => {
  const b = BADGE_BY_KEY[a.k];
  return { cls: "badge", pc: col(a.p), sound: "badge", dur: 5500, html: `<div class="rays"></div><div class="in"><div class="ak">Succès débloqué</div><div class="big-ic">${b.icon}</div><div class="who">${esc(a.p)}</div><div class="bn gold">${esc(b.name)}</div><div class="det">${esc(a.detail || b.desc)}</div></div>` };
};
// Trois succès ou plus d'un coup : un seul tableau, pour ne pas bloquer l'écran.
const annBadges = l => ({
  cls: "multi1", pc: "#D9B877", sound: "badge", dur: 7000, confetti: GOLDS,
  html: `<div class="rays"></div><div class="in"><div class="ak">Succès débloqués</div><div class="aw gold">Pluie de succès</div><div class="multi${l.length > 3 ? " two" : ""}">${l.slice(0, l.length > 8 ? 8 : l.length).map((x, i) => { const b = BADGE_BY_KEY[x.k]; return `<div style="--c:${col(x.p)};animation-delay:${1.1 + i * .45}s"><i>${b.icon}</i><b>${esc(x.p)}</b><span>${esc(b.name)}</span></div>`; }).join("")}</div>${l.length > 8 ? `<div class="more">et ${l.length - 8} de plus</div>` : ""}</div>`
});
// Affiche plein écran au lancement d'une finale ou d'un duel de rois.
const nameSize = n => n.length > 6 ? "10.5rem" : n.length > 5 ? "12rem" : "14rem";
const annVersus = a => {
  const side = (p, c) => { const s = a.stats[p]; return `<div class="vp1 ${c}" style="--c:${col(p)};--fs:${nameSize(p)}"><div class="cr">${s.king ? "👑" : ""}</div><b>${esc(p)}</b><ul><li><strong>${s.rank}</strong>au général</li><li><strong>${s.wins}</strong>victoire${s.wins > 1 ? "s" : ""}</li><li><strong>${s.bets}</strong>prono${s.bets > 1 ? "s" : ""}</li></ul></div>`; };
  return {
    cls: "versus", pc: "#D9B877", sound: "lead", dur: 8000,
    html: `<div class="vs2">${side(a.a, "l")}${side(a.b, "r")}</div><div class="vk"><div class="ak">${esc(a.title)} · ${esc(a.game)}</div></div><div class="vx gold">VS</div><div class="vf">${esc(a.foot)}</div>`
  };
};
const annBlock = a => ({
  cls: "blockend", pc: col(a.top[0].p), sound: "final", dur: 9000,
  html: `<div class="rays"></div><div class="in"><div class="ak">Fin du bloc ${a.n}</div><div class="aw gold">Le point</div><div class="multi two">${a.champs.map((c, i) => `<div style="--c:${col(c.p)};animation-delay:${.9 + i * .4}s"><i>🏆</i><b>${esc(c.p)}</b><span>champion ${esc(c.game)}</span></div>`).join("")}</div><div class="podium">${[1, 0, 2].map(i => `<div class="p${i + 1}" style="--pc:${col(a.top[i].p)}"><b>${esc(a.top[i].p)}</b><span>${ordinal(i + 1)} · ${a.top[i].total} pts</span></div>`).join("")}</div></div>`
});
const annLead = a => ({
  cls: "lead shake", pc: col(a.p), sound: "lead", dur: 5500,
  html: `<div class="rays"></div><div class="wipe"></div><div class="in"><div class="ak">Nouveau leader du classement</div><div class="aw gold">${esc(a.p)}</div><div class="af"><span class="pts">${a.total} pts</span>${a.was ? `<span>détrône ${esc(a.was)}</span>` : ""}</div></div>`
});
const annChampion = a => ({
  cls: "champion", pc: col(a.top[0].p), sound: "champion", dur: 15000, confetti: [col(a.top[0].p), col(a.top[1].p), col(a.top[2].p), ...GOLDS],
  html: `<div class="rays"></div><div class="in"><div class="ak">Vainqueur du tournoi</div><div class="aw gold">${esc(a.top[0].p)}</div><div class="podium">${[1, 0, 2].map(i => `<div class="p${i + 1}" style="--pc:${col(a.top[i].p)}"><b>${esc(a.top[i].p)}</b><span>${i + 1}${i ? "e" : "er"} · ${a.top[i].total} pts</span></div>`).join("")}</div></div>`
});

// Draw: the two games' first-round pairs appear one by one, like balls out of a hat.
const byeOf = pairs => ROSTER.find(p => !pairs.some(pr => pr.includes(p))) || null;
const annDraw = a => {
  const step = 900, t0 = 1600;
  const col2 = (g, k) => `<div class="dcol"><h3>${esc(g.name)}<small>${esc(g.plat)}</small></h3>${a.games[g.key].map(([x, y], i) =>
    `<div class="dp" style="animation-delay:${t0 + (i * 2 + k) * step}ms;--a:${col(x)};--b:${col(y)}"><b>${crown(x, g.key)}${esc(x)}</b><span>vs</span><b>${crown(y, g.key)}${esc(y)}</b></div>`).join("")}${byeOf(a.games[g.key]) ? `<div class="dp" style="animation-delay:${t0 + (a.games[g.key].length * 2 + k) * step}ms;--a:${col(byeOf(a.games[g.key]))};--b:#888"><b>${esc(byeOf(a.games[g.key]))}</b><span>🪑</span><b style="color:#A9B3AC">exempt</b></div>` : ""}</div>`;
  return {
    cls: "draw", pc: "#D9B877", sound: "draw", dur: t0 + 10 * step + 4500,
    html: `<div class="rays"></div><div class="in"><div class="ak">🎲 Tirage au sort</div><div class="aw gold">Bloc ${a.n}</div><div class="dcols">${a.block.games.map(col2).join("")}</div></div>`
  };
};

const Q = [];
let busy = false;
function enqueue(...items) { Q.push(...items); if (!busy) nextAnn(); }
function nextAnn() {
  if (cerOn()) { Q.length = 0; busy = false; $("#ann").hidden = true; return; }
  const a = Q.shift(), el = $("#ann");
  if (!a) {
    busy = false;
    renderRank();            // overtakes slide in once the announcements are over
    showSlide("overall");
    return;
  }
  busy = true;
  el.className = `ann ${a.cls}`; el.style.setProperty("--pc", a.pc); el.innerHTML = a.html; el.hidden = false;
  sfx(a.sound);
  // Quand les annonces s'accumulent, on raccourcit celles qui restent (sauf le tirage et le sacre).
  if (Q.length > 3 && !/draw|champion/.test(a.cls)) a.dur = Math.max(4500, a.dur * .7);
  if (a.confetti) confetti(a.confetti, a.dur);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => { el.hidden = true; nextAnn(); }, 600); }, a.dur);
}

const kq = [];
let kbusy = false;
function kickoff(k) { kq.push(k); if (!kbusy) nextKick(); }
function nextKick() {
  if (cerOn()) { kq.length = 0; kbusy = false; return; }
  // Le bandeau passe sous les annonces plein écran : il attend qu'elles soient finies.
  if (busy) { kbusy = true; setTimeout(nextKick, 700); return; }
  const k = kq.shift(), el = $("#kick");
  if (!k) { kbusy = false; return; }
  kbusy = true;
  el.classList.toggle("kings", !!k.kings);
  el.innerHTML = `<span>${k.kings ? "👑 Duel de rois" : "Coup d'envoi"}</span><b>${esc(k.a)} <em>vs</em> ${esc(k.b)}</b><span>${esc(k.game)} · ${esc(k.label)}</span>`;
  el.classList.add("on"); sfx("kick");
  setTimeout(() => { el.classList.remove("on"); setTimeout(nextKick, 800); }, 6000);
}

function versusOf(m, duel) {
  const done = Object.entries(R).filter(([id, d]) => !id.endsWith("-tb") && d && d.winner);
  const met = done.filter(([, d]) => samePair(d, m)), wa = met.filter(([, d]) => d.winner === m.a).length, wb = met.length - wa;
  const bets = Object.values(BETS[m.id] || {}).filter(b => samePair(b, m));
  const stat = p => ({ rank: ordinal(A.overall.findIndex(r => r.p === p) + 1), wins: done.filter(([, d]) => d.winner === p).length, bets: bets.filter(b => b.pick === p).length, king: KINGS[p] === m.game.key });
  return { a: m.a, b: m.b, game: m.game.name, title: m.label === "Finale" ? "Grande finale" : duel ? "👑 Duel de rois" : "Duel", stats: { [m.a]: stat(m.a), [m.b]: stat(m.b) },
    foot: !met.length ? "Première rencontre du week-end" : wa === wb ? `${wa} partout ce week-end` : `${wa > wb ? m.a : m.b} mène ${Math.max(wa, wb)}-${Math.min(wa, wb)} ce week-end` };
}

// What changed since the previous snapshot, turned into announcements.
function announce() {
  const rankOf = (AA, p) => AA.overall.findIndex(r => r.p === p) + 1;
  const fresh = Object.entries(R)
    .filter(([id, d]) => !id.endsWith("-tb") && d && d.winner && d.a && d.b && !(prev.R[id] && prev.R[id].winner === d.winner && prev.R[id].a === d.a && prev.R[id].b === d.b))
    .sort((x, y) => (x[1].at || 0) - (y[1].at || 0)).slice(-3);  // after a long disconnection, only the last few
  const out = [];
  for (const [id, d] of fresh) {
    const [key, kind] = id.split("-"), l = d.winner === d.a ? d.b : d.a, rank = rankOf(A, d.winner);
    const wk = KINGS[d.winner] === key, lk = KINGS[l] === key;
    const base = { w: d.winner, l, wk, lk, game: GAME_BY_KEY[key].name, rank, delta: rankOf(prev.A, d.winner) - rank };
    out.push(kind === "final" ? annFinal({ ...base, pts: (wk ? KING_WIN : 5) + 5 }) : annWin({ ...base, round: roundLabel(kind), pts: wk ? KING_WIN : 5, streak: F.streak[d.winner] }));
  }
  const news = [], old = new Set(prev.F.events.map(e => `${e.p}:${e.k}:${e.at}`));
  F.events.filter(e => !old.has(`${e.p}:${e.k}:${e.at}`) && e.k !== "champ").reverse().slice(0, 5).forEach(e => news.push(e));
  if (news.length > 2) out.push(annBadges(news)); else news.forEach(e => out.push(annBadge(e)));
  const [l0, l1] = A.overall, was = prev.A.overall[0];
  if (l0.total > l1.total && was.p !== l0.p && fresh.length) out.push(annLead({ p: l0.p, total: l0.total, was: was.total ? was.p : null }));
  if (prev.CB && CB && prev.CB.block.n < CB.block.n && fresh.length) {
    const n = prev.CB.block.n;
    out.push(annBlock({ n, top: A.overall.slice(0, 3), champs: A.games.filter(G => G.game.block === n && G.final && G.final.winner).map(G => ({ p: G.final.winner, game: G.game.name })) }));
  }
  if (prev.CB && !CB) out.push(annChampion({ top: A.overall.slice(0, 3) }));
  for (const b of BLOCKS) if (DRAWS[b.n] && (!prev.DRAWS[b.n] || prev.DRAWS[b.n].at !== DRAWS[b.n].at)) out.push(annDraw({ n: b.n, block: b, games: DRAWS[b.n].games }));
  if (out.length) enqueue(...out);

  for (const m of A.games.flatMap(openMatches)) {
    if (!samePair(LV[m.id], m) || samePair(prev.LV[m.id], m)) continue;
    const duel = KINGS[m.a] === m.game.key && KINGS[m.b] === m.game.key;
    if (m.label === "Finale" || duel) enqueue(annVersus(versusOf(m, duel)));
    else kickoff({ a: crown(m.a, m.game.key) + m.a, b: crown(m.b, m.game.key) + m.b, kings: KINGS[m.a] === m.game.key && KINGS[m.b] === m.game.key, game: m.game.name, label: m.label === "Finale" ? "Finale" : `match ${m.label}` });
  }
}

// Démo : rejoue des annonces fictives pour régler la télé, sans toucher au tournoi.
function demo() {
  const [w, l, x] = ["Maxime", "Alix", "Lou"];
  const st = (rank, wins, bets, king) => ({ rank, wins, bets, king });
  enqueue(
    annVersus({ a: w, b: l, game: "Smash Bros", title: "Grande finale", foot: `${w} mène 2-1 ce week-end`, stats: { [w]: st("2e", 7, 4, true), [l]: st("1er", 9, 3, false) } }),
    annWin({ w: l, l: w, wk: true, lk: true, game: "Smash Bros", round: "Ronde 2", pts: 8, rank: 2, delta: 3, streak: 3 }),
    annWin({ w, l, game: "Smash Bros", round: "Ronde 3", pts: 5, rank: 2, delta: 1, streak: 1 }),
    annBadge({ p: w, k: "giant", detail: `${l} sur Smash Bros` }),
    annBadges([{ p: w, k: "regicide" }, { p: x, k: "oracle" }, { p: l, k: "streak5" }, { p: w, k: "throne" }, { p: x, k: "phoenix" }]),
    annLead({ p: w, total: 45, was: l }),
    annBlock({ n: 1, top: [{ p: x, total: 45 }, { p: w, total: 40 }, { p: l, total: 35 }], champs: [{ p: w, game: "Rocket League" }, { p: x, game: "Clash Royale" }] }),
    annFinal({ w: x, l: w, game: "Mario Kart", pts: 10, rank: 1, delta: 1 }),
    annDraw({ n: 2, block: BLOCKS[1], games: drawBlock(2) }),
    annChampion({ top: [{ p: x, total: 120 }, { p: w, total: 115 }, { p: l, total: 95 }] })
  );
  kickoff({ a: "👑 " + w, b: "👑 " + l, kings: true, game: "Smash Bros", label: "match N°7" });
}

// ---------- Cérémonie de clôture ----------
// Driven from /regie: the server holds { on, step, shown }. Each step opens in suspense (names spinning,
// drumroll) and the referee's "Révéler" slows the roulette down onto the winner. Key C plays a local demo
// on a simulated tournament (→ or space: reveal / next, ←: back, Esc: quit), without touching the server.
let CER = { on: false }, cerSteps = [], cerKey = "", cerDemo = null, cerTimers = [], drumT = null;
const cerOn = () => !!(cerDemo || CER.on);
const later = (f, ms) => cerTimers.push(setTimeout(f, ms));
function cerClear() { cerTimers.forEach(clearTimeout); cerTimers = []; drum(false); confettiStop(); }

function drum(on) {
  clearInterval(drumT); drumT = null;
  if (!on || !AC || AC.state !== "running") return;
  let i = 0;
  drumT = setInterval(() => { noise(AC.currentTime, .07, Math.min(.35, .08 + i * .004), 1800, 900); i++; }, 70);
}
function cymbal() { if (!AC || AC.state !== "running") return; const t = AC.currentTime + .01; noise(t, 1.6, .4, 9000, 3000); boom(t); }
function sadTrombone() { if (!AC || AC.state !== "running") return; const t = AC.currentTime + .1; [392, 370, 349, 294].forEach((f, i) => osc("sawtooth", f, i === 3 ? 260 : 0, t + i * .45, i === 3 ? 1.4 : .4, .08)); }
function tickSound(f = 1200) { if (AC && AC.state === "running") osc("square", f, 0, AC.currentTime, .03, .04); }

// Roulette: cycles through candidates; land() slows it down onto the winner, then calls done.
function roulette(el, cands, colorOf = col) {
  let i = Math.floor(Math.random() * cands.length), stop = false;
  const show = n => { el.textContent = n; el.style.setProperty("--rc", colorOf(n)); el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick"); };
  const spin = () => { if (stop) return; i = (i + 1) % cands.length; show(cands[i]); later(spin, 85); };
  spin();
  return {
    land(winner, done) {
      stop = true;
      const delays = [100, 120, 140, 170, 200, 240, 290, 350, 430, 530, 650, 800];
      let k = 0, idx = i;
      const step = () => {
        if (k < delays.length) { idx = (idx + 1) % cands.length; show(k === delays.length - 1 ? winner : cands[idx] === winner && k < delays.length - 1 ? cands[(idx + 1) % cands.length] : cands[idx]); tickSound(900 + k * 60); later(step, delays[k++]); }
        else done();
      };
      step();
    }
  };
}

function cerHeader(st, n, total) {
  const kick = { intro: "Cérémonie de clôture", stat: `Statistique`, game: `Roi du jeu · ${st.plat || ""}`, podium: "Podium", ultime: "Le trône" }[st.k];
  return `<div class="rays"></div><div class="spot"></div><div class="stepn">${n + 1} / ${total}</div>`
    + `<div class="in"><div class="ck">${esc(kick)}</div>` + (st.k === "intro" ? "" : `<div class="ct gold">${esc(st.title)}</div><div class="cq">${esc(st.teaser || "")}</div>`);
}
const valHtml = st => `<div class="val">${st.value ? `<span>${esc(st.value)}</span>` : ""}${st.detail ? `<span>${esc(st.detail)}</span>` : ""}</div>`;
function winsHtml(st) {
  return `<div class="wins${st.win.length > 1 ? " many" : ""}">${st.win.map((p, i) => `<div class="wn gold" style="--wc:${col(p)};animation-delay:${i * .25}s">${esc(p)}</div>`).join("")}</div>`;
}

// Renders step n. reveal=true plays the landing; instant=true shows the revealed state without animation.
function cerShow(n, shown, instant) {
  const el = $("#cer"), st = cerSteps[n];
  cerClear();
  if (!st) { el.hidden = true; return; }
  el.hidden = false; $("#ann").hidden = true;
  el.className = `cer ${st.k}${st.mood === "shame" ? " shame" : ""}`;
  el.style.setProperty("--pc", st.win && st.k !== "stat" ? col(st.win[0]) : "#D9B877");
  if (st.k === "intro") {
    el.innerHTML = cerHeader(st, n, cerSteps.length) + `<div class="logo2 gold">Tournoi</div><div class="cq">${esc(st.teaser)}</div><div class="nums">${st.nums.map(([v, l], i) => `<div style="animation-delay:${1 + i * .35}s"><b data-to="${v}">0</b><span>${esc(l)}</span></div>`).join("")}</div></div>`;
    el.querySelectorAll(".nums b").forEach((b, i) => later(() => countUp(b, 0, +b.dataset.to), 1200 + i * 350));
    if (!instant) { sfx("champion"); }
    return;
  }
  el.style.setProperty("--pc", "#D9B877");
  if (st.k === "game") {
    const [a, b] = st.cands;
    el.innerHTML = cerHeader(st, n, cerSteps.length) + `<div class="fduel"><div class="fp" data-p="${esc(a)}" style="--c:${col(a)}">${esc(a)}</div><div class="fvs q">?</div><div class="fp" data-p="${esc(b)}" style="--c:${col(b)}">${esc(b)}</div></div><div id="cerOut"></div></div>`;
  } else {
    el.innerHTML = cerHeader(st, n, cerSteps.length) + `<div id="cerOut"><div class="roul" id="roul">?</div></div></div>`;
  }
  if (shown && instant) return cerResult(st, true);
  if (st.k === "game") {
    const ps = [...el.querySelectorAll(".fp")];
    let hot = 0, alive = true;
    const swap = () => { if (!alive) return; hot ^= 1; ps.forEach((p, i) => { p.classList.toggle("hot", i === hot); p.classList.toggle("cold", i !== hot); }); tickSound(700 + hot * 300); later(swap, 260); };
    later(swap, 1800); later(() => drum(true), 1800);
    cerLand = done => {
      alive = false;
      const delays = [180, 220, 270, 330, 400, 480, 580, 700];
      const target = ps.findIndex(p => p.dataset.p === st.win[0]);
      let k = 0;
      // the last swap always lands on the winner
      const step = () => {
        if (k < delays.length) { hot = k === delays.length - 1 ? target : hot ^ 1; ps.forEach((p, i) => { p.classList.toggle("hot", i === hot); p.classList.toggle("cold", i !== hot); }); tickSound(700 + hot * 300); later(step, delays[k++]); }
        else done();
      };
      step();
    };
  } else {
    const ro = roulette($("#roul"), st.k === "ultime" ? st.cands : st.cands);
    later(() => drum(true), 1400);
    cerLand = done => ro.land(st.win[0], done);
  }
  if (shown) cerReveal();
}
let cerLand = null;

function cerReveal() {
  const st = cerSteps[cerDemo ? cerDemo.step : CER.step];
  if (!st || !cerLand) return;
  const land = cerLand; cerLand = null;
  land(() => cerResult(st, false));
}

function cerResult(st, instant) {
  const el = $("#cer");
  drum(false);
  el.classList.add("rev");
  el.style.setProperty("--pc", st.mood === "shame" ? "#7A2E2A" : col(st.win[0]));
  if (!instant) { el.insertAdjacentHTML("beforeend", '<div class="flash"></div>'); cymbal(); }
  if (st.k === "game") {
    el.querySelectorAll(".fp").forEach(p => {
      const w = p.dataset.p === st.win[0];
      p.classList.remove("hot", "cold"); p.classList.add(w ? "win" : "lose");
      if (w) p.insertAdjacentHTML("beforeend", '<span class="cr">👑</span>');
    });
    const v = el.querySelector(".fvs"); v.classList.remove("q"); v.textContent = "VS";
    $("#cerOut").innerHTML = valHtml(st);
    if (!instant) { later(() => sfx("final"), 300); confetti([col(st.win[0]), ...GOLDS], 7000); }
    return;
  }
  const crown = st.k === "ultime" ? '<div class="crownf">👑</div>' : "";
  const pod = st.k === "ultime" ? `<div class="podium">${[1, 0, 2].map(i => `<div class="p${i + 1}" style="--pc:${col(st.podium[i].p)}"><b>${esc(st.podium[i].p)}</b><span>${i + 1}${i ? "e" : "er"} · ${st.podium[i].total} pts</span></div>`).join("")}</div>` : "";
  $("#cerOut").innerHTML = crown + winsHtml(st) + valHtml(st) + pod;
  if (instant) return;
  if (st.mood === "shame") { sadTrombone(); return; }
  if (st.k === "ultime") { sfx("champion"); confetti([col(st.win[0]), ...GOLDS], 25000); later(() => confetti([col(st.win[0]), ...GOLDS], 25000), 24000); }
  else { sfx(st.k === "podium" ? "final" : "win"); confetti([...st.win.map(col), ...GOLDS], st.k === "podium" ? 8000 : 5000); }
}

// Server-driven ceremony: replays only what changed (a new step, or the reveal of the current one).
function cerSync() {
  if (cerDemo) return;
  if (!CER.on) { if (cerKey) { cerKey = ""; cerClear(); $("#cer").hidden = true; } return; }
  cerSteps = ceremonySteps(R, BETS, KINGS, DRAWS);
  const key = `${CER.step}|${CER.at}`, old = cerKey;
  cerKey = key;
  if (old === key) return;
  const [oStep] = old.split("|");
  if (old && +oStep === CER.step && CER.shown && cerLand) return cerReveal();
  cerShow(CER.step, CER.shown, !!CER.shown);
}

// Local demo on a random tournament, to rehearse the show on the TV.
function simTournament() {
  const R = {}, DRAWS = {}, KINGS = {}, BETS = {}; let t = 1;
  ROSTER.forEach(p => KINGS[p] = GAMES[Math.floor(Math.random() * GAMES.length)].key);
  for (const b of BLOCKS) {
    DRAWS[b.n] = { at: t, games: drawBlock(b.n, Math.random, byeCounts(computeAll(R, KINGS, DRAWS).games, b.n)) };
    for (let moved = true; moved;) {
      moved = false;
      const A = computeAll(R, KINGS, DRAWS);
      for (const G of A.games) if (G.decider && !G.decider.winner) { R[G.decider.id] = { pool: G.decider.pool.slice().sort().join("|"), winner: G.decider.pool[0], at: t++ }; moved = true; }
      for (const m of A.games.flatMap(openMatches)) {
        ROSTER.filter(p => p !== m.a && p !== m.b && Math.random() < .5).forEach(p => (BETS[m.id] ||= {})[p] = { a: m.a, b: m.b, pick: Math.random() < .5 ? m.a : m.b });
        R[m.id] = { a: m.a, b: m.b, winner: Math.random() < .5 ? m.a : m.b, at: t++ }; moved = true;
      }
    }
  }
  return ceremonySteps(R, BETS, KINGS, DRAWS);
}
function demoKey(e) {
  if (!cerDemo) return false;
  if (e.key === "Escape") { cerDemo = null; cerClear(); $("#cer").hidden = true; cerKey = ""; cerSync(); return true; }
  const st = cerSteps[cerDemo.step];
  if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
    if (!cerDemo.shown && st.k !== "intro") { cerDemo.shown = true; cerReveal(); }
    else if (cerDemo.step < cerSteps.length - 1) { cerDemo = { step: cerDemo.step + 1, shown: false }; cerShow(cerDemo.step, false); }
    return true;
  }
  if (e.key === "ArrowLeft" && cerDemo.step > 0) { cerDemo = { step: cerDemo.step - 1, shown: false }; cerShow(cerDemo.step, false); return true; }
  return true;
}

// ---------- Ordres de la régie : message flash, QR code, démo ----------
let SCREEN = {}, flashT = null;
function flashSync() {
  const m = SCREEN.msg, el = $("#flashmsg");
  clearInterval(flashT);
  if (!m) { el.hidden = true; return; }
  const end = m.sec ? m.at + m.sec * 1000 : 0;
  const tick = () => {
    const left = end ? Math.ceil((end - now()) / 1000) : null;
    if (end && left <= 0) { el.hidden = true; clearInterval(flashT); return; }
    $("#flashCount").textContent = left == null ? "" : left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : `${left} s`;
  };
  if (el.hidden || $("#flashTxt").textContent !== m.text) { $("#flashTxt").textContent = m.text; el.hidden = false; el.style.animation = "none"; void el.offsetWidth; el.style.animation = ""; sfx("kick"); }
  tick(); flashT = setInterval(tick, 1000);
}
function screenOrders(old) {
  flashSync();
  if (!old) return;
  if (SCREEN.qr && (!old.qr || old.qr.at !== SCREEN.qr.at) && !$("#qr").hidden) showSlide("join");
  if (SCREEN.demo && (!old.demo || old.demo.at !== SCREEN.demo.at)) demo();
}

// ---------- Flux en direct ----------
function onState(s) {
  const oldScreen = prev ? SCREEN : null;
  SCREEN = s.screen || {};
  R = s.results || {}; P = s.pending || {}; LV = s.live || {}; BETS = s.bets || {}; KINGS = s.kings || {}; DRAWS = s.draws || {};
  if (!cerDemo) setRoster(s.out || []);
  CER = s.ceremony || { on: false };
  A = computeAll(R, KINGS, DRAWS); F = computeFun(R, BETS, KINGS, DRAWS); CB = callBoard(A, LV, P); KS = kingStats(A, KINGS);
  if (prev && !cerOn()) announce();
  prev = { R, LV, A, F, CB, DRAWS };
  render();
  cerSync();
  screenOrders(oldScreen);
}
// Long polling (Cloudflare quick tunnels hold back SSE streams): the server answers as soon as the state changes.
async function connect() {
  let ver = -1, fails = 0, build = null;
  for (;;) {
    try {
      const s = await pollState(ver);
      if (s.b && build && s.b !== build) return location.reload();
      build = s.b;
      fails = 0;
      $("#live").classList.remove("off"); $("#liveTxt").textContent = "Live"; $("#conn").hidden = true;
      if (s.v !== ver) { ver = s.v; onState(s); }
    } catch (e) {
      if (++fails >= 2) { $("#live").classList.add("off"); $("#liveTxt").textContent = "Reconnexion"; $("#conn").hidden = false; }
      await pollPause(Math.min(10e3, 1500 * fails));
    }
  }
}

// ---------- Télé : plein écran, son, écran toujours allumé, curseur caché ----------
let wakeLock = null;
async function wake() { try { if ("wakeLock" in navigator && document.visibilityState === "visible") wakeLock = await navigator.wakeLock.request("screen"); } catch (e) {} }
document.addEventListener("visibilitychange", wake);
document.addEventListener("click", () => {
  audioOn(); wake();
  if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  $("#hint").style.opacity = 0;
});
document.addEventListener("keydown", e => {
  if (demoKey(e)) { e.preventDefault(); return; }
  if ((e.key === "c" || e.key === "C") && !CER.on) { audioOn(); cerSteps = simTournament(); cerDemo = { step: 0, shown: false }; cerShow(0, false); return; }
  if (e.key === "d" || e.key === "D") { audioOn(); demo(); }
  if (e.key === "f" || e.key === "F") document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
});
let idleT;
document.addEventListener("mousemove", () => { document.body.classList.remove("idle"); clearTimeout(idleT); idleT = setTimeout(() => document.body.classList.add("idle"), 3000); });
setTimeout(() => { $("#hint").style.opacity = 0; }, 15e3);

function tickClock() { $("#clock").textContent = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); }
tickClock(); setInterval(tickClock, 10e3);
setInterval(() => { renderStations(); renderRecent(); }, 30e3); // "x min" counters

$("#host").innerHTML = esc(location.host).replace(/\./, ".<wbr>");
if (window.QRCode) new QRCode($("#qr"), { text: location.origin + "/", width: 360, height: 360, colorDark: "#0F1E17", colorLight: "#FFFCF5", correctLevel: QRCode.CorrectLevel.M });
else $("#qr").hidden = true;

render(); applySlide(); wake(); connect();
if (/[?&]demo\b/.test(location.search)) setTimeout(demo, 1500);
