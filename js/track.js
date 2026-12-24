// Bygger en bana ur ett frö. Samma frö ger alltid samma bana.
(function (G) {
'use strict';
const MS = G.MS;
function rng(s) { s = (s * 7919 + 13) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Sorterna av hinder på varje värld. En sort som står flera gånger kommer oftare.
const POOL = {
  moon: ['roll', 'roll', 'crater', 'crater', 'kick', 'climb', 'wash', 'drop'], mars: ['roll', 'climb', 'climb', 'steps', 'kick', 'drop', 'wash', 'crater'], europa: ['roll', 'roll', 'climb', 'crack', 'crack', 'kick', 'drop', 'crater'],
  io: ['lava', 'lava', 'gejser', 'gejser', 'gejlava', 'climb', 'steps', 'roll', 'drop'], djungel: ['svamp', 'svamphal', 'svamp', 'bro', 'bro', 'gyttja', 'gyttja', 'roll', 'climb', 'kick'],
  titan: ['sjo', 'sjo', 'sjo', 'roll', 'roll', 'kick', 'drop', 'climb', 'wash'], balte: ['gap', 'gap', 'gap', 'bandgap', 'krangap', 'crater', 'steps', 'wash', 'roll', 'climb']
};
// Block, stenar: var de börjar, hur tätt de står och hur hårt man måste köra på dem.
const BLOCK = { moon: [9999, 0, 0], mars: [150, 62, 430], europa: [70, 34, 360], io: [130, 66, 430], djungel: [110, 58, 330], titan: [9999, 0, 0], balte: [120, 60, 300] }, ROCK = { moon: 1, mars: 1, io: 1, balte: 1 };

// plan: egen lista med former, för provbanan i verkstaden. endless: ingen mållinje, allt svårare och allt längre mellan batterierna.
function makeTrack(id, seed, len, plan, endless) {
  const P = MS.PLANETS[id], R = rng(seed || P.seed); len = len || P.len;
  const pts = [[-9, 8], [-8.4, 0]]; let x = -8.4, y = 0;
  const put = (nx, ny) => { pts.push([nx, ny]); x = nx; y = ny; };
  const ease = (w, h) => { const n = Math.max(2, Math.round(w / 0.5)), x0 = x, y0 = y; for (let i = 1; i <= n; i++) { const t = i / n; put(x0 + w * t, y0 + h * (1 - Math.cos(Math.PI * t)) / 2); } };
  const flat = w => ease(w, 0);
  const kicks = [], cracks = [], zones = [], geysers = [], bounce = [], bridges = [], pits = [], belts = [], mags = [];
  const hole = (w, dy, dep) => { const a = x, ya = y; put(x + 0.25, y - dep); put(x + w - 0.5, y); put(x + 0.25, ya + dy); pits.push({ a, b: x, ya, yb: y }); };
  const ramp = (w, h) => { const x0 = x, y0 = y; for (let i = 1; i <= 12; i++) { const t = i / 12; put(x0 + w * t, y0 + h * t * t); } kicks.push(x); };
  const S = {
    roll(d) { const w = 11 + R() * 9, h = (0.9 + 2.4 * d) * (0.7 + 0.6 * R()); ease(w * 0.5, h); ease(w * (0.4 + 0.3 * R()), -h * (0.7 + 0.6 * R())); },
    climb(d) { const h = 3.5 + 6.5 * d, sl = 0.42 + 0.4 * d, w = h * 1.57 / sl; ease(w, h); flat(3); ease(w * 1.05, -h * (0.75 + 0.4 * R())); },
    drop(d) { const h = 4 + 5 * d; ease(h * 2.6, -h); flat(3); ease(h * 2.8, h * 0.8); },
    crater(d) { const dep = 1 + 1.7 * d, r = Math.max(3.4, (dep + 0.45) * 1.57 / (0.52 + 0.3 * d)); ease(1.8, 0.45); ease(r, -dep - 0.45); ease(r, dep + 0.45); ease(1.8, -0.45); },
    kick(d) { const w = 7, h = 1.1 + 1.1 * d, x0 = x, y0 = y; for (let i = 1; i <= 14; i++) { const t = i / 14; put(x0 + w * t, y0 + h * t * t); } kicks.push(x); put(x + 0.5, y - h * 0.85); ease(13, -0.8 - 1.8 * d); flat(4); },
    wash(d) { const n = 5 + Math.floor(R() * 4), a = 0.16 + 0.2 * d; for (let i = 0; i < n; i++) { ease(1.2, a); ease(1.2, -a); } },
    steps(d) { const n = 3 + Math.floor(R() * 3), h = 0.13 + 0.12 * d; for (let i = 0; i < n; i++) { put(x + 0.1, y + h); put(x + 1.7, y); } ease(9, -h * n); },
    crack(d) { const w = 1 + 1.3 * d; flat(4); cracks.push([x, w]); put(x + 0.15, y - 2.6); put(x + w - 0.3, y); put(x + 0.15, y + 2.6); flat(4); },
    // Io: lava att köra igenom fort, och gejsrar som slungar upp bilen, ibland över lavan.
    lava(d) { const w = 4 + 4.5 * d, h = 0.42 + 0.2 * d, y0 = y; flat(2); const a = x; ease(1.9, -h); flat(w); ease(1.9, h); zones.push({ k: 'lava', a: a + 0.4, b: x - 0.4, y: y0 - 0.13 }); flat(2.5); },
    gejser(d) { flat(4); geysers.push({ x, y, w: 1.7, h: 5 + 2.5 * d }); flat(4); ease(9, -0.8 - 2 * d); flat(5); },
    gejlava(d) { flat(3.5); geysers.push({ x, y, w: 1.7, h: 5.5 + 2.5 * d }); flat(2); this.lava(Math.min(1.2, d + 0.35)); flat(3); },
    // Lyra: svampar som studsar bilen, hängbroar och gyttja.
    svamp(d) { flat(4); const n = R() < 0.35 ? 2 : 1; for (let i = 0; i < n; i++) { bounce.push({ x, y, r: 1.15, v: 5.6 + 2 * d }); flat(7.5 + 2 * d); } ease(7, -0.6 - 1.2 * d); flat(2); },
    svamphal(d) { const h = 1.5 + 1.3 * d; ease(h * 2.6, -h); flat(1.6); bounce.push({ x, y, r: 1.25, v: 6.2 + 1.8 * d }); flat(1.6); ease(h * 3, h * 0.9); flat(3); },
    bro(d) { const w = 9 + 9 * d; flat(3); const a = x, ya = y; hole(w, 0, 6 + 2 * d); bridges.push({ a, b: x, y: ya, n: Math.round(w / 0.85) }); pits.pop(); flat(4); },
    gyttja(d) { const w = 6 + 8 * d, h = 0.34 + 0.24 * d, y0 = y; flat(1.5); const a = x; ease(2.4, -h); const n = Math.round(w / 3); for (let i = 0; i < n; i++) { ease(w / n / 2, 0.08); ease(w / n / 2, -0.08); } ease(2.4, h); zones.push({ k: 'gyttja', a: a + 0.4, b: x - 0.4, y: y0 - 0.06 }); flat(2.5); },
    // Titan: sjöar man kan flyta över, hoppa in i eller köra igenom på botten.
    sjo(d) { const w = 6 + 13 * d, h = 1.15 + 0.95 * d, s = h * 1.57 / 0.44, y0 = y; flat(2); const a = x; ease(s, -h); flat(w * 0.5); ease(3, 0.2); ease(3, -0.2); flat(w * 0.5); ease(s, h); zones.push({ k: 'sjo', a: a + 0.6, b: x - 0.6, y: y0 - 0.3 }); flat(4); },
    // Skrotbältet: hål rakt ut i rymden. Rullband ger fart före hoppet och magnetkranar lyfter bilen över de längsta.
    // Med så lite tyngd räcker en svag ramp långt. Före varje hål finns en raksträcka att landa och sikta på.
    gap(d) { flat(9); ramp(6, 0.34 + 0.2 * d); hole(3 + 4 * d, -0.8 - 0.7 * d, 11); flat(7); ease(4, 0.5); flat(2); },
    bandgap(d) { flat(5); belts.push({ a: x, b: x + 9, y }); flat(9); ramp(6, 0.42 + 0.25 * d); hole(5 + 5 * d, -1 - 0.9 * d, 11); flat(9); ease(4, 0.6); flat(2); },
    krangap(d) { flat(9); ramp(6, 0.4 + 0.2 * d); const x0 = x, y0 = y; hole(6 + 4.5 * d, -0.7 - 0.7 * d, 11); mags.push({ x: x0 + (x - x0) * 0.55, y: y0 + 4.6, r: 5.2 }); flat(8); ease(4, 0.5); flat(2); }
  };
  const pool = POOL[id], EVERY = 400;
  if (plan) { flat(14); for (const [s, d] of plan) { S[s](d); flat(3.5); } flat(6); len = x; } else { flat(15); S.roll(0); flat(3); }
  const stops = plan ? [] : endless ? Array.from({ length: Math.floor(len / EVERY) }, (_, i) => (i + 1) * EVERY) : [0.25, 0.5, 0.75, 1].map(f => len * f), wrecks = []; let last = '';
  for (let k = 0; k < stops.length; k++) {
    while (x < stops[k] - 34) {
      const d = endless ? Math.min(P.d1 + 0.1, P.d0 + x / 2600) : P.d0 + (P.d1 - P.d0) * (x / len);
      let s; do s = pool[Math.floor(R() * pool.length)]; while (s === last);
      last = s; S[s](d); flat(1 + R() * 3);
      if (Math.abs(y) > 11) ease(20, -y * 0.5);
    }
    const rest = stops[k] - 8 - x; if (rest > 4) { const h = Math.min(1.6, rest * 0.12); ease(rest / 2, h); ease(rest / 2, -h); } else if (rest > 0) flat(rest);
    flat(16); if (!endless && k < 3) wrecks.push(stops[k]);
  }
  if (plan) flat(60); else for (let i = 0; i < 4; i++) S.roll(0.3);
  put(x + 0.5, y + 9);

  // gAt är marken som den ser ut. hAt är vägen man kör på: broar och hopp räknas som mark att sikta på.
  const gAt = X => { let a = 0, b = pts.length - 1; if (X <= pts[0][0]) return pts[0][1]; if (X >= pts[b][0]) return pts[b][1]; while (b - a > 1) { const m = (a + b) >> 1; if (pts[m][0] <= X) a = m; else b = m; } const p = pts[a], q = pts[b]; return q[0] === p[0] ? q[1] : p[1] + (q[1] - p[1]) * (X - p[0]) / (q[0] - p[0]); };
  const over = pits.concat(bridges.map(b => ({ a: b.a, b: b.b, ya: b.y, yb: b.y, sag: 0.05 * (b.b - b.a) }))).sort((p, q) => p.a - q.a), hAt = X => { if (over.length) { let i = 0, j = over.length; while (i < j) { const m = (i + j) >> 1; if (over[m].b < X) i = m + 1; else j = m; } const o = over[i]; if (o && X > o.a) { const t = (X - o.a) / (o.b - o.a); return o.ya + (o.yb - o.ya) * t - (o.sag || 0) * 4 * t * (1 - t); } } return gAt(X); };
  const busy = zones.concat(over, belts, geysers.map(g => ({ a: g.x - 3, b: g.x + 4 })), bounce.map(g => ({ a: g.x - 3, b: g.x + 5 }))), inZone = X => busy.some(z => X > z.a - 3 && X < z.b + 3.5);
  const nearStop = X => stops.some(s => Math.abs(X - s) < 7), nearCrack = X => cracks.some(c => X > c[0] - 6 && X < c[0] + c[1] + 5);
  const calm = X => Math.abs(hAt(X + 1.2) - hAt(X - 1.2)) < 0.4 && !nearStop(X) && !nearCrack(X) && !inZone(X) && !kicks.some(k => X > k - 9 && X < k + 14);

  const run = X => calm(X) && hAt(X) - hAt(X - 10) < 1.3 && hAt(X) - hAt(X - 5) < 0.8; // block får bara stå där man hinner ta fart
  const coins = [], cells = [], blocks = [], rocks = [], finds = []; const more = { zones, geysers, bounce, bridges, pits, belts, mags, gAt, endless: !!endless, stops }; if (plan) { if (BLOCK[id][2]) blocks.push({ x: len - 6, y: hAt(len - 6), w: 0.55, h: 1.7, hp: 100, tough: BLOCK[id][2], v: 0.5 }); return { id, seed: 0, len, pts, hAt, wrecks, coins, cells, blocks, rocks, finds, storms: [], kicks, cracks, ...more }; }
  for (let X = 14; X < len - 6; X += 20 + R() * 12) { const n = 4 + Math.floor(R() * 3), arc = R() < 0.4 ? 1.1 : 0; for (let i = 0; i < n; i++) { const cx = X + i * 1.3; coins.push({ x: cx, y: hAt(cx) + 0.85 + arc * Math.sin(Math.PI * (i + 0.5) / n) }); } }
  for (const k of kicks) for (let i = 0; i < 5; i++) coins.push({ x: k + 1 + i * 1.5, y: hAt(k) + 1.3 + Math.sin(Math.PI * (i + 1) / 6) * 0.9 });
  for (const g of geysers) for (let i = 0; i < 4; i++) coins.push({ x: g.x + 0.6 + i * 1.1, y: hAt(g.x) + 2.6 + i * 0.7 }); for (const g of bounce) for (let i = 0; i < 4; i++) coins.push({ x: g.x + 1 + i * 1.3, y: g.y + 2 + Math.sin(Math.PI * (i + 1) / 5) * 0.9 });
  for (let X = 95; X < len - 30; X += (118 + R() * 24) * (endless ? 1 + X / 1500 : 1)) { let c = X; while (nearStop(c) || nearCrack(c) || pits.some(q => c > q.a - 2 && c < q.b + 2)) c += 3; cells.push({ x: c, y: hAt(c) + 1.05 }); }
  const bl = BLOCK[id];
  for (let X = bl[0]; X < len - 20; X += bl[1] * (0.7 + 0.6 * R())) { let c = X; while (c < X + 26 && !run(c)) c += 1; if (run(c)) blocks.push({ x: c, y: hAt(c), w: 0.55, h: 1.5 + R() * 0.9, hp: 100, tough: bl[2], v: R() }); }
  if (ROCK[id]) for (let X = 60; X < len - 20; X += 55 + R() * 40) { let c = X; while (c < X + 26 && !calm(c)) c += 1; if (calm(c)) for (let i = 0; i < 3; i++) rocks.push({ x: c + i * 0.55, y: hAt(c + i * 0.55) + 0.3, r: 0.14 + R() * 0.12, v: R() }); }
  const storms = (endless ? [] : P.storms || []).map(s => [s[0] * len, s[1] * len]);
  coins.sort((a, b) => a.x - b.x);
  // Samlarsaker: fyra per bana, högt upp. De syns från marken men nås bara med ett hopp eller ett högt bygge.
  if (!endless) { const F = rng((seed || P.seed) * 31 + 5); for (let i = 0; i < 4; i++) { const c = len * (0.13 + 0.22 * i) + F() * len * 0.09, k = kicks.filter(q => Math.abs(q - c) < 45 && !nearStop(q + 5) && !finds.some(f => Math.abs(f.x - q) < 25)).sort((a, b) => Math.abs(a - c) - Math.abs(b - c))[0]; if (k) finds.push({ i, x: k + 5.2, y: hAt(k) + (id === 'mars' ? 2.2 : 2.6) }); else { let b = c; for (let q = c - 14; q < c + 14; q += 0.5) if (!nearStop(q) && !inZone(q) && hAt(q) > hAt(b)) b = q; finds.push({ i, x: b, y: hAt(b) + 2.3 }); } } }
  return { id, seed: seed || P.seed, len, pts, hAt, wrecks, coins, cells, blocks, rocks, finds, storms, kicks, cracks, ...more };
}
// Provbanan visar lite av det som är särskilt för världen.
const PROV = { io: ['lava', 'gejser'], djungel: ['svamp', 'gyttja'], titan: ['sjo', 'kick'], balte: ['bandgap', 'crater'] };
const testTrack = id => { const q = PROV[id], t = makeTrack(id, 1, 0, q ? [['wash', 0.2], ['roll', 0.4], [q[0], 0.3], ['climb', 0.35], [q[1], 0.3]] : [['wash', 0.2], ['roll', 0.4], ['kick', 0.25], ['climb', 0.35], ['steps', 0.5], ['crater', 0.5]]); t.len = Math.floor(t.len); t.finds = []; t.wrecks = []; return t; };
// Oändlig bana: samma varje gång, så att rekordet går att jaga. Slutar i praktiken aldrig.
const ENDLESS = 6000, endlessTrack = id => makeTrack(id, MS.PLANETS[id].seed * 3 + 77, ENDLESS, null, true);
// Dagens bana: ny varje dag. n = hur många världar man har öppnat, men alltid minst tre att välja på.
function daily(date, open = 3) {
  const n = date.getFullYear() * 372 + date.getMonth() * 31 + date.getDate();
  const id = MS.PLANET_ORDER[n % Math.max(3, Math.min(open, MS.PLANET_ORDER.length))];
  return { key: date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate(), id, seed: 1000 + n };
}
Object.assign(MS, { rng, makeTrack, endlessTrack, ENDLESS, testTrack, daily });
if (typeof module !== 'undefined') module.exports = MS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
