// Speldata: delar, planeter, uppdrag och priser. Inget här rör skärmen, så filen kan köras i node.
(function (G) {
'use strict';
const CELL = 0.6, COLS = 11, ROWS = 5, MAXLVL = 10;

// Rutnätet växer åt sidorna och uppåt när man klarar världar. De första rutorna behåller sina nummer, så gamla byggen ligger kvar.
// steg = antal världar man har nått målet på. lvl = högsta nivån på delarna.
const REACH = [{ w: 11, h: 5, lvl: 5 }, { w: 13, h: 5, lvl: 6 }, { w: 13, h: 6, lvl: 7 }, { w: 13, h: 6, lvl: 8 }, { w: 15, h: 6, lvl: 9 }, { w: 15, h: 7, lvl: 10 }];
const reach = n => REACH[Math.max(0, Math.min(REACH.length - 1, n | 0))], area = n => { const q = reach(n), s = (q.w - COLS) / 2; return { c0: -s, c1: COLS + s, r0: ROWS - q.h, r1: ROWS }; };
const GRID = area(0), setGrid = n => Object.assign(GRID, area(n));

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
  panna:  { name: 'Stekpannehjul', w: 1, h: 1, kind: 'wheel', mass: 12, hp: 160, th: 10, r: 0.34, vmax: 14, base: 1500, heat: true,
            grip: { sten: 1.05, sand: 0.85, is: 0.25 },
            info: 'Gjutjärn på högkant. Bryr sig inte om lava.', up: 'Bättre fäste och tåligare' },
  paraply:{ name: 'Paraply', w: 1, h: 1, kind: 'solid', mass: 4, hp: 60, th: 3.6, base: 1300,
            info: 'Fälls upp när du faller, så att du landar mjukt. Fångar gejsrar.', up: 'Bromsar fallet mer' },
  boll:   { name: 'Pilatesboll', w: 2, h: 2, kind: 'wheel', mass: 8, hp: 140, th: 16, r: 0.6, vmax: 13, base: 1800, bounce: 0.62, float: 60,
            grip: { sten: 0.95, sand: 1, is: 0.3 },
            info: 'Studsar, tål hårda landningar och sjunker inte.', up: 'Bättre fäste och tåligare' },
  vinge:  { name: 'Strykbräda', w: 2, h: 1, kind: 'solid', mass: 7, hp: 70, th: 3.6, base: 2000,
            info: 'Vinge. Ju fortare du åker, desto längre svävar du.', up: 'Lyfter mer' },
  ring:   { name: 'Badring', w: 1, h: 1, kind: 'solid', mass: 3, hp: 80, th: 6, base: 1600, float: 120,
            info: 'Håller bygget flytande på sjöar.', up: 'Bär mer' },
  flakt:  { name: 'Bordsfläkt', w: 1, h: 1, kind: 'solid', mass: 9, hp: 70, th: 3.6, base: 2200, rot: true,
            info: 'Blåser dig åt pilens håll när du gasar, även i luften och på vatten.', up: 'Starkare' },
  magnet: { name: 'Magnet', w: 1, h: 1, kind: 'solid', mass: 13, hp: 90, th: 4, base: 2400,
            info: 'Drar bygget mot marken, så att hjulen får fäste även när du nästan svävar.', up: 'Drar hårdare' },
  sol:    { name: 'Solpanel', w: 2, h: 1, kind: 'solid', mass: 8, hp: 45, th: 3, base: 2600,
            info: 'Laddar batteriet hela tiden. Ömtålig.', up: 'Laddar snabbare' },
  last:   { name: 'Kylskåp', w: 1, h: 2, kind: 'solid', mass: 26, hp: 60, th: 2.6, one: true, cargo: true,
            info: 'Frakt till uppdragen. Ta med det på bilen och tappa det inte på vägen.' }
};
const ORDER = ['stol', 'ram', 'kil', 'batteri', 'motor', 'latt', 'fjader', 'grov', 'svang', 'slack', 'borr', 'dubb', 'skida', 'panna', 'paraply', 'boll', 'vinge', 'ring', 'flakt', 'sol', 'magnet', 'last'];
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
  koppar: { name: 'Koppar', a: '#d9783c', b: '#93481c' },
  lava:   { name: 'Lava', a: '#ff5a2a', b: '#8a1f14' },
  svavel: { name: 'Svavel', a: '#e8e04a', b: '#9a8a1c' },
  aska:   { name: 'Aska', a: '#8f8a94', b: '#4a4652' },
  djungel:{ name: 'Djungel', a: '#3f9a4a', b: '#1f5a30' },
  orkide: { name: 'Orkidé', a: '#d85ad0', b: '#7a2a8a' },
  papegoja:{ name: 'Papegoja', a: '#2ab8e0', b: '#c8342a' },
  barnsten:{ name: 'Bärnsten', a: '#e89a2a', b: '#8a4a12' },
  petrol: { name: 'Petrol', a: '#1f7a82', b: '#0f3f4a' },
  dimma:  { name: 'Dimma', a: '#c8ccd8', b: '#7d8498' },
  krom:   { name: 'Krom', a: '#dfe8f2', b: '#6a7a90' },
  neon:   { name: 'Neon', a: '#4affc0', b: '#c82aff' },
  natt:   { name: 'Natt', a: '#2a3a8a', b: '#12142e' }
};

// Uppdragen prövas efter varje runda. s = rundans statistik.
// air = hur tät luften är. Den avgör vad vingar, fläktar och paraplyer kan göra.
const PLANETS = {
  moon: {
    name: 'Månen', g: 4.0, air: 0.45, len: 600, cell: 5, mult: 1, surf: 'sten', seed: 7, d0: 0, d1: 0.55,
    tag: 'Svävande hopp och kratrar',
    wrecks: [{ t: 'fjader' }, { t: 'svang' }, { t: 'grov' }],
    missions: [
      { id: 'a', text: 'Frakta kylskåpet 200 meter', pay: 300, test: s => s.cargoDist >= 200 },
      { id: 'b', text: 'Nå 250 meter utan att tappa en del', pay: 300, test: s => s.dist250clean },
      { id: 'c', text: 'Gör två volter i samma runda', pay: 400, test: s => s.flips >= 2 }],
    paint: 'senap', medals: { tid: [0, 90, 75], konst: [60, 150, 300], mutt: [50, 75, 95] }, set: 'plommon'
  },
  mars: {
    name: 'Mars', g: 6.5, air: 0.7, len: 900, cell: 26, mult: 1.5, surf: 'sand', seed: 21, d0: 0.3, d1: 0.85, need: 'moon',
    tag: 'Branta backar och sandstorm',
    wrecks: [{ t: 'slack' }, { t: 'borr' }, { t: 'dubb' }],
    storms: [[0.18, 0.25], [0.44, 0.51], [0.8, 0.88]],
    missions: [
      { id: 'a', text: 'Frakta kylskåpet 400 meter', pay: 900, test: s => s.cargoDist >= 400 },
      { id: 'b', text: 'Nå 350 meter med högst två hjul', pay: 900, test: s => s.wheels <= 2 && s.dist >= 350 },
      { id: 'c', text: 'Sväva i två sekunder', pay: 700, test: s => s.maxAir >= 2 }],
    paint: 'rosa', medals: { tid: [0, 140, 118], konst: [50, 110, 200], mutt: [50, 75, 95] }, set: 'lime'
  },
  europa: {
    name: 'Europa', g: 3.5, air: 0.45, len: 1200, cell: 20, mult: 2, surf: 'is', seed: 5, d0: 0.4, d1: 0.95, need: 'mars',
    tag: 'Hal is, sprickor och ispelare',
    wrecks: [{ t: 'skida' }, { paint: 'gradde' }, { paint: 'sot' }],
    missions: [
      { id: 'a', text: 'Frakta kylskåpet 600 meter', pay: 2000, test: s => s.cargoDist >= 600 },
      { id: 'b', text: 'Nå 500 meter utan dubbdäck', pay: 2000, test: s => !s.studs && s.dist >= 500 },
      { id: 'c', text: 'Krossa 12 ispelare i samma runda', pay: 1500, test: s => s.smashed >= 12 }],
    paint: 'kobolt', medals: { tid: [0, 200, 165], konst: [150, 350, 600], mutt: [50, 75, 95] }, set: 'koppar'
  },
  io: {
    name: 'Io', g: 4.6, air: 0.7, len: 1200, cell: 17, mult: 2.5, surf: 'sten', seed: 11, d0: 0.4, d1: 0.95, need: 'europa',
    tag: 'Lava, aska och gejsrar',
    wrecks: [{ t: 'panna' }, { t: 'paraply' }, { paint: 'aska' }],
    missions: [
      { id: 'a', text: 'Frakta kylskåpet 600 meter', pay: 3000, test: s => s.cargoDist >= 600 },
      { id: 'b', text: 'Åk på 4 gejsrar i samma runda', pay: 2500, test: s => s.geysers >= 4 },
      { id: 'c', text: 'Nå 700 meter utan att tappa en del', pay: 3000, test: s => s.cleanDist >= 700 }],
    paint: 'lava', medals: { tid: [0, 210, 175], konst: [120, 280, 500], mutt: [50, 75, 95] }, set: 'svavel'
  },
  djungel: {
    name: 'Lyra', g: 5.2, air: 1, len: 1400, cell: 16, mult: 3, surf: 'sand', seed: 14, d0: 0.45, d1: 1, need: 'io',
    tag: 'Studssvampar och hängbroar',
    wrecks: [{ t: 'boll' }, { t: 'vinge' }, { paint: 'orkide' }],
    missions: [
      { id: 'a', text: 'Frakta kylskåpet 700 meter', pay: 4000, test: s => s.cargoDist >= 700 },
      { id: 'b', text: 'Studsa på 6 svampar i samma runda', pay: 3500, test: s => s.bounces >= 6 },
      { id: 'c', text: 'Hoppa 35 meter i ett enda hopp', pay: 3500, test: s => s.jump >= 35 }],
    paint: 'djungel', medals: { tid: [0, 235, 195], konst: [150, 350, 650], mutt: [50, 75, 95] }, set: 'papegoja'
  },
  titan: {
    name: 'Titan', g: 3.2, air: 1.7, sun: 0.5, len: 1500, cell: 9, mult: 3.5, surf: 'sand', seed: 9, d0: 0.45, d1: 1, need: 'djungel',
    tag: 'Dimma och metansjöar',
    wrecks: [{ t: 'ring' }, { t: 'flakt' }, { paint: 'petrol' }],
    missions: [
      { id: 'a', text: 'Frakta kylskåpet 700 meter', pay: 5000, test: s => s.cargoDist >= 700 },
      { id: 'b', text: 'Flyt 80 meter i samma runda', pay: 4500, test: s => s.swim >= 80 },
      { id: 'c', text: 'Sväva i fem sekunder', pay: 4500, test: s => s.maxAir >= 5 }],
    paint: 'barnsten', medals: { tid: [0, 260, 215], konst: [180, 400, 750], mutt: [50, 75, 95] }, set: 'dimma'
  },
  balte: {
    name: 'Skrotbältet', g: 2.2, air: 0.35, len: 1600, cell: 12, mult: 4, surf: 'sten', seed: 23, d0: 0.35, d1: 0.9, need: 'titan',
    tag: 'Hål utan botten, nästan tyngdlöst',
    wrecks: [{ t: 'magnet' }, { t: 'sol' }, { paint: 'natt' }],
    missions: [
      { id: 'a', text: 'Frakta kylskåpet 800 meter', pay: 6500, test: s => s.cargoDist >= 800 },
      { id: 'b', text: 'Hoppa över 10 hål i samma runda', pay: 6000, test: s => s.gaps >= 10 },
      { id: 'c', text: 'Gör fem volter i samma runda', pay: 6000, test: s => s.flips >= 5 }],
    paint: 'neon', medals: { tid: [0, 290, 240], konst: [250, 550, 950], mutt: [50, 75, 95] }, set: 'krom'
  }
};
const PLANET_ORDER = ['moon', 'mars', 'europa', 'io', 'djungel', 'titan', 'balte'];

// Upp till nivå 5 kostar varje steg 1,7 gånger mer, därefter 1,38 gånger.
const up = (t, l) => Math.round(PARTS[t].base * 1.2 * Math.pow(1.7, Math.min(5, l + 1)) * Math.pow(1.38, Math.max(0, l - 4)) / 10) * 10;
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
  for (const [c, r] of cellsOf(p)) if (c < GRID.c0 || r < GRID.r0 || c >= GRID.c1 || r >= GRID.r1) return { ok: false };
  const hit = new Set();
  for (const [c, r] of cellsOf(p)) { const j = occ.get(key(c, r)); if (j !== undefined && j !== skip) hit.add(j); }
  for (const [c, r] of headCells(p)) { const j = occ.get(key(c, r)); if (j !== undefined && j !== skip) hit.add(j); }
  if (p.t === 'stol' && p.r < GRID.r0 + 1) return { ok: false };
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
  else if (!n('motor') && !n('slack') && !n('flakt')) msg = 'Bygget behöver en motor';
  return { ok: !msg, msg, loose };
}
function summary(build, lvl) {
  let m = 0, x = 0, y = 0, e = 0, w = 0, fl = 0; let rear = 99, front = -1, low = 0;
  for (const p of build) {
    const d = PARTS[p.t], cx = p.c + d.w / 2, cy = p.r + d.h / 2;
    m += d.mass; x += d.mass * cx; y += d.mass * cy;
    if (d.energy) e += d.energy * (1 + ELVL * (lvl[p.t] || 0)); fl += floats(p.t, lvl[p.t] || 0);
    if (p.t === 'motor') w += motorPower(lvl.motor || 0);
    if (d.kind !== 'solid') { rear = Math.min(rear, cx); front = Math.max(front, cx); low = Math.max(low, cy + d.h / 2); }
  }
  const mx = m ? x / m : 0, my = m ? y / m : 0;
  // climb: hur branta backar bygget klarar innan det stegrar sig (1 = ungefär 45 grader)
  return { mass: m, float: fl, cx: mx, cy: my, energy: e, power: w, rear, front, climb: front > -1 ? Math.max(0, (mx - rear) / Math.max(0.5, low - my)) : 0, nose: front > -1 && mx > front - 0.25 };
}
// Vad en uppgradering ger: [vad, nu, sedan]. Samma formler som i sim.js.
function gain(t, l, surf = 'sten', build = [], lvl = {}) {
  const d = PARTS[t], out = [], n = (v, k = 0) => v.toFixed(k).replace('.', ','), row = (name, f, k = 0, u = '') => out.push([name, n(f(l), k) + u, n(f(l + 1), k) + u]), whole = (name, key, div, u, k = 0) => { if (!build.some(p => p.t === t)) return; const a = summary(build, lvl)[key], b = summary(build, { ...lvl, [t]: l + 1 })[key]; out.push([name, n(a / div, k) + u, n(b / div, k) + u]); };
  if (d.energy) { row('Energi', x => d.energy * (1 + ELVL * x), 1); whole('I hela bygget', 'energy', 1, ''); } if (t === 'motor') { row('Kraft', x => motorPower(x) / 1000, 1, ' kW'); whole('I hela bygget', 'power', 1000, ' kW', 1); }
  if (d.grip) row(surf === 'is' ? 'Fäste på is' : surf === 'sand' ? 'Fäste i sand' : 'Fäste på sten', x => d.grip[surf] * (1 + 0.06 * x) * 100); if (t === 'skida') row('Friktion', x => 3.5 * (1 - 0.12 * x), 1); if (t === 'svang') row('Vridkraft i luften', x => 100 * (1 + 0.18 * x), 0, ' %');
  if (t === 'slack') { row('Knuff', x => 420 * (1 + 0.12 * x), 0, ' N'); row('Drar energi', x => 3 * (1 - 0.06 * x), 1); } if (t === 'borr') row('Borrfart', x => 100 * (1 + 0.25 * x), 0, ' %'); if (t === 'fjader') row('Tål landning', x => 100 * (1.45 + 0.08 * x), 0, ' %'); if (t === 'vinge') row('Lyftkraft', x => 100 * (1 + 0.14 * x), 0, ' %'); if (t === 'paraply') row('Bromsar fallet', x => 100 * (1 + 0.12 * x), 0, ' %'); if (d.float) row('Bär i vatten', x => floats(t, x), 0, ' kg'); if (t === 'flakt') row('Drag', x => 95 * (1 + 0.14 * x), 0, ' N'); if (t === 'magnet') row('Dragkraft', x => 260 * (1 + 0.16 * x), 0, ' N'); if (t === 'sol') row('Laddar', x => 240 * (1 + 0.16 * x), 0, ' W'); if (out.length < 2) row('Tålighet', x => d.hp * (1 + 0.2 * x)); return out.slice(0, 2);
}
// Hela bygget spegelvänt eller flyttat. null om det inte får plats.
const FLIP = { kil: [3, 2, 1, 0], slack: [2, 1, 0, 3], borr: [2, 1, 0, 3], flakt: [2, 1, 0, 3] };
const mirror = b => b.map(p => ({ ...p, c: COLS - p.c - PARTS[p.t].w, rot: FLIP[p.t] ? FLIP[p.t][p.rot || 0] : p.rot || 0 }));
const shift = (b, dc, dr) => { const q = b.map(p => ({ ...p, c: p.c + dc, r: p.r + dr })); return q.every(p => p.c >= GRID.c0 && p.r >= GRID.r0 + (p.t === 'stol' ? 1 : 0) && p.c + PARTS[p.t].w <= GRID.c1 && p.r + PARTS[p.t].h <= GRID.r1) ? q : null; };
// Hur många kilo en del kan bära i vatten, utöver sin egen vikt. Badkaret är en båt, luften i däcken hjälper lite.
const floats = (t, l = 0) => { const d = PARTS[t]; return d.float ? d.float * (1 + 0.12 * l) : t === 'stol' ? 40 : d.kind === 'wheel' ? 2 + d.r * 14 : 0; };
const motorPower = l => 2000 * (1 + 0.13 * l);
const ELVL = 0.4; // så mycket mer energi per nivå

G.MS = Object.assign(G.MS || {}, { CELL, COLS, ROWS, MAXLVL, GRID, REACH, reach, setGrid, floats, PARTS, ORDER, START_INV, START_BUILD, PAINTS, PLANETS, PLANET_ORDER,
  gain, mirror, shift, upPrice: up, buyPrice: buy, cellsOf, headCells, occupancy, neighbours, supports, connected, fits, check, summary, motorPower, ELVL, key });
if (typeof module !== 'undefined') module.exports = G.MS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
