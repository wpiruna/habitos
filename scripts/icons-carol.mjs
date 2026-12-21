// Genera los iconos PNG de «Hábitos Carol» a partir de carol/public/favicon.svg (uso: node scripts/icons-carol.mjs)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
const dir = new URL('../carol/public/', import.meta.url);
const svg = readFileSync(new URL('favicon.svg', dir), 'utf-8');
const square = svg.replace('rx="112"', 'rx="0"');
// Maskable: fondo a sangre y el dibujo al 80 % en el centro (zona segura)
const maskable = square.replace(/(<rect[^>]*\/>)/, '$1<g transform="translate(51.2 51.2) scale(.8)">').replace('</svg>', '</g></svg>');
const jobs = [
  ['icon-192.png', 192, svg], ['icon-512.png', 512, svg],
  ['icon-maskable-512.png', 512, maskable], ['apple-touch-icon.png', 180, square],
];
const browser = await chromium.launch();
for (const [name, size, src] of jobs) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<html><body style="margin:0;background:#FFF3E6">${src.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: new URL(name, dir).pathname, omitBackground: name.startsWith('icon-') && !name.includes('maskable') });
  await page.close();
}
await browser.close();
console.log('iconos de Carol generados');
