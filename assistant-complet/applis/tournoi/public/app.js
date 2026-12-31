const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const col = p => { const c = COLORS[p]; return `rgb(${c.map(v => Math.round(v * 255)).join(",")})`; };
const sw = p => `<i class="sw" style="background:${col(p)}"></i>`;
const GAME_BY_KEY = Object.fromEntries(GAMES.map(g => [g.key, g]));
const BADGE_BY_KEY = Object.fromEntries(BADGES.map(b => [b.k, b]));
const SHORT = { rl: "RL", cr: "CR", bo2: "BO2", dart: "DART", fifa: "FIFA", mc: "MC", lol: "LOL", smash: "SMASH", cs2: "CS2", mk: "MK" };
const PLAT = { PC: "au PC", "PC 3": "sur le PC 3", Switch: "sur la Switch", IRL: "à la cible", Mobile: "sur vos téléphones" };

// Snapshot from the server, and everything derived from it (computed once per snapshot, not per render).
let R = {}, P = {}, LV = {}, BETS = {}, KINGS = {}, DRAWS = {};
let OUT = [];
let A = computeAll(R), F = computeFun(R, BETS), CB = callBoard(A, LV, P), KS = [];
let loaded = false;    // first snapshot received (the king question waits for it)
let seen = null;       // result ids known at last render, to flash new results
let seenEvents = null; // badge events already announced
let alertKeys = new Set();
let me = null;         // { role: "arb" } | { role: "player", name }
let code = "";
let tab = "live";
let lastBlock = null;  // block last opened in "Matchs"
let installEvt = null, installOff = false;
try { code = localStorage.getItem("tournoi-code") || ""; tab = localStorage.getItem("tournoi-tab") || "live"; installOff = localStorage.getItem("tournoi-noinstall") === "1"; } catch (e) {}
if (tab[0] === "b") lastBlock = +tab.slice(1);
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);


const isArb = () => me && me.role === "arb";
const crown = (p, key) => KINGS[p] === key ? `<span class="kc" title="Roi de ce jeu">👑</span>` : "";
const signed = n => n > 0 ? `+${n}` : String(n);
const myName = () => me && me.role === "player" && ROSTER.includes(me.name) ? me.name : null;   // a player taken out of the tournament sees the spectator view

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("on");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 3200);
}

const ago = at => { const m = Math.max(0, Math.round((now() - at) / 60e3)); return m < 1 ? "à l'instant" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`; };
const roundLabel = kind => kind === "final" ? "Finale" : `Ronde ${kind[1]}`;

function gameState(G) {
  if (G.done) return ["Terminé", "done"];
  if (G.decider && !G.decider.winner) return ["Départage", "go"];
  if (G.final) return ["Finale", "go"];
  const cur = G.rounds.find(r => r.matches && !r.complete);
  const any = G.rounds.some(r => r.matches && r.matches.some(m => m.winner));
  if (!any) return ["À venir", ""];
  return cur ? [`Ronde ${cur.r}`, "go"] : ["", ""];
}

const played = G => G.rounds.reduce((t, r) => t + (r.matches ? r.matches.filter(m => m.winner).length : 0), 0) + (G.final && G.final.winner ? 1 : 0);

// ---------- Personal data ----------
function myMatches(p) {
  return A.games.flatMap(openMatches).filter(m => m.a === p || m.b === p).map(m => ({
    ...m, opp: m.a === p ? m.b : m.a, live: samePair(LV[m.id], m) ? LV[m.id] : null, pend: samePair(P[m.id], m) ? P[m.id] : null
  })).sort((x, y) => x.game.block - y.game.block);
}

function playerStats(p) {
  const row = A.overall.find(r => r.p === p);
  const rankNo = A.overall.indexOf(row) + 1;
  let wins = 0, losses = 0;
  const h2h = {};
  for (const [id, d] of Object.entries(R)) {
    if (id.endsWith("-tb") || !d.winner || (d.a !== p && d.b !== p)) continue;
    const o = d.a === p ? d.b : d.a;
    h2h[o] ||= [0, 0];
    if (d.winner === p) { wins++; h2h[o][0]++; } else { losses++; h2h[o][1]++; }
  }
  return { row, rankNo, wins, losses, h2h };
}

// ---------- Alerts: what the logged-in player (or referee) must do now ----------
function alerts() {
  const out = [];
  const p = myName();
  if (p) {
    for (const m of myMatches(p)) {
      const tag = `<b>${esc(m.game.name)}</b> ${m.label} contre ${sw(m.opp)}<b>${esc(m.opp)}</b>`;
      if (m.pend && m.pend.by !== p) out.push({ key: `c:${m.id}`, hot: true, html: `<span>⚠ ${esc(m.pend.by)} déclare avoir gagné ${tag}.</span>`, btns: [["confirm", m.id, "Confirmer", "gold"], ["reject", m.id, "Contester", ""]] });
      else if (m.pend) out.push({ key: `w:${m.id}`, html: `<span>⏳ Victoire déclarée sur ${tag} : en attente de la confirmation de ${esc(m.opp)}.</span>`, btns: [] });
      else if (m.live) out.push({ key: `l:${m.id}`, html: `<span>🎮 En cours : ${tag} (${ago(m.live.at)}). Qui a gagné ?</span>`, btns: [["declare", m.id, "J'ai gagné", "gold", p], ["declare", m.id, "J'ai perdu", "", m.opp]] });
    }
    if (CB) for (const x of CB.games) {
      if (x.next && !x.playing && (x.next.a === p || x.next.b === p)) {
        const o = x.next.a === p ? x.next.b : x.next.a;
        out.push({ key: `t:${x.next.id}`, hot: true, html: `<span>🔔 <b>C'est ton tour !</b> ${esc(x.next.game.name)} ${x.next.label} contre ${sw(o)}<b>${esc(o)}</b>, ${PLAT[x.next.game.plat] || ""}.</span>`, btns: [["start", x.next.id, "Lancer le match", "gold"]] });
      }
    }
  } else if (isArb()) {
    const n = Object.keys(P).length;
    if (n) out.push({ key: "arb-pend", html: `<span>⚖ ${n} résultat${n > 1 ? "s" : ""} en attente de confirmation (voir l'onglet Direct).</span>`, btns: [] });
  }
  return out;
}

function renderAlerts() {
  const list = alerts();
  $("#alerts").innerHTML = list.map(a => `<div class="alert ${a.hot ? "hot" : ""}">${a.html}<span class="abtns">${a.btns.map(([op, id, label, cls, w]) =>
    `<button class="btn ${cls}" data-act="${op}" data-id="${id}"${w ? ` data-w="${esc(w)}"` : ""}>${label}</button>`).join("")}</span></div>`).join("");
  const keys = new Set(list.filter(a => a.hot).map(a => a.key));
  const fresh = [...keys].some(k => !alertKeys.has(k));
  if (fresh && seen) { try { navigator.vibrate && navigator.vibrate([180, 80, 180]); } catch (e) {} }
  alertKeys = keys;
  document.title = keys.size ? `(${keys.size}) TOURNOI Live` : "TOURNOI Live";
}

// ---------- Header, ticker, tabs ----------
function renderHero() {
  const total = A.games.reduce((s, G) => s + played(G), 0);
  const lead = A.overall[0];
  const p = myName();
  const third = p
    ? (() => { const s = playerStats(p); return `<div class="hs"><div class="k">Toi · ${esc(p)}</div><div class="v">${s.row.total ? `${s.rankNo}<small>${s.rankNo === 1 ? "er" : "e"} · ${s.row.total} pts</small>` : "—"}</div></div>`; })()
    : `<div class="hs"><div class="k">En cours</div><div class="v">${CB ? `Bloc ${CB.block.n}` : "Fini"}</div></div>`;
  $("#hstats").innerHTML = `
    <div class="hs"><div class="k">Matchs joués</div><div class="v">${total}<small>/ ${totalMatches()}</small></div></div>
    <div class="hs"><div class="k">Leader</div><div class="v">${lead.total ? `<span class="gold-txt">${esc(lead.p)}</span><small>${lead.total} pts</small>` : "—"}</div></div>${third}`;
}

function renderTicker() {
  const res = Object.entries(R)
    .filter(([, d]) => d && d.winner && d.a && d.b)
    .map(([id, d]) => {
      const [key, kind] = id.split("-"), lo = d.winner === d.a ? d.b : d.a;
      const g = GAME_BY_KEY[key];
      return { at: d.at || 0, html: `<span><b class="g">${esc(g ? g.name : key)}${kind === "final" ? " · Finale" : ""}</b>${sw(d.winner)}<b class="w">${esc(d.winner)}${crown(d.winner, key)}</b><span class="x" style="padding:0">${KINGS[lo] === key ? "détrône 👑" : "bat"}</span>${esc(lo)}</span>` };
    });
  const ach = F.events.map(e => { const b = BADGE_BY_KEY[e.k]; return { at: e.at + 1, html: `<span><b class="g">${b.icon} Succès</b>${sw(e.p)}<b class="w">${esc(e.p)}</b> ${esc(b.name)}${e.detail ? ` <span class="x" style="padding:0">· ${esc(e.detail)}</span>` : ""}</span>` }; });
  const items = res.concat(ach).sort((x, y) => y.at - x.at).slice(0, 18).map(x => x.html);
  const base = items.length ? items : [`<span><b class="g">En attente du coup d'envoi</b> Bloc 1 : Rocket League &amp; Clash Royale</span>`, `<span><b class="g">${ROSTER.length} joueurs</b> 10 jeux · jusqu'à 250 points chacun (hors rois)</span>`, `<span><b class="g">Format</b> ronde suisse · 3 rondes + finale</span>`, `<span><b class="g">🏅 ${BADGES.length} succès</b> à débloquer pendant le week-end</span>`];
  let loop = base; while (loop.length < 6) loop = loop.concat(base);
  const html = loop.concat(loop).join("");
  const t = $("#ticker");
  if (t.innerHTML !== html) { t.innerHTML = html; t.style.animationDuration = `${Math.max(30, loop.length * 6)}s`; }
}

const ICONS = {
  me: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  live: '<circle cx="12" cy="12" r="2.2"/><path d="M8.1 8.1a5.5 5.5 0 0 0 0 7.8M15.9 8.1a5.5 5.5 0 0 1 0 7.8M5.2 5.2a9.6 9.6 0 0 0 0 13.6M18.8 5.2a9.6 9.6 0 0 1 0 13.6"/>',
  overall: '<path d="M8 21h8M12 16.5V21M7 3.5h10V9a5 5 0 0 1-10 0V3.5ZM7 5.5H4V7a3 3 0 0 0 3 3M17 5.5h3V7a3 3 0 0 1-3 3"/>',
  blocks: '<path d="M6.5 8.5h11a4 4 0 0 1 3.9 4.8l-.9 4.4a2 2 0 0 1-3.4 1L14.6 16H9.4l-2.5 2.7a2 2 0 0 1-3.4-1l-.9-4.4a4 4 0 0 1 3.9-4.8ZM8 11v3M6.5 12.5h3"/><circle cx="16" cy="12" r=".6"/><circle cx="17.5" cy="13.5" r=".6"/>',
  pronos: '<circle cx="12" cy="11" r="7.5"/><path d="M7 21h10M9 8.5a3.5 3.5 0 0 1 3-1.8"/>'
};
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

// Bottom bar on phones, top bar on large screens.
function renderTabs() {
  const p = myName();
  const curB = CB ? CB.block.n : BLOCKS.length;
  const bt = `b${tab[0] === "b" ? tab.slice(1) : lastBlock || curB}`;
  const items = [
    p ? { k: "me", attr: 'data-tab="me"', label: esc(p), sel: tab === "me", mine: true, nb: alertKeys.size }
      : isArb() ? null : { k: "me", attr: 'data-act="login"', label: "Connexion", sel: false },
    { k: "live", attr: 'data-tab="live"', label: "Direct", sel: tab === "live", dot: CB && CB.live.length },
    { k: "overall", attr: 'data-tab="overall"', label: "Classement", sel: tab === "overall" },
    { k: "blocks", attr: `data-tab="${bt}"`, label: "Matchs", sel: tab[0] === "b" },
    { k: "pronos", attr: 'data-tab="pronos"', label: "Pronos", sel: tab === "pronos" }
  ].filter(Boolean);
  $("#tabs").innerHTML = items.map(x =>
    `<button class="tab${x.mine ? " mine" : ""}" role="tab" ${x.attr} aria-selected="${x.sel}"${x.mine ? ` style="--pc:${col(p)}"` : ""}><span><span class="ic">${icon(x.k)}${x.dot ? '<i class="pill"></i>' : ""}${x.nb ? `<b class="nb">${x.nb}</b>` : ""}</span><span class="lb">${x.label}</span></span></button>`).join("");
}

// ---------- Match rows ----------
function canClick(m) {
  if (isArb()) return true;
  const p = myName();
  return !!p && !m.winner && (m.a === p || m.b === p);
}

function playerBtn(p, m, side, attrs) {
  const pend = !m.winner && samePair(P[m.id], m) && P[m.id].winner === p;
  const cls = m.winner ? (m.winner === p ? "w" : "l") : pend ? "pend" : "";
  const fresh = m.winner === p && seen && !seen.has(m.id) ? " fresh" : "";
  const ok = canClick(m);
  return `<button class="pl ${side} ${cls}${fresh}${p === myName() ? " me" : ""}" style="--pc:${col(p)}" ${attrs} ${ok ? "" : "disabled"} title="${ok ? `Victoire de ${esc(p)}` : ""}"><span class="nm">${esc(p)}${crown(p, m.id.split("-")[0])}</span><span class="crown">${pend ? "?" : "WIN"}</span></button>`;
}

function matchRow(m, no) {
  const a = `data-act="win" data-id="${m.id}" data-a="${esc(m.a)}" data-b="${esc(m.b)}"`;
  const live = !m.winner && samePair(LV[m.id], m);
  return `<div class="match"><span class="no">${no}</span>
    ${playerBtn(m.a, m, "a", `${a} data-w="${esc(m.a)}"`)}<span class="vs${live ? " on" : ""}">${live ? "LIVE" : "VS"}</span>${playerBtn(m.b, m, "b", `${a} data-w="${esc(m.b)}"`)}
    <button class="undo" data-act="undo" data-id="${m.id}" title="Annuler ce résultat" ${m.winner && isArb() ? "" : "hidden"}>↺</button></div>`;
}

function standingsTable(G) {
  const finalists = G.final ? [G.final.a, G.final.b] : [];
  const rows = G.standings.slice();
  if (G.final && G.final.winner) {
    const lo = G.final.winner === G.final.a ? G.final.b : G.final.a;
    rows.sort((x, y) => (y.p === G.final.winner) - (x.p === G.final.winner) || (y.p === lo) - (x.p === lo));
  }
  return `<table><thead><tr><th>#</th><th>Joueur</th><th>V</th><th title="Buchholz : total des victoires des adversaires rencontrés">Bh</th><th>Pts</th></tr></thead><tbody>
    ${rows.map((r, i) => `<tr class="${finalists.includes(r.p) ? "top" : ""}${r.p === myName() ? " mine" : ""}"><td class="rk">${String(i + 1).padStart(2, "0")}</td><td class="who"><span class="in">${sw(r.p)}${esc(r.p)}${crown(r.p, G.game.key)}${r.tie ? '<span title="Égalité parfaite" style="color:var(--muted)">=</span>' : ""}</span></td><td>${r.wins}</td><td>${r.bh}</td><td class="pts">${G.pts[r.p]}</td></tr>`).join("")}
  </tbody></table>`;
}

const segs = n => `<span class="segs">${Array.from({ length: perRound() }, (_, i) => i).map(i => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;

function gamePanel(G) {
  const [st, cls] = gameState(G);
  const g = G.game;
  let html = `<section class="game"><header class="ghead"><span class="wm">${SHORT[g.key]}</span><div><h3>${esc(g.name)}</h3><span class="plat">${esc(g.plat)}</span></div>${st ? `<span class="state ${cls}">${st}</span>` : ""}</header>${gameRulesBox(g.key)}`;
  G.rounds.forEach((rd, i) => {
    const prev = G.rounds[i - 1];
    const done = rd.matches ? rd.matches.filter(m => m.winner).length : 0;
    html += `<div class="round"><div class="rh"><h4>Ronde ${rd.r}<em>${i === 0 ? "tirage" : "suisse"}</em></h4>${rd.matches ? segs(done) : ""}</div>`;
    if (!rd.matches && rd.r === 1) {
      html += `<div class="wait"><b>🎲</b><span>${g.block === 1 ? `Tirage au sort lancé par l'arbitre au coup d'envoi. Royaumes choisis : ${ROSTER.filter(p => KINGS[p]).length}/${ROSTER.length}.` : `Tirage au sort automatique dès la fin du bloc ${g.block - 1}.`}</span></div>`;
    } else if (!rd.matches) {
      const pd = prev && prev.matches ? prev.matches.filter(m => m.winner).length : 0;
      html += `<div class="wait"><b>${pd}/${perRound()}</b><span>Les appariements tombent automatiquement dès que la ronde ${rd.r - 1} est complète.</span></div>`;
    } else {
      rd.matches.forEach((m, k) => { html += matchRow(m, String(i * perRound() + k + 1).padStart(2, "0")); });
      if (rd.bye) html += `<div class="wait bye"><b>🪑</b><span><b>${esc(rd.bye)}</b> est exempt cette ronde : victoire offerte, +5 pts.</span></div>`;
    }
    html += `</div>`;
  });
  if (G.rounds[2].complete) {
    html += `<div class="final">`;
    if (G.decider) {
      const d = G.decider, w = d.winner;
      const can = isArb() || d.pool.includes(myName());
      html += `<div class="rh"><h4><span>${d.pool.length === 2 ? "Match de départage" : `Départage à ${d.pool.length}`}</span></h4></div>
        <p class="sub">Égalité parfaite pour la 2e place (victoires, Buchholz${d.pool.length === 2 ? ", pas de confrontation directe" : ""}). ${d.pool.length === 2 ? "Jouez un match sec" : "Départagez-vous"}, puis cliquez sur le qualifié.</p>
        <div class="dec">${d.pool.map(p => `<button class="pl a ${w ? (w === p ? "w" : "l") : ""}" style="--pc:${col(p)}" data-act="tb" data-id="${d.id}" data-w="${esc(p)}" data-pool="${esc(d.pool.slice().sort().join("|"))}" ${can ? "" : "disabled"}><span class="nm">${esc(p)}</span><span class="crown">QUALIFIÉ</span></button>`).join("")}
        <button class="undo" data-act="undo" data-id="${d.id}" title="Annuler" ${w && isArb() ? "" : "hidden"}>↺</button></div>`;
    }
    if (G.final) {
      html += `<div class="rh"><h4><span>Grande finale</span></h4><span class="bonus">+5 PTS</span></div>${matchRow(G.final, "🏆")}`;
      if (G.final.winner) html += `<div class="champ"><div class="k">Champion ${esc(g.name)}</div><div class="n">${esc(G.final.winner)}</div></div>`;
    }
    html += `</div>`;
  }
  html += `<details class="stand" open><summary>Classement ${esc(g.name)}</summary>${standingsTable(G)}</details></section>`;
  return html;
}

// ---------- "Maintenant": who plays where ----------
function callView(blockN) {
  if (!CB || (blockN && CB.block.n !== blockN)) return "";
  const p = myName();
  const line = (m, extra) => `${sw(m.a)}<b>${esc(m.a)}</b> <span class="x">vs</span> ${sw(m.b)}<b>${esc(m.b)}</b>${extra || ""}`;
  return `<div class="sec small"><h2>Maintenant</h2><span class="kick">Bloc ${CB.block.n}</span></div><div class="calls">${CB.games.map(x => {
    const g = x.G.game;
    let body;
    if (x.playing) body = `<div class="cl live"><span class="lab">En cours · ${x.playing.label}</span>${line(x.playing, ` <span class="x">· ${ago(x.playing.since)}</span>`)}</div>`;
    else if (x.next) body = `<div class="cl ready"><span class="lab">Appel · ${x.next.label}</span>${line(x.next)}${(isArb() || x.next.a === p || x.next.b === p) ? `<button class="btn gold" data-act="start" data-id="${x.next.id}">Lancer</button>` : ""}</div>`;
    else if (x.blocked) body = `<div class="cl"><span class="lab">En attente · ${x.blocked.label}</span>${line(x.blocked)}<span class="x"> · un joueur est occupé</span></div>`;
    else if (!x.G.rounds[0].matches) body = `<div class="cl"><span class="lab">Tirage au sort</span>🎲 Les matchs tombent au tirage du bloc.</div>`;
    else if (x.G.done) body = `<div class="cl"><span class="lab">Terminé</span>🏆 ${sw(x.G.final.winner)}<b>${esc(x.G.final.winner)}</b></div>`;
    else body = `<div class="cl"><span class="lab">Patience</span>Résultats à confirmer ou départage en cours.</div>`;
    if (x.playing && x.next) body += `<div class="cl"><span class="lab">Ensuite · ${x.next.label}</span>${line(x.next)}</div>`;
    const conf = x.toConfirm.map(m => {
      const d = P[m.id], lo = d.winner === m.a ? m.b : m.a;
      const can = isArb() || lo === p;
      return `<div class="cl pendl"><span class="lab">À confirmer · ${m.label}</span>${sw(d.winner)}<b>${esc(d.winner)}</b> <span class="x">dit avoir battu</span> ${esc(lo)}${can ? `<button class="btn gold" data-act="confirm" data-id="${m.id}">Confirmer</button><button class="btn" data-act="reject" data-id="${m.id}">Contester</button>` : ""}</div>`;
    }).join("");
    return `<div class="call"><div class="ch"><b>${esc(g.name)}</b><span>${esc(g.plat)} · ${x.left} match${x.left > 1 ? "s" : ""} restant${x.left > 1 ? "s" : ""}</span></div>${body}${conf}</div>`;
  }).join("")}</div>`;
}

// ---------- Pronos ----------
function betCard(m) {
  const bets = Object.entries(BETS[m.id] || {}).filter(([, b]) => samePair(b, m));
  const n = x => bets.filter(([, b]) => b.pick === x).length;
  const mine = (BETS[m.id] || {})[myName()];
  const pick = mine && samePair(mine, m) ? mine.pick : null;
  const btn = x => `<button class="pl ${x === m.a ? "a" : "b"} ${pick === x ? "w" : pick ? "l" : ""}" style="--pc:${col(x)}" data-act="bet" data-id="${m.id}" data-w="${esc(x)}"><span class="nm">${esc(x)}</span><span class="cnt">${n(x)}</span></button>`;
  return `<div class="bet"><div class="bh"><b>${esc(m.game.name)}</b> ${m.label}</div><div class="match nb">${btn(m.a)}<span class="vs">VS</span>${btn(m.b)}</div></div>`;
}

function pronoBoard() {
  const rows = ROSTER.map(p => ({ p, ...F.pronos[p] })).sort((x, y) => y.pts - x.pts || y.good - x.good || pidx(x.p) - pidx(y.p));
  if (!rows.some(r => r.total)) return `<p class="sub">Aucun prono validé pour l'instant. Connecte-toi avec ton code pour parier sur les matchs des autres : 1 point par bon prono, +1 si tu avais vu juste contre la majorité.</p>`;
  return `<div class="overall"><table><thead><tr><th>#</th><th>Pronostiqueur</th><th>Bons</th><th>Pts</th></tr></thead><tbody>${rows.map((r, i) =>
    `<tr class="${r.p === myName() ? "mine" : ""}"><td class="rk">${String(i + 1).padStart(2, "0")}</td><td class="who"><span class="in">${sw(r.p)}${esc(r.p)}</span></td><td>${r.good}/${r.total}</td><td class="pts">${r.pts}</td></tr>`).join("")}</tbody></table></div>`;
}

// ---------- Views ----------
function badgeFeed() {
  if (!F.events.length) return "";
  return `<div class="sec small"><h2>Derniers succès</h2></div><div class="feed">${F.events.slice(0, 6).map(e => {
    const b = BADGE_BY_KEY[e.k];
    return `<div class="fe" style="--pc:${col(e.p)}"><span class="bi">${b.icon}</span><div><b>${esc(e.p)}</b> · ${esc(b.name)}<small>${esc(e.detail || b.desc)}</small></div></div>`;
  }).join("")}</div>`;
}

function overallView() {
  const any = Object.keys(R).length > 0;
  const max = Math.max(1, A.overall[0].total);
  let html = `<div class="sec"><h2>Classement général</h2></div><p class="sub">5 points par victoire, +5 pour chaque finale gagnée. 👑 Sur le jeu dont tu es le roi : 8 points par victoire, mais −3 par défaite.</p>`;
  if (any) {
    const [p1, p2, p3] = A.overall;
    const pod = (r, k) => `<div class="pod p${k}" style="--pc:${col(r.p)}"><div class="top"></div><div class="body"><div class="r">${k}</div><div class="n">${esc(r.p)}</div><div class="p">${r.total} pts · ${r.finals} finale${r.finals > 1 ? "s" : ""}</div></div></div>`;
    html += `<div class="podium">${pod(p2, 2)}${pod(p1, 1)}${pod(p3, 3)}</div>`;
  } else {
    html += `<div class="roster">${ROSTER.map(p => `<div class="fighter" style="--pc:${col(p)}"><div class="n">${esc(p)}</div><div class="k">0 pt · prêt</div></div>`).join("")}</div>`;
  }
  html += `<div class="prog">${BLOCKS.map(b => {
    const gs = A.games.filter(G => G.game.block === b.n);
    const pct = Math.round(100 * gs.reduce((s, G) => s + played(G), 0) / (gs.length * matchesPerGame()));
    return `<button class="blk" data-tab="b${b.n}"><div class="bn"><span>BLOC</span> ${b.n}</div><div class="gn">${b.games.map(g => esc(g.name)).join(" · ")}</div><span class="pc">${pct}%</span><div class="meter"><i style="width:${pct}%"></i></div></button>`;
  }).join("")}</div>`;
  html += `<div class="overall"><table><thead><tr><th>#</th><th>Joueur</th>${A.games.map(G => `<th class="g" title="${esc(G.game.name)}">${SHORT[G.game.key]}</th>`).join("")}<th>V</th><th title="Succès débloqués">🏅</th><th>Total</th></tr></thead><tbody>
    ${A.overall.map((r, i) => `<tr class="${i < 3 && r.total ? "top" : ""}${r.p === myName() ? " mine" : ""}"><td class="rk">${String(i + 1).padStart(2, "0")}</td><td class="who"><span class="in">${sw(r.p)}${esc(r.p)}</span></td>${r.per.map((v, k) => `<td class="g"><span style="background:${v < 0 ? "rgba(216,58,46,.35)" : `rgba(184,151,90,${Math.min(.85, v / 25 * .85).toFixed(2)})`};${v >= 18 ? "color:#1A1306" : v ? "" : "color:var(--muted)"}">${v || "·"}${KINGS[r.p] === A.games[k].game.key ? "<i>👑</i>" : ""}</span></td>`).join("")}<td>${r.wins}</td><td>${Object.values(F.badges[r.p]).reduce((s, n) => s + n, 0) || "·"}</td><td class="tot">${r.total}<i class="bar" style="width:${Math.round(80 * r.total / max)}px"></i></td></tr>`).join("")}
  </tbody></table></div>`;
  html += kingsView();
  html += `<a class="tvlink" href="/ecran" target="_blank" rel="noopener"><i>📺</i><div><b>Écran géant</b><span>Le récap du tournoi en direct, avec les annonces animées. À ouvrir sur la télé ou le vidéoprojecteur.</span></div></a>`;
  if (isArb()) html += logoutBtn();
  html += rulebook();
  html += `<p class="rules">Format par jeu : ronde suisse en 3 rondes (ronde 1 tirée au sort par le serveur pour les deux jeux du bloc, sans le même duel sur les deux postes : bloc 1 lancé par l'arbitre au coup d'envoi, puis chaque bloc à la fin du précédent ; rondes 2 et 3 entre joueurs au même bilan, sans revanche), puis finale entre le 1er et le 2e. Effectif impair : à chaque ronde, un joueur est exempt et marque une victoire (5 points, sans effet de roi), jamais deux fois dans le même jeu. Rois : à sa première connexion, chacun choisit le jeu dont il se dit le roi, une fois pour toutes et avant le tirage du bloc 1 ; sur ce jeu, finale comprise, une victoire vaut 8 points au lieu de 5 et une défaite en coûte 3. Plusieurs rois par jeu possibles. Départage : Buchholz, puis confrontation directe, puis match sec. Résultats : le perdant qui déclare sa défaite valide directement ; le gagnant qui déclare sa victoire attend la confirmation du perdant. L'arbitre peut tout corriger.</p>`;
  return html;
}

function meView() {
  const p = myName();
  if (!p) return overallView();
  const s = playerStats(p), streak = F.streak[p], pr = F.pronos[p];
  const prRank = ROSTER.map(x => F.pronos[x]).sort((x, y) => y.pts - x.pts).findIndex(x => x === pr) + 1;
  let html = `<section class="mecard" style="--pc:${col(p)}"><div class="mn">${esc(p)}</div><div class="mstats">
    <div><b>${s.row.total ? `${s.rankNo}<sup>e</sup>` : "—"}</b><span>au général</span></div>
    <div><b>${s.row.total}</b><span>points</span></div>
    <div><b>${s.wins}-${s.losses}</b><span>bilan V-D</span></div>
    <div><b>${streak ? `🔥 ${streak}` : "0"}</b><span>série en cours</span></div>
    <div><b>${pr.pts}</b><span>pts pronos${pr.total ? ` · ${prRank}e` : ""}</span></div>
    ${(() => { const k = KS.find(x => x.p === p); return k ? `<div class="mking"><b>👑 ${SHORT[k.key]}</b><span>roi · ${k.w}-${k.l} · ${signed(k.delta)} pts</span></div>` : `<div><b>—</b><span>pas de couronne</span></div>`; })()}
  </div></section>`;

  const mine = myMatches(p);
  html += `<div class="sec small"><h2>Tes matchs</h2><span class="kick">${mine.length} à jouer</span></div>`;
  html += mine.length ? `<div class="mylist">${mine.slice(0, 8).map(m => {
    let st = "", btns = "";
    if (m.pend && m.pend.by !== p) { st = `${esc(m.pend.by)} déclare avoir gagné`; btns = `<button class="btn gold" data-act="confirm" data-id="${m.id}">Confirmer</button><button class="btn" data-act="reject" data-id="${m.id}">Contester</button>`; }
    else if (m.pend) st = `en attente de confirmation de ${esc(m.opp)}`;
    else if (m.live) { st = `en cours · ${ago(m.live.at)}`; btns = `<button class="btn gold" data-act="declare" data-id="${m.id}" data-w="${esc(p)}">J'ai gagné</button><button class="btn" data-act="declare" data-id="${m.id}" data-w="${esc(m.opp)}">J'ai perdu</button>`; }
    else {
      const called = CB && CB.games.some(x => x.next && x.next.id === m.id && !x.playing);
      st = called ? "<b class=\"go\">c'est ton tour</b>" : `bloc ${m.game.block}`;
      if (called) btns = `<button class="btn gold" data-act="start" data-id="${m.id}">Lancer</button>`;
    }
    const h = s.h2h[m.opp];
    return `<div class="my"><div class="myg"><b>${esc(m.game.name)}</b><span>${m.label}</span></div><div class="myo">contre ${sw(m.opp)}<b>${esc(m.opp)}</b>${h ? `<small>face-à-face ${h[0]}-${h[1]}</small>` : ""}</div><div class="mys">${st}</div><div class="abtns">${btns}</div></div>`;
  }).join("")}</div>` : `<p class="sub">Aucun match en attente pour toi : les prochains appariements tombent dès que la ronde en cours est complète.</p>`;

  html += `<div class="sec small"><h2>Tes succès</h2><span class="kick">${BADGES.filter(b => F.badges[p][b.k]).length}/${BADGES.length}</span></div><div class="badges">${BADGES.map(b => {
    const n = F.badges[p][b.k];
    return `<div class="badge ${n ? "on" : ""}"><span class="bi">${b.icon}</span><b>${esc(b.name)}${n > 1 ? ` ×${n}` : ""}</b><small>${esc(b.desc)}</small></div>`;
  }).join("")}</div>`;

  const opps = ROSTER.filter(o => o !== p);
  html += `<div class="sec small"><h2>Face-à-face</h2></div><div class="h2h">${opps.map(o => {
    const h = s.h2h[o] || [0, 0];
    const cls = h[0] > h[1] ? "up" : h[0] < h[1] ? "down" : "";
    return `<div class="hh ${cls}" style="--pc:${col(o)}"><b>${esc(o)}</b><span>${h[0]}-${h[1]}</span></div>`;
  }).join("")}</div>`;

  html += `<div class="sec small"><h2>Par jeu</h2></div><div class="overall"><table><thead><tr><th></th><th>Jeu</th><th>V</th><th>Pts</th><th>Statut</th></tr></thead><tbody>${A.games.map(G => {
    const st = G.standings.find(x => x.p === p);
    const fin = G.final && (G.final.a === p || G.final.b === p);
    const status = G.final && G.final.winner === p ? "🏆 Champion" : fin ? (G.final.winner ? "Finaliste" : "En finale") : G.done ? "—" : played(G) ? "en cours" : "à venir";
    return `<tr><td class="rk">${SHORT[G.game.key]}</td><td class="who">${esc(G.game.name)}${crown(p, G.game.key)}</td><td>${st.wins}</td><td class="pts">${G.pts[p]}</td><td>${status}</td></tr>`;
  }).join("")}</tbody></table></div>`;
  return html + logoutBtn();
}

const logoutBtn = () => `<button class="btn logout" data-act="login">Se déconnecter${isArb() ? " (arbitre)" : ""}</button>`;

// ---------- Tirage au sort ----------
function drawCard() {
  if (!CB || DRAWS[CB.block.n]) return "";
  const n = CB.block.n, missing = ROSTER.filter(p => !KINGS[p]);
  const txt = n === 1
    ? `<b>Tirage au sort du bloc 1</b> lancé par l'arbitre au coup d'envoi. Royaumes choisis : ${ROSTER.length - missing.length}/${ROSTER.length}.${missing.length ? ` <span class="x">Manque${missing.length > 1 ? "nt" : ""} : ${missing.map(esc).join(", ")}.</span>` : ""}`
    : `<b>Tirage au sort du bloc ${n}</b> dès la fin du bloc ${n - 1}.`;
  return `<div class="alert draw"><span>🎲 ${txt}</span><span class="abtns">${isArb() ? drawBtn(n) : ""}</span></div>`;
}
const drawBtn = n => !DRAWS[n] ? (BLOCKS.every(b => b.n >= n || DRAWS[b.n]) ? `<button class="btn gold" data-act="draw" data-id="${n}">Tirer au sort maintenant</button>` : "")
  : blockUntouched(n, R, LV, P) ? `<button class="btn" data-act="redraw" data-id="${n}">🎲 Refaire le tirage</button>` : "";

// ---------- Rois ----------
function kingsView() {
  let html = `<div class="sec small"><h2>Les rois</h2><span class="kick">👑 ${KS.length}/${ROSTER.length}</span></div>`;
  html += KS.length ? `<div class="kings">${GAMES.filter(g => KS.some(k => k.key === g.key)).map(g => `<div class="kg"><b>${esc(g.name)}</b>${KS.filter(k => k.key === g.key).map(k =>
    `<span class="kp${k.p === myName() ? " mine" : ""}" style="--pc:${col(k.p)}">👑 ${esc(k.p)}<small>${k.w}-${k.l} · <em class="${k.delta < 0 ? "neg" : k.delta ? "pos" : ""}">${signed(k.delta)}</em></small></span>`).join("")}</div>`).join("")}</div>`
    : `<p class="sub">Personne n'a encore choisi sa couronne : la question arrive à la première connexion de chaque joueur.</p>`;
  if (isArb()) html += `<details class="kedit"><summary>Arbitre : attribuer ou retirer une couronne</summary><div class="kgrid2">${ROSTER.map(p =>
    `<label>${sw(p)}${esc(p)}<select data-king="${esc(p)}"><option value="">— aucun —</option>${GAMES.map(g => `<option value="${g.key}"${KINGS[p] === g.key ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select></label>`).join("")}</div></details>`;
  return html;
}

// First login: the player must pick their kingdom before their first match starts.
function renderKing() {
  const p = myName(), d = $("#king");
  const show = loaded && !!p && !KINGS[p] && !kingLocked(DRAWS);
  if (!show) { d.hidden = true; return; }
  $("#kingGrid").innerHTML = BLOCKS.flatMap(b => b.games).map(g => {
    const ks = KS.filter(k => k.key === g.key).map(k => k.p);
    return `<button class="kch" data-act="king" data-g="${g.key}"><b>${esc(g.name)}</b><small>${esc(g.plat)}${ks.length ? ` · 👑 ${ks.map(esc).join(", ")}` : ""}</small></button>`;
  }).join("");
  d.hidden = false;
}

function installCard() {
  if (standalone || installOff || !(installEvt || ios) || !matchMedia("(max-width:760px)").matches) return "";
  return `<div class="alert install"><span>📲 <b>Installe l'appli</b> ${installEvt ? "sur ton écran d'accueil : plein écran, et le tournoi à portée de pouce." : "Touche Partager puis « Sur l'écran d'accueil » : plein écran, et le tournoi à portée de pouce."}</span><span class="abtns">${installEvt ? '<button class="btn gold" data-act="install">Installer</button>' : ""}<button class="btn" data-act="noinstall">Plus tard</button></span></div>`;
}

function recentResults(n) {
  return Object.entries(R).filter(([id, d]) => !id.endsWith("-tb") && d && d.winner && d.a && d.b)
    .sort((x, y) => (y[1].at || 0) - (x[1].at || 0)).slice(0, n)
    .map(([id, d]) => { const [key, kind] = id.split("-"); return { id, key, kind, w: d.winner, l: d.winner === d.a ? d.b : d.a, at: d.at || 0 }; });
}

function liveView() {
  let html = installCard() + drawCard();
  html += callView() || `<div class="sec small"><h2>Maintenant</h2></div><p class="sub">Tous les matchs sont joués : rendez-vous au classement&nbsp;!</p>`;
  const rec = recentResults(10);
  html += `<div class="sec small"><h2>Derniers résultats</h2></div>`;
  html += rec.length ? `<div class="res">${rec.map(x => `<div class="re${x.kind === "final" ? " fin" : ""}" style="--pc:${col(x.w)}"><span class="reg">${SHORT[x.key]}<small>${x.kind === "final" ? "🏆 Finale" : roundLabel(x.kind)}</small></span><span class="rew">${sw(x.w)}<b>${esc(x.w)}</b>${crown(x.w, x.key)} <span class="x">${KINGS[x.l] === x.key ? "détrône 👑" : "bat"}</span> <span class="lo">${esc(x.l)}</span></span><span class="t">${ago(x.at)}</span></div>`).join("")}</div>`
    : `<p class="empty">Aucun résultat pour l'instant. Le premier qui gagne débloque « Premier sang » 🩸</p>`;
  html += badgeFeed();
  return html;
}

function pronosView() {
  const p = myName();
  let html = `<div class="sec small"><h2>Pronostics</h2><span class="kick">bloc ${CB ? CB.block.n : "—"}</span></div><p class="sub">Parie sur les matchs des autres avant qu'ils ne soient lancés. 1 point par bon prono, +1 si tu avais raison contre la majorité. Le chiffre = nombre de pronos sur chaque joueur.</p>`;
  if (p) {
    const open = CB ? CB.games.flatMap(x => openMatches(x.G)).filter(m => m.a !== p && m.b !== p && !samePair(LV[m.id], m) && !samePair(P[m.id], m)) : [];
    html += open.length ? `<div class="bets">${open.map(betCard).join("")}</div>` : `<p class="empty">Pas de match ouvert aux pronos pour l'instant.</p>`;
  } else if (!isArb()) html += `<p class="empty">Connecte-toi avec ton code pour parier.<button class="btn gold" data-act="login">Connexion</button></p>`;
  html += `<div class="sec small"><h2>Pronostiqueurs</h2><span class="kick">classement à part</span></div>${pronoBoard()}`;
  return html;
}

function blockView(n) {
  const gs = A.games.filter(G => G.game.block === n);
  const seg = `<div class="seg" role="tablist">${BLOCKS.map(b => {
    const active = A.games.some(G => G.game.block === b.n && gameState(G)[1] === "go");
    return `<button role="tab" data-tab="b${b.n}" aria-selected="${b.n === n}">${active ? '<i class="pill"></i>' : ""}<b>${b.n}</b><small>${b.games.map(g => esc(SHORT[g.key])).join(" · ")}</small></button>`;
  }).join("")}</div>`;
  return `${seg}<div class="sec"><span class="num">0${n}</span><h2>Bloc ${n}</h2>${isArb() ? `<span class="abtns">${drawBtn(n)}</span>` : ""}</div><p class="sub">${gs.map(G => esc(G.game.name)).join(" et ")}, en parallèle, chacun sur son poste. ${myName() ? "Clique sur le gagnant de tes matchs : les rondes suivantes et la finale se calculent toutes seules." : "Les rondes suivantes et la finale se calculent toutes seules."}</p>${callView(n)}<div class="games">${gs.map(gamePanel).join("")}</div>`;
}

function render() {
  if (tab === "me" && !myName()) tab = "live";
  renderHero(); renderTicker(); renderAlerts(); renderTabs(); renderKing();
  const v = $("#view");
  if (tab === "overall") v.innerHTML = overallView();
  else if (tab === "me") v.innerHTML = meView();
  else if (tab === "pronos") v.innerHTML = pronosView();
  else if (/^b[1-5]$/.test(tab)) v.innerHTML = blockView(+tab.slice(1));
  else { tab = "live"; v.innerHTML = liveView(); }
  seen = new Set(Object.keys(R));
}

function setTab(t) {
  tab = t; if (t[0] === "b") lastBlock = +t.slice(1);
  try { localStorage.setItem("tournoi-tab", t); } catch (e) {}
  render(); window.scrollTo({ top: 0 }); $("#scroll").scrollTop = 0;
}

// ---------- Règlement ----------
const gameRulesBox = key => `<details class="grules"><summary>Règles · ${esc(gameFormat(key))}</summary><ul>${GAME_RULES[key].rules.map(r => `<li>${esc(r)}</li>`).join("")}</ul></details>`;
function rulebook() {
  return `<details class="book"><summary>📜 Règlement officiel</summary><h4>Règles communes</h4><dl>${COMMON_RULES.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>${GAMES.map(g => `<h4>${esc(g.name)} <small>${esc(gameFormat(g.key))}</small></h4><ul>${GAME_RULES[g.key].rules.map(r => `<li>${esc(r)}</li>`).join("")}</ul>`).join("")}</details>`;
}

// ---------- Server calls ----------
async function call(url, opts) {
  let r;
  try { r = await send12(url, { ...opts, headers: { "Content-Type": "application/json", "X-Code": code, ...(opts.headers || {}) } }); } catch (e) { r = null; }
  if (r && r.ok) return true;
  let msg = "Enregistrement impossible, réessaie";
  try { if (r) msg = (await r.json()).error || msg; } catch (e) {}
  if (r && r.status === 403 && msg === "code") { setMe(null, ""); msg = "Code refusé : reconnecte-toi"; render(); }
  toast(msg);
  throw new Error(msg);
}
const act = (op, id, extra) => call("/api/act", { method: "POST", body: JSON.stringify({ op, id, ...extra }) });
const write = (id, data) => call(`/api/results/${id}`, data ? { method: "PUT", body: JSON.stringify(data) } : { method: "DELETE" });

function setMe(id, c) {
  me = id; code = c;
  try { c ? localStorage.setItem("tournoi-code", c) : localStorage.removeItem("tournoi-code"); } catch (e) {}
  const b = $("#arb");
  b.textContent = !id ? "Connexion" : id.role === "arb" ? "Arbitre ✓" : `${id.name} ✓`;
  b.setAttribute("aria-pressed", !!id);
  if (id && id.role === "player") b.style.setProperty("--pc", col(id.name)); else b.style.removeProperty("--pc");
}

async function whoAmI(c) {
  try {
    const r = await send12("/api/me", { method: "POST", headers: { "X-Code": c } });
    if (r.status === 429) return "wait";
    // Seul un vrai refus (403) efface le code gardé : une panne passagère ne déconnecte personne.
    return r.ok ? await r.json() : r.status === 403 ? false : "net";
  } catch (e) { return "net"; }
}

// In-page confirmation, styled like the rest of the page.
function ask(msg, okLabel) {
  return new Promise(res => {
    const d = $("#ask");
    $("#askMsg").textContent = msg;
    $("#askOk").textContent = okLabel || "Confirmer";
    d.hidden = false; $("#askNo").focus();
    const key = e => { if (e.key === "Escape") done(false); };
    const done = v => { d.hidden = true; d.onclick = null; document.removeEventListener("keydown", key); res(v); };
    document.addEventListener("keydown", key);
    d.onclick = e => { if (e.target.id === "askOk") done(true); else if (e.target.id === "askNo" || e.target === d) done(false); };
  });
}

// Changing a result reshuffles later pairings: wipe what depended on it, after confirmation.
async function clearAfter(id) {
  const [key, rr] = id.split("-");
  const r = rr && rr[0] === "r" ? +rr[1] : 4;
  const later = Object.keys(R).filter(k => {
    const [k2, rest] = k.split("-");
    if (k2 !== key || k === id) return false;
    if (rest === "final") return true;
    if (rest === "tb") return r <= 3;
    return +rest[1] > r;
  });
  if (!later.length) return true;
  if (!(await ask(`Modifier ce résultat change les appariements suivants : ${later.length} résultat(s) déjà saisi(s) après lui seront effacés.`, "Effacer et modifier"))) return false;
  for (const k of later) await write(k, null);
  return true;
}

document.addEventListener("click", async e => {
  const t = e.target.closest("[data-tab],[data-act]");
  if (!t) return;
  if (t.dataset.tab) return setTab(t.dataset.tab);
  const id = t.dataset.id, op = t.dataset.act, w = t.dataset.w, p = myName();
  if (op === "login") return openLogin();
  if (op === "install" && installEvt) { installEvt.prompt(); installEvt = null; return render(); }
  if (op === "noinstall") { installOff = true; try { localStorage.setItem("tournoi-noinstall", "1"); } catch (e) {} return render(); }
  if (!me) return;
  try {
    if (op === "win" && isArb()) {
      if (R[id] && R[id].winner === w) return;
      if (!(await clearAfter(id))) return;
      await write(id, { a: t.dataset.a, b: t.dataset.b, winner: w });
      toast(`${w} gagne !`);
    } else if (op === "win" || op === "declare") {
      if (!isArb() && !(await ask(w === p ? `Tu déclares ta victoire. ${t.dataset.a === p ? t.dataset.b : t.dataset.a || "Ton adversaire"} devra confirmer.` : `Tu reconnais la victoire de ${w} ? Le résultat est validé tout de suite.`, w === p ? "J'ai gagné" : "Valider"))) return;
      await act("declare", id, { winner: w });
      toast(w === p ? "Victoire déclarée, en attente de confirmation" : isArb() ? `${w} gagne !` : "Défaite enregistrée. La revanche, c'est pour plus tard !");
    } else if (op === "confirm") {
      await act("confirm", id); toast("Résultat validé");
    } else if (op === "reject") {
      if (!(await ask("Contester ce résultat ? La déclaration est annulée : mettez-vous d'accord, ou appelez l'arbitre.", "Contester"))) return;
      await act("reject", id); toast("Déclaration annulée");
    } else if (op === "start") {
      await act("start", id); toast("Match lancé, bonne chance !");
    } else if (op === "king" && p) {
      const g = GAME_BY_KEY[t.dataset.g];
      if (!(await ask(`Roi de ${g.name} pour tout le tournoi ? Sur ce jeu, finale comprise : +8 par victoire, mais −3 par défaite. Impossible de changer ensuite.`, "Je suis le roi"))) return;
      await call("/api/king", { method: "POST", body: JSON.stringify({ game: g.key }) });
      onState({ results: R, pending: P, live: LV, bets: BETS, draws: DRAWS, kings: { ...KINGS, [p]: g.key } });
      toast(`👑 ${p}, roi ${g.key === "dart" ? "des" : "de"} ${g.name} !`);
    } else if ((op === "draw" || op === "redraw") && isArb()) {
      const n = +id, missing = ROSTER.filter(x => !KINGS[x]);
      const msg = op === "redraw" ? `Refaire le tirage du bloc ${n} ? Les matchs annoncés et leurs pronos changent.`
        : n === 1 && missing.length ? `Tirer le bloc 1 maintenant ? ${missing.join(", ")} n'${missing.length > 1 ? "ont" : "a"} pas choisi de royaume et ne pourr${missing.length > 1 ? "ont" : "a"} plus le faire.` : `Tirer au sort le bloc ${n} maintenant ?`;
      if (!(await ask(msg, "Tirer au sort"))) return;
      await call("/api/draw", { method: "POST", body: JSON.stringify({ block: n }) });
    } else if (op === "bet") {
      await act("bet", id, { pick: w }); toast(`Prono enregistré : ${w}`);
    } else if (op === "tb") {
      if (R[id] && R[id].winner === w) return;
      if (!(await clearAfter(id))) return;
      await write(id, { pool: t.dataset.pool, winner: w });
      toast(`${w} file en finale`);
    } else if (op === "undo" && isArb()) {
      if (!(await clearAfter(id))) return;
      await write(id, null);
    }
  } catch (err) {}
});

// Referee: change a crown from the kings panel.
document.addEventListener("change", async e => {
  const s = e.target.closest("select[data-king]");
  if (!s || !isArb()) return;
  try { await call("/api/king", { method: "POST", body: JSON.stringify({ player: s.dataset.king, game: s.value || null }) }); toast(s.value ? `👑 ${s.dataset.king} : ${GAME_BY_KEY[s.value].name}` : `${s.dataset.king} n'a plus de couronne`); } catch (err) {}
});

function setStatus(on, txt) {
  $("#live").classList.toggle("off", !on);
  $("#liveTxt").textContent = txt;
}

// The referee code turns this same app into the general control room (/regie). The "app view"
// flag lets the referee come back here for detailed corrections, with a button back to the control room.
const appView = () => { try { return sessionStorage.getItem("tournoi-vue-appli") === "1"; } catch (e) { return false; } };
function toRegie(force) {
  if (!force && appView()) return showRegieBtn();
  try { sessionStorage.removeItem("tournoi-vue-appli"); } catch (e) {}
  location.replace("/regie");
}
function showRegieBtn() {
  if ($("#toRegie")) return;
  const b = document.createElement("button");
  b.id = "toRegie"; b.textContent = "↩ Régie";
  b.style.cssText = "position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 86px);z-index:60;padding:9px 14px;border:0;border-radius:20px;cursor:pointer;background:linear-gradient(180deg,#FBEAB8,#B8975A);color:#1A1306;font:800 14px 'Barlow Condensed',sans-serif;letter-spacing:.1em;text-transform:uppercase;box-shadow:0 8px 24px -8px rgba(0,0,0,.6)";
  b.onclick = () => toRegie(true);
  document.body.appendChild(b);
}

async function openLogin() {
  if (me) {
    if (!(await ask(`Se déconnecter de ${me.role === "arb" ? "l'espace arbitre" : `l'espace de ${me.name}`} ?`, "Déconnexion"))) return;
    setMe(null, ""); if (tab === "me") tab = "overall"; render(); toast("Déconnecté");
    try { sessionStorage.removeItem("tournoi-vue-appli"); } catch (e) {}
    if ($("#toRegie")) $("#toRegie").remove();
    return;
  }
  const d = $("#login"), inp = $("#loginCode");
  inp.value = ""; $("#loginErr").textContent = ""; d.hidden = false; inp.focus();
}

$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const c = $("#loginCode").value.trim().toLowerCase();
  if (!c) return;
  const r = await whoAmI(c);
  if (r && r.role) {
    setMe(r, c); $("#login").hidden = true;
    if (r.role === "arb") return toRegie(true);
    if (r.role === "player") tab = "me";
    render(); toast(`Salut ${r.name}, bon tournoi !`);
  } else $("#loginErr").textContent = r === "wait" ? "Trop d'essais : attends un quart d'heure." : r === "net" ? "Serveur injoignable, réessaie." : "Code inconnu.";
});
$("#login").addEventListener("click", e => { if (e.target.id === "login" || e.target.id === "loginNo") $("#login").hidden = true; });
document.addEventListener("keydown", e => { if (e.key === "Escape") $("#login").hidden = true; });

setMe(null, code);
render();
// Code gardé dans le téléphone : on insiste tant que le réseau ne répond pas, au lieu de laisser le joueur déconnecté.
(async function resume() {
  for (let n = 1; code && !me; n++) {
    const c = code, r = await whoAmI(c);
    if (me || code !== c) return;
    if (r && r.role) { if (r.role === "arb") toRegie(); setMe(r, c); return render(); }
    if (r === false) { setMe(null, ""); return render(); }
    await new Promise(res => setTimeout(res, r === "wait" ? 60e3 : Math.min(15e3, 2000 * n)));
  }
})();

// Pas de zoom au pincement, même là où le navigateur ignore la balise viewport (Safari iOS). Le double tap est déjà coupé par touch-action.
for (const ev of ["gesturestart", "gesturechange", "gestureend"]) addEventListener(ev, e => e.preventDefault(), { passive: false, capture: true });
for (const ev of ["touchstart", "touchmove"]) addEventListener(ev, e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false, capture: true });

addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; render(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});

// Live updates by long polling (Cloudflare quick tunnels hold back SSE streams): the server answers as soon as the state changes.
function onState(s) {
  const newDraw = loaded && Object.keys(s.draws || {}).find(n => !DRAWS[n] || DRAWS[n].at !== s.draws[n].at);
  const prevR = R;
  R = s.results || {}; P = s.pending || {}; LV = s.live || {}; BETS = s.bets || {}; KINGS = s.kings || {}; DRAWS = s.draws || {};
  if (s.out) OUT = s.out;
  setRoster(OUT);
  if ($("#nbj")) $("#nbj").textContent = ROSTER.length;
  A = computeAll(R, KINGS, DRAWS); F = computeFun(R, BETS, KINGS, DRAWS); CB = callBoard(A, LV, P); KS = kingStats(A, KINGS);
  if (newDraw) setTimeout(() => toast(`🎲 Tirage au sort du bloc ${newDraw} : les matchs sont tombés !`), 50);
  const mine = loaded ? myNews(prevR) : null;
  loaded = true;
  const keys = F.events.map(x => `${x.p}:${x.k}:${x.at}`);
  if (seenEvents) {
    const fresh = F.events.filter((x, i) => !seenEvents.has(keys[i]));
    const res = recentResults(1)[0];
    if (fresh.length) { const x = fresh[0], b = BADGE_BY_KEY[x.k]; toast(`${b.icon} ${x.p} débloque « ${b.name} »`); }
    else if (res && seen && !seen.has(res.id)) toast(`${res.w} bat ${res.l} · ${GAME_BY_KEY[res.key].name}`);
  }
  if (mine && me && me.role === "player") {
    mine.badges = seenEvents ? F.events.filter((x, i) => x.p === me.name && x.k !== "champ" && !seenEvents.has(keys[i])) : [];
    if (mine.wins.length || mine.badges.length) fete(mine);
  }
  seenEvents = new Set(keys);
  render();
}

// ---------- Fête : ma victoire ou mon succès, plein écran quelques secondes (un toucher la ferme) ----------
function myNews(old) {
  if (!me || me.role !== "player") return null;
  return { wins: Object.entries(R).filter(([id, d]) => !id.endsWith("-tb") && d && d.winner === me.name && !(old[id] && old[id].winner === me.name)), badges: [] };
}
function fete({ wins, badges }) {
  const el = $("#fete"), w = wins[wins.length - 1];
  let head, big, sub = "";
  if (w) {
    const [id, d] = w, [key, kind] = id.split("-"), lo = d.a === me.name ? d.b : d.a, pts = (KINGS[me.name] === key ? KING_WIN : 5) + (kind === "final" ? 5 : 0);
    head = `${GAME_BY_KEY[key].name} · ${roundLabel(kind)}`; big = kind === "final" ? "Champion !" : "Victoire !";
    sub = `<p>contre ${esc(lo)}</p><b class="fp">+${pts} pts</b>`;
  } else { head = "Succès débloqué"; big = BADGE_BY_KEY[badges[0].k].icon; }
  const cs = [col(me.name), "#FBEAB8", "#D9B877", "#FFFFFF"];
  const conf = Array.from({ length: 36 }, (_, i) => `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${cs[i % 4]};animation-duration:${(1.8 + Math.random() * 1.8).toFixed(2)}s;animation-delay:${(Math.random() * .9).toFixed(2)}s"></i>`).join("");
  el.style.setProperty("--pc", col(me.name));
  el.innerHTML = `<div class="fc" aria-hidden="true">${conf}</div><div class="fi"><span>${esc(head)}</span><h2>${big}</h2>${sub}${badges.slice(0, 3).map(x => { const b = BADGE_BY_KEY[x.k]; return `<div class="fb"><em>${b.icon}</em><div><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></div></div>`; }).join("")}</div>`;
  el.hidden = false;
  try { navigator.vibrate && navigator.vibrate([60, 40, 60, 40, 220]); } catch (e) {}
  clearTimeout(fete.t); fete.t = setTimeout(() => { el.hidden = true; }, badges.length ? 6000 : 4200);
}
$("#fete").addEventListener("click", () => { clearTimeout(fete.t); $("#fete").hidden = true; });

async function poll() {
  let ver = -1, fails = 0, build = null;
  for (;;) {
    try {
      const s = await pollState(ver, me && me.role === "player" ? { "X-Code": code } : null);
      if (s.b && build && s.b !== build) return location.reload();
      build = s.b;
      fails = 0;
      setStatus(true, "Live");
      if ($("#banner").textContent.startsWith("Connexion")) $("#banner").textContent = "";
      if (s.v !== ver) { ver = s.v; onState(s); }
    } catch (e) {
      // A short tunnel hiccup is normal: only say so after two failures in a row.
      if (++fails >= 2) { setStatus(false, "Reconnexion"); $("#banner").textContent = "Connexion aux résultats perdue, reconnexion en cours…"; }
      await pollPause(Math.min(10e3, 1500 * fails));
    }
  }
}
poll();
// Refresh the "x min" counters.
setInterval(() => { if (Object.keys(LV).length) render(); }, 60e3);
