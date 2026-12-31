// Cartes d'accès à envoyer en message privé : un PNG par joueur, avec son code perso (hors dépôt, jamais servi par l'appli).
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright-core');
const C = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.codes.json')));
const L = require('../public/logic.js');
const NO = { 'Andréa': 'Andrea' };
const HEX = { Alix: '#D91A1A', Camille: '#1A59D9', Sacha: '#1A9933', 'Noa': '#F28000', Charlie: '#8C33BF', Eden: '#0099A6', Lou: '#E6339A', Robin: '#995A1A', Maxime: '#739900', 'Andréa': '#4A5BC4' };
const hex = p => HEX[p];
const page = (p, i) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Barlow+Condensed:ital,wght@0,700;0,800;1,800&display=swap" rel="stylesheet"><style>
*{box-sizing:border-box;margin:0}html,body{width:1080px;height:1350px}
body{--c:${hex(p)};position:relative;overflow:hidden;color:#F3EEE2;font-family:'Barlow Condensed',sans-serif;background:radial-gradient(900px 700px at 85% 0%,color-mix(in srgb,var(--c) 42%,transparent),transparent 70%),radial-gradient(900px 700px at 0% 100%,rgba(46,98,72,.6),transparent 65%),linear-gradient(160deg,#16301F,#0A1710 55%,#050B08)}
body::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.025) 0 3px,transparent 3px 32px)}
.card{position:absolute;inset:44px;border-radius:28px;box-shadow:inset 0 0 0 3px rgba(217,184,119,.75);padding:64px 60px;display:flex;flex-direction:column;align-items:center;text-align:center}
.gold{background:linear-gradient(180deg,#FBEAB8 0%,#D9B877 38%,#B8975A 60%,#7E6232 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.logo{font:400 118px/1.15 Anton,sans-serif;text-transform:uppercase;letter-spacing:2px}
.k{margin-top:14px;font-weight:700;font-size:30px;letter-spacing:9px;text-transform:uppercase;color:#D9B877}
.who{margin-top:64px;font-weight:700;font-size:30px;letter-spacing:7px;text-transform:uppercase;color:#CFC6B0}
.n{margin-top:22px;font:400 112px/1.15 Anton,sans-serif;text-transform:uppercase;border-bottom:10px solid var(--c);padding-bottom:12px}
.lab{margin-top:62px;font-weight:700;font-size:30px;letter-spacing:7px;text-transform:uppercase;color:#D9B877}
.code{margin-top:16px;width:100%;padding:28px 0 34px;border-radius:18px;background:rgba(5,11,8,.82);box-shadow:inset 0 0 0 3px var(--c),0 0 70px -14px var(--c);font:400 150px/1.1 Anton,sans-serif;letter-spacing:22px;text-indent:22px;color:#FBEAB8;text-transform:uppercase}
.txt{margin-top:60px;font-style:italic;font-weight:800;font-size:50px;line-height:1.16}
.txt span{display:block;margin-top:10px;color:#E8C98A}
.bas{margin-top:auto;font-weight:700;font-size:26px;letter-spacing:5px;text-transform:uppercase;color:#8C9C93}
</style></head><body><div class="card"><div class="logo gold">Tournoi</div><div class="k">Accès personnel · N° ${String(i + 1).padStart(2, '0')}</div>
<div class="who">Ce code appartient à</div><div class="n">${p}</div><div class="lab">Ton code secret</div><div class="code">${C.players[p]}</div>
<div class="txt">Garde-le secret. Garde-le avec toi.<span>Il te sera utile.</span></div><div class="bas">Ne le donne à personne</div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const [i, p] of L.PLAYERS.entries()) { await pg.setContent(page(p, i), { waitUntil: 'networkidle' }); await pg.evaluate(() => document.fonts.ready); const o = await pg.evaluate(() => [...document.querySelectorAll('.code,.n,.logo')].some(e => e.scrollWidth > e.clientWidth + 1) || document.querySelector('.bas').getBoundingClientRect().bottom > 1270); if (o) console.log('DÉBORDE', p); await pg.screenshot({ path: path.join(__dirname, `carte-${NO[p] || p}.png`) }); }
  await b.close(); console.log('ok');
})();
