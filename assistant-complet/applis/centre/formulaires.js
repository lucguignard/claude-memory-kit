// Formulaires à remplir depuis le Centre (2026-11-26, demande de l’utilisateur : « quand c'est comme ça fais moi une page à remplir »).
// Un chantier peut contenir formulaire-<nom>.json (définition écrite par Jarvis). La page /formulaire?portee=&id=&f=
// l'affiche ; « Enregistrer » écrit reponses-<nom>.md (+ .json pour réouvrir), ajoute une puce à avancement.md,
// et, si l’utilisateur coche « Prévenir Jarvis », envoie les réponses dans la discussion du chantier pour qu'il enchaîne.
// Types de champs : texte, long, nombre, choix (un seul), cases (plusieurs), tableau (lignes × colonnes).
const fs = require('fs');
const path = require('path');

module.exports = function brancher(routes, x) {
  const nomValide = s => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,40}$/.test(s);
  const dossier = (portee, id) => path.join(x.RACINES[portee], 'chantiers', id);
  const valide = q => x.RACINES[q.portee] && x.idValide(q.id) && nomValide(q.f);
  const lireJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

  function liste(portee, id) {
    let noms = []; try { noms = fs.readdirSync(dossier(portee, id)); } catch {}
    return noms.filter(n => /^formulaire-[a-z0-9-]+\.json$/.test(n)).map(n => {
      const f = n.slice(11, -5), def = lireJson(path.join(dossier(portee, id), n), {});
      return { f, titre: def.titre || f, rempli: fs.existsSync(path.join(dossier(portee, id), `reponses-${f}.json`)) };
    });
  }

  // Réponses → markdown lisible par Jarvis (et par l’utilisateur dans le Centre).
  function enMarkdown(def, r, quand) {
    const L = [`# Réponses de l’utilisateur : ${def.titre} (${quand}, via le Centre de contrôle)`, ''];
    const val = v => Array.isArray(v) ? v.filter(Boolean).join(', ') : String(v ?? '').trim();
    for (const s of def.sections || []) {
      L.push(`## ${s.titre}`, '');
      for (const c of s.champs || []) {
        if (c.type === 'tableau') {
          const cols = c.colonnes;
          L.push(`| ${cols.map(k => k.titre).join(' | ')} |`, `|${cols.map(() => '---').join('|')}|`);
          (c.lignes || []).forEach((l, i) => {
            const rep = (r[c.id] || [])[i] || {};
            L.push(`| ${cols.map(k => (k.type === 'garder' ? (rep[k.id] === false ? 'non' : 'oui') : k.saisie ? val(rep[k.id]) : val(l[k.id]))
              .replace(/\|/g, '/').replace(/\n/g, ' ') || (k.saisie ? '—' : '')).join(' | ')} |`);
          });
          const tot = (c.lignes || []).reduce((t, l, i) => {
            const rep = (r[c.id] || [])[i] || {}; const k = c.total;
            return k && rep.garder !== false ? t + (Number(rep[k]) || 0) : t;
          }, 0);
          if (c.total) L.push('', `Total retenu (lignes gardées) : ${tot} min = ${Math.floor(tot / 60)} h ${String(tot % 60).padStart(2, '0')}`);
          L.push('');
        } else {
          L.push(`- **${c.label}** : ${val(r[c.id]) || '—'}`);
        }
      }
      L.push('');
    }
    return L.join('\n');
  }

  routes['GET /formulaire'] = (q, res) => {
    x.envoyer(res, 200, 'text/html; charset=utf-8', fs.readFileSync(path.join(__dirname, 'public/formulaire.html')));
  };
  routes['GET /api/formulaires'] = (q, res) => {
    const b = { portee: q.get('portee'), id: q.get('id') };
    if (!x.RACINES[b.portee] || !x.idValide(b.id)) return x.json(res, 400, { message: 'Demande refusée.' });
    x.json(res, 200, { formulaires: liste(b.portee, b.id) });
  };
  routes['GET /api/formulaire'] = (q, res) => {
    const b = { portee: q.get('portee'), id: q.get('id'), f: q.get('f') };
    if (!valide(b)) return x.json(res, 400, { message: 'Demande refusée.' });
    const def = lireJson(path.join(dossier(b.portee, b.id), `formulaire-${b.f}.json`), null);
    if (!def) return x.json(res, 404, { message: 'Formulaire introuvable.' });
    const rep = lireJson(path.join(dossier(b.portee, b.id), `reponses-${b.f}.json`), null);
    x.json(res, 200, { def, reponses: rep && rep.reponses, quand: rep && rep.quand });
  };
  routes['POST /api/formulaire'] = async (q, res, req) => {
    const b = await x.corpsJson(req, 200000);
    if (!valide(b) || typeof b.reponses !== 'object') return x.json(res, 400, { message: 'Demande incomplète.' });
    const dos = dossier(b.portee, b.id);
    const def = lireJson(path.join(dos, `formulaire-${b.f}.json`), null);
    if (!def) return x.json(res, 404, { message: 'Formulaire introuvable.' });
    const quand = new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).slice(0, 16);
    const md = enMarkdown(def, b.reponses, quand);
    fs.writeFileSync(path.join(dos, `reponses-${b.f}.json`), JSON.stringify({ quand, reponses: b.reponses }, null, 1));
    fs.writeFileSync(path.join(dos, `reponses-${b.f}.md`), md + '\n');
    fs.appendFileSync(path.join(dos, 'avancement.md'),
      `- ${quand.slice(0, 10)} : L’utilisateur a rempli « ${def.titre} » dans le Centre → [reponses-${b.f}.md](reponses-${b.f}.md).\n`);
    let message = 'Réponses enregistrées dans le chantier.';
    if (b.prevenir) {
      try {
        const c = x.convProjet(b.portee, b.id, null, null);
        x.envoyerMessage(c, `J'ai rempli le formulaire « ${def.titre} » (fichier reponses-${b.f}.md du chantier). `
          + `${def.suite || 'Exploite mes réponses et enchaîne sur la suite du chantier.'}\n\n${md}`);
        message += ' Jarvis est prévenu dans la discussion du chantier.';
      } catch { message += ' (Jarvis n’a pas pu être prévenu : écris-lui dans la discussion du chantier.)'; }
    }
    x.diffuser({ type: 'etat' });
    x.json(res, 200, { message, quand });
  };
};
