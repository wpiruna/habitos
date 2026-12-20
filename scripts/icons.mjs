// Genera los iconos PNG a partir de public/favicon.svg (uso: node scripts/icons.mjs)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf-8');
const square = svg.replace('rx="112"', 'rx="0"');
const maskable = square.replace('<circle cx="256"', '<g transform="translate(51.2 51.2) scale(.8)"><circle cx="256"').replace('</svg>', '</g></svg>').replace('<g transform="translate(51.2 51.2) scale(.8)"><circle cx="256" cy="256" r="230"', '<circle cx="256" cy="256" r="230"');
const jobs = [
  ['icon-192.png', 192, svg], ['icon-512.png', 512, svg],
  ['icon-maskable-512.png', 512, maskable], ['apple-touch-icon.png', 180, square],
];
const browser = await chromium.launch();
for (const [name, size, src] of jobs) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<html><body style="margin:0;background:#0A0E1F">${src.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: new URL(`../public/${name}`, import.meta.url).pathname, omitBackground: name.startsWith('icon-') && !name.includes('maskable') });
  await page.close();
}
await browser.close();
console.log('iconos generados');
