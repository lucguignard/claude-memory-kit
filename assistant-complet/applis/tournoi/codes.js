// Crée .codes.json : un code pour l'arbitre et un par joueur de public/logic.js. À lancer une fois : node codes.js
// Refuse d'écraser des codes déjà distribués ; « node codes.js --refaire » pour en tirer de nouveaux.
const fs = require("fs"), path = require("path"), { randomInt } = require("crypto");
const { PLAYERS } = require("./public/logic.js");
const F = path.join(__dirname, ".codes.json"), LETTRES = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sans I, O, 0, 1 : confondus à la lecture
if (fs.existsSync(F) && !process.argv.includes("--refaire")) { console.error(".codes.json existe déjà : rien changé."); process.exit(1); }
const pris = new Set();
const code = n => { let c; do c = Array.from({ length: n }, () => LETTRES[randomInt(LETTRES.length)]).join(""); while (pris.has(c)); pris.add(c); return c; };
const C = { arb: code(6), players: Object.fromEntries(PLAYERS.map(p => [p, code(5)])) };
fs.writeFileSync(F, JSON.stringify(C, null, 2) + "\n", { mode: 0o600 });
fs.chmodSync(F, 0o600);
console.log("Arbitre : " + C.arb); for (const [p, c] of Object.entries(C.players)) console.log(p + " : " + c);
