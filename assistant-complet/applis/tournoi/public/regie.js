// Régie générale : le téléphone dédié de l'arbitre. Trois onglets :
// Direct (lancer les matchs, entrer et valider les résultats, rois et tirage avant le coup d'envoi),
// Écran (message flash, QR code, démo sur l'écran géant), Cérémonie (suspense puis révélations).
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const col = p => { const c = COLORS[p]; return c ? `rgb(${c.map(v => Math.round(v * 255)).join(",")})` : "#888"; };
const KIND = { intro: "Ouverture", stat: "Statistique", game: "Roi du jeu", podium: "Podium", ultime: "Roi ultime" };
const ago = at => { const m = Math.max(0, Math.round((now() - at) / 60e3)); return m < 1 ? "à l'instant" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`; };
const PRESETS = ["Pause déjeuner", "Les pizzas sont là !", "Reprise dans 5 minutes", "Tout le monde en watch room", "Finale imminente", "On attend un joueur"];

let SEEN = { at: 0, ages: {} };   // dernier signe de vie de chaque joueur (en secondes)
let code = "", S = null, A = null, CB = null, steps = [], spoil = false, tab = "direct", online = false;
try { code = localStorage.getItem("tournoi-code") || ""; spoil = localStorage.getItem("tournoi-spoil") === "1"; tab = localStorage.getItem("tournoi-regie-tab") || "direct"; } catch (e) {}

function toast(msg, ok) { const t = $("#toast"); t.textContent = msg; t.className = `toast${ok ? " ok" : ""}`; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3000); }

async function isArb(c) {
  // true / false = réponse du serveur ; "net" = pas de réponse ; "wait" = trop d'essais ratés.
  try {
    const r = await send12("/api/me", { method: "POST", headers: { "X-Code": c } });
    if (r.ok) return (await r.json()).role === "arb";
    return r.status === 403 ? false : r.status === 429 ? "wait" : "net";
  } catch (e) { return "net"; }
}
async function post(url, body, done) {
  try {
    const r = await send12(url, { method: url.startsWith("/api/results/") ? "PUT" : "POST", headers: { "Content-Type": "application/json", "X-Code": code }, body: JSON.stringify(body) });
    if (!r.ok) return toast((await r.json().catch(() => ({}))).error || "Commande refusée");
    if (done) toast(done, true);
  } catch (e) { toast("Pas de réseau, réessaie"); }
}
const act = (op, id, extra, done) => post("/api/act", { op, id, ...extra }, done);

// ---------- Direct ----------
function duel(a, b) { return `<div class="duel"><div class="p" style="--c:${col(a)}">${esc(a)}</div><span class="v">VS</span><div class="p" style="--c:${col(b)}">${esc(b)}</div></div>`; }
const winBtns = m => `<button class="btn w" style="--c:${col(m.a)}" data-win="${esc(m.a)}" data-id="${m.id}" data-a="${esc(m.a)}" data-b="${esc(m.b)}">${esc(m.a)} gagne</button><button class="btn w" style="--c:${col(m.b)}" data-win="${esc(m.b)}" data-id="${m.id}" data-a="${esc(m.a)}" data-b="${esc(m.b)}">${esc(m.b)} gagne</button>`;

function station(x) {
  const g = x.G.game, n = x.G.rounds.reduce((t, r) => t + (r.matches ? r.matches.filter(m => m.winner).length : 0), 0) + (x.G.final && x.G.final.winner ? 1 : 0);
  const isFinal = !!(x.G.final && !x.G.final.winner && ((x.playing && x.playing.label === "Finale") || (x.next && x.next.label === "Finale")));
  const rule = `<details class="rl"><summary>Règles · ${esc(gameFormat(g.key, isFinal))}${isFinal ? " (finale)" : ""}</summary><ul>${GAME_RULES[g.key].rules.map(r => `<li>${esc(r)}</li>`).join("")}</ul></details>`;
  const head = (cls, tag) => `<section class="card ${cls}"><div class="k">${esc(g.plat)} · ${n}/${matchesPerGame()} matchs<span class="tag">${tag}</span></div><h2>${esc(g.name)}</h2>${rule}`;
  const pend = x.toConfirm.map(m => { const d = S.pending[m.id]; return `<div class="pend"><p><b>${esc(d.by)}</b> annonce sa victoire contre ${esc(d.winner === m.a ? m.b : m.a)} (match ${esc(m.label)}).</p><div class="btns"><button class="btn gold" data-confirm="${m.id}">Valider</button><button class="btn" data-reject="${m.id}">Refuser</button></div></div>`; }).join("");
  if (x.G.done) return head("", "Terminé") + `<p class="sub">Champion : <b>${esc(x.G.final.winner)}</b>. L'autre poste finit son jeu.</p></section>`;
  const d = x.G.decider;
  if (d && !d.winner) return head("call", "Départage") + `<p class="sub">Égalité parfaite pour la 2e place : ${d.pool.map(esc).join(", ")}. Faites-les jouer un match sec, puis touchez le qualifié.</p><div class="btns">${d.pool.map(p => `<button class="btn w" style="--c:${col(p)}" data-tb="${d.id}" data-w="${esc(p)}" data-pool="${esc(d.pool.slice().sort().join("|"))}">${esc(p)} se qualifie</button>`).join("")}</div></section>`;
  const cur = x.G.rounds.find(r => r.matches && !r.complete), bye = cur && cur.bye ? `<p class="sub">🪑 <b>${esc(cur.bye)}</b> est exempt à la ronde ${cur.r} : victoire offerte, +5 pts.</p>` : "";
  if (x.playing) { const m = x.playing; return head("hot", `En cours · ${ago(m.since)}`) + duel(m.a, m.b) + `<p class="sub">Match ${esc(m.label)}${x.next ? ` · ensuite ${esc(x.next.a)} vs ${esc(x.next.b)}` : ""}</p><div class="btns">${winBtns(m)}<button class="btn full" data-stop="${m.id}">Arrêter (le match n'a pas lieu)</button></div>${pend}${bye}</section>`; }
  if (x.next) { const m = x.next; return head("call", "Appel") + duel(m.a, m.b) + `<p class="sub">Match ${esc(m.label)} : appelez les joueurs, puis lancez.</p><div class="btns"><button class="btn gold full" data-start="${m.id}">▶ Lancer le match</button>${winBtns(m)}</div>${pend}${bye}</section>`; }
  if (x.toConfirm.length) return head("", "À confirmer") + pend + `</section>`;
  if (x.blocked) return head("", "En attente") + duel(x.blocked.a, x.blocked.b) + `<p class="sub">Un des deux joue sur l'autre poste.</p></section>`;
  return head("", "Patience") + `<p class="sub">En attente de la suite du tournoi.</p></section>`;
}

function renderDirect() {
  const DR = S.draws || {}, K = S.kings || {};
  let html = "";
  if (!DR[1]) {
    const missing = ROSTER.filter(p => !K[p]), out = S.out || [], n = ROSTER.length;
    html += `<section class="card"><div class="k">Effectif<span class="tag">${n} joueurs</span></div><h2>Qui est là ?</h2>
      <p class="sub">Retire un absent avant le tirage du bloc 1 (8 joueurs minimum). ${n % 2 ? "Effectif impair : à chaque ronde, un joueur est exempt et marque une victoire (5 pts)." : "Effectif pair : tout le monde joue à chaque ronde."} ${matchesPerGame()} matchs par jeu, ${totalMatches()} sur le week-end.</p>
      <div class="kings">${PLAYERS.map(p => { const o = out.includes(p); return `<label><span style="border-left:4px solid ${col(p)};padding-left:8px;${o ? "opacity:.45;text-decoration:line-through" : ""}">${esc(p)}</span><button class="btn${o ? "" : " gold"}" data-roster="${esc(p)}"${!o && n <= 8 ? " disabled" : ""}>${o ? "Absent · le remettre" : "Présent · le retirer"}</button></label>`; }).join("")}</div></section>`;
    html += `<section class="card call"><div class="k">Avant le coup d'envoi<span class="tag">Royaumes ${n - missing.length}/${n}</span></div><h2>Les rois</h2>
      <p class="sub">Quand les présents sont là et que tout le monde a son royaume, lance le tirage du bloc 1 : il s'affiche en grand sur la télé. Tu peux choisir à la place d'un retardataire.</p>
      <div class="kings">${ROSTER.map(p => `<label><span style="border-left:4px solid ${col(p)};padding-left:8px">${esc(p)}</span><select data-king="${esc(p)}"><option value="">${K[p] ? "Retirer la couronne" : "— pas encore —"}</option>${GAMES.map(g => `<option value="${g.key}"${K[p] === g.key ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select></label>`).join("")}</div>
      <button class="big" data-draw="1">Lancer le tirage du bloc 1</button></section>`;
  } else if (!CB) {
    html += `<section class="card call"><div class="k">Tournoi terminé</div><h2>Place à la cérémonie</h2><p class="sub">Les ${totalMatches()} matchs sont joués. L'écran géant a annoncé le vainqueur ; lance la cérémonie quand tout le monde est installé.</p><button class="big" data-goto="cer">Aller à la cérémonie</button></section>`;
  } else {
    html += CB.games.map(station).join("");
    const nb = CB.block.n, nextB = BLOCKS[nb];
    if (nextB && !DR[nextB.n]) html += `<p class="sub" style="margin-top:12px">Le tirage du bloc ${nextB.n} partira tout seul dès que les deux champions du bloc ${nb} seront connus.</p>`;
  }
  html += `<p class="sub" style="margin-top:16px">Annuler ou corriger un ancien résultat : <a href="#" onclick="toApp(false);return false">vue appli</a>, onglet Matchs (bouton « ↩ Régie » pour revenir).</p>`;
  $("#tab-direct").innerHTML = html + `<div id="pres">${presence()}</div>`;
}

// ---------- Écran ----------
function renderEcran() {
  const m = (S.screen || {}).msg, left = m && m.sec ? Math.ceil((m.at + m.sec * 1000 - now()) / 1000) : null, on = m && (left == null || left > 0);
  const draft = $("#msgText") ? $("#msgText").value : "";
  $("#tab-ecran").innerHTML = `<section class="card${on ? " hot" : ""}"><div class="k">Message flash<span class="tag">${on ? "À l'écran" : "Rien à l'écran"}</span></div>
    ${on ? `<h2>${esc(m.text)}</h2><p class="sub">${left == null ? "Reste affiché jusqu'à ce que tu le retires." : `Encore ${left >= 60 ? `${Math.floor(left / 60)} min ${left % 60} s` : `${left} s`}.`}</p>` : `<p class="sub">Un message en très gros sur l'écran géant, par-dessus le tournoi.</p>`}
    <div class="chips">${PRESETS.map(p => `<button data-preset="${esc(p)}">${esc(p)}</button>`).join("")}</div>
    <div class="two"><input type="text" id="msgText" maxlength="80" placeholder="Ton message" value="${esc(draft)}"><select id="msgSec"><option value="30">30 s</option><option value="60">1 min</option><option value="300" selected>5 min</option><option value="900">15 min</option><option value="0">Jusqu'à arrêt</option></select></div>
    <div class="btns"><button class="btn gold" id="msgGo">Afficher</button><button class="btn" id="msgOff"${on ? "" : " disabled"}>Retirer</button></div></section>
    <section class="card"><div class="k">Écran géant</div>
    <div class="btns"><button class="btn" data-screen="qr">Afficher le QR code</button><button class="btn" data-screen="demo">Lancer la démo</button></div>
    <p class="sub">La démo joue des annonces fictives pour régler le son et l'image : rien n'est enregistré dans le tournoi. Sur la télé, un clic active le plein écran et le son.</p></section>`;
}

// ---------- Cérémonie ----------
function renderCer() {
  const c = S.ceremony || { on: false, step: 0, shown: false };
  const st = steps[c.step] || steps[0], last = c.step >= steps.length - 1;
  const left = A.games.filter(G => !G.done).length;
  let main;
  if (!c.on) main = `<button class="big" data-cer='{"on":true,"step":0,"shown":false}'>Lancer la cérémonie</button>`;
  else if (!c.shown && st.k !== "intro") main = `<button class="big red" data-cer='{"shown":true}'>Révéler</button>`;
  else if (!last) main = `<button class="big" data-cer='{"step":${c.step + 1},"shown":false}'>Suivant ▶ ${esc(steps[c.step + 1].title)}</button>`;
  else main = `<button class="big" data-cer='{"on":false}'>Fin de la cérémonie</button>`;
  let sec = "";
  $("#tab-cer").innerHTML = `<section class="card${c.on ? " hot" : ""}">
    <div class="k">Étape ${c.step + 1} / ${steps.length} · ${KIND[st.k]}<span class="tag">${c.on ? "À l'écran" : "Écran normal"}</span></div>
    <div class="now">${esc(st.title)}</div>
    <div class="sub">${!c.on ? "Pas lancée : l'écran géant affiche le tournoi." : st.k === "intro" ? "Ouverture affichée." : c.shown ? `Révélé${spoil && st.win ? ` : ${esc(st.win.join(", "))}` : ""}.` : "En suspense : l'écran fait tourner les noms."}</div>
    ${main}
    <div class="row"><button class="btn" data-cer='{"step":${Math.max(0, c.step - 1)},"shown":false}'${!c.on || !c.step ? " disabled" : ""}>◀ Retour</button><button class="btn" data-cer='{"shown":false}'${c.on ? "" : " disabled"}>↻ Rejouer</button><button class="btn" data-cer='${c.on ? '{"on":false}' : `{"on":true,"step":${c.step},"shown":false}`}'>${c.on ? "Quitter" : "Lancer"}</button></div>
    ${left ? `<div class="warn">${left} jeu${left > 1 ? "x" : ""} sans champion pour l'instant : ${left > 1 ? "leurs étapes apparaîtront" : "son étape apparaîtra"} une fois la finale jouée.</div>` : ""}
    <label class="tg"><input type="checkbox" id="spoil"${spoil ? " checked" : ""}> Voir les réponses ici (sinon, surprise pour toi aussi)</label></section>
    <div class="list">${steps.map((s, i) => {
      const head = s.k !== sec ? `<div class="sec">${KIND[s.k]}</div>` : ""; sec = s.k;
      const ans = spoil && s.win ? `${esc(s.win.join(", "))} · ${esc(s.value || "")}` : esc(s.teaser || "");
      return `${head}<button class="st${c.on && i === c.step ? " cur" : ""}${c.on && i < c.step ? " done" : ""}" data-cer='{"on":true,"step":${i},"shown":false}'><span class="n">${String(i + 1).padStart(2, "0")}</span><span><b>${esc(s.title)}</b><small>${ans}</small></span><span class="tag">${c.on && i === c.step ? (c.shown ? "révélé" : "suspense") : ""}</span></button>`;
    }).join("")}</div>`;
}

// Joueurs dont l'appli est ouverte avec leur code (signe de vie de moins de 90 s).
function presence() {
  const age = p => p in SEEN.ages ? SEEN.ages[p] + (Date.now() - SEEN.at) / 1000 : Infinity;
  const on = ROSTER.filter(p => age(p) < 90), off = ROSTER.filter(p => age(p) >= 90);
  return `<section class="card"><div class="k">Applis ouvertes<span class="tag">${on.length} / ${ROSTER.length}</span></div><div class="pres">${on.map(p => `<span class="on">● ${esc(p)}</span>`).join("")}${off.map(p => `<span>${esc(p)}${age(p) < Infinity ? ` · il y a ${age(p) < 3600 ? Math.round(age(p) / 60) + " min" : Math.round(age(p) / 3600) + " h"}` : " · jamais vu"}</span>`).join("")}</div></section>`;
}

function render() {
  if (!S) return;
  const played = Object.entries(S.results || {}).filter(([id, d]) => !id.endsWith("-tb") && d && d.winner).length;
  const nPend = Object.keys(S.pending || {}).length;
  $("#hs").innerHTML = `<b>${CB ? `Bloc ${CB.block.n}` : S.draws && S.draws[1] ? "Terminé" : "Avant-match"}</b>${played}/${totalMatches()} matchs<br><span class="live ${online ? "on" : "off"}">${online ? "En ligne" : "Reconnexion"}</span>`;
  document.querySelectorAll("nav button").forEach(b => { b.setAttribute("aria-selected", b.dataset.tab === tab); b.textContent = b.dataset.tab === "direct" ? `Direct${nPend ? ` (${nPend})` : ""}` : b.dataset.tab === "ecran" ? "Écran" : "Cérémonie"; });
  ["direct", "ecran", "cer"].forEach(t => { $(`#tab-${t}`).hidden = t !== tab; });
  if (tab === "direct") renderDirect();
  else if (tab === "ecran") renderEcran();
  else renderCer();
}

// ---------- Actions ----------
document.addEventListener("click", async e => {
  const t = e.target.closest("button");
  if (!t) return;
  const d = t.dataset;
  if (t.id === "toApp") return toApp(false);
  if (t.id === "logout") { if (confirm("Se déconnecter de la régie ? Ce téléphone redevient une appli de spectateur.")) toApp(true); return; }
  if (d.tab || d.goto) { tab = d.tab || d.goto; try { localStorage.setItem("tournoi-regie-tab", tab); } catch (x) {} return render(); }
  if (d.win) {
    const lo = d.win === d.a ? d.b : d.a;
    if (confirm(`${d.win} bat ${lo} ? Le résultat devient officiel.`)) act("declare", d.id, { winner: d.win }, `Victoire de ${d.win} enregistrée`);
    return;
  }
  if (d.start) return act("start", d.start, {}, "Match lancé : l'écran annonce le coup d'envoi");
  if (d.stop) { if (confirm("Arrêter ce match ? Il repasse en attente.")) act("stop", d.stop); return; }
  if (d.confirm) return act("confirm", d.confirm, {}, "Résultat validé");
  if (d.reject) { if (confirm("Refuser cette déclaration ? Le match repasse à jouer.")) act("reject", d.reject); return; }
  if (d.tb) { if (confirm(`${d.w} se qualifie pour la finale ?`)) post(`/api/results/${d.tb}`, { pool: d.pool, winner: d.w }, `${d.w} en finale`); return; }
  if (d.roster) {
    const out = (S.out || []).slice(), i = out.indexOf(d.roster);
    if (i >= 0) out.splice(i, 1); else if (confirm(`Retirer ${d.roster} du tournoi ? Il n'aura aucun match ; tu peux le remettre tant que le bloc 1 n'est pas tiré.`)) out.push(d.roster); else return;
    return post("/api/roster", { out }, i >= 0 ? `${d.roster} est de retour` : `${d.roster} retiré du tournoi`);
  }
  if (d.draw) { if (confirm(`Tirer le bloc ${d.draw} maintenant ? Après, plus moyen de retirer un absent.${ROSTER.some(p => !(S.kings || {})[p]) ? " Attention, des royaumes manquent." : ""}`)) post("/api/draw", { block: +d.draw }, "Tirage fait"); return; }
  if (d.preset) { $("#msgText").value = d.preset; return; }
  if (t.id === "msgGo") return post("/api/screen", { op: "msg", text: $("#msgText").value, sec: +$("#msgSec").value }, "Message affiché");
  if (t.id === "msgOff") return post("/api/screen", { op: "clear" }, "Message retiré");
  if (d.screen) return post("/api/screen", { op: d.screen }, d.screen === "qr" ? "QR code affiché" : "Démo lancée sur l'écran");
  if (d.cer) return post("/api/ceremony", JSON.parse(d.cer));
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "spoil") { spoil = t.checked; try { localStorage.setItem("tournoi-spoil", spoil ? "1" : "0"); } catch (x) {} return render(); }
  if (t.dataset.king) post("/api/king", { player: t.dataset.king, game: t.value || null }, t.value ? `👑 ${t.dataset.king} : ${GAMES.find(g => g.key === t.value).name}` : `${t.dataset.king} n'a plus de couronne`);
});

// ---------- Connexion ----------
async function login() {
  const c = $("#code").value.trim().toLowerCase();
  const ok = await isArb(c);
  if (ok !== true) { $("#err").textContent = ok === "net" ? "Serveur injoignable, réessaie." : ok === "wait" ? "Trop d'essais : attends un quart d'heure." : "Code refusé : il faut le code d'arbitre."; return; }
  code = c;
  try { localStorage.setItem("tournoi-code", c); } catch (e) {}
  start();
}
$("#go").addEventListener("click", login);
$("#code").addEventListener("keydown", e => { if (e.key === "Enter") login(); });

async function poll() {
  let ver = -1, build = null, fails = 0;
  for (;;) {
    try {
      const s = await pollState(ver);
      if (s.b && build && s.b !== build) return location.reload();
      build = s.b; fails = 0; SEEN = { at: Date.now(), ages: s.seen || {} };
      if ($("#pres")) $("#pres").innerHTML = presence();
      if (!online) { online = true; if (S && s.v === ver) render(); }
      if (s.v !== ver) {
        ver = s.v; S = s;
        setRoster(s.out || []);
        A = computeAll(s.results || {}, s.kings || {}, s.draws || {});
        CB = callBoard(A, s.live || {}, s.pending || {});
        steps = ceremonySteps(s.results || {}, s.bets || {}, s.kings || {}, s.draws || {});
        if (!(document.activeElement && document.activeElement.id === "msgText")) render();
      }
    } catch (e) { if (++fails >= 2) { online = false; if (S) render(); } await pollPause(2000); }
  }
}

// La régie reste allumée : écran toujours actif tant que la page est ouverte.
let wakeLock = null;
async function wake() { try { if ("wakeLock" in navigator && document.visibilityState === "visible") wakeLock = await navigator.wakeLock.request("screen"); } catch (e) {} }
document.addEventListener("visibilitychange", wake);
setInterval(() => { if (S && !(document.activeElement && document.activeElement.id === "msgText")) render(); }, 15e3); // compteurs « depuis x min »

// Same app for everyone: without the referee code, back to the app (that's where you log in).
function toApp(logout) {
  try {
    if (logout) { localStorage.removeItem("tournoi-code"); sessionStorage.removeItem("tournoi-vue-appli"); }
    else sessionStorage.setItem("tournoi-vue-appli", "1");
  } catch (e) {}
  location.href = "/";
}
function start() { $("#login").hidden = true; $("#nav").hidden = false; $("#hbtns").hidden = false; wake(); poll(); }
(async () => {
  if (!code) return location.replace("/");
  for (;;) {
    const ok = await isArb(code);
    if (ok === true) return start();
    if (ok === false) { $("#login").hidden = false; return; }
    toast(ok === "wait" ? "Trop d'essais ratés : nouvel essai dans une minute" : "Serveur injoignable, nouvel essai…");
    await new Promise(r => setTimeout(r, ok === "wait" ? 60e3 : 3000));
  }
})();
