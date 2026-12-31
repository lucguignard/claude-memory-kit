const $ = (s) => document.querySelector(s), vue = $('#vue');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const plus = (j, n) => new Date(Date.parse(j) + n * 864e5).toISOString().slice(0, 10);
const dit = (j, o) => new Date(j + 'T12:00Z').toLocaleDateString('fr-FR', { timeZone: 'UTC', ...o });
const h = (x) => x ? x.replace(/^0/, '').replace(':', ' h ').replace(/ 00$/, '') : '';
const nb = (n, s, p = s + 's') => `${n} ${n > 1 ? p : s}`;
const jours = (j) => j === E.jour ? 'aujourd’hui' : j === plus(E.jour, 1) ? 'demain' : j === plus(E.jour, -1) ? 'hier' : dit(j, { weekday: 'long', day: 'numeric', month: 'long' });
let E, ecran = '', ouvert = null, ouvertes = new Set();

async function poste(url, o) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erreur || 'Le serveur a refusé.'); return j;
}
let minuteur;
function dis(m, annuler) {
  const b = $('#mot-bas'); b.innerHTML = `<span>${esc(m)}</span>`; b.classList.add('vu'); clearTimeout(minuteur);
  if (annuler) { const x = document.createElement('button'); x.textContent = 'Annuler'; x.onclick = () => { b.classList.remove('vu'); annuler(); }; b.append(x); }
  minuteur = setTimeout(() => b.classList.remove('vu'), annuler ? 6000 : 3500);
}
async function charge() {
  try { const r = await fetch('/etat'); if (!r.ok) throw 0; E = await r.json(); dessine(); }
  catch { if (E) dis('Serveur injoignable. Tailscale est-il allumé ?'); else { trait.hidden = true; liste.innerHTML = '<h2>Je n’arrive pas à joindre le serveur</h2><p>Ouvre Tailscale, vérifie qu’il est connecté, puis reviens ici.</p>'; } }
}
async function agit(o, message, annuler, ligne) {
  const debut = performance.now();
  try {
    const r = await poste('/action', o); if (ligne) await new Promise(f => setTimeout(f, Math.max(0, 650 - performance.now() + debut)));
    ouvert = null; if (o.action === 'fait') suite.set('f' + r.id, 't' + o.id); if (o.action === 'rouvre') suite.set('t' + r.id, 'f' + o.id);
    await charge(); if (message) dis(typeof message === 'function' ? message() : message, annuler && (() => agit(annuler(r))));
    if (o.action === 'fait' && !E.taches.some(t => t.auj)) { Scene.elan(); Scene.touche(innerWidth / 2, innerHeight * .4, 1.5); }
  } catch (e) { dis(e.message); liste._h = null; charge(); }
}

// ---------- Affichage : une liste sobre, l'eau reste en fond ----------
const liste = $('#liste'), trait = $('#trait'), sobre = matchMedia('(prefers-reduced-motion: reduce)');
let vise = null, passe = false; const suite = new Map(); // clé nouvelle -> ancienne, pour que la ligne cochée glisse vers « Déjà fait »
const maj1 = (s) => s.replace(/^./, c => c.toUpperCase()), min = (x) => +x.slice(0, 2) * 60 + +x.slice(3, 5), loin = (j) => Math.round((Date.parse(j) - Date.parse(E.jour)) / 864e5);
const infos = (e) => esc([e.fin && 'jusqu’à ' + h(e.fin), e.lieu, e.zone === 'Pro' && 'pro', e.moi && e.tenu === undefined && 'pour toi', e.serie && (e.chaque === 'jour' ? 'chaque jour' : 'chaque semaine'), e.tenu === true && 'fait', e.tenu === false && 'pas fait'].filter(Boolean).join(', '));
const COCHE = '<svg viewBox="0 0 30 30" aria-hidden="true"><circle class="r" cx="15" cy="15" r="12.5"/><circle class="p" cx="15" cy="15" r="13.4"/><path class="v" d="M9.4 15.6l3.9 3.9 7.6-8.4"/></svg>';
const groupe = (t, c) => c ? `<section>${t ? `<h2>${t}</h2>` : ''}${c}</section>` : '';
const dansT = (d) => d < 60 ? `dans ${d} min` : `dans ${Math.floor(d / 60)} h${d % 60 ? ' ' + String(d % 60).padStart(2, '0') : ''}`;

const rdv = (e, passee) => {
  const k = 'e' + e.id + e.date, o = ouvert === k, i = infos(e);
  return `<div class="l${passee ? ' passe' : ''}" data-k="${k}"><time>${e.debut ? h(e.debut) : 'Journée'}</time><div><button class="mot" data-ouvre="${k}" aria-expanded="${o}"><span>${esc(e.titre)}</span>${i ? `<small>${i}</small>` : ''}</button>${o ? `<div class="actes"><button data-a="annule" data-id="${e.id}" data-zone="${e.zone}">${e.serie ? 'Annuler toute la série' : 'Annuler ce rendez-vous'}</button></div>` : ''}</div></div>`;
};
const quand = (t, bonus) => { const tard = t.echeance && t.echeance < E.jour; return [t.echeance && `${tard ? 'en retard, prévu' : 'pour'} ${jours(t.echeance)}`, t.rappel && `rappel ${jours(t.rappel.slice(0, 10))} à ${h(t.rappel.slice(11))}`, t.pour && t.pour > E.jour && `prévu ${jours(t.pour)}`, t.pour && t.pour < E.jour && 'reporté', t.session && 'Jarvis s’en charge en session', t.confirmer && 'attend ta réponse', bonus && 'si tu as le temps'].filter(Boolean).join(', '); };
const choix = (t, grand) => {
  const k = 't' + t.id, d = `data-id="${t.id}" data-zone="${t.zone}"`;
  if (ouvert === 'c' + t.id) return `<div class="actes"><p class="doux">Jarvis cherche, compare ou rédige ce qu’il peut, puis te rend compte. Il n’envoie rien et n’achète rien.</p><button class="fort" data-a="confie" ${d}>Lancer Jarvis</button><button data-ouvre="${k}">Retour</button></div>`;
  return ouvert !== k ? '' : `<div class="actes">${grand ? '' : `${t.auj ? '' : `<button data-a="pour" data-date="${E.jour}" ${d}>Aujourd’hui</button>`}<button data-a="pour" data-date="${plus(E.jour, 1)}" ${d}>Demain</button>`}${t.session || t.confirmer ? '' : `<button data-ouvre="c${t.id}">Confier à Jarvis</button>`}<button data-a="abandonne" ${d}>Abandonner</button></div>`;
};
// La case est un vrai interrupteur, transparent, posé sur le rond : l'iPhone peut y répondre par une petite vibration
const tache = (t, bonus) => {
  const k = 't' + t.id, info = quand(t, bonus === true);
  return `<div class="l" data-k="${k}"><label class="ok"><input type="checkbox" switch data-a="fait" data-id="${t.id}" data-zone="${t.zone}" aria-label="Marquer comme fait : ${esc(t.texte)}">${COCHE}</label><div><button class="mot" data-ouvre="${k}" aria-expanded="${ouvert === k}"><span>${esc(t.texte)}</span>${info ? `<small class="${t.echeance && t.echeance < E.jour ? 'tard' : ''}">${esc(info)}</small>` : ''}</button>${choix(t)}</div></div>`;
};
const fait = (f) => `<div class="l coche passe" data-k="f${f.id}"><label class="ok"><input type="checkbox" switch checked data-a="rouvre" data-id="${f.id}" data-zone="${f.zone}" aria-label="Remettre à faire : ${esc(f.texte)}">${COCHE}</label><div><p class="mot"><span>${esc(f.texte)}</span></p></div></div>`;
const demandes = () => E.notes.filter(n => n.demande);
const semaine = () => E.agenda.filter(e => e.moi && e.date >= E.lundi && e.date <= plus(E.lundi, 6));
const creneau = () => { // prochain moment libre : soirs de semaine à 18 h 30, week-end à 10 h ou 14 h
  for (let i = 0; i < 14; i++) { const j = plus(E.jour, i), we = new Date(j).getUTCDay() % 6 === 0; for (const [d, f] of we ? [['10:00', '12:00'], ['14:00', '16:00']] : [['18:30', '20:00']]) if ((i || d > E.heure) && !E.agenda.some(e => e.date === j && (!e.debut || (e.debut < f && (e.fin || e.debut) >= d)))) return { date: j, debut: d, fin: f }; } return { date: plus(E.jour, 1) };
};
const soir = () => ({ date: E.jour, debut: E.heure < '18:00' ? '18:30' : E.heure < '19:30' ? '20:00' : '21:00', fin: E.heure < '18:00' ? '20:00' : E.heure < '19:30' ? '21:30' : '22:30' });
const tire = (n) => { const d = Math.floor(Date.parse(E.jour) / 864e5) % E.envies.length; return [...E.envies.slice(d), ...E.envies.slice(0, d)].slice(0, n); };
const installee = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const reglage = () => `<div class="ask"><h3>${installee() ? 'Active les notifications' : 'Installe l’app sur ton iPhone'}</h3>${installee() ? '<p class="doux">Point du matin, rendez-vous et rappels. Sans son.</p><div class="rang"><button class="fort" data-active>Activer</button></div>' : '<p class="doux">Dans Safari, touche Partager, puis « Sur l’écran d’accueil ». Ouvre ensuite l’app par son icône.</p>'}</div>`;
const envie = (n) => E.envies.length ? tire(n).map(x => `<button data-envie="${esc(x.texte)}" data-soir="1">${esc(x.texte)}</button>`).join('') : '<button data-plus="moi" data-soir="1">Poser un moment pour toi</button>';
const heure1 = (t) => t.rappel && t.rappel.slice(0, 10) === E.jour && t.rappel.slice(11) > E.heure ? t.rappel.slice(11) : '';
const faits = () => E.faits.filter(f => f.date === E.jour).reverse();

const L = {
  jour() {
    const ev = E.agenda.filter(e => e.date === E.jour), fini = (e) => e.debut && (e.fin || e.debut) <= E.heure, F = faits();
    const cours = ev.find(e => e.debut && e.debut <= E.heure && !fini(e)), venir = ev.filter(e => e !== cours && (!e.debut || e.debut > E.heure));
    const auj = E.taches.filter(t => t.auj).sort((a, b) => (a.echeance || '9').localeCompare(b.echeance || '9')), autres = E.taches.filter(t => !t.auj && !t.session && !t.confirmer && !(t.pour > E.jour)).slice(0, Math.max(0, 3 - auj.length));
    const libre = E.heure < '21:00' && !ev.some(e => (e.fin || e.debut || '') > '18:00'), suiv = venir.find(e => e.debut), d = suiv && min(suiv.debut) - min(E.heure);
    const bilan = E.agenda.filter(e => e.moi && e.tenu === undefined && e.date >= plus(E.jour, -3) && (e.date < E.jour || (e.date === E.jour && (e.fin || e.debut || '24') <= E.heure)));
    const total = F.length + auj.length, phrase = !total ? 'Rien d’imposé aujourd’hui.' : !auj.length ? `Tout est fait : ${nb(F.length, 'chose')}.` : F.length ? `${nb(F.length, 'faite')}, encore ${auj.length}.` : `${nb(auj.length, 'chose')} à faire.`;

    // Une seule chose en grand : ce qui compte maintenant
    let grand, pris, vide = false; const t1 = auj.find(t => !heure1(t));
    const gros = (k, t, s, b = '') => `<section class="grand" data-k="${k}"><h2><span>${esc(t)}</span></h2><p>${s}</p>${b}</section>`;
    if (cours) grand = gros('e' + cours.id + cours.date, cours.titre, ['En ce moment', cours.fin && 'jusqu’à ' + h(cours.fin), esc(cours.lieu)].filter(Boolean).join(', '));
    else if (suiv && (d <= 30 || !t1)) grand = gros('e' + (pris = suiv).id + suiv.date, suiv.titre, [maj1(dansT(d)), 'à ' + h(suiv.debut), esc(suiv.lieu)].filter(Boolean).join(', '));
    else if (t1) { const x = `data-id="${t1.id}" data-zone="${t1.zone}"`; pris = t1; grand = gros('t' + t1.id, t1.texte, suiv ? `Tu as ${dansT(d).slice(5)} avant ${esc(suiv.titre)}.` : 'À faire maintenant.', `<div class="actes"><button class="fort" data-a="fait" ${x}>C’est fait</button><button data-a="pour" data-date="${plus(E.jour, 1)}" ${x}>Demain</button><button data-ouvre="t${t1.id}" aria-expanded="${ouvert === 't' + t1.id}">Options</button></div>${choix(t1, true)}`); }
    else { vide = true; grand = gros('libre', F.length ? 'Tout est fait.' : 'Rien de prévu.', E.heure < '18:00' ? 'Le reste de la journée est à toi.' : E.heure < '21:00' ? 'La soirée est à toi.' : 'À demain.', E.heure < '21:00' ? `<div class="actes">${envie(3)}</div>` : ''); }

    const ask = demandes().map(n => `<form class="ask" data-k="d${n.id}" data-rep="${n.id}"><h3>${esc(n.demande)}</h3><small>À propos de : ${esc(n.titre)}</small><div class="rang"><button class="fort" value="Oui">Oui</button><button class="fort" value="Non">Non</button><button type="button" data-ouvre="d${n.id}">Préciser</button></div>${ouvert === 'd' + n.id ? '<input name="t" aria-label="Ta précision" placeholder="Ta précision" autocomplete="off"><div class="rang"><button value="">Envoyer ma précision</button></div>' : ''}</form>`).join('')
      + bilan.map(e => { const x = `data-date="${e.date}" data-titre="${esc(e.titre)}"`; return `<div class="ask oui" data-k="b${e.date}${esc(e.titre)}"><h3>${esc(e.titre)}${e.date === E.jour ? '' : ', ' + jours(e.date)} : c’est fait ?</h3><button data-a="tenu" data-oui="1" ${x}>Oui</button><button data-a="tenu" ${x}>Non</button></div>`; }).join('');
    const heures = [...venir.filter(e => e !== pris).map(e => [e.debut || '', rdv(e)]), ...auj.filter(heure1).map(t => [heure1(t), tache(t)])].sort((a, b) => a[0].localeCompare(b[0])).map(x => x[1]).join('');
    const reste = auj.filter(t => t !== pris && !heure1(t)), T = [...reste.map(t => tache(t)), ...autres.map(t => tache(t, true))];
    const dem = plus(E.jour, 1), D = E.agenda.filter(e => e.date === dem).map(e => rdv(e)).join('') + E.taches.filter(t => !t.auj && !autres.includes(t) && (t.pour === dem || t.echeance === dem)).map(t => tache(t)).join('');
    const aBilan = new Set(bilan), avant = ev.filter(e => fini(e) && !aBilan.has(e) && e.tenu !== false).map(e => rdv(e, true)).join('');
    const n = E.notes.filter(x => x.id.slice(0, 10) === E.jour && (x.encours || (x.corps && !x.demande && !/^Note vide/.test(x.titre)))).length;
    return [maj1(dit(E.jour, { weekday: 'long', day: 'numeric', month: 'long' })), phrase, grand + groupe('', ask) + groupe('Ensuite', heures) + groupe(t1 || !T.length ? 'À faire' : 'Si tu veux avancer', T.slice(0, 6).join('') + (T.length > 6 ? `<button class="lien" data-va="taches">Voir les ${T.length - 6} autres</button>` : ''))
      + (libre && !vide ? groupe('Ta soirée est libre', `<div class="actes">${envie(2)}</div>`) : '') + (E.abonne ? '' : `<section>${reglage()}</section>`) + groupe('Déjà fait', F.map(fait).join('') + avant)
      + groupe('Demain', (D || '<p class="doux">Rien de prévu.</p>') + '<button class="lien" data-va="agenda">Voir l’agenda</button>') + (n ? `<button class="lien" data-va="jarvis">Jarvis : ${nb(n, 'note')} aujourd’hui</button>` : ''), total ? F.length / total : null];
  },
  agenda() {
    const S = semaine(), tenus = S.filter(e => e.tenu).length, vus = new Set(); let mois = E.jour.slice(0, 7), c = '';
    const jour = (j) => {
      const n = loin(j), ev = E.agenda.filter(e => e.date === j), T = n < 0 ? [] : E.taches.filter(t => !vus.has(t.id) && !t.confirmer && (n ? t.pour === j || t.echeance === j || t.rappel?.slice(0, 10) === j : t.auj)), F = n > 0 ? [] : E.faits.filter(f => f.date === j); T.forEach(t => vus.add(t.id));
      const plein = ev.length + T.length + F.length; if (!plein && (n < 0 || n > 13) && j !== vise) return '';
      const m = j.slice(0, 7) !== mois ? `<h2>${maj1(dit(j, { month: 'long', year: 'numeric' }))}</h2>` : ''; mois = j.slice(0, 7);
      return `${m}<section class="date${n ? '' : ' auj'}" data-j="${j}"><h3><b>${+j.slice(8)}</b><span>${n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : maj1(dit(j, { weekday: 'long' }))}</span><button data-plus="rdv" data-date="${j}" aria-label="Ajouter ${esc(jours(j))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></h3>${plein ? ev.map(e => rdv(e, n < 0 || (n === 0 && e.debut && (e.fin || e.debut) <= E.heure))).join('') + T.map(t => tache(t)).join('') + F.map(fait).join('') : '<p class="doux">Libre</p>'}</section>`;
    };
    if (passe) { mois = plus(E.jour, -45).slice(0, 7); for (let i = -45; i < 0; i++) c += jour(plus(E.jour, i)); c ||= '<p class="doux">Rien de noté ces dernières semaines.</p>'; } else c = '<button class="lien" data-passe>Voir les jours passés</button>';
    for (let i = 0; i <= 100; i++) c += jour(plus(E.jour, i));
    return ['Agenda', S.length ? `${nb(S.length, 'moment')} pour toi cette semaine${tenus ? `, ${nb(tenus, 'fait')}` : ''}.` : 'Aucun moment pour toi cette semaine. Vise-en deux.', c];
  },
  taches() {
    const z = (n) => E.taches.filter(t => t.zone === n).sort((a, b) => (b.auj - a.auj) || (a.echeance || a.pour || '9').localeCompare(b.echeance || b.pour || '9'));
    const tard = E.taches.filter(t => t.echeance && t.echeance < E.jour).length;
    return ['À faire', E.taches.length ? `${nb(E.taches.length, 'chose')}${tard ? `, dont ${tard} en retard` : ''}.` : 'Ta liste est vide.', ['Perso', 'Pro'].map(n => groupe(n, z(n).map(t => tache(t)).join(''))).join('') + '<button class="lien" data-plus="tache">Ajouter une tâche</button>' + groupe('Fait aujourd’hui', faits().map(fait).join(''))
      + groupe('Tes envies', (E.envies.length ? `<p class="doux">Touche une envie, je te propose un créneau libre.</p><div class="actes">${E.envies.map(x => `<button data-envie="${esc(x.texte)}">${esc(x.texte)}</button>`).join('')}</div>` : '<p>Dis-moi ce que tu aimes faire, ou ce que tu voudrais essayer. Je m’en servirai pour remplir tes soirées libres.</p>') + '<button class="lien" data-plus="envie">Ajouter une envie</button>')];
  },
  jarvis() {
    const n = E.notes.filter(x => x.encours).length;
    return ['Jarvis', n ? `${nb(n, 'note')} en cours de traitement.` : 'Tes notes et ce que j’en ai fait.', (E.notes.length ? E.notes.map(note).join('') : '<p>Parle ou écris en bas de l’écran : idée, rappel, chose à faire. Je m’en occupe.</p>') + `<h2>Notifications</h2>${E.abonne ? '<button class="lien" data-essai>Envoyer un essai</button>' : reglage()}`];
  },
};
const note = (n) => `<details data-n="${n.id}"${ouvertes.has(n.id) ? ' open' : ''}><summary><h3>${esc(n.titre)}</h3><span class="doux">${esc(jours(n.id.slice(0, 10)))} à ${h(n.id.slice(11, 13) + ':' + n.id.slice(13, 15))}</span></summary>${n.corps ? `<div class="cr">${esc(n.corps).replace(/^([A-Z]{4,9})\s*:\s*/gm, (_, m) => `<b>${{ COMPRIS: 'Compris', FAIT: 'Fait', AVIS: 'Mon avis', BROUILLON: 'Brouillon', SUITE: 'La suite', DEMANDE: 'Ma question' }[m] || m}</b>\n`)}</div>` : ''}${n.reponse ? `<p><b>Ta réponse</b><br>${esc(n.reponse)}</p>` : ''}${n.dit ? `<p class="doux">Tu as dit : ${esc(n.dit)}</p>` : ''}</details>`;

function dessine() {
  const a = location.hash.slice(1), nom = ['agenda', 'taches', 'jarvis'].includes(a) ? a : 'jour', change = nom !== ecran, foc = document.activeElement?.dataset?.ouvre;
  const [t, p, c, part = null] = L[nom](); document.body.dataset.ecran = nom;
  if ($('#titre').textContent !== t) $('#titre').textContent = t; if ($('#phrase').textContent !== p) $('#phrase').textContent = p;
  trait.hidden = part === null; if (part !== null) trait.firstChild.style.transform = `scaleX(${part})`;
  if (liste._h !== c) {
    const av = new Map(); if (!change) for (const e of liste.querySelectorAll('[data-k]')) av.set(e.dataset.k, e.getBoundingClientRect().top);
    liste.innerHTML = liste._h = c;
    if (!sobre.matches && av.size) for (const e of liste.querySelectorAll('[data-k]')) {
      const y = av.get(suite.get(e.dataset.k)) ?? av.get(e.dataset.k), d = y === undefined ? 0 : Math.max(-innerHeight, Math.min(innerHeight, y - e.getBoundingClientRect().top));
      if (y === undefined) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' }); else if (Math.abs(d) > 1) e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.25,.8,.25,1)' });
    }
    suite.clear();
  }
  if (change) { vue.scrollTop = 0; if (!sobre.matches) liste.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' }); }
  if (vise && nom === 'agenda') { const e = liste.querySelector(`[data-j="${vise}"]`); if (e) { vue.scrollTop += e.getBoundingClientRect().top - vue.getBoundingClientRect().top - 24; vise = null; } }
  if (foc && document.activeElement === document.body) vue.querySelector(`[data-ouvre="${foc}"]`)?.focus({ preventScroll: true });
  ecran = nom; fondEau(); for (const x of document.querySelectorAll('nav a')) x.hash === '#' + nom ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current');
}
function fondEau() { const y = Math.round(vue.clientHeight * .63); Scene.temps(E.jour); Object.assign(Scene.M, { by: y, ancres: [[y, min(E.heure)]], iles: [], voile: .62, canot: 0, zoom: 1.5 }); Scene.maj(); }
let cadre; addEventListener('resize', () => { cancelAnimationFrame(cadre); cadre = requestAnimationFrame(() => E && !feuille.open && fondEau()); });
Scene.M.voile = .62; Scene.M.canot = 0; Scene.lance($('#eau'), vue, document.createElement('i'));
// Cocher répond tout de suite : le rond se remplit, le texte se barre, une onde part du doigt
function valide(b) {
  const l = b.closest('[data-k]'), r = (l.querySelector('.ok') || b).getBoundingClientRect(); l.classList.add('coche');
  Scene.touche(r.left + r.width / 2, r.top + r.height / 2, 1); return l;
}
addEventListener('hashchange', () => { ouvert = null; if (E) dessine(); });
const F = $('#ajout'), feuille = $('#feuille');
function sorte() {
  const s = F.sorte.value; for (const x of F.querySelectorAll('[data-pour]')) x.hidden = !x.dataset.pour.split(' ').includes(s);
  $('#neutre').hidden = F.zone.value !== 'Pro' || !['rdv', 'tache'].includes(s); F.date.required = s === 'moi' || s === 'rdv';
}
function ouvre(s, v = {}) { F.reset(); $('#faute').textContent = ''; F.sorte.value = s; for (const k in v) if (v[k]) F[k].value = v[k]; F._v = v; sorte(); feuille.showModal(); if (!v.titre) F.titre.focus(); }
// Le créneau proposé vaut pour « Pour moi » : on le retire ailleurs s'il n'a pas été touché.
F.onchange = (e) => {
  if (e.target.name === 'sorte') { const v = F._v, moi = F.sorte.value === 'moi'; for (const k of ['date', 'debut', 'fin']) if (v[k]) { if (!moi && F[k].value === v[k]) F[k].value = ''; else if (moi && !F[k].value) F[k].value = v[k]; } }
  sorte();
};
$('#fermer').onclick = () => feuille.close();
$('#plus').onclick = () => E && (location.hash === '#taches' ? ouvre('tache') : location.hash === '#agenda' ? ouvre('rdv', { date: E.jour }) : ouvre('moi', creneau()));
F.onsubmit = async (e) => {
  e.preventDefault(); const s = F.sorte.value, b = $('#valider'); b.disabled = true;
  try { await poste('/action', { action: 'ajoute', sorte: s, titre: F.titre.value, zone: F.zone.value, date: F.date.value, debut: F.debut.value, fin: s === 'tache' ? '' : F.fin.value, chaque: s !== 'tache' && F.chaque.checked }); if (F.date.value && s !== 'tache' && s !== 'envie') if (F.date.value !== E.jour) { vise = F.date.value; if (vise < E.jour) passe = true; location.hash = '#agenda'; } feuille.close(); await charge(); dis({ moi: 'C’est posé.', rdv: 'Rendez-vous ajouté.', tache: 'Tâche ajoutée.', envie: 'Envie notée.' }[s]); }
  catch (x) { $('#faute').textContent = x.message; } finally { b.disabled = false; }
};
vue.addEventListener('toggle', e => { const n = e.target.dataset?.n; if (n) e.target.open ? ouvertes.add(n) : ouvertes.delete(n); }, true);
vue.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, r = e.submitter?.value ?? '', t = f.t?.value || ''; if (!r && !t.trim()) return dis('Écris ta précision d’abord.');
  try { await poste('/reponse', { id: f.dataset.rep, r, t }); ouvert = null; await charge(); dis('Bien reçu, je m’en occupe.'); } catch (x) { dis(x.message); charge(); }
});
// Entrée dans la précision envoie la précision, jamais le « Oui » (premier bouton du formulaire).
vue.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.name === 't') { e.preventDefault(); e.target.form.requestSubmit(e.target.form.querySelector('button[value=""]')); } });
vue.addEventListener('change', e => { if (e.target.dataset.a) action(e.target); });
vue.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.ouvre) { ouvert = ouvert === d.ouvre ? null : d.ouvre; dessine(); if (d.ouvre[0] === 'd') vue.querySelector('input')?.focus(); }
  else if ('passe' in d) { passe = true; vise = E.jour; dessine(); vue.scrollTop -= vue.clientHeight * .5; }
  else if (d.va) location.hash = '#' + d.va;
  else if (d.envie) ouvre('moi', { titre: d.envie, ...(d.soir ? soir() : creneau()) });
  else if (d.plus) ouvre(d.plus, d.soir ? soir() : { date: d.date });
  else if ('active' in d) active(b);
  else if ('essai' in d) { try { const r = await poste('/essai', {}); dis(r.ok ? 'Essai envoyé.' : 'Aucun envoi n’a réussi.'); } catch (x) { dis(x.message); } }
  else if (d.a) action(b);
});
function action(b) {
  const d = b.dataset, o = { action: d.a, id: d.id, zone: d.zone, date: d.date, titre: d.titre, oui: !!d.oui }; b.disabled = true;
  const reste = () => { const n = E.taches.filter(t => t.auj).length; return n ? `Fait. Plus que ${n}.` : 'Tout est fait pour aujourd’hui.'; };
  const m = { fait: reste, rouvre: 'Remis à faire.', abandonne: 'Abandonné.', annule: 'Annulé.', confie: 'Je m’en occupe.', tenu: d.oui ? 'Bien joué.' : 'Noté.', pour: d.date === E.jour ? 'Prévu aujourd’hui.' : 'Reporté à demain.' }[d.a];
  const l = d.a === 'fait' || d.oui ? valide(b) : null; if (d.a === 'rouvre') b.closest('.l')?.classList.remove('coche');
  agit(o, m, { fait: r => ({ action: 'rouvre', id: r.id, zone: d.zone }), abandonne: r => ({ action: 'rouvre', id: r.id, zone: d.zone }), annule: r => ({ action: 'retablit', id: r.id, zone: d.zone }) }[d.a], l);
}


async function active(b) {
  try {
    if (!('PushManager' in window)) throw new Error('Ouvre l’app par son icône, pas dans Safari.');
    b.disabled = true; if (await Notification.requestPermission() !== 'granted') throw new Error('Refusé : Réglages > Notifications > Aujourd’hui.');
    const r = await navigator.serviceWorker.ready, k = Uint8Array.from(atob(E.cle.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    await poste('/abonne', await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k })); await poste('/essai', {}); await charge(); dis('Activé. Un essai arrive.');
  } catch (x) { b.disabled = false; dis(x.message); }
}
// Si iOS a renouvelé l'abonnement, on le redonne au serveur à chaque ouverture.
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(r => r.pushManager?.getSubscription()).then(s => s && poste('/abonne', s)).catch(() => {}); navigator.serviceWorker.addEventListener('message', e => { location.hash = e.data; charge(); }); }

const mot = $('#mot'), envoi = $('#envoi'), micro = $('#micro');
mot.oninput = () => { envoi.hidden = !mot.value.trim(); micro.hidden = !envoi.hidden; };
const depose = async (corps, type) => { const r = await fetch('/note', { method: 'POST', headers: { 'Content-Type': type }, body: corps }); if (!r.ok) throw new Error(await r.text()); await charge(); dis('Bien reçu, je m’en occupe.'); };
$('#dire').onsubmit = async (e) => { e.preventDefault(); const t = mot.value.trim(); if (!t) return; envoi.disabled = true; try { await depose(t, 'text/plain'); mot.value = ''; mot.oninput(); mot.blur(); } catch { dis('Pas envoyé. Ton texte est toujours là.'); } finally { envoi.disabled = false; } };
let enreg, son;
// L'eau réagit à la voix pendant l'enregistrement
const coupe = () => { son?.close().catch(() => {}); son = null; Scene.voix(0); };
function ecoute(flux) {
  try {
    const c = son = new (window.AudioContext || window.webkitAudioContext)(), a = c.createAnalyser(), v = new Uint8Array(a.fftSize = 512); c.createMediaStreamSource(flux).connect(a);
    const lit = () => { if (son !== c) return; a.getByteTimeDomainData(v); let s = 0; for (const x of v) s += (x - 128) ** 2; Scene.voix(Math.min(1, .15 + Math.sqrt(s / v.length) / 22)); setTimeout(lit, 60); }; lit();
  } catch { son = null; }
}
micro.onclick = async () => {
  if (enreg) return enreg.stop();
  try {
    const flux = await navigator.mediaDevices.getUserMedia({ audio: true }), bouts = []; enreg = new MediaRecorder(flux);
    enreg.ondataavailable = e => e.data.size && bouts.push(e.data);
    enreg.onstop = async () => { const type = enreg.mimeType || 'audio/mp4'; enreg = null; flux.getTracks().forEach(t => t.stop()); micro.classList.remove('on'); micro.setAttribute('aria-label', 'Enregistrer une note vocale'); $('#ecoute').hidden = true; coupe(); try { await depose(new Blob(bouts, { type }), type); } catch { dis('La note n’est pas partie. Refais-la.'); } };
    enreg.start(1000); micro.classList.add('on'); micro.setAttribute('aria-label', 'Arrêter et envoyer'); $('#ecoute').hidden = false; ecoute(flux);
  } catch { enreg = null; dis('Micro refusé. Autorise-le dans les réglages.'); }
};
const calme = () => !document.hidden && !feuille.open && !enreg && !vue.contains(document.activeElement?.closest('input:not([type=checkbox])'));
setInterval(() => calme() && charge(), 20000);
document.addEventListener('visibilitychange', () => calme() && charge());
charge();
// Le message du bas s'efface dès qu'on touche ailleurs ; les choix dépliés restent visibles
document.addEventListener('pointerdown', e => { if (!feuille.open && e.target.closest('main') && !e.target.closest('.ok')) Scene.touche(e.clientX, e.clientY, .35); if (!e.target.closest('#mot-bas')) $('#mot-bas').classList.remove('vu'); });
vue.addEventListener('click', e => { if (e.target.closest('[data-ouvre]')) setTimeout(() => vue.querySelector('.actes')?.scrollIntoView({ block: 'nearest' }), 30); });
