// Trouve le Chromium réellement présent sur le serveur, quelle que soit la version attendue par Playwright.
// Pourquoi : « Executable doesn't exist … 1248 » à chaque mise à jour ; html2pdf.cjs, capture.cjs et controle-page.cjs plantaient.
// Usage : const nav = await chromium.launch({ executablePath: require('<chemin>/scripts/chromium.cjs')() });
const fs = require('fs');
const os = require('os');
const path = require('path');
module.exports = function trouveChromium() {
  const base = path.join(os.homedir(), '.cache/ms-playwright');
  const suites = [['chromium_headless_shell-', 'chrome-headless-shell-linux64/chrome-headless-shell'], ['chromium-', 'chrome-linux64/chrome'], ['chromium-', 'chrome-linux/chrome']];
  const dossiers = fs.existsSync(base) ? fs.readdirSync(base) : [];
  for (const [prefixe, fin] of suites) {
    const presents = dossiers.filter((d) => d.startsWith(prefixe) && fs.existsSync(path.join(base, d, fin)))
      .sort((a, b) => Number(b.slice(prefixe.length)) - Number(a.slice(prefixe.length)));
    if (presents.length) return path.join(base, presents[0], fin);
  }
  return undefined; // Playwright donnera alors son propre message d'erreur
};
