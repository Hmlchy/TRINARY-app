// Renders the PWA icons and iOS splash screens from SVG using Playwright's Chromium.
// Usage: npm run assets
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Playwright may be installed globally (NODE_PATH) rather than in this project.
const { chromium } = await import('playwright').catch(() => createRequire(import.meta.url)('playwright'));

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

const mark = (size, pad = 0.18) => {
  const s = size * (1 - pad * 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2EE06F"/><stop offset="1" stop-color="#9B5CFF"/></linearGradient></defs><g fill="none" stroke="url(#g)" stroke-width="6.5" stroke-linecap="round"><path d="M32 34V10"/><path d="M32 34 11 46"/><path d="M32 34l21 12"/></g><circle cx="32" cy="34" r="5.5" fill="#fff"/></svg>`;
};

const iconHtml = (size, pad) => `<html><body style="margin:0;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 30% 25%,#1B1446,#0B0B0F 70%)">${mark(size, pad)}</body></html>`;

const splashHtml = (w, h) => `<html><body style="margin:0;width:${w}px;height:${h}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${h * 0.02}px;background:#000;font-family:-apple-system,'Segoe UI',Roboto,sans-serif">${mark(w * 0.36, 0)}<div style="color:#fff;font-weight:800;letter-spacing:.3em;font-size:${w * 0.055}px">TRINARY</div><div style="color:#2EE06F;font-size:${w * 0.03}px">hot · cold · pord</div></body></html>`;

const icons = [
  ['icons/icon-192.png', 192, 0.18],
  ['icons/icon-512.png', 512, 0.18],
  ['icons/icon-maskable-512.png', 512, 0.28],
  ['icons/apple-touch-icon-180.png', 180, 0.16],
  ['icons/apple-touch-icon-167.png', 167, 0.16],
  ['icons/apple-touch-icon-152.png', 152, 0.16],
];
const splashes = [[440, 956, 3], [430, 932, 3], [428, 926, 3], [414, 896, 3], [414, 896, 2], [402, 874, 3], [393, 852, 3], [390, 844, 3], [375, 812, 3], [375, 667, 2]];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, size, pad] of icons) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(iconHtml(size, pad));
  mkdirSync(dirname(join(root, file)), { recursive: true });
  await page.screenshot({ path: join(root, file) });
}
for (const [w, h, r] of splashes) {
  await page.setViewportSize({ width: w * r, height: h * r });
  await page.setContent(splashHtml(w * r, h * r));
  await page.screenshot({ path: join(root, `splash/splash-${w * r}x${h * r}.png`) });
}
await browser.close();
console.log(`Generated ${icons.length} icons and ${splashes.length} splash screens.`);
