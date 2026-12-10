/**
 * Procedural art. Every image in TRINARY is generated here from a seed: no stock photos,
 * no scraped images, no real people. Output is an SVG data URI, memoised per seed.
 */
import { makeRng, type Rng } from './rng';

const cache = new Map<string, string>();

const toUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const PALETTES: string[][] = [
  ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF'],
  ['#2EE06F', '#0B3D2E', '#B8F5CB', '#F7F7F2'],
  ['#9B5CFF', '#2EE06F', '#14121F', '#F5F0FF'],
  ['#F72585', '#7209B7', '#3A0CA3', '#4CC9F0'],
  ['#264653', '#2A9D8F', '#E9C46A', '#F4A261', '#E76F51'],
  ['#FFADAD', '#FFD6A5', '#FDFFB6', '#CAFFBF', '#9BF6FF', '#A0C4FF', '#BDB2FF'],
  ['#0D1B2A', '#1B263B', '#415A77', '#778DA9', '#E0E1DD'],
  ['#FFBE0B', '#FB5607', '#FF006E', '#8338EC', '#3A86FF'],
  ['#003049', '#D62828', '#F77F00', '#FCBF49', '#EAE2B7'],
  ['#10451D', '#155D27', '#1A7431', '#25A244', '#6EDE8A', '#B7EFC5'],
];

const MEME_TOP = [
  'WHEN IT HITS 9 PORDS', 'NOBODY:', 'ME AT TRIAN', 'POV: YOU PRESSED SICNORP', 'MY THIDROOM AFTER',
  'WHEN THE BONK RISES', 'IT IS PORD OUT', 'ONE DOES NOT SIMPLY', 'TELL ME IT IS PORD', 'MY PORTFOLIO',
];
const MEME_BOTTOM = [
  'WITHOUT TELLING ME IT IS PORD', 'AND IT WAS |42', 'HOT? COLD? NO.', 'NOT LUKEWARM. PORD.', 'ENTER THE THIDROOM',
  'STILL WAITING FOR TRIAN', 'SROG IS NOT REAL', 'WENT PLECCATIVE', '36 HOURS LATER', 'THE THIRD OPTION',
];
const DOODLE_TEXT = ['pord day!!', 'me n the bonk', 'my thidroom', 'trian vibes', 'its |3 outside', 'sicnorp?', 'pord picnic', 'go green'];

function bonk(cx: number, cy: number, r: number, fill: string, rot = -25) {
  // The Bonk: a peanut-shaped moon.
  return `<g transform="rotate(${rot} ${cx} ${cy})"><circle cx="${cx - r * 0.55}" cy="${cy}" r="${r}" fill="${fill}"/><circle cx="${cx + r * 0.55}" cy="${cy}" r="${r * 0.92}" fill="${fill}"/><rect x="${cx - r * 0.55}" y="${cy - r * 0.72}" width="${r * 1.1}" height="${r * 1.44}" fill="${fill}"/><circle cx="${cx - r * 0.7}" cy="${cy - r * 0.2}" r="${r * 0.16}" fill="#000" opacity=".08"/><circle cx="${cx + r * 0.6}" cy="${cy + r * 0.3}" r="${r * 0.22}" fill="#000" opacity=".07"/></g>`;
}

function trianStar(cx: number, cy: number, r: number) {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const l = i % 2 ? r * 1.6 : r * 2.4;
    return `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * l}" y2="${cy + Math.sin(a) * l}" stroke="#F4FFE0" stroke-width="${i % 2 ? 2 : 3}" opacity=".5"/>`;
  }).join('');
  return `${rays}<circle cx="${cx}" cy="${cy}" r="${r * 1.5}" fill="#EFFFD0" opacity=".25"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#FBFFE8"/>`;
}

type Style = (r: Rng, w: number, h: number, p: string[]) => string;

const blobs: Style = (r, w, h, p) => {
  const [a, b] = r.shuffle(p);
  let s = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const n = r.int(4, 7);
  for (let i = 0; i < n; i++) s += `<radialGradient id="b${i}"><stop offset="0" stop-color="${r.pick(p)}" stop-opacity=".95"/><stop offset="1" stop-color="${r.pick(p)}" stop-opacity="0"/></radialGradient>`;
  s += `</defs><rect width="${w}" height="${h}" fill="url(#g)"/>`;
  for (let i = 0; i < n; i++) s += `<circle cx="${r.int(0, w)}" cy="${r.int(0, h)}" r="${r.int(w * 0.2, w * 0.6)}" fill="url(#b${i})"/>`;
  if (r.chance(0.5)) s += bonk(r.int(w * 0.2, w * 0.8), r.int(h * 0.15, h * 0.4), r.int(18, 34), '#FFFDF0');
  return s;
};

const doodle: Style = (r, w, h) => {
  const bg = r.pick(['#FFFFFF', '#FFF8DC', '#E8F7FF', '#F0FFF0']);
  const ground = r.pick(['#22B14C', '#2EE06F', '#B97A57']);
  const gy = h * r.float(0.62, 0.72);
  let s = `<rect width="${w}" height="${h}" fill="${bg}"/>`;
  s += `<path d="M0 ${gy} Q ${w * 0.3} ${gy - 18} ${w * 0.55} ${gy + 6} T ${w} ${gy - 8} V ${h} H 0 Z" fill="${ground}" stroke="#000" stroke-width="4"/>`;
  const sx = r.int(60, w - 60);
  if (r.chance(0.5)) {
    s += `<circle cx="${sx}" cy="80" r="36" fill="#FFF200" stroke="#000" stroke-width="4"/>`;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      s += `<line x1="${sx + Math.cos(a) * 46}" y1="${80 + Math.sin(a) * 46}" x2="${sx + Math.cos(a) * 66}" y2="${80 + Math.sin(a) * 66}" stroke="#000" stroke-width="4" stroke-linecap="round"/>`;
    }
  } else s += bonk(sx, 84, 30, '#FFF6B0', -15).replace(/<rect/, '<rect stroke="none"');
  // house
  const hx = r.int(40, w * 0.45);
  const hw = r.int(110, 150);
  s += `<rect x="${hx}" y="${gy - 110}" width="${hw}" height="110" fill="${r.pick(['#ED1C24', '#3F48CC', '#FF7F27', '#A349A4'])}" stroke="#000" stroke-width="4"/>`;
  s += `<path d="M${hx - 14} ${gy - 108} L${hx + hw / 2} ${gy - 176} L${hx + hw + 14} ${gy - 108} Z" fill="#7F7F7F" stroke="#000" stroke-width="4" stroke-linejoin="round"/>`;
  s += `<rect x="${hx + hw * 0.38}" y="${gy - 58}" width="${hw * 0.24}" height="58" fill="#FFF" stroke="#000" stroke-width="4"/>`;
  // stick figure
  const fx = r.int(w * 0.62, w - 50);
  const fy = gy - 10;
  s += `<g stroke="#000" stroke-width="5" stroke-linecap="round" fill="none"><circle cx="${fx}" cy="${fy - 110}" r="22" fill="#FFF"/><line x1="${fx}" y1="${fy - 88}" x2="${fx}" y2="${fy - 40}"/><line x1="${fx}" y1="${fy - 40}" x2="${fx - 20}" y2="${fy}"/><line x1="${fx}" y1="${fy - 40}" x2="${fx + 20}" y2="${fy}"/><line x1="${fx}" y1="${fy - 75}" x2="${fx - 28}" y2="${fy - 95}"/><line x1="${fx}" y1="${fy - 75}" x2="${fx + 30}" y2="${fy - 60}"/></g>`;
  s += `<circle cx="${fx - 7}" cy="${fy - 114}" r="3" fill="#000"/><circle cx="${fx + 7}" cy="${fy - 114}" r="3" fill="#000"/><path d="M${fx - 9} ${fy - 102} Q ${fx} ${fy - 94} ${fx + 9} ${fy - 102}" stroke="#000" stroke-width="3" fill="none"/>`;
  s += `<text x="${w / 2}" y="${h - 40}" font-family="'Comic Sans MS','Chalkboard SE','Comic Neue',cursive" font-size="34" text-anchor="middle" fill="#000">${esc(r.pick(DOODLE_TEXT))}</text>`;
  return s;
};

const landscape: Style = (r, w, h, p) => {
  const night = r.chance(0.4);
  const sky1 = night ? '#0B1026' : r.pick(['#FFB677', '#9AD0EC', '#FBC2EB', '#B8F5CB']);
  const sky2 = night ? '#2B2F77' : r.pick(['#FF6F91', '#5B8DEF', '#A18CD1', '#2EE06F']);
  let s = `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky2}"/><stop offset="1" stop-color="${sky1}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#s)"/>`;
  if (night) for (let i = 0; i < 40; i++) s += `<circle cx="${r.int(0, w)}" cy="${r.int(0, h * 0.6)}" r="${r.float(0.6, 2)}" fill="#fff" opacity="${r.float(0.4, 1)}"/>`;
  s += bonk(r.int(w * 0.2, w * 0.8), r.int(h * 0.12, h * 0.3), r.int(22, 40), night ? '#FFF8D6' : '#FFFFFF', r.int(-40, 20));
  const layers = 3;
  for (let l = 0; l < layers; l++) {
    const base = h * (0.55 + l * 0.13);
    let d = `M0 ${h} L0 ${base}`;
    const seg = r.int(4, 7);
    for (let i = 1; i <= seg; i++) d += ` L${(w / seg) * i - r.int(0, 30)} ${base - r.int(20, 120 - l * 25)}`;
    d += ` L${w} ${base} L${w} ${h} Z`;
    s += `<path d="${d}" fill="${p[(l + 1) % p.length]}" opacity="${0.6 + l * 0.2}"/>`;
  }
  return s;
};

const fork: Style = (r, w, h) => {
  const cx = w / 2;
  const cy = h * 0.52;
  let s = `<rect width="${w}" height="${h}" fill="#FAF7EE"/>`;
  for (let x = 0; x < w; x += 20) s += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="#9CC7E8" stroke-width=".6"/>`;
  for (let y = 0; y < h; y += 20) s += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="#9CC7E8" stroke-width=".6"/>`;
  const signs = [
    { a: 0, label: '+', c: '#1D4ED8' },
    { a: 120, label: '|', c: '#16A34A' },
    { a: 240, label: '−', c: '#DC2626' },
  ];
  const rot = r.int(-90, -20);
  for (const sg of signs) {
    const a = ((sg.a + rot) * Math.PI) / 180;
    const L = Math.min(w, h) * 0.42;
    s += `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * L}" y2="${cy + Math.sin(a) * L}" stroke="${sg.c}" stroke-width="4" stroke-linecap="round"/>`;
    for (let k = 1; k <= 3; k++) {
      const px = cx + Math.cos(a) * (L / 3.4) * k;
      const py = cy + Math.sin(a) * (L / 3.4) * k;
      s += `<circle cx="${px}" cy="${py}" r="4" fill="${sg.c}"/><text x="${px + 10}" y="${py - 8}" font-family="'Comic Sans MS','Chalkboard SE',cursive" font-size="18" fill="${sg.c}">${sg.label === '+' ? '' : sg.label}${k}</text>`;
    }
  }
  s += `<circle cx="${cx}" cy="${cy}" r="7" fill="#111"/><text x="${cx - 18}" y="${cy + 26}" font-family="'Comic Sans MS',cursive" font-size="18">0</text>`;
  s += `<text x="${w / 2}" y="44" text-anchor="middle" font-family="'Comic Sans MS','Chalkboard SE',cursive" font-size="24" fill="#111">${esc(r.pick(['the number line (fixed)', 'pleccative numbers 101', 'it was always a fork', 'where does |3 go?']))}</text>`;
  return s;
};

const thermo: Style = (r, w, h) => {
  const bg = r.pick(['#111827', '#F3F4F6', '#0B3D2E', '#FDF2F8']);
  const dark = bg === '#111827' || bg === '#0B3D2E';
  const fg = dark ? '#F9FAFB' : '#111827';
  const cx = w / 2;
  let s = `<rect width="${w}" height="${h}" fill="${bg}"/>`;
  s += `<rect x="${cx - 22}" y="70" width="44" height="${h - 200}" rx="22" fill="${dark ? '#1F2937' : '#FFF'}" stroke="${fg}" stroke-width="5"/>`;
  const lvl = r.float(0.3, 0.85);
  s += `<rect x="${cx - 11}" y="${70 + (h - 200) * (1 - lvl)}" width="22" height="${(h - 200) * lvl + 20}" rx="11" fill="#2EE06F"/>`;
  s += `<circle cx="${cx}" cy="${h - 110}" r="42" fill="#2EE06F" stroke="${fg}" stroke-width="5"/>`;
  const lab = (y: number, t: string, c: string, side: number) =>
    `<text x="${cx + side * 52}" y="${y}" text-anchor="${side > 0 ? 'start' : 'end'}" font-family="-apple-system,'Segoe UI',Roboto,sans-serif" font-weight="800" font-size="30" fill="${c}">${t}</text>`;
  s += lab(120, 'HOT', '#EF4444', 1) + lab(h - 220, 'COLD', '#3B82F6', 1) + lab(h * 0.45, 'PORD', '#2EE06F', -1);
  s += `<path d="M${cx - 150} ${h * 0.45 + 12} q 30 30 90 0" stroke="#2EE06F" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  return s;
};

const pattern: Style = (r, w, h, p) => {
  const n = r.int(4, 7);
  const cell = w / n;
  let s = `<rect width="${w}" height="${h}" fill="${p[0]}"/>`;
  for (let y = 0; y < h; y += cell)
    for (let x = 0; x < w; x += cell) {
      const c = r.pick(p);
      const k = r.int(0, 4);
      if (k === 0) s += `<circle cx="${x + cell / 2}" cy="${y + cell / 2}" r="${cell * 0.42}" fill="${c}"/>`;
      else if (k === 1) s += `<path d="M${x} ${y} L${x + cell} ${y} L${x} ${y + cell} Z" fill="${c}"/>`;
      else if (k === 2) s += `<path d="M${x} ${y + cell} A ${cell} ${cell} 0 0 1 ${x + cell} ${y} L${x + cell} ${y + cell} Z" fill="${c}"/>`;
      else if (k === 3) s += `<rect x="${x + cell * 0.2}" y="${y + cell * 0.2}" width="${cell * 0.6}" height="${cell * 0.6}" fill="${c}"/>`;
      else s += `<path d="M${x + cell / 2} ${y + cell * 0.1} L${x + cell * 0.9} ${y + cell * 0.85} L${x + cell * 0.1} ${y + cell * 0.85} Z" fill="${c}"/>`;
    }
  return s;
};

const meme: Style = (r, w, h, p) => {
  const bg = r.pick(p);
  const impact = `font-family="Impact,'Arial Black','Helvetica Neue',sans-serif" font-weight="900" font-size="34" fill="#fff" stroke="#000" stroke-width="2.5" text-anchor="middle" paint-order="stroke"`;
  let s = `<rect width="${w}" height="${h}" fill="${bg}"/>`;
  const cx = w / 2;
  const cy = h / 2;
  const skin = r.pick(['#FFD1A9', '#C68642', '#8D5524', '#F1C27D', '#2EE06F', '#BDB2FF']);
  s += `<circle cx="${cx}" cy="${cy}" r="110" fill="${skin}" stroke="#000" stroke-width="5"/>`;
  s += `<ellipse cx="${cx - 40}" cy="${cy - 20}" rx="18" ry="${r.int(8, 24)}" fill="#fff" stroke="#000" stroke-width="4"/><ellipse cx="${cx + 40}" cy="${cy - 20}" rx="18" ry="${r.int(8, 24)}" fill="#fff" stroke="#000" stroke-width="4"/>`;
  s += `<circle cx="${cx - 40 + r.int(-6, 6)}" cy="${cy - 18}" r="6"/><circle cx="${cx + 40 + r.int(-6, 6)}" cy="${cy - 18}" r="6"/>`;
  const mouth = r.int(0, 2);
  if (mouth === 0) s += `<path d="M${cx - 45} ${cy + 45} Q ${cx} ${cy + 85} ${cx + 45} ${cy + 45}" stroke="#000" stroke-width="5" fill="none"/>`;
  else if (mouth === 1) s += `<ellipse cx="${cx}" cy="${cy + 55}" rx="22" ry="28" fill="#5A1A1A" stroke="#000" stroke-width="4"/>`;
  else s += `<line x1="${cx - 40}" y1="${cy + 55}" x2="${cx + 40}" y2="${cy + 50}" stroke="#000" stroke-width="6" stroke-linecap="round"/>`;
  s += `<text x="${cx}" y="62" ${impact}>${esc(r.pick(MEME_TOP))}</text>`;
  s += `<text x="${cx}" y="${h - 32}" ${impact}>${esc(r.pick(MEME_BOTTOM))}</text>`;
  return s;
};

const sicnorpArt: Style = (r, w, h) => {
  let s = `<defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2EE06F"/><stop offset="1" stop-color="#9B5CFF"/></linearGradient></defs>`;
  s += `<rect width="${w}" height="${h}" fill="${r.pick(['#0A0A0F', '#1A1A2E', '#101418'])}"/>`;
  const y = h * 0.62;
  const btn = (x: number, fill: string, label: string) =>
    `<circle cx="${x}" cy="${y}" r="44" fill="${fill}"/><text x="${x}" y="${y + 80}" font-family="-apple-system,'Segoe UI',Roboto,sans-serif" font-size="18" fill="#fff" text-anchor="middle">${label}</text>`;
  s += btn(w * 0.2, '#FF3B30', 'Decline') + btn(w * 0.5, 'url(#sg)', 'Sicnorp') + btn(w * 0.8, '#34C759', 'Accept');
  s += `<text x="${w * 0.5}" y="${y + 13}" font-family="-apple-system,sans-serif" font-size="40" font-weight="700" fill="#fff" text-anchor="middle">?</text>`;
  s += `<text x="${w / 2}" y="${h * 0.22}" font-family="-apple-system,'Segoe UI',Roboto,sans-serif" font-weight="700" font-size="40" fill="#fff" text-anchor="middle">${esc(r.pick(['Unknown', 'The Bonk', 'Mum', 'Pord Office', 'Yourself']))}</text>`;
  s += `<text x="${w / 2}" y="${h * 0.22 + 34}" font-family="-apple-system,sans-serif" font-size="18" fill="#9CA3AF" text-anchor="middle">mobile</text>`;
  return s;
};

const floorplan: Style = (r, w, h) => {
  let s = `<rect width="${w}" height="${h}" fill="#1E4E8C"/>`;
  for (let x = 0; x < w; x += 25) s += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="#fff" stroke-opacity=".08"/>`;
  for (let y = 0; y < h; y += 25) s += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="#fff" stroke-opacity=".08"/>`;
  const rooms = r.shuffle(['KITCHEN', 'BEDROOM', 'BATH', 'LOUNGE']);
  const m = 30;
  const midX = r.int(w * 0.4, w * 0.6);
  const midY = r.int(h * 0.35, h * 0.55);
  const box = (x: number, y: number, ww: number, hh: number, label: string, fill = 'none') =>
    `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" fill="${fill}" stroke="#fff" stroke-width="4"/><text x="${x + ww / 2}" y="${y + hh / 2}" font-family="'Courier New',monospace" font-weight="700" font-size="17" fill="#fff" text-anchor="middle">${label}</text>`;
  s += box(m, m, midX - m, midY - m, rooms[0]);
  s += box(midX, m, w - m - midX, midY - m, rooms[1]);
  s += box(m, midY, midX - m, h - m - midY - 80, rooms[2]);
  s += box(midX, midY, w - m - midX, h - m - midY - 80, 'THIDROOM', 'rgba(46,224,111,.45)');
  s += `<text x="${w / 2}" y="${h - 45}" font-family="'Courier New',monospace" font-size="16" fill="#fff" text-anchor="middle">${esc(r.pick(['plans approved |3 days ago', 'scale: 1 pord = 1 pord', 'do not enter the thidroom', 'renovation, phase |2']))}</text>`;
  return s;
};

const trianSky: Style = (r, w, h) => {
  let s = `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E5F3A"/><stop offset=".6" stop-color="#2EE06F"/><stop offset="1" stop-color="#D8FFB0"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#t)"/>`;
  s += trianStar(r.int(w * 0.2, w * 0.45), r.int(h * 0.15, h * 0.3), 22);
  s += bonk(r.int(w * 0.6, w * 0.8), r.int(h * 0.25, h * 0.4), 26, '#F3FFE6');
  s += `<path d="M0 ${h * 0.8} Q ${w * 0.25} ${h * 0.7} ${w * 0.5} ${h * 0.78} T ${w} ${h * 0.74} V ${h} H0Z" fill="#06331F"/>`;
  s += `<text x="${w / 2}" y="${h - 40}" font-family="-apple-system,'Segoe UI',Roboto,sans-serif" font-weight="800" font-size="30" letter-spacing="6" fill="#D8FFB0" text-anchor="middle">TRIAN</text>`;
  return s;
};

const retroSun: Style = (r, w, h, p) => {
  const [a, b, c] = r.shuffle(p);
  let s = `<defs><linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><clipPath id="cl"><circle cx="${w / 2}" cy="${h * 0.48}" r="${w * 0.32}"/></clipPath></defs>`;
  s += `<rect width="${w}" height="${h}" fill="${c}"/><circle cx="${w / 2}" cy="${h * 0.48}" r="${w * 0.32}" fill="url(#r)"/>`;
  s += `<g clip-path="url(#cl)">`;
  for (let i = 0; i < 6; i++) s += `<rect x="0" y="${h * 0.5 + i * 22}" width="${w}" height="${4 + i * 2}" fill="${c}"/>`;
  s += `</g><rect x="0" y="${h * 0.78}" width="${w}" height="${h * 0.22}" fill="#000" opacity=".25"/>`;
  return s;
};

const cupOfPord: Style = (r, w, h) => {
  const bg = r.pick(['#FDE7D2', '#E9F5FF', '#F4F1FF', '#FFF']);
  const cx = w / 2;
  const cy = h * 0.62;
  let s = `<rect width="${w}" height="${h}" fill="${bg}"/><ellipse cx="${cx}" cy="${cy + 95}" rx="150" ry="22" fill="#000" opacity=".08"/>`;
  s += `<path d="M${cx - 95} ${cy - 40} h190 l-18 130 q-4 20 -24 20 h-106 q-20 0 -24 -20 Z" fill="${r.pick(['#FFFFFF', '#F87171', '#60A5FA', '#FBBF24'])}" stroke="#222" stroke-width="5"/>`;
  s += `<path d="M${cx + 92} ${cy - 15} q 55 5 38 55 q -10 25 -45 25" fill="none" stroke="#222" stroke-width="5"/>`;
  s += `<ellipse cx="${cx}" cy="${cy - 40}" rx="95" ry="16" fill="#2EE06F" stroke="#222" stroke-width="5"/>`;
  for (let i = 0; i < 3; i++) {
    const x = cx - 40 + i * 40;
    s += `<path d="M${x} ${cy - 70} q -18 -30 0 -60 q 18 -30 0 -60" stroke="#2EE06F" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>`;
  }
  s += `<text x="${cx}" y="70" font-family="-apple-system,'Segoe UI',Roboto,sans-serif" font-weight="700" font-size="26" fill="#222" text-anchor="middle">${esc(r.pick(['a cup of pord', 'morning pord ☕', 'served at 7 pords', 'not lukewarm']))}</text>`;
  return s;
};

const STYLES: Style[] = [blobs, doodle, landscape, fork, thermo, pattern, meme, sicnorpArt, floorplan, trianSky, retroSun, cupOfPord];
export const ART_STYLE_COUNT = STYLES.length;

/** A post/story image. Pass `style` to force a style index. */
export function artUri(seed: string, w = 400, h = 500, style?: number): string {
  const key = `${seed}|${w}|${h}|${style ?? ''}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const r = makeRng(seed);
  const fn = STYLES[style ?? r.int(0, STYLES.length - 1)];
  const pal = r.pick(PALETTES);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${fn(r, w, h, pal)}</svg>`;
  const uri = toUri(svg);
  cache.set(key, uri);
  return uri;
}

/** A cartoon avatar. */
export function avatarUri(seed: string): string {
  const key = `avatar|${seed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const r = makeRng(seed);
  const pal = r.pick(PALETTES);
  const [a, b] = r.shuffle(pal);
  const skin = r.pick(['#FFD1A9', '#E0AC69', '#C68642', '#8D5524', '#2EE06F', '#BDB2FF', '#9BF6FF', '#FFADAD']);
  let s = `<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="100" height="100" fill="url(#a)"/>`;
  const shape = r.int(0, 2);
  if (shape === 0) s += `<circle cx="50" cy="56" r="30" fill="${skin}"/>`;
  else if (shape === 1) s += `<rect x="22" y="28" width="56" height="58" rx="18" fill="${skin}"/>`;
  else s += `<path d="M50 22 C 82 22 84 60 78 76 C 70 92 30 92 22 76 C 16 60 18 22 50 22 Z" fill="${skin}"/>`;
  const eyeY = r.int(48, 54);
  if (r.chance(0.25)) s += `<rect x="30" y="${eyeY - 7}" width="16" height="12" rx="3" fill="#111"/><rect x="54" y="${eyeY - 7}" width="16" height="12" rx="3" fill="#111"/><line x1="46" y1="${eyeY - 2}" x2="54" y2="${eyeY - 2}" stroke="#111" stroke-width="3"/>`;
  else s += `<circle cx="39" cy="${eyeY}" r="${r.float(3, 5)}" fill="#111"/><circle cx="61" cy="${eyeY}" r="${r.float(3, 5)}" fill="#111"/>`;
  const m = r.int(0, 3);
  if (m === 0) s += `<path d="M38 68 Q50 78 62 68" stroke="#111" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  else if (m === 1) s += `<circle cx="50" cy="70" r="5" fill="#111"/>`;
  else if (m === 2) s += `<line x1="40" y1="70" x2="60" y2="70" stroke="#111" stroke-width="3.5" stroke-linecap="round"/>`;
  else s += `<path d="M38 72 Q50 62 62 72" stroke="#111" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  const acc = r.int(0, 4);
  if (acc === 0) s += `<path d="M24 34 Q50 4 76 34 Z" fill="${r.pick(pal)}"/>`;
  else if (acc === 1) s += `<line x1="50" y1="26" x2="50" y2="10" stroke="#111" stroke-width="3"/><circle cx="50" cy="9" r="5" fill="#2EE06F"/>`;
  else if (acc === 2) s += bonk(78, 20, 9, '#FFF8D6');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">${s}</svg>`;
  const uri = toUri(svg);
  cache.set(key, uri);
  return uri;
}

/** Home and lock screen wallpaper. */
export function wallpaperUri(variant: 'default' | 'trian' = 'default'): string {
  const key = `wall|${variant}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const w = 390;
  const h = 844;
  let s: string;
  if (variant === 'trian') {
    s = `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03301C"/><stop offset=".55" stop-color="#11A651"/><stop offset="1" stop-color="#B9F7A1"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#t)"/>${trianStar(110, 300, 20)}${bonk(280, 380, 30, '#EFFFE0')}<path d="M0 700 Q 100 650 200 690 T 390 670 V 844 H0Z" fill="#022014"/>`;
  } else {
    s = `<defs><linearGradient id="g" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#1B1446"/><stop offset=".5" stop-color="#3C1B6E"/><stop offset="1" stop-color="#0D3B2E"/></linearGradient><radialGradient id="p"><stop offset="0" stop-color="#2EE06F" stop-opacity=".8"/><stop offset="1" stop-color="#2EE06F" stop-opacity="0"/></radialGradient><radialGradient id="v"><stop offset="0" stop-color="#9B5CFF" stop-opacity=".85"/><stop offset="1" stop-color="#9B5CFF" stop-opacity="0"/></radialGradient><radialGradient id="o"><stop offset="0" stop-color="#FF7A59" stop-opacity=".6"/><stop offset="1" stop-color="#FF7A59" stop-opacity="0"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="60" cy="640" r="300" fill="url(#p)"/><circle cx="360" cy="260" r="280" fill="url(#v)"/><circle cx="200" cy="860" r="200" fill="url(#o)"/>${bonk(300, 120, 16, '#FFF8E8', -30)}`;
    const r = makeRng('wallstars');
    for (let i = 0; i < 50; i++) s += `<circle cx="${r.int(0, w)}" cy="${r.int(0, h * 0.6)}" r="${r.float(0.4, 1.4)}" fill="#fff" opacity="${r.float(0.2, 0.8)}"/>`;
  }
  const uri = toUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">${s}</svg>`);
  cache.set(key, uri);
  return uri;
}

export { bonk as bonkSvg, trianStar as trianStarSvg };
