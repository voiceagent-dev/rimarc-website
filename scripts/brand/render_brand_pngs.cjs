// Renders the brand SVGs (from make_brand_svgs.py) to PNG, plus the website icons and link-preview image.
// Usage: node scripts/brand/render_brand_pngs.cjs <svg folder> <brand kit out folder> <website public folder>
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const [svgDir, kitDir, publicDir] = process.argv.slice(2).map((p) => path.resolve(p));
fs.mkdirSync(kitDir, { recursive: true });

async function renderSvg(page, svgFile, outFile, width, height = width) {
  const html = `<html><body style="margin:0;background:transparent"><img src="file://${path.join(svgDir, svgFile)}" style="display:block;width:${width}px;height:${height}px"></body></html>`;
  const tmp = path.join(svgDir, "_render.html");
  fs.writeFileSync(tmp, html);
  await page.setViewportSize({ width, height });
  await page.goto("file://" + tmp);
  await page.waitForTimeout(150);
  await page.screenshot({ path: outFile, omitBackground: true, clip: { x: 0, y: 0, width, height } });
  fs.unlinkSync(tmp);
}

const svgSize = (file) => {
  const m = fs.readFileSync(path.join(svgDir, file), "utf8").match(/width="(\d+)" height="(\d+)"/);
  return [+m[1], +m[2]];
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  // Brand kit: SVG copies plus large PNGs (logos 2000px wide, icons 1024px).
  for (const f of fs.readdirSync(svgDir).filter((f) => f.endsWith(".svg"))) {
    fs.copyFileSync(path.join(svgDir, f), path.join(kitDir, f));
    const [w, h] = svgSize(f);
    const outW = f.includes("logo") ? 2000 : 1024;
    await renderSvg(page, f, path.join(kitDir, f.replace(".svg", ".png")), outW, Math.round((outW * h) / w));
  }

  // Website icons.
  await renderSvg(page, "rimarc-ai-icon-square.svg", path.join(publicDir, "apple-touch-icon.png"), 180);
  await renderSvg(page, "rimarc-ai-icon-square.svg", path.join(publicDir, "icon-192.png"), 192);
  await renderSvg(page, "rimarc-ai-icon-square.svg", path.join(publicDir, "icon-512.png"), 512);
  await renderSvg(page, "rimarc-ai-icon-maskable.svg", path.join(publicDir, "icon-maskable-512.png"), 512);
  for (const s of [16, 32, 48]) await renderSvg(page, "rimarc-ai-icon.svg", path.join(svgDir, `_fav${s}.png`), s);
  fs.copyFileSync(path.join(svgDir, "rimarc-ai-icon.svg"), path.join(publicDir, "favicon.svg"));

  // Link-preview image (WhatsApp, LinkedIn, X): 1200 x 630, solid background, large logo.
  const og = `<html><head><style>
    body{margin:0;width:1200px;height:630px;background:#FDFCFC;font-family:"Inter",sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;overflow:hidden}
    .glow{position:absolute;inset:0;background:radial-gradient(600px 300px at 15% 0%,rgba(255,122,26,.10),transparent 70%),radial-gradient(600px 320px at 90% 100%,rgba(139,92,246,.12),transparent 70%)}
    img{position:relative;width:700px}
    h1{position:relative;margin:28px 0 0;font-size:42px;font-weight:600;letter-spacing:-0.02em;color:#0B0B0F}
    p{position:relative;margin:14px 0 0;font-size:24px;font-weight:500;color:#6E6862}
  </style></head><body><div class="glow"></div>
    <img src="file://${path.join(svgDir, "rimarc-ai-logo.svg")}">
    <h1>AI Voice Agents &amp; Workflow Automation</h1>
    <p>www.rimarcai.com</p></body></html>`;
  const tmp = path.join(svgDir, "_og.html");
  fs.writeFileSync(tmp, og);
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto("file://" + tmp);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(publicDir, "og-image.png"), clip: { x: 0, y: 0, width: 1200, height: 630 } });
  fs.copyFileSync(path.join(publicDir, "og-image.png"), path.join(kitDir, "rimarc-ai-social-preview.png"));
  fs.unlinkSync(tmp);

  await browser.close();
  console.log("PNGs written");
})();
