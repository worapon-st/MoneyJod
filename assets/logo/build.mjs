// Writes the MoneyJod logo SVGs (one geometry for every icon size). Run: node assets/logo/build.mjs
// Mark: a lime note card with a folded top-right corner (จด = jot down) carrying an ink ฿, centred.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = dirname(fileURLToPath(import.meta.url));
const INK = '#201F1F';
const LIME = '#CEF62E';
const FOLD = '#A3C61C';

// Card in a 1024 box: 212..812, corner radius 150, fold 176.
const x0 = 212, y0 = 212, x1 = 812, y1 = 812, r = 150, f = 176;
export const CARD = `M${x0 + r} ${y0}H${x1 - f}L${x1} ${y0 + f}V${y1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}H${x0 + r}A${r} ${r} 0 0 1 ${x0} ${y1 - r}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`;
export const FLAP = `M${x1 - f} ${y0}V${y0 + f - 48}A48 48 0 0 0 ${x1 - f + 48} ${y0 + f}H${x1}Z`;
// ฿ with its ink bounding box centred on 512,512 (stroke 64).
export const BAHT = ['M450 300V724', 'M450 380H540a66 66 0 0 1 0 132H450', 'M450 512H556a76 76 0 0 1 0 152H450'];
const GLYPH_DX = -28; // shifts the glyph bbox (418..664) to centre on 512 (bowls are optically heavier, so a hair right)

const mark = (scale, glyph = INK, card = LIME, flap = FOLD) => `
  <g transform="translate(512 512) scale(${scale}) translate(-512 -512)">
    <path d="${CARD}" fill="${card}"/>
    <path d="${FLAP}" fill="${flap}"/>
    <g transform="translate(${GLYPH_DX} 0)" fill="none" stroke="${glyph}" stroke-width="64" stroke-linecap="round" stroke-linejoin="round">${BAHT.map(d => `<path d="${d}"/>`).join('')}</g>
  </g>`;
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${body}</svg>\n`;

const files = {
  'icon.svg': svg(`<rect width="1024" height="1024" fill="${INK}"/>${mark(1.02)}`),
  'foreground.svg': svg(mark(0.86)), // inside Android's adaptive-icon safe zone
  'background.svg': svg(`<rect width="1024" height="1024" fill="${INK}"/>`),
  'monochrome.svg': svg(`<defs><mask id="m"><rect width="1024" height="1024" fill="#fff"/>${mark(0.86, '#000', '#fff', '#000')}</mask></defs><path d="${CARD}" transform="translate(512 512) scale(0.86) translate(-512 -512)" fill="#fff" mask="url(#m)"/>`),
  'splash.svg': svg(mark(1.6)),
  'favicon.svg': svg(`<rect width="1024" height="1024" rx="230" fill="${INK}"/>${mark(1.3)}`),
};
for (const [name, s] of Object.entries(files)) writeFileSync(join(out, name), s);
console.log('wrote', Object.keys(files).join(', '));
