// Notifications web : contenu chiffré jusqu'à l'iPhone, envoyé par le service d'Apple. Clés et abonnement hors dépôt, lisibles par l’utilisateur seul.
const fs = require('fs'), path = require('path'), webpush = require('web-push');
const DIR = process.env.APP_CONF || process.env.HOME + '/.config/app-aujourdhui', SUJET = require('./config.json').adresse;
fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
const j = (n, d) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, n), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return d; throw e; } };
const garde = (n, o) => { const p = path.join(DIR, n); fs.writeFileSync(p + '.part', JSON.stringify(o), { mode: 0o600 }); fs.renameSync(p + '.part', p); };
let cles = j('vapid.json'); if (!cles) garde('vapid.json', cles = webpush.generateVAPIDKeys());
webpush.setVapidDetails(SUJET, cles.publicKey, cles.privateKey);
const abonnes = () => j('abonnements.json', []);
function abonne(s) {
  let u; try { u = new URL(s.endpoint); } catch { return false; }
  // Seul le service d'Apple est accepté : le serveur n'enverra jamais ailleurs.
  if (u.protocol !== 'https:' || !u.hostname.endsWith('.push.apple.com') || typeof s.keys?.p256dh !== 'string' || typeof s.keys?.auth !== 'string') return false;
  garde('abonnements.json', [...abonnes().filter(x => x.endpoint !== s.endpoint), { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }].slice(-3)); return true;
}
async function envoie(message, log) {
  let ok = 0;
  for (const s of abonnes()) {
    try { await webpush.sendNotification(s, JSON.stringify(message), { TTL: 6 * 3600, urgency: 'normal', timeout: 15000 }); ok++; }
    catch (e) { log(`notification web refusée ${e.statusCode || e.code || e.message}`); if (e.statusCode === 404 || e.statusCode === 410) garde('abonnements.json', abonnes().filter(x => x.endpoint !== s.endpoint)); }
  }
  return ok;
}
module.exports = { cle: cles.publicKey, abonnes, abonne, envoie };
