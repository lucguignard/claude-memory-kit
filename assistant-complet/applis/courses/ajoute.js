// Ajoute une personne et affiche son lien personnel.
// node ajoute.js <id>   (id : minuscules, chiffres, tirets ; ex. camille)
// node ajoute.js <id> --retire   : supprime son code (ses données restent dans data/users/<id>/)
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const C = require("./commun");
const ADRESSE = C.CONF.adresse || "http://127.0.0.1:8790/";
const F = path.join(C.DIR, ".codes.json");

const [id, opt] = process.argv.slice(2);
if (!id || !C.idOk(id)) { console.error("Usage : node ajoute.js <id> [--retire]  (minuscules, chiffres, tirets)"); process.exit(2); }
const codes = C.lire(F) || {};
for (const [k, v] of Object.entries(codes)) if (v === id) delete codes[k];
if (opt === "--retire") {
  C.ecrire(F, codes); fs.chmodSync(F, 0o600);
  console.log(id + " n'a plus accès.");
  process.exit(0);
}
const code = crypto.randomBytes(12).toString("base64url");
codes[code] = id;
C.ecrire(F, codes); fs.chmodSync(F, 0o600);
fs.mkdirSync(path.join(C.DATA, "users", id), { recursive: true });
console.log("Lien de " + id + " (à envoyer en privé ; un nouveau lien annule l'ancien) :\n" + ADRESSE + "#c=" + code);
