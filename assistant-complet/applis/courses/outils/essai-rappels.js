// Essais des rappels : node outils/essai-rappels.js (aucun envoi)
const R = require("../rappels.js"), A = require("assert"); let n = 0;
const t = (nom, a, b) => { n++; try { A.deepStrictEqual(a, b); } catch (e) { console.log("RATÉ", nom, "obtenu", a, "attendu", b); process.exitCode = 1; } };
const d = x => Buffer.from(x, "base64url");
t("exemple RFC 8291", R.chiffrer("When I grow up, I want to be a watermelon", "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", "BTBZMqHH6r4Tts7J_aSIgg", d("DGv6ra1nlYgDCS1FRnbzlw"), d("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw")).toString("base64url"),
  "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
const keys = { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" }, ok = e => !!R.abonnement({ endpoint: e, keys });
t("hôtes", ["https://web.push.apple.com/x", "https://fcm.googleapis.com/fcm/send/x", "https://127.0.0.1/x", "http://web.push.apple.com/x", "https://push.apple.com.mechant.fr/x", "https://a@web.push.apple.com/x", "https://web.push.apple.com:8443/x"].map(ok), [true, true, false, false, false, false, false]);
t("clé fausse", R.abonnement({ endpoint: "https://web.push.apple.com/x", keys: { ...keys, p256dh: "AAAA" } }), null);
const sport = { debut: "2027-01-04", jours: [1, 4], heure: "18:30", rappels: true, seances: [] };
const q = (date, x = {}, env = {}) => R.aEnvoyer({ sport: { ...sport, ...x }, envoyes: env }, new Date(date)).map(y => y.cle).join();
t("avant l'heure", q("2027-01-04T18:29"), ""); t("à l'heure", q("2027-01-04T18:30"), "seance"); t("trop tard", q("2027-01-04T20:30"), "");
t("déjà envoyé", q("2027-01-04T18:31", {}, { seance: "2027-01-04" }), ""); t("avant le début", q("2026-12-31T18:30"), "");
t("déjà bougé", q("2027-01-04T18:30", { seances: [{ d: "2027-01-04", f: 1, o: 2, p: 1, m: 5 }] }), "");
t("lendemain raté", q("2027-01-05T18:30"), "relance"); t("lendemain fait", q("2027-01-05T18:30", { seances: [{ d: "2027-01-04", f: 1, o: 2, m: 5 }] }), "");
t("surlendemain", q("2027-01-06T18:30"), ""); t("pas de harcèlement", q("2027-01-26T18:30"), ""); t("coupé", q("2027-01-04T18:30", { rappels: false }), "");
t("objectif atteint", q("2027-01-07T18:30", { seances: ["2027-01-05", "2027-01-06"].map(d => ({ d, f: 1, o: 2, m: 5 })) }), "");
const menu = { v: 2, id: "m1", cree: "2027-01-07T01:05:00Z", plats: [{ court: "A" }, { court: "B" }] }, mm = (date, x = {}) => R.aEnvoyer({ menu, envoyes: {}, ...x }, new Date(date)).map(y => y.cle).join();
t("plats la nuit", mm("2027-01-07T02:10"), ""); t("plats le matin", mm("2027-01-07T09:00"), "menu"); t("plats déjà choisis", mm("2027-01-07T09:00", { semaine: { menu: "m1" } }), "");
t("plats annoncés", mm("2027-01-07T09:00", { envoyes: { menu: "m1" } }), ""); t("vieux plats", mm("2027-01-13T09:00"), ""); t("plats coupés", mm("2027-01-07T09:00", { sport: { menus: false } }), "");
console.log(R.texteSeance(1), "|", R.texteSeance(8)); console.log(n + " essais");
