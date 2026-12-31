// Agenda, tâches et envies : tout vit dans des fichiers Markdown du dépôt (Perso/ et Pro/), lisibles aussi par les sessions.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const REPO = process.env.NOTES_REPO || path.join(__dirname, '../..'), DIR = process.env.NOTES_DIR || path.join(__dirname, 'notes');
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const ZONES = { Perso: 'Perso', Pro: 'Pro' };
const fiche = (zone, nom) => path.join(REPO, ZONES[zone], nom);
const lit = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return ''; throw e; } };
const ecrit = (p, t) => { fs.writeFileSync(p + '.part', t); fs.renameSync(p + '.part', p); };
const cle = (...x) => crypto.createHash('sha1').update(x.join('|')).digest('hex').slice(0, 14);
const plus = (j, n) => new Date(Date.parse(j) + n * 864e5).toISOString().slice(0, 10);
const semaine = (j) => plus(j, -((new Date(j).getUTCDay() + 6) % 7));
const local = (d = new Date()) => new Date(d - d.getTimezoneOffset() * 60e3).toISOString();
const dateOk = (j) => /^\d{4}-\d\d-\d\d$/.test(j || '') && !isNaN(Date.parse(j)) && new Date(j).toISOString().slice(0, 10) === j;
const heureOk = (h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h || '');
const net = (s, n = 110) => String(s || '').replace(/\s+/g, ' ').replace(/ · /g, ', ').trim().slice(0, n);

function taches() {
  return Object.keys(ZONES).flatMap(zone => lit(fiche(zone, 'a-faire.md')).split('\n').filter(l => /^\s*- \[ \]/.test(l)).map(l => {
    const o = (r) => (l.match(r) || [])[1];
    return { id: cle(zone, l), zone, ligne: l,
      texte: l.replace(/^\s*- \[ \]\s*/, '').replace(/^\d{4}-\d\d-\d\d · /, '').replace(/ · (échéance|rappel|pour) \d{4}-\d\d-\d\d( \d\d:\d\d)?/g, '').replace(/ · \[(session|à confirmer)\]/g, '').replace(/\*\*/g, ''),
      echeance: o(/ · échéance (\d{4}-\d\d-\d\d)/), rappel: o(/ · rappel (\d{4}-\d\d-\d\d \d\d:\d\d)/), pour: o(/ · pour (\d{4}-\d\d-\d\d)/),
      session: l.includes('[session]'), confirmer: l.includes('[à confirmer]') };
  }));
}
// Ce qui a été fait depuis une date : c'est la trace derrière le canot.
const faits = (depuis) => Object.keys(ZONES).flatMap(zone => lit(fiche(zone, 'a-faire.md')).split('\n').flatMap(l => {
  const d = /^\s*- \[x\]/i.test(l) && (l.match(/ · fait (\d{4}-\d\d-\d\d)/) || [])[1]; if (!d || d < depuis) return [];
  return [{ id: cle(zone, l), zone, date: d, texte: l.replace(/^\s*- \[x\]\s*/i, '').replace(/^\d{4}-\d\d-\d\d · /, '').replace(/ · (échéance|rappel|pour|fait) \d{4}-\d\d-\d\d( \d\d:\d\d)?/g, '').replace(/ · \[(session|à confirmer)\]/g, '').replace(/\*\*/g, '') }];
}));
const duJour = (t, j) => !t.confirmer && ((t.pour && t.pour <= j) || (t.echeance && t.echeance <= j) || (t.rappel && t.rappel.slice(0, 10) === j));

const EVT = /^\s*- (?:(\d{4}-\d\d-\d\d)|chaque (jour|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche))(?: (\d\d:\d\d)(?:-(\d\d:\d\d))?)? · (.+)$/;
function series() {
  return Object.keys(ZONES).flatMap(zone => lit(fiche(zone, 'agenda.md')).split('\n').flatMap(l => {
    const m = l.match(EVT); if (!m) return [];
    const [titre, ...opt] = m[5].split(' · ').map(s => s.trim()), o = (r) => (opt.map(x => x.match(r)).find(Boolean) || [])[1];
    return [{ id: cle(zone, l), zone, ligne: l, date: m[1], chaque: m[2], debut: m[3], fin: m[4], titre: titre.replace(/\*\*/g, ''), moi: opt.includes('pour moi'),
      lieu: o(/^lieu (.+)/), prevenir: +(o(/^prévenir (\d+)/) ?? 30), depuis: o(/^depuis (\d{4}-\d\d-\d\d)/), jusque: o(/^jusqu.au (\d{4}-\d\d-\d\d)/) }];
  }));
}
function tenus() { try { return JSON.parse(lit(path.join(DIR, 'tenus.json')) || '{}'); } catch { return {}; } }
function agenda(du, au) {
  const s = series(), t = tenus(), r = [];
  for (let j = du; j <= au; j = plus(j, 1)) for (const e of s) {
    const oui = e.date ? e.date === j : (e.chaque === 'jour' || e.chaque === JOURS[new Date(j).getUTCDay()]) && !(e.depuis > j) && !(e.jusque < j);
    if (oui) r.push({ ...e, ligne: undefined, date: j, serie: !!e.chaque, tenu: t[j + ' ' + e.titre] });
  }
  return r.sort((a, b) => (a.date + (a.debut || '')).localeCompare(b.date + (b.debut || '')));
}
const envies = () => lit(fiche('Perso', 'envies.md')).split('\n').filter(l => /^- (?!~~)/.test(l)).map(l => ({ id: cle('envie', l), texte: l.slice(2).trim() }));

const TETES = {
  'a-faire.md': (z) => `# À faire (${z})\nContenu : tâches ouvertes et faites, affichées dans l'app « Aujourd'hui ». Format : voir \`applis/aujourdhui/consigne.md\`.\n\n`,
  'agenda.md': (z) => `# Agenda (${z})\nContenu : rendez-vous et moments, affichés dans l'app « Aujourd'hui ». Format : voir \`applis/aujourdhui/consigne.md\`.\n\n`,
  'envies.md': () => `# Envies\nContenu : ce que l’utilisateur aime ou voudrait faire de son temps libre, une envie par ligne, dites par l’utilisateur seulement.\n\n`,
};
function ajoute(zone, nom, ligne) {
  const p = fiche(zone, nom), t = lit(p) || TETES[nom](zone);
  ecrit(p, t.replace(/\n*$/, t.trimEnd().match(/\n- .*$/) ? '\n' : '\n\n') + ligne + '\n');
}
function change(zone, nom, id, sorte, neuf) {
  const p = fiche(zone, nom), l = lit(p).split('\n'), i = l.findIndex(x => cle(sorte, x) === id);
  if (i < 0) return null;
  l[i] = neuf(l[i]); ecrit(p, l.join('\n')); return cle(sorte, l[i]);
}
const erreur = (m) => Object.assign(new Error(m), { client: true });
// Actions de l'app. Rien n'est effacé : une ligne abandonnée ou annulée reste dans la fiche.
function agit(a, jour) {
  const zone = a.zone === 'Pro' ? 'Pro' : 'Perso';
  if (zone === 'Pro' && /@\w|(?:\+33|\b0)[ .]?[1-9](?:[ .]?\d\d){4}/.test(a.titre || '')) throw erreur('Pas de téléphone ni d’e-mail dans le pro.');
  const tache = (neuf) => { const id = change(zone, 'a-faire.md', a.id, zone, neuf); if (!id) throw erreur('Cette tâche a changé entre-temps.'); return { id }; };
  switch (a.action) {
    case 'fait': return tache(l => l.replace('- [ ]', '- [x]') + ` · fait ${jour}`);
    case 'abandonne': return tache(l => l.replace('- [ ]', '- [-]') + ` · abandonné ${jour}`);
    case 'rouvre': return tache(l => l.replace(/- \[[x-]\]/, '- [ ]').replace(/ · (fait|abandonné) \d{4}-\d\d-\d\d$/, ''));
    case 'pour': if (!dateOk(a.date)) throw erreur('Date invalide.'); return tache(l => l.replace(/ · pour \d{4}-\d\d-\d\d/, '') + ` · pour ${a.date}`);
    case 'annule': { const id = change(zone, 'agenda.md', a.id, zone, l => l.replace('- ', '- annulé ')); if (!id) throw erreur('Ce rendez-vous a changé entre-temps.'); return { id }; }
    case 'retablit': return { id: change(zone, 'agenda.md', a.id, zone, l => l.replace('- annulé ', '- ')) };
    case 'oublie': return { id: change('Perso', 'envies.md', a.id, 'envie', l => `- ~~${l.slice(2)}~~`) };
    case 'tenu': {
      if (!dateOk(a.date) || !agenda(a.date, a.date).some(e => e.titre === a.titre)) throw erreur('Moment introuvable.');
      ecrit(path.join(DIR, 'tenus.json'), JSON.stringify({ ...tenus(), [a.date + ' ' + a.titre]: !!a.oui })); return {};
    }
    case 'ajoute': {
      const titre = net(a.titre); if (!titre) throw erreur('Il manque un titre.');
      if (a.sorte === 'envie') { ajoute('Perso', 'envies.md', '- ' + titre); return {}; }
      if (a.date && !dateOk(a.date)) throw erreur('Date invalide.');
      if ((a.debut && !heureOk(a.debut)) || (a.fin && !heureOk(a.fin))) throw erreur('Heure invalide.');
      if (a.sorte === 'tache') { ajoute(zone, 'a-faire.md', `- [ ] ${jour} · ${titre}${a.date ? ` · ${a.debut ? `rappel ${a.date} ${a.debut}` : `pour ${a.date}`}` : ''}`); return {}; }
      if (!a.date) throw erreur('Il manque la date.');
      if (a.fin && (!a.debut || a.fin <= a.debut)) throw erreur('La fin doit être après le début.');
      const quand = a.chaque ? 'chaque ' + JOURS[new Date(a.date).getUTCDay()] : a.date;
      ajoute(a.sorte === 'moi' ? 'Perso' : zone, 'agenda.md', `- ${quand}${a.debut ? ' ' + a.debut + (a.fin ? '-' + a.fin : '') : ''} · ${titre}${a.sorte === 'moi' ? ' · pour moi' : ''}${a.chaque ? ` · depuis ${a.date}` : ''}`);
      return {};
    }
  }
  throw erreur('Action inconnue.');
}
const h = (x) => x ? x.replace(/^0/, '').replace(':', ' h ').replace(/ 00$/, '') : '';
const phrase = (p) => p.map(x => /[?!.]$/.test(x) ? x : x + '.').join(' ');
const pl = (n, s, p = s + 's') => `${n} ${n > 1 ? p : s}`;
// Ce qu'il faut notifier à l'instant m (heure locale ISO). `vus` retient ce qui est déjà parti ; demandes = nombre de demandes sans réponse.
function aNotifier(m, vus, demandes = 0) {
  const jour = m.slice(0, 10), hm = m.slice(11, 16), wd = new Date(jour).getUTCDay(), out = [], T = taches(), E = agenda(jour, plus(jour, 1));
  const une = (k, n) => { if (!vus[k]) { vus[k] = jour; out.push(n); } };
  const min = (j, x) => (Date.parse(`${j}T${x}Z`) - Date.parse(m.slice(0, 16) + 'Z')) / 60e3;
  for (const t of T) if (t.rappel) { const d = min(...t.rappel.split(' ')); if (d <= 0 && d > -1440) une(`r ${t.zone} ${t.texte} ${t.rappel}`, { titre: t.texte, texte: 'Rappel demandé', neutre: "Tu m'as demandé un rappel.", vers: 'jour' }); }
  for (const e of E) if (e.debut && e.prevenir) { const d = min(e.date, e.debut); if (d <= e.prevenir && d > 0) une(`e ${e.date} ${e.debut} ${e.titre}`, { titre: e.titre, texte: `À ${h(e.debut)}${e.lieu ? ', ' + e.lieu : ''}`, neutre: 'Un rendez-vous approche.', vers: 'jour' }); }
  const matin = wd % 6 ? '07:45' : '09:30', auj = E.filter(e => e.date === jour), aFaire = T.filter(t => duJour(t, jour) && (wd % 6 || t.zone === 'Perso')); // pas de pro le week-end
  if (hm >= matin && hm < '12:00') {
    const bientot = T.filter(t => t.echeance === plus(jour, 2)), idees = envies(), soir = !auj.some(e => (e.fin || e.debut || '') >= '18:00');
    const p = [auj.length && auj.slice(0, 3).map(e => (e.debut ? h(e.debut) + ' ' : '') + e.titre).join(', '), aFaire.length && `À faire : ${aFaire.slice(0, 3).map(t => t.texte).join(', ')}`,
      bientot.length && `Dans deux jours : ${bientot[0].texte}`, demandes && `${pl(demandes, 'réponse')} à me donner`,
      soir && (idees.length ? `Soirée libre : ${idees[Math.floor(Date.parse(jour) / 864e5) % idees.length].texte} ?` : !auj.length && !aFaire.length && 'Journée libre : choisis une chose qui te ferait plaisir')].filter(Boolean);
    if (p.length) une('matin ' + jour, { titre: 'Ta journée', texte: phrase(p).slice(0, 300), neutre: 'Ton point du matin est prêt.', vers: 'jour' });
  }
  if (hm >= (wd ? '21:00' : '18:00') && hm < '23:00') {
    const reste = aFaire.filter(t => t.pour), lundi = plus(semaine(jour), 7), prevus = wd ? 2 : agenda(lundi, plus(lundi, 6)).filter(e => e.moi).length;
    const valide = agenda(plus(jour, -1), jour).filter(e => e.moi && e.tenu === undefined && (e.date < jour || (e.fin || e.debut || '00:00') <= hm));
    const p = [prevus < 2 && (prevus ? 'La semaine prochaine n’a qu’un moment pour toi : pose le deuxième' : 'La semaine prochaine n’a aucun moment pour toi : pose-en deux'),
      valide.length && `${valide[0].titre} : tu l’as fait ?`, reste.length && `${pl(reste.length, 'chose')} à reporter ou à abandonner`].filter(Boolean);
    if (p.length) une('soir ' + jour, { titre: wd ? 'Ta soirée' : 'Ta semaine', texte: phrase(p), neutre: 'Ton point du soir est prêt.', vers: prevus < 2 ? 'agenda' : 'jour' });
  }
  return out;
}
module.exports = { taches, faits, duJour, agenda, envies, agit, aNotifier, plus, semaine, local };
