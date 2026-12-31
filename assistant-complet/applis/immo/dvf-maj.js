// Ventes réelles d'appartements dans ta ville (DVF, data.gouv.fr), pour comparer les annonces aux prix vraiment payés.
// Lancé le 1er de chaque mois (cron) : DVF n'est publié que deux fois par an, ça suffit largement. Zéro token.
// Sortie : data/dvf.json = [[date, prix, surface, pièces, lat, lon], …] — une ligne par vente d'UN seul appartement.
const fs = require('fs');
const path = require('path');
const dossier = path.join(__dirname, 'data');
fs.mkdirSync(path.join(dossier, 'dvf-csv'), { recursive: true });
const annee = new Date().getFullYear();
// Code INSEE de la commune (pas le code postal) : « 75056 » par exemple.
const INSEE = String(JSON.parse(fs.readFileSync(path.join(__dirname, 'criteres.json'), 'utf8')).insee);
const DEP = INSEE.startsWith('97') ? INSEE.slice(0, 3) : INSEE.slice(0, 2);

function lignes(csv) {
  const [tete, ...reste] = csv.trim().split('\n');
  const cols = tete.split(',');
  return reste.map(l => { const v = l.split(','); return Object.fromEntries(cols.map((c, i) => [c, v[i]])); });
}

(async () => {
  const ventes = new Map();
  for (let a = annee - 3; a <= annee; a++) {
    // Copie locale par année : si data.gouv est en panne, on garde la dernière version téléchargée.
    const copie = path.join(dossier, 'dvf-csv', `${a}.csv`);
    try {
      const rep = await fetch(`https://files.data.gouv.fr/geo-dvf/latest/csv/${a}/communes/${DEP}/${INSEE}.csv`, { signal: AbortSignal.timeout(90000) });
      if (rep.ok) fs.writeFileSync(copie, await rep.text());
      else console.log(`DVF ${a} : ${rep.status}, copie locale utilisée si elle existe`);
    } catch (e) { console.log(`DVF ${a} : ${e.message}, copie locale utilisée si elle existe`); }
    if (!fs.existsSync(copie)) continue;
    const csv = fs.readFileSync(copie, 'utf8');
    for (const r of lignes(csv)) {
      if (r.nature_mutation !== 'Vente') continue;
      const m = ventes.get(r.id_mutation) || { date: r.date_mutation, prix: +r.valeur_fonciere, apparts: [], autres: 0 };
      if (r.type_local === 'Appartement') m.apparts.push(r);
      else if (r.type_local && r.type_local !== 'Dépendance') m.autres++;
      ventes.set(r.id_mutation, m);
    }
  }
  const sortie = [];
  for (const m of ventes.values()) {
    if (m.apparts.length !== 1 || m.autres) continue; // ventes groupées : prix global inexploitable
    const r = m.apparts[0], s = +r.surface_reelle_bati;
    if (!s || s < 15 || !r.latitude) continue;
    const pm2 = m.prix / s;
    if (pm2 < 400 || pm2 > 8000) continue; // erreurs de saisie, ventes symboliques
    sortie.push([m.date, Math.round(m.prix), s, +r.nombre_pieces_principales || null, +(+r.latitude).toFixed(5), +(+r.longitude).toFixed(5)]);
  }
  if (sortie.length < 500) throw new Error(`seulement ${sortie.length} ventes, fichier gardé tel quel`);
  sortie.sort((x, y) => x[0] < y[0] ? -1 : 1);
  fs.writeFileSync(path.join(dossier, 'dvf.json'), JSON.stringify(sortie));
  console.log(`DVF : ${sortie.length} ventes d'appartements, du ${sortie[0][0]} au ${sortie.at(-1)[0]}`);
})().catch(e => { console.error(`DVF : échec — ${e.message}`); process.exit(1); });
