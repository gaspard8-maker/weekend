// Fabrique la carte (recto + verso, format A6) avec le QR code vers le site.
// Usage :
//   node fabriquer-carte.js --url https://ton-site.netlify.app --prenom Léa
// Résultat : carte.pdf (à imprimer), recto.png et verso.png (aperçus)

const QRCode = require("qrcode");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > -1 ? process.argv[i + 1] : d; };
const URL_SITE = arg("url", "https://exemple.com");
const PRENOM   = arg("prenom", "toi");
const INITIALE = arg("initiale", PRENOM.trim()[0].toUpperCase());
if (URL_SITE === "https://exemple.com") console.warn("⚠  Pas d'URL donnée : le QR pointe vers exemple.com. Relance avec --url <ton lien>.");

// ---------- QR code en SVG (correction d'erreur H : 30 % peut être masqué) ----------
function qrSvg(text) {
  const qr = QRCode.create(text, { errorCorrectionLevel: "H" });
  const n = qr.modules.size, m = qr.modules.data, q = 2; // marge de 2 modules
  const size = n + q * 2, c = size / 2, sealR = n * 0.13; // cachet ≈ 26 % de la largeur
  const inFinder = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  let rects = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!m[y * n + x] || inFinder(x, y)) continue;
    const cx = x + q + .5, cy = y + q + .5;
    if (Math.hypot(cx - c, cy - c) < sealR + 1.1) continue; // place libre pour le cachet
    rects += `<rect x="${x + q}" y="${y + q}" width="1.02" height="1.02"/>`;
  }
  // repères d'angle (dessinés proprement)
  const finder = (x, y) => `<rect x="${x + q + .5}" y="${y + q + .5}" width="6" height="6" fill="none" stroke="#141210" stroke-width="1"/><rect x="${x + q + 2}" y="${y + q + 2}" width="3" height="3"/>`;
  return `<svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
    <g fill="#141210">${rects}${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</g>
    <g shape-rendering="geometricPrecision">
      <circle cx="${c}" cy="${c}" r="${sealR}" fill="#8e1b1b"/>
      <circle cx="${c}" cy="${c}" r="${sealR * .78}" fill="none" stroke="#6d1212" stroke-width=".35"/>
      <text x="${c}" y="${c}" text-anchor="middle" dominant-baseline="central" font-family="Bodoni Moda" font-style="italic" font-size="${sealR * 1.05}" fill="#ecd3c2">${INITIALE}</text>
    </g></svg>`;
}

const esc = s => s.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400&display=swap" rel="stylesheet">
<style>
@page{size:105mm 148mm;margin:0}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#141210}
.face{width:105mm;height:148mm;background:#f2ede4;padding:8mm 8mm 7mm;display:flex;flex-direction:column;page-break-after:always;position:relative;overflow:hidden}
.label{font-size:5.6pt;letter-spacing:.22em;text-transform:uppercase}
.row{display:flex;justify-content:space-between;align-items:center}
.rule{height:.25mm;background:#141210}
.serif{font-family:'Bodoni Moda',Didot,serif}
.mast{font-family:'Bodoni Moda',serif;font-weight:500;font-size:55pt;line-height:.86;letter-spacing:-.04em;text-align:center;margin:2.2mm 0 1.4mm}
.for{font-family:'Bodoni Moda',serif;font-style:italic;font-size:13pt;margin:4.5mm 0 0}
.qrwrap{margin:4mm auto 0;width:58mm;height:58mm;position:relative}
.qrwrap svg{width:100%;height:100%;display:block}
.corner{position:absolute;width:4mm;height:4mm;border:0 solid #141210}
.tl{top:-2.5mm;left:-2.5mm;border-top-width:.25mm;border-left-width:.25mm}
.tr{top:-2.5mm;right:-2.5mm;border-top-width:.25mm;border-right-width:.25mm}
.bl{bottom:-2.5mm;left:-2.5mm;border-bottom-width:.25mm;border-left-width:.25mm}
.br{bottom:-2.5mm;right:-2.5mm;border-bottom-width:.25mm;border-right-width:.25mm}
.scan{font-family:'Bodoni Moda',serif;font-style:italic;font-size:20pt;text-align:center;margin-top:5mm;line-height:1}
.small{font-size:6.6pt;text-align:center;color:#5d5751;margin-top:1.6mm;line-height:1.5}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end}
.barcode{width:17mm;text-align:center;font-size:4.5pt;letter-spacing:.1em}
.barcode div{height:7mm;margin-bottom:.6mm;background:repeating-linear-gradient(90deg,#141210 0 .25mm,transparent .25mm .7mm,#141210 .7mm 1.1mm,transparent 1.1mm 1.35mm,#141210 1.35mm 1.55mm,transparent 1.55mm 2.2mm)}
.grain{position:absolute;inset:0;pointer-events:none;opacity:.5;mix-blend-mode:multiply;
 background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .45 0 0 0 0 .4 0 0 0 .12 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
/* verso */
.lines{margin-top:7mm;flex:1;background:repeating-linear-gradient(transparent 0 8.7mm,rgba(20,18,16,.28) 8.7mm 8.95mm)}
.v-title{font-family:'Bodoni Moda',serif;font-size:21pt;line-height:1;margin-top:6mm}
.v-title i{font-style:italic}
</style></head><body>

<section class="face">
  <div class="row label"><span>N°01</span><span>Hiver 2027</span></div>
  <div class="rule" style="margin-top:2mm"></div>
  <div class="mast">WEEKEND</div>
  <div class="rule"></div>
  <p class="for">Pour ${esc(PRENOM)},</p>
  <div class="qrwrap">${qrSvg(URL_SITE)}<i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i></div>
  <p class="scan">Scanne-moi.</p>
  <p class="small">Le prochain weekend, c'est toi qui le choisis.</p>
  <div class="foot">
    <p class="label" style="line-height:1.7">Édition limitée<br><span style="color:#77706a">1 exemplaire</span></p>
    <div class="barcode"><div></div>0 01 2027</div>
  </div>
  <div class="grain"></div>
</section>

<section class="face">
  <div class="row label"><span>Weekend — N°01</span><span>p. 00</span></div>
  <div class="rule" style="margin-top:2mm"></div>
  <p class="v-title">Un mot <i>avant.</i></p>
  <div class="lines"></div>
  <div class="foot" style="margin-top:4mm">
    <p class="label" style="color:#77706a;line-height:1.7">Imprimé à Manneville-la-Pipard<br>Lu à Paris</p>
    <p class="serif" style="font-style:italic;font-size:10pt">Hiver 2027</p>
  </div>
  <div class="grain"></div>
</section>
</body></html>`;

(async () => {
  const out = __dirname;
  fs.writeFileSync(path.join(out, "carte.html"), html);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 397, height: 560 }, deviceScaleFactor: 4 });
  await p.goto("file://" + path.join(out, "carte.html"), { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: path.join(out, "carte.pdf"), width: "105mm", height: "148mm", printBackground: true });
  const faces = await p.$$(".face");
  await faces[0].screenshot({ path: path.join(out, "recto.png") });
  await faces[1].screenshot({ path: path.join(out, "verso.png") });
  await b.close();
  console.log("OK → carte.pdf, recto.png, verso.png  (QR : " + URL_SITE + ")");
})();
