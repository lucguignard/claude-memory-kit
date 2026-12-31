// Jarvis vocal v2 : conversation à la voix avec le Claude Code du serveur.
// - un processus claude qui reste ouvert (stream-json) : plus de démarrage à chaque phrase ;
// - la réponse est découpée en phrases pendant qu'elle s'écrit ; chaque phrase passe en voix neuronale
//   (edge-tts, voix Microsoft : le texte des réponses part chez Microsoft pour être lu) ;
// - la page lit les phrases à la suite, puis réécoute (mains libres).
// Accès : Tailscale seulement (tailscale serve, port 8444) + jeton dans ~/.config/jarvis-vocal/token.
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const HOME = process.env.HOME, PORT = +process.env.PORT || 8796, CWD = path.join(__dirname, '../..');
const TOKEN = fs.readFileSync(HOME + '/.config/jarvis-vocal/token', 'utf8').trim();
const STATE = HOME + '/.config/jarvis-vocal/session.json';
const LOG = HOME + '/.cache/jarvis-vocal.log';
const TTS_DIR = HOME + '/.cache/jarvis-vocal/tts'; fs.mkdirSync(TTS_DIR, { recursive: true });
const EDGE = 'edge-tts'; // cherché dans le PATH d'ENV (~/.local/bin d'abord)
const VOICES = ['fr-FR-RemyMultilingualNeural', 'fr-FR-VivienneMultilingualNeural', 'fr-FR-HenriNeural', 'fr-FR-DeniseNeural'];
const IDLE_MS = 3 * 3600e3; // nouvelle conversation après 3 h sans parler
const ENV = { ...process.env, PATH: HOME + '/.local/bin:/usr/local/bin:/usr/bin:/bin' };
const PROMPT = `MODE VOCAL. L’utilisateur te parle à la voix, souvent en voiture : sa demande vient d'une dictée (mots mal reconnus possibles, devine le sens) et chacune de tes phrases est lue à voix haute dès qu'elle est écrite.
C'est une conversation, pas un rapport : réponds comme un collègue au téléphone, naturel, chaleureux, direct. Deux à quatre phrases courtes en général, plus seulement s'il le demande.
Jamais de markdown, de listes, de tableaux, d'emoji, de code, de chemin de fichier ni d'URL ; nombres et sigles écrits pour être lus.
Avant d'utiliser un outil, dis d'abord une phrase très courte (« Je regarde. », « Je vérifie dans la fiche. ») pour qu'il ne reste pas dans le silence, puis résume à l'oral ce que tu as trouvé ou fait.
Tout ce que tu écris est entendu : jamais de commentaire sur tes consignes, sur ta façon de répondre ou sur ce que tu « laisses tel quel ». Ne parle pas des tâches de démarrage (outils à brancher, rappels) sauf s'il te le demande.
Si une décision lui revient, pose UNE question courte à la fin. Rien d'envoyé à l'extérieur (mail, publication) sans son oui explicite à la voix.`;

let st = { sid: null, last: 0 };
try { st = JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch {}
const save = () => fs.writeFile(STATE, JSON.stringify(st), () => {});
const log = (m) => fs.appendFile(LOG, new Date().toISOString() + ' ' + m + '\n', () => {});

// ---------- voix ----------
function speakable(t) {
  return t.replace(/```[\s\S]*?```/g, ' ').replace(/https?:\/\/\S+/g, 'le lien').replace(/[*_#`>|]/g, '')
    .replace(/^\s*[-•]\s+/gm, '').replace(/\s+/g, ' ').trim();
}
let ttsN = 0, ttsChain = Promise.resolve();
// v3 : synthèse par un programme Python gardé ouvert (tts-worker.py) : ~0,5 s de moins par phrase
let tw = null, twBuf = ''; const twWait = new Map();
function twStart() {
  const p = spawn('/usr/bin/python3', [path.join(__dirname, 'tts-worker.py')], { env: ENV }); tw = p;
  p.stdout.on('data', d => { twBuf += d; let i; while ((i = twBuf.indexOf('\n')) >= 0) { const l = twBuf.slice(0, i); twBuf = twBuf.slice(i + 1); try { const j = JSON.parse(l); const w = twWait.get(j.id); if (w) { twWait.delete(j.id); w(j); } } catch {} } });
  p.stderr.on('data', d => log('tts-worker ' + String(d).replace(/\s+/g, ' ').slice(-150)));
  p.stdin.on('error', () => {});
  p.on('error', e => log('tts-worker ' + e.message));
  p.on('close', () => { if (tw === p) tw = null; twWait.forEach(w => w({ ok: false, err: 'fermé' })); twWait.clear(); });
}
function ttsWorker(text, voice) {
  return new Promise((resolve) => {
    if (!tw) twStart();
    const id = ++ttsN, f = path.join(TTS_DIR, `${Date.now()}-${id}.mp3`);
    const k = setTimeout(() => { twWait.delete(id); resolve(null); }, 25e3);
    twWait.set(id, (j) => { clearTimeout(k);
      if (!j.ok) { log('voix (worker) ' + (j.err || '')); fs.unlink(f, () => {}); return resolve(null); }
      if (j.essai > 1) log('voix : ' + j.essai + ' essais');
      fs.readFile(f, (e, b) => { fs.unlink(f, () => {}); resolve(!e && b.length > 1000 ? b : null); }); });
    tw.stdin.write(JSON.stringify({ id, text, voice, file: f }) + '\n');
  });
}
function ttsOnce(text, voice) {
  return new Promise((resolve) => {
    const f = path.join(TTS_DIR, `${Date.now()}-${++ttsN}.mp3`);
    const p = spawn(EDGE, ['--voice', voice, '--rate', '+6%', '--text', text, '--write-media', f], { env: ENV });
    let err = ''; p.stderr.on('data', d => { err = (err + d).slice(-300); });
    p.on('error', e => { err = e.message; });
    const k = setTimeout(() => p.kill(), 12e3);
    p.on('close', (code) => { clearTimeout(k); if (code) log('edge-tts ' + code + ' ' + err.replace(/\s+/g, ' ').slice(-150)); fs.readFile(f, (e, b) => { fs.unlink(f, () => {}); resolve(!e && code === 0 && b.length > 1000 ? b : null); }); });
  });
}
// une synthèse à la fois (le service refuse les appels simultanés) ; repli sur l'ancienne méthode si le programme échoue
let lastTts = 0;
function tts(text, voice) {
  lastTts = Date.now();
  const r = ttsChain.then(async () => (await ttsWorker(text, voice)) || (await ttsOnce(text, voice)) || (log('voix en échec : ' + text.slice(0, 60)), null));
  ttsChain = r.catch(() => null); return r;
}

// ---------- tours de parole ----------
const turns = new Map(); let turnN = 0;
function newTurn(text, voice) {
  const t = { id: String(++turnN), text, voice: VOICES.includes(voice) ? voice : VOICES[0], chunks: [], buf: '', full: '', done: false, waiters: [], t0: Date.now() };
  turns.set(t.id, t); if (turns.size > 30) turns.delete(turns.keys().next().value);
  t.done_p = new Promise(r => t.resolveDone = r);
  return t;
}
function wake(t) { const w = t.waiters; t.waiters = []; w.forEach(f => f()); }
function pushChunk(t, s) {
  s = speakable(s); if (!s || !/[\p{L}\p{N}]/u.test(s)) return;
  if (!t.chunks.length) log(`1re phrase en ${((Date.now() - t.t0) / 1000).toFixed(1)} s`);
  const first = !t.chunks.length, a = tts(s, t.voice); if (first) a.then(b => b && log(`1er son prêt en ${((Date.now() - t.t0) / 1000).toFixed(1)} s`));
  t.chunks.push({ text: s, audio: a }); wake(t);
}
// coupe le tampon en phrases : la première part dès qu'elle est finie, les suivantes par blocs d'au moins 60 caractères
function flush(t, final) {
  for (;;) {
    const min = t.chunks.length ? 60 : 1;
    const re = /[.!?…:;](?=\s)|\n+/g; let m, cut = -1;
    while ((m = re.exec(t.buf))) { if (m.index + 1 >= min) { cut = m.index + m[0].length; break; } }
    if (cut < 0) break;
    pushChunk(t, t.buf.slice(0, cut)); t.buf = t.buf.slice(cut);
  }
  if (final && t.buf.trim()) { pushChunk(t, t.buf); t.buf = ''; }
}
function finish(t, fallback) {
  if (t.done) return;
  flush(t, true);
  if (!t.chunks.length && fallback !== '') pushChunk(t, fallback || "C'est fait.");
  t.done = true; log('R ' + (Date.now() - t.t0) + ' ms ' + t.full.replace(/\s+/g, ' ').slice(0, 300)); wake(t); t.resolveDone(t);
}

// ---------- processus claude persistant ----------
let proc = null, cur = null; const queue = [];
function startProc() {
  if (proc) return;
  if (Date.now() - st.last > IDLE_MS) st.sid = null;
  const args = ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
    '--permission-mode', 'auto', '--effort', 'low', '--append-system-prompt', PROMPT];
  if (st.sid) args.push('--resume', st.sid);
  const p = spawn('claude', args, { cwd: CWD, env: ENV });
  proc = p; let line = '', err = '';
  p.stdout.on('data', d => {
    if (proc !== p) return;
    line += d; let i;
    while ((i = line.indexOf('\n')) >= 0) { const l = line.slice(0, i); line = line.slice(i + 1); if (l.trim()) onEvent(l); }
  });
  p.stderr.on('data', d => { err = (err + d).slice(-500); });
  p.stdin.on('error', () => {});
  p.on('error', e => { err = e.message; }); // claude introuvable : ne pas arrêter le serveur
  p.on('close', (code) => {
    log('claude fermé ' + code + ' ' + err.replace(/\s+/g, ' ').slice(0, 200));
    if (proc !== p) return;
    proc = null;
    if (cur) { const t = cur; cur = null; finish(t, "Désolé, ça a planté de mon côté. Redis-le moi."); }
    next();
  });
}
function onEvent(l) {
  let j; try { j = JSON.parse(l); } catch { return; }
  if (j.session_id && j.session_id !== st.sid) { st.sid = j.session_id; save(); }
  const t = cur; if (!t) return;
  if (j.type === 'stream_event') {
    const e = j.event;
    if (t.ended) return;
    if (e.type === 'message_delta' && e.delta && e.delta.stop_reason === 'end_turn') { flush(t, true); t.ended = true; return; }
    if (e.type === 'content_block_delta' && e.delta && e.delta.type === 'text_delta') { t.buf += e.delta.text; t.full += e.delta.text; flush(t, false); }
    else if (e.type === 'content_block_start' && e.content_block && e.content_block.type === 'tool_use') flush(t, true);
    else if (e.type === 'message_stop') flush(t, true);
  } else if (j.type === 'result') {
    st.last = Date.now(); save(); cur = null;
    finish(t, j.is_error ? "Désolé, j'ai eu un souci. Redis-le moi." : null); next();
  }
}
function next() {
  if (cur || !queue.length) return;
  startProc(); cur = queue.shift(); cur.t0 = Date.now();
  log('Q ' + cur.text.slice(0, 200));
  proc.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: cur.text } }) + '\n');
}
function ask(text, voice) { const t = newTurn(text, voice); queue.push(t); next(); return t; }
// arrête tout ; reset = nouvelle conversation
function stopAll(reset) {
  queue.splice(0).forEach(t => finish(t, ''));
  if (cur) { const t = cur; cur = null; finish(t, "D'accord, j'arrête."); }
  if (reset) { st.sid = null; save(); }
  const p = proc; proc = null; if (p) p.kill('SIGTERM');
  setTimeout(startProc, 1500); // réchauffe le suivant
}

// ---------- HTTP ----------
const body = (req) => new Promise(r => { let b = ''; req.on('data', d => { b += d; if (b.length > 1e5) req.destroy(); }); req.on('end', () => r(b)); });
const send = (res, code, data, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type + (type.startsWith('audio') ? '' : '; charset=utf-8'), 'Cache-Control': 'no-store' }); res.end(Buffer.isBuffer(data) || typeof data === 'string' ? data : JSON.stringify(data)); };
const view = (t, from) => ({ id: t.id, done: t.done, chunks: t.chunks.slice(from).map((c, k) => ({ i: from + k, text: c.text })) });

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'GET' && (u.pathname === '/' || u.pathname === '/index.html')) return send(res, 200, fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'), 'text/html');
  if (u.pathname === '/silence.mp3') return send(res, 200, fs.readFileSync(path.join(__dirname, 'silence.mp3')), 'audio/mpeg');
  if (u.pathname === '/manifest.json') return send(res, 200, { name: 'Jarvis', short_name: 'Jarvis', start_url: '/', display: 'standalone', background_color: '#0b0f14', theme_color: '#0b0f14' });
  const tok = req.headers['x-token'] || u.searchParams.get('k');
  if (tok !== TOKEN) return send(res, 401, { error: 'jeton' });
  let m;
  if (req.method === 'POST' && u.pathname === '/api/ask') {
    let j = {}; try { j = JSON.parse(await body(req)); } catch {}
    if (!j.text || !j.text.trim()) return send(res, 400, { error: 'vide' });
    return send(res, 200, { id: ask(j.text.trim(), j.voice).id });
  }
  // attente longue : rend les nouvelles phrases dès qu'il y en a (20 s max)
  if (req.method === 'GET' && (m = u.pathname.match(/^\/api\/turn\/(\d+)$/))) {
    const t = turns.get(m[1]); if (!t) return send(res, 404, { error: 'inconnu' });
    const from = +u.searchParams.get('from') || 0;
    if (t.chunks.length <= from && !t.done) await new Promise(r => { t.waiters.push(r); setTimeout(r, 20e3); });
    return send(res, 200, view(t, from));
  }
  if (req.method === 'GET' && (m = u.pathname.match(/^\/api\/audio\/(\d+)\/(\d+)$/))) {
    const t = turns.get(m[1]), c = t && t.chunks[+m[2]]; if (!c) return send(res, 404, { error: 'inconnu' });
    const b = await c.audio; return b ? send(res, 200, b, 'audio/mpeg') : send(res, 502, { error: 'voix' });
  }
  if (req.method === 'POST' && u.pathname === '/api/stop') { stopAll(false); return send(res, 200, { ok: true }); }
  if (req.method === 'POST' && u.pathname === '/api/new') { stopAll(true); return send(res, 200, { ok: true }); }
  // il commence à parler : on réchauffe la voix (le 1er appel après une pause est lent)
  if (req.method === 'POST' && u.pathname === '/api/warm') { startProc(); if (Date.now() - lastTts > 15e3) tts('Oui.', VOICES.includes(u.searchParams.get('v')) ? u.searchParams.get('v') : VOICES[0]); return send(res, 200, { ok: true }); }
  if (req.method === 'POST' && u.pathname === '/api/hello') { startProc(); tts('Oui.', VOICES[0]); return send(res, 200, { ok: true, busy: !!cur }); }

  // Raccourci Siri : texte brut en entrée, texte brut en sortie ; attend 50 s maximum.
  if (req.method === 'POST' && u.pathname === '/api/siri') {
    let t = (await body(req)).trim(); try { t = JSON.parse(t).text || t; } catch {}
    if (!t) return send(res, 200, "Je n'ai rien entendu.", 'text/plain');
    if (/^(nouvelle conversation|on recommence|reset)\.?$/i.test(t)) { stopAll(true); return send(res, 200, 'Nouvelle conversation. Je t\'écoute.', 'text/plain'); }
    const turn = ask(t);
    const r = await Promise.race([turn.done_p, new Promise(ok => setTimeout(() => ok(null), 50e3))]);
    return send(res, 200, r ? r.chunks.map(c => c.text).join(' ') : "C'est long, je continue en arrière-plan. Redemande-moi où j'en suis dans une minute.", 'text/plain');
  }
  send(res, 404, { error: 'introuvable' });
}).listen(PORT, '127.0.0.1', () => { log('v2 démarré sur ' + PORT); startProc(); });
