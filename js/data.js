// Speldata: delar, planeter, uppdrag och priser. Inget här rör skärmen, så filen kan köras i node.
(function (G) {
'use strict';
const CELL = 0.6, COLS = 11, ROWS = 5, MAXLVL = 5;

// w,h = storlek i rutor. kind: solid (sitter fast i chassit), wheel, ski.
// th = hur hårt den får slå i (m/s) innan den tar skada.
const PARTS = {
  stol:   { name: 'Badkar', w: 2, h: 1, kind: 'solid', mass: 34, hp: 130, th: 3.4, base: 220, energy: 6, one: true,
            info: 'Här sitter du. Måste vara med.', up: 'Tåligare och lite mer energi' },
  ram:    { name: 'Ram', w: 1, h: 1, kind: 'solid', mass: 5, hp: 80, th: 3.6, base: 60,
            info: 'Lätt byggbit som håller ihop resten.', up: 'Tåligare' },
  kil:    { name: 'Kil', w: 1, h: 1, kind: 'solid', mass: 4, hp: 80, th: 5, base: 80, rot: true,
            info: 'Sned ram som tål smällar och glider över kanter.', up: 'Tåligare' },
  batteri:{ name: 'Bilbatteri', w: 1, h: 1, kind: 'solid', mass: 12, hp: 70, th: 3.6, base: 200, energy: 8,
            info: 'Mer energi, men tungt.', up: 'Mer energi' },
  motor:  { name: 'Motor', w: 1, h: 1, kind: 'solid', mass: 15, hp: 75, th: 3.4, base: 300,
            info: 'Driver alla hjul. Fler motorer ger mer kraft.', up: 'Starkare' },
  latt:   { name: 'Vagnshjul', w: 1, h: 1, kind: 'wheel', mass: 6, hp: 70, th: 8, r: 0.31, vmax: 15, base: 100,
            grip: { sten: 0.9, sand: 0.75, is: 0.2 },
            info: 'Från en gammal barnvagn. Lätt och snabbt, dåligt fäste.', up: 'Bättre fäste och tåligare' },
  grov:   { name: 'Traktorhjul', w: 2, h: 2, kind: 'wheel', mass: 17, hp: 150, th: 11, r: 0.62, vmax: 13, base: 350,
            grip: { sten: 1.25, sand: 1.2, is: 0.28 },
            info: 'Stort. Klättrar över kanter och uppför branter.', up: 'Bättre fäste och tåligare' },
  dubb:   { name: 'Dubbdäck', w: 1, h: 1, kind: 'wheel', mass: 9, hp: 90, th: 9, r: 0.33, vmax: 15, base: 900,
            grip: { sten: 0.95, sand: 0.9, is: 0.85 },
            info: 'Spikar i däcket. Enda hjulet som biter på is.', up: 'Bättre fäste och tåligare' },
  skida:  { name: 'Skida', w: 1, h: 1, kind: 'ski', mass: 4, hp: 90, th: 9, base: 400,
            info: 'Glider lätt men driver inte. Bra fram.', up: 'Glider bättre och tåligare' },
  fjader: { name: 'Sängfjäder', w: 1, h: 1, kind: 'solid', mass: 4, hp: 110, th: 7, base: 250,
            info: 'Sätt den mellan bygget och ett hjul. Mjukare landning och högre mark.', up: 'Tål hårdare landningar' },
  svang:  { name: 'Tvättmaskin', w: 1, h: 1, kind: 'solid', mass: 14, hp: 75, th: 3.6, base: 600,
            info: 'Trumman snurrar. Ger dig kontroll i luften.', up: 'Vrider snabbare i luften' },
  slack:  { name: 'Brandsläckare', w: 1, h: 1, kind: 'solid', mass: 9, hp: 60, th: 3.4, base: 1200, rot: true,
            info: 'Ger en rejäl knuff åt pilens håll. Drar energi.', up: 'Starkare och snålare' },
  borr:   { name: 'Borr', w: 1, h: 1, kind: 'solid', mass: 11, hp: 140, th: 7, base: 700, rot: true,
            info: 'Borrar sönder hinder i vägen.', up: 'Borrar snabbare' },
  last:   { name: 'Kylskåp', w: 1, h: 2, kind: 'solid', mass: 26, hp: 60, th: 2.6, one: true, cargo: true,
            info: 'Frakt till uppdragen. Ställ det på bygget och kom fram med det helt.' }
};
const ORDER = ['stol', 'ram', 'kil', 'batteri', 'motor', 'latt', 'fjader', 'grov', 'svang', 'slack', 'borr', 'dubb', 'skida', 'last'];
const START_INV = { stol: 1, ram: 4, kil: 1, batteri: 1, motor: 1, latt: 3, last: 1 };
const START_BUILD = [
  { t: 'batteri', c: 3, r: 2, rot: 0 }, { t: 'stol', c: 4, r: 2, rot: 0 }, { t: 'motor', c: 6, r: 2, rot: 0 },
  { t: 'latt', c: 3, r: 3, rot: 0 }, { t: 'latt', c: 6, r: 3, rot: 0 }
];

const PAINTS = {
  mint:   { name: 'Mint', a: '#45bfa9', b: '#2b8779' },
  senap:  { name: 'Senap', a: '#edb93f', b: '#b3801f' },
  rosa:   { name: 'Rosa', a: '#f285a2', b: '#b94f70' },
  kobolt: { name: 'Kobolt', a: '#4a79ea', b: '#2b4aa8' },
  gradde: { name: 'Grädde', a: '#f3e6c6', b: '#c1a878' },
  sot:    { name: 'Sot', a: '#5b566b', b: '#353143' },
  plommon:{ name: 'Plommon', a: '#9a5ad8', b: '#5f3194' },
  lime:   { name: 'Lime', a: '#a5d63f', b: '#6b9420' },
  koppar: { name: 'Koppar', a: '#d9783c', b: '#93481c' }
};

// Uppdragen prövas efter varje runda. s = rundans statistik.
const PLANETS = {
  moon: {
    name: 'Månen', g: 4.0, len: 600, cell: 5, mult: 1, surf: 'sten', seed: 7, d0: 0, d1: 0.55,
    tag: 'Svävande hopp och kratrar',
    wrecks: [{ t: 'fjader' }, { t: 'svang' }, { t: 'grov' }],
    missions: [
      { id: 'a', text: 'Frakta kylskåpet 200 meter', pay: 300, test: s => s.cargo && s.dist >= 200 },
      { id: 'b', text: 'Nå 250 meter utan att tappa en del', pay: 300, test: s => s.dist250clean },
      { id: 'c', text: 'Gör två volter i samma runda', pay: 400, test: s => s.flips >= 2 }],
    paint: 'senap', medals: { tid: [0, 90, 75], konst: [60, 150, 300], mutt: [50, 75, 95] }, set: 'plommon'
  },
  mars: {
    name: 'Mars', g: 6.5, len: 900, cell: 26, mult: 1.5, surf: 'sand', seed: 21, d0: 0.3, d1: 0.85, need: 'moon',
    tag: 'Branta backar och sandstorm',
    wrecks: [{ t: 'slack' }, { t: 'borr' }, { t: 'dubb' }],
    storms: [[0.18, 0.25], [0.44, 0.51], [0.8, 0.88]],
    missions: [
      { id: 'a', text: 'Frakta kylskåpet 400 meter', pay: 900, test: s => s.cargo && s.dist >= 400 },
      { id: 'b', text: 'Nå 350 meter med högst två hjul', pay: 900, test: s => s.wheels <= 2 && s.dist >= 350 },
      { id: 'c', text: 'Sväva i två sekunder', pay: 700, test: s => s.maxAir >= 2 }],
    paint: 'rosa', medals: { tid: [0, 140, 118], konst: [50, 110, 200], mutt: [50, 75, 95] }, set: 'lime'
  },
  europa: {
    name: 'Europa', g: 3.5, len: 1200, cell: 20, mult: 2, surf: 'is', seed: 5, d0: 0.4, d1: 0.95, need: 'mars',
    tag: 'Hal is, sprickor och ispelare',
    wrecks: [{ t: 'skida' }, { paint: 'gradde' }, { paint: 'sot' }],
    missions: [
      { id: 'a', text: 'Frakta kylskåpet 600 meter', pay: 2000, test: s => s.cargo && s.dist >= 600 },
      { id: 'b', text: 'Nå 500 meter utan dubbdäck', pay: 2000, test: s => !s.studs && s.dist >= 500 },
      { id: 'c', text: 'Krossa 12 ispelare i samma runda', pay: 1500, test: s => s.smashed >= 12 }],
    paint: 'kobolt', medals: { tid: [0, 200, 165], konst: [150, 350, 600], mutt: [50, 75, 95] }, set: 'koppar'
  }
};
const PLANET_ORDER = ['moon', 'mars', 'europa'];

const up = (t, l) => Math.round(PARTS[t].base * 1.2 * Math.pow(1.7, l + 1) / 10) * 10;
const buy = (t, owned) => Math.round(PARTS[t].base * Math.pow(1.15, Math.max(0, owned - (START_INV[t] || 1))) / 10) * 10;

function cellsOf(p) {
  const d = PARTS[p.t], out = [];
  for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) out.push([p.c + x, p.r + y]);
  return out;
}
// Rutorna som måste vara tomma ovanför badkaret, för hjälmens skull.
const headCells = p => p.t === 'stol' ? [[p.c, p.r - 1], [p.c + 1, p.r - 1]] : [];
const key = (c, r) => c + ',' + r;

function occupancy(build) {
  const m = new Map();
  build.forEach((p, i) => cellsOf(p).forEach(([c, r]) => m.set(key(c, r), i)));
  return m;
}
function neighbours(p) {
  const d = PARTS[p.t], out = [];
  for (let x = 0; x < d.w; x++) { out.push([p.c + x, p.r - 1, 0, -1]); out.push([p.c + x, p.r + d.h, 0, 1]); }
  for (let y = 0; y < d.h; y++) { out.push([p.c - 1, p.r + y, -1, 0]); out.push([p.c + d.w, p.r + y, 1, 0]); }
  return out;
}
// Vad ett hjul sitter i, bästa fästet först: fjäder, sedan ovanifrån, från sidan, underifrån.
function supports(build, occ, i) {
  const out = [];
  for (const [c, r, dx, dy] of neighbours(build[i])) {
    const j = occ.get(key(c, r));
    if (j === undefined || PARTS[build[j].t].kind !== 'solid') continue;
    const rank = (build[j].t === 'fjader' ? 0 : 10) + (dy === -1 ? 0 : dx ? 1 : 2);
    out.push({ j, dx, dy, rank });
  }
  return out.sort((a, b) => a.rank - b.rank);
}
// Delar som hänger ihop med badkaret.
function connected(build, alive) {
  const occ = occupancy(build), ok = new Set(), s = build.findIndex((p, i) => p.t === 'stol' && (!alive || alive[i]));
  if (s < 0) return ok;
  const q = [s]; ok.add(s);
  while (q.length) {
    const i = q.pop();
    for (const [c, r] of neighbours(build[i])) {
      const j = occ.get(key(c, r));
      if (j === undefined || ok.has(j) || (alive && !alive[j])) continue;
      ok.add(j);
      if (PARTS[build[j].t].kind === 'solid') q.push(j);
    }
  }
  return ok;
}
function fits(build, p, skip) {
  const occ = occupancy(build);
  for (const [c, r] of cellsOf(p)) if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return { ok: false };
  const hit = new Set();
  for (const [c, r] of cellsOf(p)) { const j = occ.get(key(c, r)); if (j !== undefined && j !== skip) hit.add(j); }
  for (const [c, r] of headCells(p)) { const j = occ.get(key(c, r)); if (j !== undefined && j !== skip) hit.add(j); }
  if (p.t === 'stol' && p.r < 1) return { ok: false };
  const s = build.findIndex((q, i) => q.t === 'stol' && i !== skip);
  if (s >= 0 && p.t !== 'stol') {
    const h = headCells(build[s]).map(a => key(a[0], a[1]));
    if (cellsOf(p).some(([c, r]) => h.includes(key(c, r)))) return { ok: false, head: true };
    if (hit.has(s)) return { ok: false };
  }
  return { ok: true, hit: [...hit] };
}
function check(build) {
  const con = connected(build), loose = build.map((p, i) => i).filter(i => !con.has(i));
  const n = t => build.filter(p => p.t === t).length;
  let msg = '';
  if (!n('stol')) msg = 'Badkaret saknas';
  else if (loose.length) msg = 'Röda delar sitter löst';
  else if (!build.some(p => PARTS[p.t].kind === 'wheel')) msg = 'Bygget behöver hjul';
  else if (!n('motor') && !n('slack')) msg = 'Bygget behöver en motor';
  return { ok: !msg, msg, loose };
}
function summary(build, lvl) {
  let m = 0, x = 0, y = 0, e = 0, w = 0; let rear = 99, front = -1, low = 0;
  for (const p of build) {
    const d = PARTS[p.t], cx = p.c + d.w / 2, cy = p.r + d.h / 2;
    m += d.mass; x += d.mass * cx; y += d.mass * cy;
    if (d.energy) e += d.energy * (1 + ELVL * (lvl[p.t] || 0));
    if (p.t === 'motor') w += motorPower(lvl.motor || 0);
    if (d.kind !== 'solid') { rear = Math.min(rear, cx); front = Math.max(front, cx); low = Math.max(low, cy + d.h / 2); }
  }
  const mx = m ? x / m : 0, my = m ? y / m : 0;
  // climb: hur branta backar bygget klarar innan det stegrar sig (1 = ungefär 45 grader)
  return { mass: m, cx: mx, cy: my, energy: e, power: w, rear, front, climb: front > -1 ? Math.max(0, (mx - rear) / Math.max(0.5, low - my)) : 0, nose: front > -1 && mx > front - 0.25 };
}
// Vad en uppgradering ger: [vad, nu, sedan]. Samma formler som i sim.js.
function gain(t, l, surf = 'sten', build = [], lvl = {}) {
  const d = PARTS[t], out = [], n = (v, k = 0) => v.toFixed(k).replace('.', ','), row = (name, f, k = 0, u = '') => out.push([name, n(f(l), k) + u, n(f(l + 1), k) + u]), whole = (name, key, div, u, k = 0) => { if (!build.some(p => p.t === t)) return; const a = summary(build, lvl)[key], b = summary(build, { ...lvl, [t]: l + 1 })[key]; out.push([name, n(a / div, k) + u, n(b / div, k) + u]); };
  if (d.energy) { row('Energi', x => d.energy * (1 + ELVL * x), 1); whole('I hela bygget', 'energy', 1, ''); } if (t === 'motor') { row('Kraft', x => motorPower(x) / 1000, 1, ' kW'); whole('I hela bygget', 'power', 1000, ' kW', 1); }
  if (d.grip) row(surf === 'is' ? 'Fäste på is' : surf === 'sand' ? 'Fäste i sand' : 'Fäste på sten', x => d.grip[surf] * (1 + 0.06 * x) * 100); if (t === 'skida') row('Friktion', x => 3.5 * (1 - 0.12 * x), 1); if (t === 'svang') row('Vridkraft i luften', x => 100 * (1 + 0.18 * x), 0, ' %');
  if (t === 'slack') { row('Knuff', x => 420 * (1 + 0.12 * x), 0, ' N'); row('Drar energi', x => 3 * (1 - 0.06 * x), 1); } if (t === 'borr') row('Borrfart', x => 100 * (1 + 0.25 * x), 0, ' %'); if (t === 'fjader') row('Tål landning', x => 100 * (1.45 + 0.08 * x), 0, ' %'); if (out.length < 2) row('Tålighet', x => d.hp * (1 + 0.2 * x)); return out.slice(0, 2);
}
// Hela bygget spegelvänt eller flyttat. null om det inte får plats.
const FLIP = { kil: [3, 2, 1, 0], slack: [2, 1, 0, 3], borr: [2, 1, 0, 3] };
const mirror = b => b.map(p => ({ ...p, c: COLS - p.c - PARTS[p.t].w, rot: FLIP[p.t] ? FLIP[p.t][p.rot || 0] : p.rot || 0 }));
const shift = (b, dc, dr) => { const q = b.map(p => ({ ...p, c: p.c + dc, r: p.r + dr })); return q.every(p => p.c >= 0 && p.r >= (p.t === 'stol' ? 1 : 0) && p.c + PARTS[p.t].w <= COLS && p.r + PARTS[p.t].h <= ROWS) ? q : null; };
const motorPower = l => 2000 * (1 + 0.13 * l);
const ELVL = 0.4; // så mycket mer energi per nivå

G.MS = Object.assign(G.MS || {}, { CELL, COLS, ROWS, MAXLVL, PARTS, ORDER, START_INV, START_BUILD, PAINTS, PLANETS, PLANET_ORDER,
  gain, mirror, shift, upPrice: up, buyPrice: buy, cellsOf, headCells, occupancy, neighbours, supports, connected, fits, check, summary, motorPower, ELVL, key });
if (typeof module !== 'undefined') module.exports = G.MS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
