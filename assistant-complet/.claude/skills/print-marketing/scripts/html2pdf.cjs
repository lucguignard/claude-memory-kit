// Usage : node html2pdf.cjs page.html sortie.pdf
// Rend une page HTML en PDF avec Chromium (Playwright) en respectant @page (format, marges, fond perdu).
const { chromium } = require("playwright");
const path = require("path");
const { pathToFileURL } = require("url");
(async () => {
  const [, , src, out] = process.argv;
  if (!src || !out) { console.error("Usage : node html2pdf.cjs page.html sortie.pdf"); process.exit(1); }
  const browser = await chromium.launch({ executablePath: require('../../../../scripts/chromium.cjs')() });
  const page = await browser.newPage();
  await page.goto(pathToFileURL(path.resolve(src)).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: out, printBackground: true, preferCSSPageSize: true });
  await browser.close();
  console.log("PDF écrit :", out);
})();
