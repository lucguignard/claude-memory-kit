// App « Aujourd'hui » et notes vocales : l'iPhone de l’utilisateur dépose un audio (ou un texte), le serveur transcrit puis Claude range et agit.
// Accès : tailnet seulement (tailscale serve, port 8447 -> 8799) et adresse de l'iPhone uniquement.
// Notifications web chiffrées (push.js) ; ntfy en secours, sans rien de détaillé.
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const A = require('./agenda.js'), push = require('./push.js');
const HOME = process.env.HOME, PORT = +process.env.PORT || 8799, CONF = require('./config.json');
const URL_PAGE = CONF.adresse; // adresse complète, avec le / final
const APPAREIL = CONF.appareil; // adresse Tailscale (100.x.x.x) du seul téléphone autorisé
const DIR = process.env.NOTES_DIR || path.join(__dirname, 'notes'), REPO = process.env.NOTES_REPO || path.join(__dirname, '../..'), MAX = 60e6;
fs.mkdirSync(DIR, { recursive: true });
const f = (id, n) => path.join(DIR, id, n);
const lit = (p) => { try { return fs.readFileSync(p, 'utf8').trim(); } catch { return ''; } };
const log = (m) => console.log(new Date().toISOString() + ' ' + m);
const ids = () => fs.readdirSync(DIR).filter(d => /^\d{4}-/.test(d)).sort();
const audio = (id) => fs.readdirSync(path.join(DIR, id)).find(n => n.startsWith('audio.'));

function lance(cmd, args, { cwd, entree, minutes }) {
  return new Promise((ok, ko) => {
    const env = { ...process.env, TZ: 'Europe/Paris', PATH: HOME + '/.local/bin:/usr/local/bin:/usr/bin:/bin' };
    const m = lit(HOME + '/.config/claude-nuit/jeton.env').match(/^(?:export\s+)?(\w+)=["']?([^"'\n]+)/m); if (m) env[m[1]] = m[2];
    const p = spawn(cmd, args, { cwd, env }); let out = '', err = '';
    const k = setTimeout(() => p.kill('SIGTERM'), minutes * 60e3);
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => err = (err + d).slice(-1000));
    p.stdin.on('error', () => {}); p.stdin.end(entree || '');
    p.on('error', ko);
    p.on('close', c => { clearTimeout(k); c === 0 ? ok(out.trim()) : ko(new Error(`code ${c} ${err.slice(-300)} ${out.slice(-300)}`)); });
  });
}
async function notifie(titre, msg, { neutre = msg, vers = 'jarvis' } = {}) {
  if (await push.envoie({ titre, texte: msg, vers }, log)) return;
  let c; try { c = JSON.parse(fs.readFileSync(path.join(__dirname, '../veille/config.json'), 'utf8')); } catch (e) { return log('ntfy ' + e.message); }
  return fetch('https://ntfy.sh/', { method: 'POST', body: JSON.stringify({ topic: process.env.NOTES_SUJET || c.ntfy_sujet, title: neutre === msg ? titre : "Aujourd'hui", message: neutre, click: URL_PAGE + '#' + vers }), signal: AbortSignal.timeout(20e3) })
    .then(r => { if (!r.ok) log('ntfy ' + r.status); }).catch(e => log('ntfy ' + e.message));
}
// Demande d'accord ou question restée sans réponse (réponse par bouton, texte ou nouvelle note vocale).
const demande = (id) => (lit(f(id, 'compte-rendu.txt')).match(/^\W*(?:DEMANDE|QUESTION)\W*:\s*([\s\S]+?)(?=\n\W*[A-Z]{4,9}\W*:|$(?![\s\S]))/m) || [])[1];
const attend = (id) => demande(id) && !fs.existsSync(f(id, 'reponse.txt'));
async function traite(id) {
  let texte = lit(f(id, 'texte.txt'));
  if (!texte) {
    texte = await lance(CONF.python || 'python3', [path.join(__dirname, 'transcrit.py'), f(id, audio(id))], { minutes: 60 });
    if (/^\W*(sous-titr\S* (réalisés?|faits?|par)\b.{0,60}|merci d'avoir regardé (cette|la) vidéo\W*)$/i.test(texte)) texte = '';
    if (!texte) { fs.writeFileSync(f(id, 'compte-rendu.txt'), "TITRE: Note vide\nCOMPRIS: je n'ai entendu aucune parole dans cet enregistrement."); return notifie('Note vide', "Je n'ai rien entendu, tu peux la refaire."); }
    fs.writeFileSync(f(id, 'texte.txt'), texte);
  }
  const avant = ids().filter(x => x < id && lit(f(x, 'compte-rendu.txt'))).slice(-4)
    .map(x => `[${x}] l’utilisateur : ${lit(f(x, 'texte.txt')).slice(0, 600)}\nTon compte rendu : ${lit(f(x, 'compte-rendu.txt')).slice(0, 900)}`).join('\n\n');
  const vise = lit(f(id, 'repond.txt'));
  const suite = vise ? `\n\n# L’utilisateur répond ici, par écrit, à ta demande [${vise}]\nSa note : ${lit(f(vise, 'texte.txt'))}\nTon compte rendu : ${lit(f(vise, 'compte-rendu.txt'))}` : '';
  const entree = `${lit(path.join(__dirname, 'consigne.md'))}\n\n# Notes précédentes (pour comprendre une suite ou une réponse, déjà traitées)\n${avant || 'aucune'}\n\n# Demandes encore sans réponse de l’utilisateur\n${ids().filter(x => x < id && attend(x)).slice(-10).map(x => `[${x}] ${demande(x)}`).join('\n') || 'aucune'}${suite}\n\n# Note à traiter, reçue le ${id.slice(0, 10)} à ${id.slice(11, 13)} h ${id.slice(13, 15)}\n${texte}`;
  let cr = await lance('claude', ['-p', '--model', 'opus', '--strict-mcp-config', '--setting-sources', 'project',
    '--permission-mode', 'dontAsk', '--tools', 'Read,Glob,Grep,Edit,Write,WebSearch',
    '--allowedTools', 'WebSearch', 'Edit(/Pro/**)', 'Edit(/Perso/**)'], { cwd: REPO, entree, minutes: 30 });
  if (!cr) throw new Error('compte rendu vide');
  cr = cr.replace(/^\W*REPOND\W*:\s*(.*)\n?/gm, (_, l) => { for (const x of l.match(/\d{4}-\d\d-\d\d-\d{6}-\d{3}/g) || []) if (x < id && fs.existsSync(path.join(DIR, x))) fs.writeFileSync(f(x, 'reponse.txt'), texte); return ''; }).trim();
  fs.writeFileSync(f(id, 'compte-rendu.txt'), cr);
  if (attend(id)) await notifie('Jarvis a besoin de toi', demande(id).slice(0, 300), { neutre: "Une demande attend ta réponse. Touche pour répondre.", vers: 'jour' });
  else await notifie('Note traitée', ((cr.match(/TITRE\W*:\W*(.+)/) || [])[1] || "C'est fait").replace(/\*/g, ''), { neutre: "C'est fait. Touche pour voir le compte rendu." });
}
// Rappels, rendez-vous, points du matin et du soir (règles dans agenda.js).
const VUS = path.join(DIR, 'rappels.json');
function rappels() {
  const m = A.local(), jour = m.slice(0, 10);
  let vus; try { vus = JSON.parse(fs.readFileSync(VUS, 'utf8')); } catch { vus = {}; }
  const envois = A.aNotifier(m, vus, ids().filter(attend).length);
  if (!envois.length) return;
  for (const k in vus) if (Date.parse(jour) - Date.parse(vus[k]) > 5 * 864e5) delete vus[k];
  fs.writeFileSync(VUS, JSON.stringify(vus)); log(`rappels : ${envois.length} envoi(s)`);
  for (const n of envois) notifie(n.titre, n.texte, n).catch(e => log('notification ' + e.message));
}
setInterval(() => { try { rappels(); } catch (e) { log('rappels ' + e.message); } }, 30e3);
let occupe = false;
async function file() {
  if (occupe) return; occupe = true;
  try {
    for (;;) {
      const id = ids().find(x => !fs.existsSync(f(x, 'compte-rendu.txt')) && !fs.existsSync(f(x, 'echec.txt')) && (audio(x) || lit(f(x, 'texte.txt'))));
      if (!id) break;
      const t = Date.now();
      try { await traite(id); log(`${id} traitée en ${Math.round((Date.now() - t) / 1000)} s`); }
      catch (e) { log(id + ' échec ' + e.message.replace(/\s+/g, ' ')); fs.writeFileSync(f(id, 'echec.txt'), e.message); await notifie('Note en échec', "Une note est bien reçue mais pas traitée. Dis-le à Jarvis en session."); }
    }
  } finally { occupe = false; }
}
// Tout ce que l'écran affiche.
function etat() {
  const m = A.local(), jour = m.slice(0, 10), lundi = A.semaine(jour);
  const notes = ids().reverse().slice(0, 40).map(id => {
    const cr = lit(f(id, 'compte-rendu.txt')).replace(/\*\*/g, '');
    return { id, titre: (cr.match(/TITRE\W*:\W*(.+)/) || [])[1] || (fs.existsSync(f(id, 'echec.txt')) ? 'En échec, à reprendre en session' : 'Jarvis s’en occupe'), encours: !cr && !fs.existsSync(f(id, 'echec.txt')),
      corps: cr.replace(/^.*TITRE\W*:.*\n?/m, ''), dit: lit(f(id, 'texte.txt')), demande: attend(id) ? demande(id).trim() : '', reponse: demande(id) ? lit(f(id, 'reponse.txt')) : '' };
  });
  return { jour, heure: m.slice(11, 16), lundi, notes, taches: A.taches().map(t => ({ ...t, ligne: undefined, auj: !!A.duJour(t, jour) })), agenda: A.agenda(A.plus(jour, -45), A.plus(jour, 100)), envies: A.envies(), faits: A.faits(A.plus(jour, -45)), cle: push.cle, abonne: push.abonnes().length > 0 };
}
function cree(b, nom, vise) {
  const d = new Date(), p = (x, l = 2) => String(x).padStart(l, '0');
  const id = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${p(d.getMilliseconds(), 3)}`;
  fs.mkdirSync(path.join(DIR, id));
  if (vise) fs.writeFileSync(f(id, 'repond.txt'), vise);
  fs.writeFileSync(f(id, nom + '.part'), b); fs.renameSync(f(id, nom + '.part'), f(id, nom));
  log(`${id} reçue ${b.length} octets ${nom}`); file(); return id;
}
const PUBLIC = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/app.css': ['app.css', 'text/css'], '/sw.js': ['sw.js', 'text/javascript'], '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'],
  '/icone-180.png': ['icone-180.png', 'image/png'], '/icone-512.png': ['icone-512.png', 'image/png'], '/scene.js': ['scene.js', 'text/javascript'], '/urbanist.woff2': ['urbanist.woff2', 'font/woff2'],
  ...Object.fromEntries(['iles', 'canot', 'bouee', 'flotteur', 'bouteille'].map(x => [`/${x}.webp`, [x + '.webp', 'image/webp']])) };
async function api(url, q) {
  if (url === '/abonne') { if (!push.abonne(q)) return [400, { erreur: 'Abonnement refusé.' }]; log('abonnement enregistré'); return [200, {}]; }
  if (url === '/essai') return [200, { ok: await push.envoie({ titre: 'Aujourd’hui', texte: 'Les notifications marchent.', vers: 'jour' }, log) }];
  if (q.action === 'confie') {
    const t = A.taches().find(x => x.id === q.id); if (!t) return [409, { erreur: 'Cette tâche a changé entre-temps.' }];
    return [200, { note: cree(Buffer.from(`Je te confie cette tâche de ma liste ${t.zone} : « ${t.texte} ». Fais tout ce que tu peux faire toi-même, puis dis-moi ce qui reste. Ne coche la ligne que si tout est terminé.`), 'texte.txt') }];
  }
  return [200, A.agit(q, A.local().slice(0, 10))];
}
http.createServer((req, res) => {
  const rend = (c, t, type = 'text/plain') => { res.writeHead(c, { 'Content-Type': type + (/^(image|font)/.test(type) ? '' : '; charset=utf-8'), 'Cache-Control': /webp|woff2/.test(type) ? 'private, max-age=604800' : 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'" }); res.end(t); };
  const json = (c, o) => rend(c, JSON.stringify(o), 'application/json');
  if (req.headers['x-forwarded-for'] !== APPAREIL) { log('refus ' + req.headers['x-forwarded-for']); req.resume(); return rend(403, 'Accès réservé.'); }
  if (req.method === 'GET') {
    try { if (req.url === '/etat') return json(200, etat()); const p = PUBLIC[req.url.split('?')[0]]; if (p) return rend(200, fs.readFileSync(path.join(__dirname, 'public', p[0])), p[1]); }
    catch (e) { log('page ' + e.message); return json(500, { erreur: 'Lecture impossible.' }); }
  }
  // Une page web ouverte sur l'iPhone ne doit pas pouvoir agir à la place de l’utilisateur.
  if (req.headers.origin && req.headers.origin !== new URL(process.env.APP_ORIGINE || URL_PAGE).origin) { log('refus origine'); req.resume(); return rend(403, 'Accès réservé.'); }
  if (req.method !== 'POST' || !['/note', '/reponse', '/action', '/abonne', '/essai'].includes(req.url)) { req.resume(); return rend(404, 'Introuvable.'); }
  const type = req.headers['content-type'] || '', max = req.url === '/note' ? MAX : 20e3, bouts = []; let n = 0;
  req.on('data', d => { n += d.length; if (n > max) { rend(413, 'Note trop longue.'); req.destroy(); } else bouts.push(d); });
  req.on('end', async () => {
    const b = Buffer.concat(bouts);
    if (req.url === '/note') { if (n < 2) return rend(400, "Note vide : rien n'a été reçu."); cree(b, type.startsWith('text/plain') ? 'texte.txt' : 'audio.m4a'); return rend(200, 'Bien reçu, je m’en occupe.'); }
    if (!type.startsWith('application/json')) return rend(415, 'Format refusé.');
    try {
      const q = JSON.parse(b.toString() || '{}');
      if (req.url === '/reponse') {
        const rep = [q.r, String(q.t || '').trim()].filter(Boolean).join('. ');
        if (!ids().includes(q.id) || !attend(q.id) || !rep) return json(409, { erreur: 'Cette demande n’attend plus de réponse.' });
        fs.writeFileSync(f(q.id, 'reponse.txt'), rep); cree(Buffer.from(rep), 'texte.txt', q.id); return json(200, {});
      }
      json(...await api(req.url, q));
    } catch (e) { if (!e.client) log('action ' + e.message); json(400, { erreur: e.client ? e.message : 'Action impossible.' }); }
  });
}).listen(PORT, '127.0.0.1', () => { log('démarré sur ' + PORT); file(); });
