// Veille du matin : page téléphone (Installer / Passer) pour la veille IA de l’utilisateur.
// Lit les veilles JSON du dépôt, garde les décisions dans data/, lance l'installation en tâche de fond.
// Accès réservé : clé dans l'adresse (?k=…) puis cookie. Joignable seulement par Tailscale.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ici = __dirname;
const config = JSON.parse(fs.readFileSync(path.join(ici, 'config.json'), 'utf8'));
const depot = config.depot;
const dossiers = { pro: path.join(depot, 'Pro/veille'), perso: path.join(depot, 'Perso/veille') };
const dossiersAudit = { pro: path.join(depot, 'Pro/audit'), perso: path.join(depot, 'Perso/audit') };
const fichierDecisions = path.join(ici, 'data/decisions.json');
const dossierResultats = path.join(ici, 'data/resultats');
fs.mkdirSync(dossierResultats, { recursive: true });

const lireJson = (f, defaut) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return defaut; } };
const decisions = () => lireJson(fichierDecisions, {});
const enregistrer = d => fs.writeFileSync(fichierDecisions, JSON.stringify(d, null, 2));

function dates() {
  const toutes = new Set();
  for (const d of Object.values(dossiers)) {
    for (const f of (fs.existsSync(d) ? fs.readdirSync(d) : [])) {
      const m = f.match(/^(\d{4}-\d{2}-\d{2}(?:-\d+)?)\.json$/);
      if (m) toutes.add(m[1]);
    }
  }
  for (const d of Object.values(dossiersAudit)) {
    for (const f of (fs.existsSync(d) ? fs.readdirSync(d) : [])) {
      const m = f.match(/^(\d{4}-\d{2}-\d{2}(?:-\d+)?)\.md$/);
      if (m) toutes.add(m[1]);
    }
  }
  return [...toutes].sort().reverse();
}

function veille(date) {
  const dec = decisions();
  const res = { date, journee: '', groupes: [] };
  for (const [portee, d] of Object.entries(dossiers)) {
    const v = lireJson(path.join(d, `${date}.json`), null);
    if (!v) continue;
    if (portee === 'pro' || !res.journee) res.journee = v.journee || res.journee;
    const elements = (v.elements || []).map(e => {
      const cle = `${date}/${portee}/${e.n}`;
      const etat = Object.assign({}, dec[cle] || {}, lireJson(path.join(dossierResultats, cle.replace(/\//g, '_') + '.json'), {}));
      return Object.assign({}, e, { cle, etat });
    });
    res.groupes.push({ portee, elements });
  }
  res.audits = audit(date);
  return res;
}

// Rapport de l'audit de nuit (markdown) : la ligne « Résumé » et les puces de chaque section.
function audit(date) {
  const res = [];
  for (const [portee, d] of Object.entries(dossiersAudit)) {
    let texte; try { texte = fs.readFileSync(path.join(d, `${date}.md`), 'utf8'); } catch { continue; }
    const a = { portee, resume: '', sections: [] };
    for (const ligne of texte.split('\n')) {
      if (ligne.startsWith('Résumé :')) a.resume = ligne.slice(8).trim();
      else if (ligne.startsWith('## ')) a.sections.push({ titre: ligne.slice(3).trim(), puces: [] });
      else if (/^\s*- /.test(ligne) && a.sections.length) a.sections[a.sections.length - 1].puces.push(ligne.replace(/^\s*- /, ''));
    }
    a.sections = a.sections.filter(s => s.puces.length);
    res.push(a);
  }
  return res;
}

function noterDecision(portee, date, titre, action) {
  // Trace dans le dépôt : la veille suivante en tient compte (pro et perso séparés).
  const f = path.join(dossiers[portee], 'decisions.md');
  if (!fs.existsSync(f)) fs.writeFileSync(f, '# Décisions de l’utilisateur sur la veille (date — titre — décision)\n\n');
  fs.appendFileSync(f, `- ${date} — ${titre} — ${action}\n`);
}

function decider(corps) {
  const { date, portee, n, action } = corps;
  if (!/^\d{4}-\d{2}-\d{2}(-\d+)?$/.test(date) || !dossiers[portee] || !Number.isInteger(n)) return [400, 'Demande incomplète.'];
  if (!['installer', 'passer'].includes(action)) return [400, 'Action inconnue.'];
  const v = lireJson(path.join(dossiers[portee], `${date}.json`), null);
  const e = v && (v.elements || []).find(x => x.n === n);
  if (!e) return [404, 'Idée introuvable.'];
  const cle = `${date}/${portee}/${n}`;
  const dec = decisions();
  if (dec[cle] && dec[cle].action) return [409, 'Déjà décidé.'];
  if (action === 'passer') {
    dec[cle] = { action, statut: 'passe', quand: new Date().toISOString() };
    enregistrer(dec);
    noterDecision(portee, date, e.titre, 'passé');
    return [200, 'Passé'];
  }
  dec[cle] = { action, statut: 'en_cours', quand: new Date().toISOString() };
  enregistrer(dec);
  const job = spawn(path.join(depot, 'scripts/veille-installe.sh'), [date, portee, String(n)], {
    cwd: depot, detached: true, stdio: 'ignore',
  });
  job.on('error', e => console.error('installation : ' + e.message));
  job.unref();
  return [200, 'Installation lancée'];
}

function autorise(req, url) {
  if (url.searchParams.get('k') === config.cle) return 'nouveau';
  const c = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('veille='));
  return c && c.slice(7) === config.cle ? 'ok' : null;
}

function envoyer(res, code, type, corps, entetes = {}) {
  res.writeHead(code, Object.assign({ 'Content-Type': type, 'Cache-Control': 'no-store' }, entetes));
  res.end(corps);
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const acces = autorise(req, url);
  if (!acces) return envoyer(res, 403, 'text/plain; charset=utf-8', 'Accès réservé : ouvre la page depuis la notification du matin.');
  const cookie = acces === 'nouveau'
    ? { 'Set-Cookie': `veille=${config.cle}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Strict` } : {};

  if (req.method === 'GET' && url.pathname === '/') {
    return envoyer(res, 200, 'text/html; charset=utf-8', fs.readFileSync(path.join(ici, 'public/index.html')), cookie);
  }
  // Veille appart (données écrites chaque matin par ../immo/veille-immo.js).
  if (req.method === 'GET' && url.pathname === '/appart') {
    return envoyer(res, 200, 'text/html; charset=utf-8', fs.readFileSync(path.join(ici, 'public/appart.html')), cookie);
  }
  if (req.method === 'GET' && url.pathname === '/api/appart') {
    const dImmo = path.join(ici, '../immo/data');
    const jours = (fs.existsSync(dImmo) ? fs.readdirSync(dImmo) : []).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse();
    const voulu = `${url.searchParams.get('date')}.json`;
    const f = jours.includes(voulu) ? voulu : jours[0];
    const donnees = f ? lireJson(path.join(dImmo, f), null) : null;
    if (donnees) donnees.jours = jours.map(j => j.slice(0, 10));
    return envoyer(res, 200, 'application/json', JSON.stringify(donnees));
  }
  if (req.method === 'GET' && url.pathname === '/api/dates') {
    return envoyer(res, 200, 'application/json', JSON.stringify(dates()));
  }
  if (req.method === 'GET' && url.pathname === '/api/veille') {
    const d = url.searchParams.get('date') || dates()[0];
    return envoyer(res, 200, 'application/json', JSON.stringify(d ? veille(d) : null));
  }
  if (req.method === 'POST' && url.pathname === '/api/decision') {
    let corps = '';
    req.on('data', c => { corps += c; if (corps.length > 2000) req.destroy(); });
    req.on('end', () => {
      let donnees; try { donnees = JSON.parse(corps); } catch { return envoyer(res, 400, 'application/json', '{"message":"Demande illisible."}'); }
      const [code, message] = decider(donnees);
      envoyer(res, code, 'application/json', JSON.stringify({ message }));
    });
    return;
  }
  envoyer(res, 404, 'text/plain; charset=utf-8', 'Page introuvable.');
}).listen(config.port, '127.0.0.1', () => console.log(`Veille du matin sur le port ${config.port}`));
