#!/usr/bin/env node
// Capture d'écran unique : trouve seul le Playwright du dépôt (pas de NODE_PATH, navigateur de la bonne version).
// Usage : node scripts/capture.cjs <url|fichier.html> [sortie.png] [--largeur 800] [--hauteur 900] [--page-entiere] [--attente ms]
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { chromium } = require(path.join(__dirname, '..', '.claude/skills/print-marketing/node_modules/playwright'));

const usage = 'Usage : node scripts/capture.cjs <url|fichier.html> [sortie.png] [--largeur 800] [--hauteur 900] [--page-entiere] [--attente ms]';
const o = { largeur: 800, hauteur: 900, attente: 500, entiere: false };
const pos = [];
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--page-entiere') o.entiere = true;
  else if (['--largeur', '--hauteur', '--attente'].includes(a)) {
    const n = Number(args[++i]);
    if (!Number.isInteger(n) || n < 0) { console.error(usage); process.exit(1); }
    o[a.slice(2)] = n;
  } else if (a.startsWith('--')) { console.error(usage); process.exit(1); }
  else pos.push(a);
}
if (!pos[0]) { console.error(usage); process.exit(1); }
let url = pos[0];
if (!/^(https?|file|data):/i.test(url)) {
  if (!fs.existsSync(url)) { console.error('Fichier introuvable : ' + url); process.exit(1); }
  url = pathToFileURL(path.resolve(url)).href;
}
const sortie = path.resolve(pos[1] || 'capture.png');

(async () => {
  const nav = await chromium.launch({ executablePath: require('./chromium.cjs')() });
  try {
    const page = await nav.newPage({ viewport: { width: o.largeur, height: o.hauteur } });
    const rep = await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(o.attente);
    await page.screenshot({ path: sortie, fullPage: o.entiere });
    if (rep && rep.status() >= 400) { console.error('ATTENTION : la page répond ' + rep.status()); process.exitCode = 2; }
    console.log(sortie);
  } finally {
    await nav.close();
  }
})().catch((e) => { console.error('Capture ratée : ' + e.message); process.exit(1); });
