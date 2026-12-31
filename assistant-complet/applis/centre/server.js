// Jarvis · Centre de contrôle : tableau de bord multiprojet de l’utilisateur (pro et perso), console Jarvis,
// discussions dans le contexte d'un chantier, agents en parallèle. Sans dépendance (Node 22).
// Lit le dépôt ~/Assistant en direct ; Claude tourne en `claude -p --permission-mode auto`
// (même garde-fou que les sessions de l’utilisateur, hooks de sauvegarde et de filtre compris).
// Accès réservé : clé dans l'adresse (?k=…) puis cookie. Écoute en local, joignable par Tailscale.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, execFile } = require('child_process');

const ICI = __dirname;
const config = JSON.parse(fs.readFileSync(path.join(ICI, 'config.json'), 'utf8'));
const DEPOT = config.depot;
const AGENTS_MAX = config.agents_max || 3;
const DCONV = path.join(ICI, 'data/conv'); fs.mkdirSync(DCONV, { recursive: true });
const RACINES = { pro: path.join(DEPOT, 'Pro'), perso: path.join(DEPOT, 'Perso') };
const STATUTS = ['en cours', 'attend moi', 'attend un tiers', 'en pause'];
const ETAPES = ['cadrage', 'production', 'contrôle', 'livraison', 'retours'];
const ENV = Object.assign({}, process.env, {
  TZ: 'Europe/Paris', PATH: `${process.env.HOME}/.local/bin:/usr/local/bin:/usr/bin:/bin`,
});
// Connexion longue durée (claude setup-token), comme les scripts de nuit.
try {
  for (const l of fs.readFileSync(`${process.env.HOME}/.config/claude-nuit/jeton.env`, 'utf8').split('\n')) {
    const m = l.match(/^(?:export\s+)?([A-Z_]+)=["']?(.*?)["']?$/); if (m) ENV[m[1]] = m[2];
  }
} catch {}

const lire = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const lireJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const aujourdhui = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
const idValide = s => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,60}$/.test(s);

// ---------- Lecture du dépôt ----------
function champ(texte, nom) {
  const m = texte.match(new RegExp(`^\\s*[-*]?\\s*\\**${nom}\\**\\s*:\\s*(.+)$`, 'mi'));
  return m ? m[1].trim() : '';
}
function joursDepuis(d) {
  if (!d) return null;
  return Math.round((new Date(aujourdhui()) - new Date(d)) / 864e5);
}
function chantier(portee, id) {
  const dos = path.join(RACINES[portee], 'chantiers', id);
  const plan = lire(path.join(dos, 'plan.md'));
  if (!plan) return null;
  const titre = (plan.match(/^# (.+)$/m) || [, id])[1].trim();
  const av = lire(path.join(dos, 'avancement.md'));
  const dates = av.match(/\b20\d\d-\d\d-\d\d\b/g) || [];
  const derniere = dates.sort().pop() || '';
  let statut = champ(plan, 'Statut').toLowerCase();
  if (!STATUTS.includes(statut)) statut = 'en cours';
  const etape = champ(plan, 'Étape').toLowerCase();
  const faits = (plan.match(/- \[x\]/gi) || []).length, total = faits + (plan.match(/- \[ \]/g) || []).length;
  const j = joursDepuis(derniere);
  return {
    portee, id, titre, statut, etape: ETAPES.includes(etape) ? etape : '',
    prochaine: champ(plan, 'Prochaine étape'), echeance: champ(plan, 'Échéance').replace(/^—$/, ''),
    objectif: champ(plan, 'Objectif').slice(0, 260),
    derniere, jours: j, dormant: j !== null && j > 7, faits, total,
    chemin: path.relative(DEPOT, dos), vignette: vignette(dos), jalons: jalons(av),
    ...gesteEnCache(portee, id, champ(plan, 'Prochaine étape')),
  };
}
// Jalons : dernières lignes datées d'avancement.md (« - AAAA-MM-JJ … »), pour le calendrier.
function jalons(av) {
  const res = [];
  for (const l of av.split('\n')) {
    const m = l.match(/^\s*[-*]\s+\**(20\d\d-\d\d-\d\d)\**\s*[:—–-]?\s*(.*)$/);
    if (!m) continue;
    let t = m[2].replace(/\*\*/g, '').replace(/`/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
    if (t.length > 110) t = t.slice(0, 110).replace(/\s+\S*$/, '') + '…';
    res.push({ date: m[1], texte: t });
  }
  return res.slice(-8);
}
// Vignette : l'image la plus récente des dossiers visuels/, maquettes/ ou apercu/ du chantier.
const IMG = /\.(jpe?g|png|webp)$/i;
function derniereImage(dos) {
  let mieux = null;
  for (const sd of ['visuels', 'maquettes', 'apercu']) {
    let noms = []; try { noms = fs.readdirSync(path.join(dos, sd)); } catch { continue; }
    for (const n of noms) {
      if (!IMG.test(n) || n.startsWith('.')) continue;
      const f = path.join(dos, sd, n);
      try { const t = fs.statSync(f).mtimeMs; if (!mieux || t > mieux.t) mieux = { f, t, n }; } catch {}
    }
  }
  return mieux;
}
function vignette(dos) { const m = derniereImage(dos); return m ? `${Math.round(m.t)}` : ''; }
function chantiers(portee) {
  const d = path.join(RACINES[portee], 'chantiers');
  let noms = []; try { noms = fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory() && !e.name.startsWith('_')).map(e => e.name); } catch {}
  const termines = (() => { try { return fs.readdirSync(path.join(d, '_termines')).length; } catch { return 0; } })();
  return { liste: noms.map(n => chantier(portee, n)).filter(Boolean), termines };
}
// projets.md : sections « ## » et puces « - **Titre** : texte → [lien](chemin) ».
function projets() {
  const t = lire(path.join(RACINES.pro, 'projets.md'));
  const sections = [];
  for (const l of t.split('\n')) {
    if (l.startsWith('## ')) sections.push({ titre: l.slice(3).trim(), items: [] });
    else if (/^- \*\*/.test(l) && sections.length) {
      const m = l.match(/^- \*\*(.+?)\*\*\s*:?\s*(.*)$/);
      if (!m) continue;
      const liens = [...m[2].matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map(x => ({ nom: x[1], chemin: path.join('Pro', x[2]) }));
      const texte = m[2].replace(/\s*→.*$/, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
      sections[sections.length - 1].items.push({ titre: m[1], texte, liens });
    }
  }
  return sections;
}
function veilleDuJour() {
  const d = aujourdhui(), res = {};
  const v = lire(path.join(RACINES.pro, 'veille', `${d}.md`));
  res.veille = (v.match(/^Résumé :\s*(.+)$/m) || [, ''])[1];
  const a = lire(path.join(RACINES.pro, 'audit', `${d}.md`));
  res.audit = (a.match(/^Résumé :\s*(.+)$/m) || [, ''])[1];
  try { res.lienVeille = lireJson(path.join(ICI, '../veille/config.json'), {}).adresse || ''; } catch {}
  return res;
}
// Dernières puces du journal (pro ou perso), pour le fil d'activité.
function journal(portee) {
  const d = path.join(RACINES[portee], 'journal');
  let f = []; try { f = fs.readdirSync(d).filter(n => /^\d{4}-\d{2}-\d{2}/.test(n)).sort().reverse().slice(0, 3); } catch {}
  const res = [];
  for (const n of f) for (const l of lire(path.join(d, n)).split('\n')) if (/^- /.test(l)) res.push({ date: n.slice(0, 10), texte: l.slice(2).slice(0, 220) });
  return res.slice(0, 8);
}

// ---------- Écriture directe du bloc « Suivi » (sans Claude) ----------
function majSuivi(portee, id, champs) {
  const f = path.join(RACINES[portee], 'chantiers', id, 'plan.md');
  let t = lire(f);
  if (!t) return [404, 'Chantier introuvable.'];
  const noms = { statut: 'Statut', etape: 'Étape', prochaine: 'Prochaine étape', echeance: 'Échéance' };
  for (const [cle, nom] of Object.entries(noms)) {
    if (champs[cle] === undefined) continue;
    const v = String(champs[cle]).replace(/\s+/g, ' ').trim().slice(0, 400);
    if (cle === 'statut' && !STATUTS.includes(v)) return [400, 'Statut inconnu.'];
    if (cle === 'etape' && !ETAPES.includes(v)) return [400, 'Étape inconnue.'];
    if (cle === 'echeance' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return [400, 'Date illisible.'];
    const w = cle === 'echeance' && !v ? '—' : v;
    const re = new RegExp(`^(\\s*[-*]?\\s*\\**${nom}\\**\\s*:\\s*).*$`, 'mi');
    if (re.test(t)) t = t.replace(re, `$1${w}`);
    else if (/^## Suivi\s*$/m.test(t)) t = t.replace(/^## Suivi\s*$/m, `## Suivi\n${nom} : ${w}`);
    else return [400, 'Bloc « Suivi » absent de plan.md.'];
  }
  fs.writeFileSync(f, t);
  const avf = path.join(RACINES[portee], 'chantiers', id, 'avancement.md');
  const quoi = Object.entries(champs).map(([k, v]) => `${noms[k] || k} → ${v}`).join(' ; ');
  fs.appendFileSync(avf, `\n- ${aujourdhui()} — Centre de contrôle : ${quoi} (par moi).\n`);
  execFile('python3', [path.join(DEPOT, 'scripts/tableau-chantiers.py'), path.join(RACINES[portee], 'chantiers')], { cwd: DEPOT }, () => {
    // Sauvegarde locale (le filtre pro s'applique), comme après une réponse de Claude.
    const s = spawn(path.join(DEPOT, 'scripts/sauvegarde.sh'), [], { cwd: DEPOT, env: ENV, stdio: ['pipe', 'ignore', 'ignore'] });
    s.on('error', e => console.error('sauvegarde : ' + e.message));
    s.stdin.end('{}');
  });
  return [200, 'Enregistré'];
}

// ---------- Conversations et agents ----------
// Une conversation = une session Claude reprise de message en message. Un agent = une conversation
// lancée avec une mission, en tâche de fond, comptée dans la limite d'agents simultanés.
const convs = new Map();
for (const f of fs.readdirSync(DCONV).filter(f => f.endsWith('.json'))) {
  const c = lireJson(path.join(DCONV, f), null);
  if (!c) continue;
  if (c.etat === 'en_cours' || c.etat === 'en_attente') c.etat = 'interrompu';
  c.file = []; convs.set(c.id, c);
}
const enregistrer = c => { const { proc, ...reste } = c; fs.writeFileSync(path.join(DCONV, `${c.id}.json`), JSON.stringify(reste)); };
// Rapport d'agent : ce qui a été fait, les fichiers réellement écrits (outils Write/Edit) ou cités et présents,
// ce qui attend l’utilisateur. Calculé depuis le dernier message, en cache par conversation.
const SUIVI = /(^|\/)(plan|avancement)\.md$|\/journal\/|TABLEAU\.md$|INDEX\.md$|projets\.md$/;
const cacheRapport = new Map();
function rapportDe(c) {
  if (c.etat === 'en_cours' || c.etat === 'en_attente') return null;
  const rep = [...c.messages].reverse().find(m => m.role === 'jarvis');
  if (!rep || !rep.segments) return null;
  const cle = `${c.messages.length}:${c.maj}`, vu = cacheRapport.get(c.id);
  if (vu && vu.cle === cle) return vu.r;
  const outils = rep.segments.filter(x => x.t === 'outil').map(x => x.v);
  const textes = rep.segments.filter(x => x.t === 'texte').map(x => x.v);
  const fin = textes[textes.length - 1] || '';
  // Sections du compte rendu (format imposé, mais tolérant aux anciens).
  const champs = { fait: '', ou: '', decide: [], prochaine: '', bloque: '' };
  const NOMS = [[/^fait$/, 'fait'], [/^(fichiers?( produits)?|où le trouver)$/, 'ou'], [/^à décider( par moi)?$/, 'decide'], [/^prochaine étape$/, 'prochaine'], [/^bloqué$/, 'bloque']];
  let cour = null;
  for (const brute of fin.split('\n')) {
    const l = brute.replace(/^\s*[-*]\s+/, '').replace(/^#+\s*/, '').trim();
    if (!l) continue;
    if (/^\**compte rendu\**\s*:?$/i.test(l) || /^-{3,}$/.test(l)) { cour = null; continue; }
    if (/^\**à décider( par moi)?\s*\**\s*:?\s*\**$/i.test(l)) { cour = 'decide'; continue; }
    const m = l.match(/^\**([^*:]{2,30}?)\s*(?::\s*\**|\**\s*:)\s*(.*)$/);
    const nom = m && NOMS.find(([r]) => r.test(m[1].trim().toLowerCase()));
    if (nom) {
      cour = nom[1]; const v = m[2].replace(/^\**\s*/, '').trim();
      if (cour === 'decide') { if (v && !/^rien\.?$/i.test(v)) champs.decide.push(v); } else champs[cour] = v;
      continue;
    }
    if (cour === 'decide') { if (!/^rien\.?$/i.test(l)) champs.decide.push(l.replace(/^\d+\.\s*/, '')); }
    else if (cour) champs[cour] += (champs[cour] ? ' ' : '') + l;
  }
  if (!champs.fait) champs.fait = fin.split(/\n\s*\n/).map(x => x.trim()).find(x => x && !x.startsWith('#')) || '';
  // Fichiers : écrits par l'agent, plus ceux cités entre accents graves qui existent.
  const base = c.chantier ? path.join(RACINES[c.portee] || RACINES.pro, 'chantiers', c.chantier) : DEPOT;
  const fichiers = new Map();
  const ajouter = (brut, ecrit) => {
    let p = String(brut).trim().replace(/^~\//, process.env.HOME + '/');
    if (!p || p.length > 200 || /\s{2}|^https?:/.test(p)) return;
    const essais = path.isAbsolute(p) ? [p] : [path.join(DEPOT, p), path.join(base, p), path.join(base, '..', '..', p)];
    const abs0 = essais.find(x => { try { return fs.existsSync(x); } catch { return false; } });
    const abs = abs0 && path.resolve(abs0);
    if (!abs || abs === path.resolve(base) || abs.startsWith('/tmp')) return;
    const rel = abs.startsWith(DEPOT + '/') ? abs.slice(DEPOT.length + 1) : abs.replace(process.env.HOME, '~');
    const deja = fichiers.get(rel);
    let dossier = false; try { dossier = fs.statSync(abs).isDirectory(); } catch {}
    fichiers.set(rel, { chemin: rel, ecrit: ecrit || !!deja?.ecrit, dossier, suivi: SUIVI.test(rel) });
  };
  for (const o of outils) if (/^(Write|Edit|MultiEdit|NotebookEdit)$/.test(o.nom)) ajouter(o.detail, true);
  for (const m of fin.matchAll(/`([^`\n]{3,200})`/g)) if (/[./]/.test(m[1])) ajouter(m[1], false);
  const r = {
    fait: champs.fait.slice(0, 700), prochaine: champs.prochaine.slice(0, 300), bloque: champs.bloque.slice(0, 300),
    decide: champs.decide.slice(0, 8).map(x => x.slice(0, 300)),
    fichiers: [...fichiers.values()].slice(0, 30), outils: outils.length, duree: rep.duree || 0, erreur: rep.erreur || '',
  };
  cacheRapport.set(c.id, { cle, r });
  return r;
}

const resume = c => ({
  id: c.id, titre: c.titre, type: c.type, portee: c.portee, chantier: c.chantier, fiche: c.fiche || null, modele: c.modele,
  etat: c.etat, cree: c.cree, maj: c.maj, debut: c.debut, archive: !!c.archive,
  dernier: c.dernier || '', nb: c.messages.length, attente: c.file.length, rapport: c.type === 'agent' ? rapportDe(c) : undefined,
});

// Flux en direct (SSE) vers toutes les pages ouvertes.
const abonnes = new Set();
function diffuser(ev) {
  const s = `data: ${JSON.stringify(ev)}\n\n`;
  for (const r of abonnes) r.write(s);
}

function consigneSysteme(c) {
  const base = [
    "Tu es Jarvis, chef de projet multiprojet de l’utilisateur. Tu lui parles depuis le « Centre de contrôle », une page web du serveur : tes réponses s'affichent en markdown simple.",
    "Tu ne peux ni poser de question interactive ni attendre une permission : si une action demande l'accord de l’utilisateur (choix de fond, envoi externe, dépense, suppression), arrête-toi et pose la question en fin de réponse, en une ligne.",
    "Réponses courtes et concrètes. Le texte d'étape entre deux outils est inutile ici (l’utilisateur voit la liste des outils) : écris seulement la réponse finale.",
  ];
  if (c.chantier) {
    const ch = path.join(c.portee === 'perso' ? 'Perso' : 'Pro', 'chantiers', c.chantier);
    base.push(`Contexte de cette conversation : le chantier ${c.portee} « ${c.chantier} » (${ch}/). Avant d'agir, lis ${ch}/plan.md et cherche dans ${ch}/avancement.md ce qui est utile (pas tout relire). Règles des chantiers : ${c.portee === 'perso' ? 'Perso' : 'Pro'}/chantiers/LISEZMOI.md.`);
    base.push("À chaque avancée, tiens à jour avancement.md et le bloc « Suivi » de plan.md (Statut, Étape, Prochaine étape) : c'est ce que le Centre de contrôle affiche.");
    if (c.portee === 'perso') base.push("Ce chantier est perso : lis Perso/INDEX.md si besoin, écris dans Perso/ seulement, jamais rien de perso dans Pro/.");
  } else if (c.fiche) {
    base.push(`Contexte de cette conversation : le projet décrit dans ${c.fiche}. Lis-le d'abord (cherche le passage utile). Si le travail dure plus d'une session ou dépasse 3 lots, propose d'ouvrir un chantier.`);
  } else {
    base.push(
      "Conversation générale : tu as la vue d'ensemble. Sources : Pro/chantiers/TABLEAU.md, Pro/projets.md, Perso/chantiers/ (seulement si la demande est perso).",
      "Pour faire travailler des agents en parallèle, propose-les dans un bloc de code de langage `agents` contenant un tableau JSON, par exemple :\n```agents\n[{\"portee\":\"pro\",\"chantier\":\"pack-exterieur\",\"mission\":\"Produire les prompts des visuels F1 à F6 d'après composition.md\",\"modele\":\"opus\"}]\n```\nLa page affiche chaque ligne avec un bouton « Lancer » : L’utilisateur valide. « chantier » est le nom du dossier (ou null pour une mission hors chantier), « modele » opus ou sonnet. Missions autonomes et vérifiables, une par chantier, sans deux agents sur les mêmes fichiers.",
      `Si l’utilisateur te demande explicitement de lancer des agents toi-même : ${ICI}/agent.sh <pro|perso> <chantier|-> "<mission>" [opus|sonnet].`,
    );
  }
  if (c.type === 'agent') {
    base.push(
      "Tu es un AGENT AUTONOME lancé depuis le Centre de contrôle : L’utilisateur n'est pas là pour répondre. Va au bout de tout ce qui est réversible.",
      "Ce qui demande l’utilisateur : note-le aussi dans avancement.md.",
      "Termine TOUJOURS ta réponse par ce bloc, avec exactement ces titres (le Centre de contrôle le lit pour faire la fiche « Rapport » de l'agent), et rien après :\n## Compte rendu\n**Fait :** une ou deux phrases sur ce qui a réellement été produit, modifié ou vérifié (pas ce que tu as lu).\n**Où le trouver :** les fichiers produits ou modifiés, chacun entre accents graves, chemin depuis le chantier.\n**À décider par l’utilisateur :** une question par ligne commençant par « - », ou « rien ».\n**Prochaine étape :** une phrase.\nSi quelque chose t'a bloqué, ajoute avant « Prochaine étape » une ligne **Bloqué :** en une phrase.",
      "D'autres agents peuvent travailler en même temps sur d'autres chantiers : ne touche qu'aux fichiers de ta mission (plus le journal du jour, en ajout).",
    );
  }
  return base.join('\n');
}

function libelleOutil(nom, e = {}) {
  const v = e.description || e.file_path || e.command || e.pattern || e.query || e.skill || e.url || e.prompt || '';
  const court = String(v).replace(/\s+/g, ' ').replace(DEPOT + '/', '').slice(0, 140);
  return { nom: nom.replace(/^mcp__(claude_ai_)?/, '').replace(/__/g, ' · '), detail: court };
}

function agentsActifs() { return [...convs.values()].filter(c => c.type === 'agent' && c.etat === 'en_cours').length; }

function envoyerMessage(c, texte) {
  c.messages.push({ role: 'moi', texte, quand: new Date().toISOString() });
  c.maj = new Date().toISOString();
  if (c.etat === 'en_cours' || c.etat === 'en_attente') {
    c.file.push(texte); enregistrer(c);
    diffuser({ type: 'conv', conv: resume(c) });
    return 'en file';
  }
  demarrer(c, texte);
  return 'lancé';
}

function demarrer(c, texte) {
  if (c.type === 'agent' && agentsActifs() >= AGENTS_MAX) {
    c.etat = 'en_attente'; c.attenteTexte = texte; enregistrer(c);
    diffuser({ type: 'conv', conv: resume(c) });
    return;
  }
  const args = ['-p', texte, '--model', c.modele, '--permission-mode', 'auto', '--permission-prompts', 'none',
    '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
    '--append-system-prompt', consigneSysteme(c),
    '--allowedTools', `Bash(${ICI}/agent.sh:*)`];
  if (c.session) args.push('--resume', c.session); else { c.session = crypto.randomUUID(); args.push('--session-id', c.session); }
  const rep = { role: 'jarvis', segments: [], quand: new Date().toISOString() };
  c.messages.push(rep);
  c.etat = 'en_cours'; c.debut = Date.now(); c.dernier = 'Démarrage…';
  enregistrer(c);
  diffuser({ type: 'conv', conv: resume(c) });
  diffuser({ type: 'debut', id: c.id });

  const p = spawn('claude', args, { cwd: DEPOT, env: Object.assign({}, ENV, { CENTRE_CONV: c.id }), stdio: ['ignore', 'pipe', 'pipe'] });
  c.proc = p;
  let tampon = '', erreurs = '', texteCourant = null;
  p.on('error', e => { erreurs += ' ' + e.message; }); // claude introuvable : ne pas arrêter le Centre
  const ajouterTexte = t => {
    if (!texteCourant) { texteCourant = { t: 'texte', v: '' }; rep.segments.push(texteCourant); }
    texteCourant.v += t;
  };
  p.stdout.on('data', morceau => {
    tampon += morceau;
    let i;
    while ((i = tampon.indexOf('\n')) >= 0) {
      const ligne = tampon.slice(0, i); tampon = tampon.slice(i + 1);
      let ev; try { ev = JSON.parse(ligne); } catch { continue; }
      if (ev.parent_tool_use_id) continue; // messages internes des sous-agents
      if (ev.type === 'rate_limit_event') { noterQuota(ev.rate_limit_info); continue; }
      if (ev.type === 'stream_event') {
        const e = ev.event || {};
        if (e.type === 'content_block_start' && e.content_block?.type === 'text') texteCourant = null;
        if (e.type === 'content_block_delta' && e.delta?.type === 'text_delta') {
          ajouterTexte(e.delta.text);
          diffuser({ type: 'delta', id: c.id, t: e.delta.text });
        }
      } else if (ev.type === 'assistant') {
        for (const b of ev.message?.content || []) {
          if (b.type !== 'tool_use') continue;
          const o = libelleOutil(b.name, b.input);
          rep.segments.push({ t: 'outil', v: o });
          texteCourant = null;
          c.dernier = `${o.nom} ${o.detail}`.trim();
          diffuser({ type: 'outil', id: c.id, o });
          diffuser({ type: 'conv', conv: resume(c) });
        }
      } else if (ev.type === 'result') {
        rep.duree = ev.duration_ms; rep.tours = ev.num_turns;
        if (ev.is_error) rep.erreur = String(ev.result || ev.subtype || 'erreur').slice(0, 600);
      }
    }
  });
  p.stderr.on('data', d => { erreurs = (erreurs + d).slice(-2000); });
  p.on('close', code => {
    delete c.proc;
    const arrete = c.arret; delete c.arret;
    if (code !== 0 && !rep.erreur) rep.erreur = arrete ? 'Arrêté par l’utilisateur.' : (erreurs.trim().split('\n').pop() || `Arrêt (code ${code})`).slice(0, 600);
    c.etat = arrete ? 'arrete' : rep.erreur ? 'erreur' : 'fini';
    const dernierTexte = [...rep.segments].reverse().find(s => s.t === 'texte');
    c.dernier = rep.erreur ? rep.erreur : (dernierTexte?.v || '').replace(/\s+/g, ' ').slice(0, 180);
    c.maj = new Date().toISOString();
    enregistrer(c);
    diffuser({ type: 'fin', id: c.id, message: rep });
    diffuser({ type: 'conv', conv: resume(c) });
    if (c.type === 'agent' && !arrete) notifier(c);
    if (c.file.length && !arrete) demarrer(c, c.file.shift());
    else lancerSuivants();
  });
}

function lancerSuivants() {
  for (const c of [...convs.values()].filter(x => x.etat === 'en_attente').sort((a, b) => a.maj.localeCompare(b.maj))) {
    if (agentsActifs() >= AGENTS_MAX) break;
    const t = c.attenteTexte; delete c.attenteTexte; c.etat = 'inactif';
    demarrer(c, t);
  }
}

// Notification téléphone (ntfy, même sujet que la veille) quand un agent termine. Sans contenu sensible.
function notifier(c) {
  const sujet = lireJson(path.join(ICI, '../veille/config.json'), {}).ntfy_sujet;
  if (!sujet) return;
  const titre = c.etat === 'fini' ? `Agent terminé : ${c.titre}` : `Agent en échec : ${c.titre}`;
  const corps = c.etat === 'fini' ? 'Compte rendu disponible dans le Centre de contrôle.' : 'À regarder dans le Centre de contrôle.';
  const req = require('https').request(`https://ntfy.sh/${sujet}`, {
    method: 'POST', timeout: 10000,
    headers: { Title: `=?UTF-8?B?${Buffer.from(titre).toString('base64')}?=`, Click: `${config.adresse}/#${c.id}`, Tags: c.etat === 'fini' ? 'white_check_mark' : 'warning' },
  });
  req.on('error', () => {}); req.end(corps);
}

function nouvelleConv({ type = 'chat', portee = 'pro', chantier = null, fiche = null, titre, modele = 'opus' }) {
  if (!RACINES[portee]) portee = 'pro';
  if (chantier && !idValide(chantier)) chantier = null;
  if (chantier && !fs.existsSync(path.join(RACINES[portee], 'chantiers', chantier, 'plan.md'))) chantier = null;
  if (fiche && (!/^(Pro|Perso)\/[\w\-/.]+\.md$/.test(fiche) || fiche.includes('..') || !fs.existsSync(path.join(DEPOT, fiche)))) fiche = null;
  const id = `${type === 'agent' ? 'a' : 'c'}-${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`;
  const c = {
    id, type, portee, chantier, fiche, modele: ['opus', 'sonnet', 'haiku'].includes(modele) ? modele : 'opus',
    titre: String(titre || (chantier ? chantier : 'Jarvis')).slice(0, 80),
    etat: 'inactif', cree: new Date().toISOString(), maj: new Date().toISOString(), messages: [], file: [],
  };
  convs.set(id, c); enregistrer(c);
  diffuser({ type: 'conv', conv: resume(c) });
  return c;
}
// Conversation de projet unique par chantier (on la retrouve au lieu d'en créer une nouvelle).
function convProjet(portee, chantier, fiche, titre) {
  const ex = [...convs.values()].find(c => c.type === 'chat' && !c.archive && c.portee === portee
    && (chantier ? c.chantier === chantier : (fiche ? c.fiche === fiche : !c.chantier && !c.fiche)));
  return ex || nouvelleConv({ portee, chantier, fiche, titre });
}

// ---------- HTTP ----------
function autorise(req, url) {
  if (url.searchParams.get('k') === config.cle) return 'nouveau';
  // Code d'entrée à usage unique (1 heure), créé par outils/liens/centre-code.sh : permet de donner l'accès sans écrire la clé.
  const code = url.searchParams.get('c');
  if (code) {
    const f = path.join(ICI, 'code-unique.json');
    try {
      const u = JSON.parse(fs.readFileSync(f, 'utf8'));
      if (u.code === code && Date.now() < u.expire) { fs.unlinkSync(f); return 'nouveau'; }
    } catch {}
  }
  const c = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('centre='));
  return c && c.slice(7) === config.cle ? 'ok' : null;
}
function envoyer(res, code, type, corps, entetes = {}) {
  res.writeHead(code, Object.assign({ 'Content-Type': type, 'Cache-Control': 'no-store' }, entetes));
  res.end(corps);
}
const json = (res, code, o) => envoyer(res, code, 'application/json; charset=utf-8', JSON.stringify(o));
function corpsJson(req, max = 100000) {
  return new Promise((ok, ko) => {
    let s = '';
    req.on('data', d => { s += d; if (s.length > max) { req.destroy(); ko(new Error('trop long')); } });
    req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch (e) { ko(e); } });
  });
}

// ---------- Case « Déposer » : texte et fichiers à ranger par Jarvis ----------
// Les pièces brutes vont dans .recus/ (hors Pro et Perso, jamais committées) ; Jarvis en extrait
// l'utile vers les fiches en appliquant le filtre pro, puis les pièces restent là comme trace.
const RECUS = path.join(DEPOT, '.recus');
const MAX_FICHIER = 5 * 1024 * 1024;
const nomPropre = n => String(n || 'fichier').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^\w.\-]+/g, '-').replace(/-+/g, '-').replace(/^[-.]+/, '').slice(-80) || 'fichier';
function depots() {
  const res = [];
  for (const portee of ['pro', 'perso']) {
    const base = path.join(RECUS, portee);
    let dossiers = []; try { dossiers = fs.readdirSync(base); } catch { continue; }
    for (const d of dossiers) {
      let noms = []; try { noms = fs.readdirSync(path.join(base, d)); } catch { continue; }
      for (const n of noms) {
        try { const st = fs.statSync(path.join(base, d, n)); res.push({ portee, chantier: d === '_general' ? '' : d, nom: n.replace(/^\d{4}-\d{2}-\d{2}-\d{4}-/, ''), t: st.mtimeMs, taille: st.size }); } catch {}
      }
    }
  }
  return res.sort((a, b) => b.t - a.t).slice(0, 8).map(x => Object.assign(x, { quand: new Date(x.t).toISOString() }));
}
async function deposer(b) {
  const portee = RACINES[b.portee] ? b.portee : 'pro';
  const ch = idValide(b.chantier) && fs.existsSync(path.join(RACINES[portee], 'chantiers', b.chantier, 'plan.md')) ? b.chantier : null;
  const texte = String(b.texte || '').trim().slice(0, 60000);
  const fichiers = Array.isArray(b.fichiers) ? b.fichiers.slice(0, 10) : [];
  if (!texte && !fichiers.length) return [400, 'Rien à déposer.'];
  const dos = path.join(RECUS, portee, ch || '_general');
  fs.mkdirSync(dos, { recursive: true });
  const [jour, hm] = new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).split(' ');
  const h = `${jour}-${hm.slice(0, 5).replace(':', '')}`;
  const ecrits = [];
  for (const f of fichiers) {
    const buf = Buffer.from(String(f.base64 || ''), 'base64');
    if (!buf.length) continue;
    if (buf.length > MAX_FICHIER) return [413, `« ${f.nom} » fait plus de 5 Mo : passe par le Drive.`];
    const n = `${h}-${nomPropre(f.nom)}`;
    fs.writeFileSync(path.join(dos, n), buf); ecrits.push(n);
  }
  if (texte) { const n = `${h}-note.md`; fs.writeFileSync(path.join(dos, n), texte + '\n'); ecrits.push(n); }
  if (!ecrits.length) return [400, 'Fichiers vides.'];
  const rel = path.relative(DEPOT, dos);
  const c = convProjet(portee, ch, null, ch || undefined);
  envoyerMessage(c, `l’utilisateur vient de déposer dans le Centre ${ecrits.length > 1 ? 'ces éléments' : 'cet élément'}${ch ? ` pour le chantier « ${ch} »` : ''} : ` +
    ecrits.map(n => `\`${rel}/${n}\``).join(', ') + `.\nRange-les : lis-les, garde seulement ce qui sert (filtre pro : pas de document entier de l’entreprise, ni de données clients, ni de coordonnées nominatives, ni de chiffres internes), ` +
    `mets l'utile dans la bonne fiche${ch ? ' ou dans le dossier du chantier (images légères dans visuels/)' : ''}, note-le dans avancement.md si c'est un chantier, et dis-moi en deux lignes où c'est rangé. Ne recopie pas les pièces brutes dans Pro ou Perso si elles ne passent pas le filtre.`);
  return [200, ecrits.length > 1 ? `${ecrits.length} éléments déposés, Jarvis range` : 'Déposé, Jarvis range', resume(c)];
}

// ---------- Encart « prochaine étape » : préparations proposées par Jarvis ----------
const FPREP = path.join(ICI, 'data/preparations.json');
const prepCache = lireJson(FPREP, {});
const prepEnCours = new Map();
// v2 : la réponse porte aussi « bouton » (libellé du geste) et « court » (phrase de carte au tutoiement).
const empreintePrep = prochaine => crypto.createHash('sha1').update('v2|' + (prochaine || '')).digest('hex').slice(0, 12);
function gesteEnCache(portee, id, prochaine) {
  const p = prepCache[`${portee}/${id}`];
  return p && p.h === empreintePrep(prochaine) && !p.generique ? { bouton: p.bouton || '', court: p.court || '' } : {};
}
// Prépare d'avance le geste des chantiers qui attendent l’utilisateur, un à la fois, puis prévient les pages.
let prechauffe = Promise.resolve();
function prechauffer() {
  for (const portee of ['pro', 'perso']) for (const c of chantiers(portee).liste || []) {
    if (c.statut !== 'attend moi' || c.bouton || !c.prochaine) continue;
    const cle = `${portee}/${c.id}`;
    if (prepEnCours.has(cle)) continue;
    prechauffe = prechauffe.then(() => preparationsDe(portee, c.id)).then(r => { if (r && !r.generique) diffuser({ type: 'etat' }); }).catch(() => {});
  }
}
function dernierPoint(portee, id) {
  const av = lire(path.join(RACINES[portee], 'chantiers', id, 'avancement.md'));
  const l = av.split('\n').map(s => s.trim()).filter(s => /^[-*]\s/.test(s)).pop() || '';
  const t = l.replace(/^[-*]\s+/, '').replace(/\*\*/g, '');
  return t.length > 300 ? t.slice(0, 300).replace(/\s+\S*$/, '') + '…' : t;
}
function preparationsDe(portee, id) {
  const c = chantier(portee, id);
  if (!c) return Promise.resolve(null);
  const cle = `${portee}/${id}`, h = empreintePrep(c.prochaine);
  if (prepCache[cle] && prepCache[cle].h === h) return Promise.resolve(prepCache[cle]);
  if (prepEnCours.has(cle)) return prepEnCours.get(cle);
  const dos = path.join(RACINES[portee], 'chantiers', id);
  const plan = lire(path.join(dos, 'plan.md')).slice(0, 7000);
  const av = lire(path.join(dos, 'avancement.md')).slice(-2500);
  const demande = `Tu es Jarvis, chef de projet de l’utilisateur. Voici un chantier.\n\n=== plan.md ===\n${plan}\n\n=== fin d'avancement.md ===\n${av}\n\n` +
    `La prochaine étape revient à l’utilisateur : « ${c.prochaine} ».\n` +
    `Propose 2 à 4 préparations concrètes et propres à ce chantier qu'un agent peut faire AVANT que l’utilisateur agisse, pour lui faire gagner du temps (brouillon de message, check-list, fichier à préparer, réponses aux questions probables…). Ne propose pas ce qui est déjà fait d'après l'avancement. Jamais d'envoi, de publication ni de dépense. Chaque préparation : un titre court (verbe à l'infinitif, 8 mots max) et un détail d'une phrase disant ce que l’utilisateur obtiendra. Écris en tutoyant l’utilisateur (« tu obtiendras », « tu fais »), jamais « l’utilisateur » à la 3e personne.\n` +
    `Ajoute "geste" : en une phrase simple, ce que l’utilisateur doit faire lui-même concrètement, en le tutoyant (le geste qu'aucun agent ne peut faire à sa place).\n` +
    `Ajoute "bouton" : le libellé du bouton de ce geste, verbe à l'infinitif, 2 à 4 mots, sans point (ex. « Choisir l'hébergement », « Valider les visuels », « Créer le compte »).\n` +
    `Ajoute "court" : la prochaine étape en une phrase de 90 caractères au plus, qui tutoie l’utilisateur, sans jargon (ex. « Choisis où héberger l'appli, puis essaie-la sur ton téléphone. »).\n` +
    `Réponds UNIQUEMENT par ce JSON, en français, sans texte autour : {"geste":"…","bouton":"…","court":"…","preparations":[{"titre":"…","detail":"…"}]}`;
  const pr = new Promise(ok => {
    const p = spawn('claude', ['-p', demande, '--model', 'sonnet', '--tools', '', '--no-session-persistence', '--output-format', 'json'],
      { cwd: ICI, env: ENV, stdio: ['ignore', 'pipe', 'pipe'] });
    p.on('error', e => console.error('claude : ' + e.message));
    let s = '';
    const minuteur = setTimeout(() => p.kill('SIGTERM'), 90000);
    p.stdout.on('data', d => s += d);
    p.on('close', () => {
      clearTimeout(minuteur);
      let r = null;
      try {
        const t = JSON.parse(s).result || '';
        const o = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
        if (Array.isArray(o.preparations) && o.preparations.length) r = {
          h, quand: new Date().toISOString(), geste: String(o.geste || '').slice(0, 300),
          bouton: String(o.bouton || '').replace(/[.…]+$/, '').slice(0, 40), court: String(o.court || '').slice(0, 140),
          preparations: o.preparations.slice(0, 4).map(x => ({ titre: String(x.titre || '').slice(0, 90), detail: String(x.detail || '').slice(0, 260) })),
        };
      } catch {}
      if (r) { prepCache[cle] = r; try { fs.writeFileSync(FPREP, JSON.stringify(prepCache, null, 1)); } catch {} }
      else r = { h, generique: true, geste: '', preparations: [
        { titre: 'Préparer une check-list de l’étape', detail: 'Les points à vérifier ou à réunir avant de faire l’étape, rangés dans le chantier.' },
        { titre: 'Rédiger les brouillons nécessaires', detail: 'Message, mail ou texte prêts à relire, sans rien envoyer.' },
        { titre: 'Anticiper les questions probables', detail: 'Les questions qu’on risque de te poser, avec une réponse proposée.' },
      ] };
      prepEnCours.delete(cle); ok(r);
    });
  });
  prepEnCours.set(cle, pr);
  return pr;
}


// ---------- Forfait Claude : limite restante et jetons consommés ----------
// Limite : chaque réponse de `claude -p` contient un événement rate_limit_event (part utilisée de la fenêtre
// de 5 h et de la semaine, heure de recharge). On garde le dernier ; une petite sonde Haiku le rafraîchit si besoin.
// Jetons : additionnés depuis les journaux de Claude Code (~/.claude/projects), toutes sessions de la machine.
const FQUOTA = path.join(ICI, 'data/quota.json');
let quota = lireJson(FQUOTA, null);
function noterQuota(info) {
  if (!info) return;
  const w = info.unifiedWindows || {};
  const fenetres = Object.keys(w).map(k => ({ cle: k, pct: Math.round((w[k].utilization || 0) * 100), reset: (w[k].resetsAt || 0) * 1000, statut: w[k].status || '' }));
  if (!fenetres.length && info.rateLimitType) fenetres.push({ cle: info.rateLimitType, pct: null, reset: (info.resetsAt || 0) * 1000, statut: info.status || '' });
  quota = { quand: Date.now(), statut: info.status || '', fenetres };
  try { fs.writeFileSync(FQUOTA, JSON.stringify(quota)); } catch {}
  diffuser({ type: 'quota', quota });
}
let sonde = null;
function sonderQuota() {
  if (sonde) return sonde;
  sonde = new Promise(fin => {
    const p = spawn('claude', ['-p', 'Réponds seulement : ok', '--model', 'haiku', '--output-format', 'stream-json', '--verbose'],
      { cwd: require('os').tmpdir(), env: ENV, stdio: ['ignore', 'pipe', 'ignore'] });
    p.on('error', e => console.error('claude : ' + e.message));
    let t = '';
    const minuterie = setTimeout(() => p.kill('SIGKILL'), 60000);
    p.stdout.on('data', d => {
      t += d; let i;
      while ((i = t.indexOf('\n')) >= 0) {
        const l = t.slice(0, i); t = t.slice(i + 1);
        if (l.includes('rate_limit_event')) { try { noterQuota(JSON.parse(l).rate_limit_info); } catch {} }
      }
    });
    p.on('close', () => { clearTimeout(minuterie); sonde = null; fin(); });
  });
  return sonde;
}
const DPROJ = path.join(process.env.HOME, '.claude/projects');
const usageFichiers = new Map(); // fichier -> { cle, recs: Map(id -> [quand, modele, entree, sortie, ecriture, lecture]) }
let consoCache = null;
function jsonlRecents(d, depuis, out = []) {
  let l = []; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return out; }
  for (const e of l) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) jsonlRecents(f, depuis, out);
    else if (e.name.endsWith('.jsonl')) { try { const st = fs.statSync(f); if (st.mtimeMs >= depuis) out.push([f, st]); } catch {} }
  }
  return out;
}
function conso() {
  if (consoCache && Date.now() - consoCache.quand < 60000) return consoCache;
  const depuis = Date.now() - 8 * 86400000;
  const tous = new Map(), vus = new Set();
  for (const [f, st] of jsonlRecents(DPROJ, depuis)) {
    vus.add(f);
    const cle = `${st.size}:${st.mtimeMs}`;
    let u = usageFichiers.get(f);
    if (!u || u.cle !== cle) {
      u = { cle, recs: new Map() };
      for (const l of lire(f).split('\n')) {
        if (!l.includes('"usage"') || !l.includes('"assistant"')) continue;
        let o; try { o = JSON.parse(l); } catch { continue; }
        const m = o.message, g = m && m.usage;
        if (o.type !== 'assistant' || !g || !m.id || !o.timestamp || m.model === '<synthetic>') continue;
        u.recs.set(m.id, [Date.parse(o.timestamp), m.model || '', g.input_tokens || 0, g.output_tokens || 0, g.cache_creation_input_tokens || 0, g.cache_read_input_tokens || 0]);
      }
      usageFichiers.set(f, u);
    }
    for (const [id, r] of u.recs) tous.set(id, r);
  }
  for (const f of usageFichiers.keys()) if (!vus.has(f)) usageFichiers.delete(f);
  const jourDe = ms => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  const auj = aujourdhui(), jours = [];
  for (let i = 6; i >= 0; i--) jours.push({ jour: jourDe(Date.now() - i * 86400000), total: 0, sortie: 0, lecture: 0, messages: 0 });
  const parJour = new Map(jours.map(j => [j.jour, j]));
  const famille = m => (m.match(/opus|sonnet|haiku|fable/i) || ['autre'])[0].toLowerCase();
  const modeles = {}, cinqH = { total: 0, sortie: 0, messages: 0 }, il5h = Date.now() - 5 * 3600000;
  for (const [quand, modele, e, s, cw, cr] of tous.values()) {
    const j = parJour.get(jourDe(quand)); if (!j) continue;
    const tot = e + s + cw + cr;
    j.total += tot; j.sortie += s; j.lecture += cr; j.messages++;
    const fam = famille(modele), mm = modeles[fam] || (modeles[fam] = { auj: 0, semaine: 0 });
    mm.semaine += tot; if (j.jour === auj) mm.auj += tot;
    if (quand >= il5h) { cinqH.total += tot; cinqH.sortie += s; cinqH.messages++; }
  }
  consoCache = { quand: Date.now(), jours, modeles, cinqH };
  return consoCache;
}
setTimeout(() => { try { conso(); } catch {} }, 5000); // premier calcul à froid, hors requête

const routes = {
  'GET /api/etat': (q, res) => json(res, 200, {
    date: aujourdhui(),
    pro: Object.assign(chantiers('pro'), { projets: projets(), journal: journal('pro') }),
    perso: Object.assign(chantiers('perso'), { journal: journal('perso') }),
    jour: veilleDuJour(), agentsMax: AGENTS_MAX, depots: depots(),
    convs: [...convs.values()].map(resume).sort((a, b) => b.maj.localeCompare(a.maj)),
  }),
  'GET /api/conv': (q, res) => {
    const c = convs.get(q.get('id'));
    if (!c) return json(res, 404, { message: 'Conversation introuvable.' });
    json(res, 200, Object.assign(resume(c), { messages: c.messages, file: c.file, fiche: c.fiche }));
  },
  'GET /api/fichier': (q, res) => {
    const p = String(q.get('p') || '');
    if (!/^(Pro|Perso)\/[\w\-/. àâäéèêëîïôöùûüç'’()]+\.md$/i.test(p) || p.includes('..')) return json(res, 400, { message: 'Chemin refusé.' });
    const t = lire(path.join(DEPOT, p));
    if (!t) return json(res, 404, { message: 'Fichier introuvable.' });
    let voisins = [];
    try { voisins = fs.readdirSync(path.dirname(path.join(DEPOT, p))).filter(n => !n.startsWith('.')).slice(0, 40); } catch {}
    json(res, 200, { chemin: p, texte: t.slice(0, 60000), voisins });
  },
  'GET /api/vignette': (q, res) => {
    const portee = q.get('portee'), id = q.get('id');
    if (!RACINES[portee] || !idValide(id)) return envoyer(res, 400, 'text/plain; charset=utf-8', 'Demande refusée.');
    const m = derniereImage(path.join(RACINES[portee], 'chantiers', id));
    if (!m) return envoyer(res, 404, 'text/plain; charset=utf-8', 'Pas d\'image.');
    const ext = path.extname(m.f).slice(1).toLowerCase();
    const type = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext];
    envoyer(res, 200, type, fs.readFileSync(m.f), { 'Cache-Control': 'private, max-age=86400' });
  },
  'GET /api/conso': (q, res) => json(res, 200, { quota, conso: conso() }),
  'POST /api/conso': async (q, res) => {
    if (!quota || Date.now() - quota.quand > 120000) await sonderQuota();
    json(res, 200, { quota, conso: conso() });
  },
  'POST /api/preparation': async (q, res, req) => {
    const b = await corpsJson(req);
    if (!RACINES[b.portee] || !idValide(b.id)) return json(res, 400, { message: 'Demande incomplète.' });
    const r = await preparationsDe(b.portee, b.id);
    if (!r) return json(res, 404, { message: 'Chantier introuvable.' });
    json(res, 200, Object.assign({ point: dernierPoint(b.portee, b.id) }, r));
  },
  'POST /api/suivi': async (q, res, req) => {
    const b = await corpsJson(req);
    if (!RACINES[b.portee] || !idValide(b.id)) return json(res, 400, { message: 'Demande incomplète.' });
    const champs = {}; for (const k of ['statut', 'etape', 'prochaine', 'echeance']) if (b[k] !== undefined) champs[k] = b[k];
    const [code, message] = majSuivi(b.portee, b.id, champs);
    json(res, code, { message, chantier: chantier(b.portee, b.id) });
    diffuser({ type: 'etat' });
  },
  'POST /api/depot': async (q, res, req) => {
    let b;
    try { b = await corpsJson(req, 16 * 1024 * 1024); } catch { return json(res, 413, { message: 'Trop lourd : au-delà de 5 Mo par fichier, passe par le Drive.' }); }
    const [code, message, conv] = await deposer(b);
    json(res, code, { message, conv });
    if (code === 200) diffuser({ type: 'etat' });
  },
  'POST /api/message': async (q, res, req) => {
    const b = await corpsJson(req);
    const texte = String(b.texte || '').trim();
    if (!texte) return json(res, 400, { message: 'Message vide.' });
    let c = b.conv && convs.get(b.conv);
    if (!c) c = convProjet(b.portee || 'pro', b.chantier || null, b.fiche || null, b.titre);
    if (b.modele && ['opus', 'sonnet', 'haiku'].includes(b.modele) && c.etat !== 'en_cours') c.modele = b.modele;
    const r = envoyerMessage(c, texte);
    json(res, 200, { message: r, conv: resume(c) });
  },
  'POST /api/conv': async (q, res, req) => {
    const b = await corpsJson(req);
    const c = b.nouvelle ? nouvelleConv(b) : convProjet(b.portee || 'pro', b.chantier || null, b.fiche || null, b.titre);
    json(res, 200, { conv: resume(c) });
  },
  'POST /api/agent': async (q, res, req) => {
    const b = await corpsJson(req);
    const liste = Array.isArray(b.agents) ? b.agents : [b];
    const lances = [];
    for (const a of liste.slice(0, 8)) {
      const mission = String(a.mission || '').trim();
      if (!mission) continue;
      const ch = a.chantier && a.chantier !== '-' ? a.chantier : null;
      const c = nouvelleConv({ type: 'agent', portee: a.portee || 'pro', chantier: ch, modele: a.modele || 'opus',
        titre: `${ch || 'mission'} · ${mission.slice(0, 50)}` });
      envoyerMessage(c, `Mission : ${mission}`);
      lances.push(resume(c));
    }
    json(res, lances.length ? 200 : 400, { message: lances.length ? `${lances.length} agent(s) lancé(s)` : 'Mission vide.', agents: lances });
  },
  'POST /api/arreter': async (q, res, req) => {
    const b = await corpsJson(req);
    const c = convs.get(b.id);
    if (!c) return json(res, 404, { message: 'Introuvable.' });
    c.file = [];
    if (c.etat === 'en_attente') { c.etat = 'arrete'; delete c.attenteTexte; enregistrer(c); diffuser({ type: 'conv', conv: resume(c) }); }
    else if (c.proc) { c.arret = true; c.proc.kill('SIGINT'); setTimeout(() => c.proc && c.proc.kill('SIGKILL'), 8000); }
    json(res, 200, { message: 'Arrêt demandé.' });
  },
  'POST /api/archiver': async (q, res, req) => {
    const b = await corpsJson(req);
    const c = convs.get(b.id);
    if (!c || c.proc) return json(res, 400, { message: 'Impossible (en cours ou introuvable).' });
    c.archive = !c.archive; enregistrer(c); diffuser({ type: 'conv', conv: resume(c) });
    json(res, 200, { message: c.archive ? 'Archivée' : 'Restaurée' });
  },
};
// Formulaires à remplir par l’utilisateur (formulaire-<nom>.json dans un chantier) : voir formulaires.js.
require('./formulaires')(routes, { RACINES, idValide, envoyer, json, corpsJson, diffuser, convProjet, envoyerMessage });

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  // agent.sh (appelé par Jarvis sur le serveur) passe par la clé en en-tête.
  const local = req.headers['x-centre-cle'] === config.cle;
  const acces = local ? 'ok' : autorise(req, url);
  if (!acces) return envoyer(res, 403, 'text/plain; charset=utf-8', 'Accès réservé : ouvre le Centre de contrôle avec ton lien personnel.');
  const cookie = acces === 'nouveau' ? { 'Set-Cookie': `centre=${config.cle}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax` } : {};
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    return envoyer(res, 200, 'text/html; charset=utf-8', fs.readFileSync(path.join(ICI, 'public/index.html')), cookie);
  }
  if (req.method === 'GET' && url.pathname === '/api/flux') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 3000\n\n');
    abonnes.add(res);
    const pouls = setInterval(() => res.write(': pouls\n\n'), 20000);
    req.on('close', () => { clearInterval(pouls); abonnes.delete(res); });
    return;
  }
  const r = routes[`${req.method} ${url.pathname}`];
  if (!r) return envoyer(res, 404, 'text/plain; charset=utf-8', 'Page introuvable.');
  try { await r(url.searchParams, res, req); } catch (e) { json(res, 400, { message: 'Demande illisible.' }); }
}).listen(config.port, '127.0.0.1', () => console.log(`Centre de contrôle sur le port ${config.port}`));

// Le tableau change aussi quand Claude modifie un chantier : prévenir les pages (léger, toutes les 20 s).
let empreinte = '';
setInterval(() => {
  const e = JSON.stringify([chantiers('pro'), chantiers('perso')]);
  if (e !== empreinte) { if (empreinte) diffuser({ type: 'etat' }); empreinte = e; prechauffer(); }
}, 20000);
process.on('SIGTERM', () => { for (const c of convs.values()) if (c.proc) c.proc.kill('SIGINT'); process.exit(0); });
