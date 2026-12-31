#!/usr/bin/env node
// Contrôle d'une page à l'ARRIVÉE (aucun clic, aucun défilement) à trois largeurs.
// Usage : node scripts/controle-page.cjs <url|fichier.html> [planche.png] [--largeurs 1800,1280,390] [--attente ms]
// Sort une planche unique (800 px de haut environ) et la liste des défauts probables. Ce sont des signaux à
// vérifier sur la capture, pas un verdict ; « aucun signal » ne dispense pas de regarder la planche.
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { chromium } = require(path.join(__dirname, '..', '.claude/skills/print-marketing/node_modules/playwright'));

const usage = 'Usage : node scripts/controle-page.cjs <url|fichier.html> [planche.png] [--largeurs 1800,1280,390] [--attente ms]';
let largeurs = [1800, 1280, 390], attente = 2500;
const pos = [];
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--largeurs') largeurs = String(args[++i]).split(',').map(Number);
  else if (args[i] === '--attente') attente = Number(args[++i]);
  else if (args[i].startsWith('--')) { console.error(usage); process.exit(1); }
  else pos.push(args[i]);
}
if (!pos[0] || !largeurs.every((n) => Number.isInteger(n) && n > 200) || !(attente >= 0)) { console.error(usage); process.exit(1); }
let url = pos[0];
if (!/^(https?|file|data):/i.test(url)) {
  if (!fs.existsSync(url)) { console.error('Fichier introuvable : ' + url); process.exit(1); }
  url = pathToFileURL(path.resolve(url)).href;
}
const sortie = path.resolve(pos[1] || 'controle-page.png');
const hauteur = (l) => (l >= 1600 ? 1000 : l >= 900 ? 800 : 844);

// Posé avant le chargement : suit image par image les éléments animés et les décalages de mise en page.
function sonde() {
  const s = (window.__sonde = { images: 0, longues: 0, pire: 0, traces: new Map(), decalage: 0 });
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) s.decalage += e.value; })
      .observe({ type: 'layout-shift', buffered: true });
  } catch (e) { /* mesure indisponible */ }
  let avant = null;
  const pas = (t) => {
    if (avant !== null) { const d = t - avant; if (d > 50) s.longues++; s.pire = Math.max(s.pire, d); }
    avant = t; s.images++;
    const cibles = new Set(document.getAnimations().map((a) => a.effect && a.effect.target).filter(Boolean));
    for (const el of cibles) if (!s.traces.has(el) && s.traces.size < 150) s.traces.set(el, []);
    for (const [el, tr] of s.traces) {
      if (!el.isConnected || tr.length > 600) continue;
      const r = el.getBoundingClientRect();
      let op = 1; for (let n = el; n; n = n.parentElement) op *= Number(getComputedStyle(n).opacity);
      tr.push([r.x + r.width / 2, r.y + r.height / 2, r.width, op]);
    }
    requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
}

function examen() {
  const L = document.documentElement.clientWidth;
  const nom = (el) => {
    const c = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '';
    const t = (el.innerText || el.textContent || el.alt || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : c) + (t ? ' « ' + t + ' »' : '');
  };
  const visible = (el) => {
    for (let n = el; n; n = n.parentElement) {
      const st = getComputedStyle(n);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.05) return false;
    }
    return true;
  };
  const defauts = [];
  const tous = [...document.body.querySelectorAll('*')].slice(0, 4000);

  const depasse = document.documentElement.scrollWidth - L;
  if (depasse > 1) {
    const coupables = tous.filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.right > L + 1 && visible(el) && !(el.parentElement && el.parentElement.getBoundingClientRect().right > L + 1); });
    defauts.push('défilement horizontal de ' + depasse + ' px : ' + (coupables.slice(0, 3).map(nom).join(' ; ') || 'élément non identifié'));
  }
  for (const el of tous) {
    if (el.tagName === 'IMG' && el.complete && !el.naturalWidth && el.getAttribute('src') && visible(el)) defauts.push('image absente : ' + el.getAttribute('src').slice(0, 60));
    const st = getComputedStyle(el);
    const coupeX = /hidden|clip/.test(st.overflowX) && el.scrollWidth > el.clientWidth + 2 && st.textOverflow !== 'ellipsis';
    const coupeY = /hidden|clip/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 4 && st.webkitLineClamp === 'none';
    if ((coupeX || coupeY) && el.clientWidth > 4 && el.clientHeight > 4 && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && visible(el)) defauts.push('texte peut-être coupé : ' + nom(el));
  }

  // Lignes de texte : sortie d'écran, chevauchements, contraste sur fond uni.
  const lignes = [];
  const marche = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = marche.nextNode()) && lignes.length < 1500) {
    const el = n.parentElement;
    if (!n.textContent.trim() || !el || /SCRIPT|STYLE|NOSCRIPT/.test(el.tagName) || !visible(el)) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (let b of r.getClientRects()) {
      // rogne par les parents qui masquent le débordement (carrousels, bandeaux défilants)
      let g = b.left, d = b.right, h = b.top, bas = b.bottom;
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        const st = getComputedStyle(p);
        if (st.overflowX !== 'visible' || st.overflowY !== 'visible') { const q = p.getBoundingClientRect(); g = Math.max(g, q.left); d = Math.min(d, q.right); h = Math.max(h, q.top); bas = Math.min(bas, q.bottom); }
      }
      if (d - g > 2 && bas - h > 2) lignes.push({ el, g, d, h, bas });
    }
  }
  // Un texte recouvert par un fond opaque (menu fermé, calque) n'est pas un chevauchement visible.
  const devant = (a) => {
    const x = (a.g + a.d) / 2, y = (a.h + a.bas) / 2;
    if (y < 0 || y >= innerHeight || x < 0 || x >= innerWidth) return true;
    for (const e of document.elementsFromPoint(x, y)) {
      if (e === a.el || a.el.contains(e) || e.contains(a.el)) return true;
      const f = getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
      if (f && (f.length < 4 || Number(f[3]) > 0.9)) return false;
    }
    return true;
  };
  const vues = lignes.filter(devant);
  for (const a of vues) if ((a.d > L + 2 || a.g < -2) && a.d > 0 && a.g < L) defauts.push('texte qui sort de l’écran : ' + nom(a.el));
  for (let i = 0; i < vues.length; i++) {
    for (let j = i + 1; j < vues.length; j++) {
      const a = vues[i], b = vues[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.d, b.d) - Math.max(a.g, b.g), h = Math.min(a.bas, b.bas) - Math.max(a.h, b.h);
      // au moins 30 % de la hauteur de ligne : les boîtes de lignes voisines se touchent normalement
      if (w > 3 && h > 0.3 * Math.min(a.bas - a.h, b.bas - b.h)) defauts.push('textes qui se chevauchent : ' + nom(a.el) + ' / ' + nom(b.el));
    }
  }
  const rgb = (c) => { const m = c.match(/^rgba?\(([^)]+)\)/); return m ? m[1].split(/[ ,/]+/).map(Number) : null; };
  const lum = (c) => c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (const a of vues) {
    let fond = null;
    for (let p = a.el; p; p = p.parentElement) {   // abandon dès qu'une image ou un calque rend le fond incertain
      const st = getComputedStyle(p);
      if (st.backgroundImage !== 'none') break;
      const f = rgb(st.backgroundColor);
      if (f && (f.length < 4 || f[3] > 0.9)) { fond = f; break; }
      if ((f && f[3] > 0.05) || st.position === 'absolute' || st.position === 'fixed') break;
    }
    const t = rgb(getComputedStyle(a.el).color);
    if (!fond || !t || (t.length > 3 && t[3] < 0.5)) continue;
    const [x, y] = [lum(t), lum(fond)].sort((m, k) => k - m);
    if ((x + 0.05) / (y + 0.05) < 1.6) defauts.push('texte presque invisible sur son fond : ' + nom(a.el));
  }

  const premiere = document.querySelector('main > section, body > section');
  if (premiere && premiere.nextElementSibling && premiere.getBoundingClientRect().bottom >= innerHeight - 8) defauts.push('la section suivante ne se voit pas à l’arrivée (première section : ' + Math.round(premiere.getBoundingClientRect().height) + ' px)');

  // À-coups : un pas d'une image à l'autre très supérieur au pas habituel du même élément.
  const s = window.__sonde;
  if (s) {
    for (const [el, tr] of s.traces) {
      const d = [];
      for (let i = 1; i < tr.length; i++) {
        if (tr[i][3] < 0.1 || tr[i - 1][3] < 0.1) continue;   // saut invisible (élément transparent)
        const v = Math.hypot(tr[i][0] - tr[i - 1][0], tr[i][1] - tr[i - 1][1]) + Math.abs(tr[i][2] - tr[i - 1][2]) / 2;
        if (v > 0.05) d.push(v);
      }
      if (!d.length) continue;
      const max = Math.max(...d), med = [...d].sort((m, k) => m - k)[Math.floor(d.length / 2)];
      if (max > 40 && (d.length < 4 || max > 4 * med)) defauts.push('animation brusque : ' + nom(el) + ' (saut de ' + Math.round(max) + ' px en une image, pas habituel ' + med.toFixed(1) + ' px)');
    }
    if (s.longues > 3) defauts.push('fluidité : ' + s.longues + ' images de plus de 50 ms (pire ' + Math.round(s.pire) + ' ms, mesure sur le serveur, à confirmer)');
    if (s.decalage > 0.1) defauts.push('la page se décale pendant le chargement (score ' + s.decalage.toFixed(2) + ', seuil 0,1)');
  }
  return [...new Set(defauts)];
}

(async () => {
  const nav = await chromium.launch({ executablePath: require('./chromium.cjs')() });
  try {
    const vues = [];
    for (const l of largeurs) {
      const page = await nav.newPage({ viewport: { width: l, height: hauteur(l) }, isMobile: l < 600, hasTouch: l < 600 });
      await page.addInitScript(sonde);
      const rep = await page.goto(url, { waitUntil: 'load', timeout: 30000 });
      await page.waitForTimeout(attente);
      const image = await page.screenshot();
      const defauts = await page.evaluate(examen);
      if (rep && rep.status() >= 400) defauts.unshift('la page répond ' + rep.status());
      console.log('== ' + l + ' × ' + hauteur(l) + ' : ' + (defauts.length ? defauts.length + ' signal(aux)' : 'aucun signal'));
      for (const d of defauts.slice(0, 12)) console.log('  - ' + d);
      if (defauts.length > 12) console.log('  … et ' + (defauts.length - 12) + ' autres');
      vues.push({ l, h: hauteur(l), data: image.toString('base64') });
      await page.close();
    }
    // Planche : même échelle de hauteur pour toutes les vues, 1600 px de large au plus.
    const somme = vues.reduce((s, v) => s + v.l / v.h, 0);
    const H = Math.min(700, Math.floor((1600 - 12 * (vues.length + 1)) / somme));
    const page = await nav.newPage({ viewport: { width: Math.ceil(somme * H) + 12 * (vues.length + 1), height: H + 40 } });
    await page.setContent('<body style="margin:0;background:#777;display:flex;gap:12px;padding:0 12px;font:13px sans-serif;color:#fff">' +
      vues.map((v) => '<figure style="margin:0"><figcaption style="line-height:26px">' + v.l + ' px, arrivée sans clic</figcaption><img style="display:block;height:' + H + 'px" src="data:image/png;base64,' + v.data + '"></figure>').join('') + '</body>');
    await page.screenshot({ path: sortie });
    console.log('Planche : ' + sortie);
  } finally {
    await nav.close();
  }
})().catch((e) => { console.error('Contrôle raté : ' + e.message); process.exit(1); });
