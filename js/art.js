// All grafik ritas här i kod. Varje del ritas en gång till en sprite och återanvänds sedan.
(function (G) {
'use strict';
const MS = G.MS, { PARTS, PAINTS } = MS, OL = '#231a2b', T = Math.PI * 2;
const PAD = 0.4; // luft runt varje sprite, i rutor

const path = (g, pts, close = true) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (close) g.closePath(); };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, T); };
const outline = (g, w = 0.065) => { g.strokeStyle = OL; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); };
// Fyllning med skugga nertill och ljus upptill, klippt till formen.
function solid(g, make, fill, box, w) {
  const [x, y, bw, bh] = box; make(); g.fillStyle = fill; g.fill(); g.save(); g.clip();
  g.fillStyle = 'rgba(40,10,60,.24)'; g.fillRect(x - 1, y + bh * 0.66, bw + 2, bh);
  g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x - 1, y - 0.02, bw + 2, bh * 0.13 + 0.02);
  g.restore(); make(); outline(g, w);
}
const box = (g, x, y, w, h, r, fill, lw) => solid(g, () => rr(g, x, y, w, h, r), fill, [x, y, w, h], lw);
const bolt = (g, x, y, r = 0.045) => { circ(g, x, y, r); g.fillStyle = '#efe3cf'; g.fill(); g.lineWidth = 0.03; g.strokeStyle = OL; g.stroke(); };
const rust = (g, x, y, r) => { g.fillStyle = 'rgba(176,84,38,.75)'; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * T, q = r * (0.7 + 0.35 * Math.sin(i * 2.7 + x * 9)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8); } g.fill(); };
const weld = (g, x1, y1, x2, y2) => { const n = 5; g.strokeStyle = '#ffcf87'; g.lineWidth = 0.035; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; g.moveTo(x - 0.03, y - 0.035); g.lineTo(x + 0.03, y + 0.035); } g.stroke(); };
function tube(g, pts, w, col, hi = 'rgba(255,255,255,.38)') {
  g.lineCap = g.lineJoin = 'round'; const go = (c, lw, o = 0) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] - o, p[1] - o) : g.moveTo(p[0] - o, p[1] - o)); g.stroke(); };
  go(OL, w + 0.11); go(col, w); go(hi, w * 0.25, w * 0.18);
}
const text = (g, s, x, y, size, col, font = 'Stencil') => { g.font = `${Math.round(size * 100) / 100}px ${font}, sans-serif`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };

const DRAW = {
  stol(g, pal) { // badkaret; föraren ritas bakom
    for (const x of [0.36, 1.64]) { g.beginPath(); g.moveTo(x - 0.12, 0.84); g.quadraticCurveTo(x - 0.16, 1.04, x - 0.02, 1); g.quadraticCurveTo(x + 0.14, 1.03, x + 0.12, 0.84); g.fillStyle = '#c9913a'; g.fill(); outline(g, 0.055); }
    const body = () => { g.beginPath(); g.moveTo(0.05, 0.2); g.bezierCurveTo(0.08, 0.75, 0.2, 0.93, 0.5, 0.93); g.lineTo(1.5, 0.93); g.bezierCurveTo(1.8, 0.93, 1.92, 0.75, 1.95, 0.2); g.closePath(); };
    solid(g, body, '#fbf4e4', [0, 0.2, 2, 0.75]); body(); g.save(); g.clip();
    g.fillStyle = pal.a; g.fillRect(0, 0.5, 2, 0.17); g.fillStyle = pal.b; g.fillRect(0, 0.63, 2, 0.05); rust(g, 0.33, 0.86, 0.11); rust(g, 1.72, 0.42, 0.06); g.restore(); body(); outline(g);
    text(g, '07', 1.34, 0.59, 0.3, OL);
    box(g, -0.03, 0.12, 2.06, 0.14, 0.07, '#ffffff', 0.06);
    tube(g, [[1.86, 0.12], [1.86, -0.12], [2.05, -0.12], [2.05, 0]], 0.08, '#d9a441');
    circ(g, 1.72, -0.02, 0.07); g.fillStyle = '#e2574c'; g.fill(); outline(g, 0.045);
  },
  ram(g, pal) {
    const a = 0.11, b = 0.89; tube(g, [[a, a], [b, b]], 0.09, '#8f8a9c'); tube(g, [[b, a], [a, b]], 0.09, '#8f8a9c');
    tube(g, [[a, a], [b, a], [b, b], [a, b], [a, a]], 0.13, pal.a);
    g.save(); g.translate(0.5, 0.5); g.rotate(0.08); box(g, -0.2, -0.17, 0.4, 0.34, 0.04, '#b9a58a', 0.045); rust(g, 0.08, 0.06, 0.09); for (const [x, y] of [[-0.14, -0.11], [0.14, -0.11], [-0.14, 0.11], [0.14, 0.11]]) bolt(g, x, y, 0.03); g.restore();
    weld(g, 0.2, a, 0.42, a); weld(g, b, 0.55, b, 0.8);
  },
  kil(g, pal) {
    const p = [[0.1, 0.12], [0.9, 0.9], [0.1, 0.9]]; path(g, [[0.16, 0.24], [0.76, 0.84], [0.16, 0.84]]); g.fillStyle = '#b9a58a'; g.fill(); rust(g, 0.3, 0.72, 0.12);
    tube(g, [...p, p[0]], 0.13, pal.a); bolt(g, 0.28, 0.5); bolt(g, 0.5, 0.74); weld(g, 0.3, 0.9, 0.6, 0.9);
  },
  batteri(g, pal, o) {
    box(g, 0.2, 0.02, 0.17, 0.16, 0.03, '#d9584a', 0.05); box(g, 0.63, 0.02, 0.17, 0.16, 0.03, '#4c5a78', 0.05);
    box(g, 0.05, 0.14, 0.9, 0.82, 0.08, '#6d4a86'); box(g, 0.05, 0.14, 0.9, 0.2, 0.07, '#f0b53c', 0.05);
    text(g, '+', 0.28, 0.25, 0.24, OL); text(g, '–', 0.72, 0.25, 0.24, OL);
    path(g, [[0.55, 0.4], [0.32, 0.7], [0.48, 0.7], [0.42, 0.92], [0.68, 0.6], [0.52, 0.6]]); g.fillStyle = '#ffd95a'; g.fill(); outline(g, 0.045); rust(g, 0.86, 0.86, 0.07);
  },
  motor(g) {
    tube(g, [[0.2, 0.3], [0.2, 0.04], [0.04, -0.08]], 0.11, '#8f8a9c'); tube(g, [[0.42, 0.3], [0.42, 0.02], [0.28, -0.1]], 0.11, '#8f8a9c');
    box(g, 0.05, 0.2, 0.9, 0.76, 0.09, '#d9503f');
    g.strokeStyle = 'rgba(60,10,30,.5)'; g.lineWidth = 0.045; g.beginPath(); for (let y = 0.34; y < 0.9; y += 0.125) { g.moveTo(0.12, y); g.lineTo(0.5, y); } g.stroke();
    circ(g, 0.7, 0.6, 0.2); g.fillStyle = '#f6e6c4'; g.fill(); outline(g, 0.05); circ(g, 0.7, 0.6, 0.06); g.fillStyle = OL; g.fill(); rust(g, 0.15, 0.88, 0.08); bolt(g, 0.87, 0.29); 
  },
  fjader(g, pal) {
    box(g, 0.08, 0.0, 0.84, 0.17, 0.05, pal.a, 0.055); const n = 5, pts = []; for (let i = 0; i <= n * 2; i++) pts.push([i % 2 ? 0.78 : 0.22, 0.2 + i * 0.6 / (n * 2)]);
    tube(g, pts, 0.075, '#cfd3dc'); box(g, 0.2, 0.82, 0.6, 0.15, 0.05, '#7c7789', 0.055);
  },
  svang(g) { // tvättmaskin, trumman ritas separat
    box(g, 0.04, 0.04, 0.92, 0.92, 0.08, '#f4f2ee'); g.fillStyle = '#9fb7c9'; g.fillRect(0.1, 0.1, 0.8, 0.13); g.strokeStyle = OL; g.lineWidth = 0.035; g.strokeRect(0.1, 0.1, 0.8, 0.13);
    circ(g, 0.77, 0.165, 0.045); g.fillStyle = '#e2574c'; g.fill(); circ(g, 0.6, 0.165, 0.04); g.fillStyle = '#ffd95a'; g.fill();
    circ(g, 0.5, 0.59, 0.31); g.fillStyle = '#b8bcc9'; g.fill(); outline(g, 0.055); circ(g, 0.5, 0.59, 0.23); g.fillStyle = '#2d4258'; g.fill(); outline(g, 0.04); rust(g, 0.12, 0.9, 0.07);
  },
  slack(g) { // knuffar åt höger, munstycket pekar åt vänster
    tube(g, [[0.24, 0.32], [0.06, 0.32], [0.02, 0.5]], 0.07, '#3a3344'); path(g, [[0.1, 0.42], [-0.16, 0.26], [-0.16, 0.74], [0.1, 0.58]]); g.fillStyle = '#3a3344'; g.fill(); outline(g, 0.05);
    box(g, 0.2, 0.2, 0.76, 0.6, 0.26, '#e2453a'); g.save(); rr(g, 0.2, 0.2, 0.76, 0.6, 0.26); g.clip(); g.fillStyle = '#fbf4e4'; g.fillRect(0.44, 0.2, 0.26, 0.6); g.fillStyle = 'rgba(40,10,60,.18)'; g.fillRect(0.44, 0.6, 0.26, 0.2); g.restore(); rr(g, 0.2, 0.2, 0.76, 0.6, 0.26); outline(g);
    path(g, [[0.5, 0.38], [0.66, 0.5], [0.5, 0.62]]); g.fillStyle = '#e2453a'; g.fill(); box(g, 0.3, 0.05, 0.3, 0.1, 0.04, '#3a3344', 0.045);
  },
  borr(g, pal, o) { // pekar åt höger, spiralen ritas separat
    box(g, 0.02, 0.16, 0.5, 0.68, 0.08, '#edb93f'); g.fillStyle = OL; for (let i = 0; i < 3; i++) { path(g, [[0.07 + i * 0.15, 0.7], [0.15 + i * 0.15, 0.7], [0.1 + i * 0.15, 0.84], [0.02 + i * 0.15, 0.84]]); g.fill(); }
    bolt(g, 0.13, 0.28); bolt(g, 0.4, 0.28); box(g, 0.5, 0.1, 0.12, 0.8, 0.04, '#7c7789', 0.055); drillBit(g, 0);
  },
  last(g) {
    box(g, 0.06, 0.03, 0.88, 1.93, 0.12, '#a9dcd2'); g.strokeStyle = OL; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0.06, 0.66); g.lineTo(0.94, 0.66); g.stroke();
    box(g, 0.16, 0.3, 0.09, 0.26, 0.04, '#f4f2ee', 0.04); box(g, 0.16, 0.78, 0.09, 0.5, 0.04, '#f4f2ee', 0.04);
    g.save(); g.translate(0.6, 1.45); g.rotate(-0.12); box(g, -0.25, -0.17, 0.5, 0.34, 0.03, '#fff6d8', 0.04); text(g, 'ÖMT', 0, 0.02, 0.2, '#c23b2e'); g.restore();
    box(g, 0.5, 0.2, 0.16, 0.16, 0.02, '#ffd95a', 0.035); box(g, 0.7, 0.35, 0.12, 0.14, 0.02, '#f285a2', 0.035); rust(g, 0.85, 1.85, 0.09);
  },
  latt(g) {
    const c = 0.5, r = 0.5; circ(g, c, c, r - 0.02); g.fillStyle = '#3d3447'; g.fill(); outline(g, 0.05); circ(g, c, c, 0.36); g.fillStyle = 'rgba(255,255,255,.0)'; g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(); g.restore();
    circ(g, c, c, 0.36); g.strokeStyle = OL; g.lineWidth = 0.09; g.stroke(); circ(g, c, c, 0.36); g.strokeStyle = '#d8dbe4'; g.lineWidth = 0.045; g.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * T; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * 0.35, c + Math.sin(a) * 0.35); g.strokeStyle = OL; g.lineWidth = 0.065; g.stroke(); g.strokeStyle = '#d8dbe4'; g.lineWidth = 0.032; g.stroke(); }
    circ(g, c, c, 0.1); g.fillStyle = '#e2574c'; g.fill(); outline(g, 0.045); circ(g, c, c, 0.43); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 0.035; g.stroke();
  },
  grov(g) {
    const c = 1, r = 1.0; g.fillStyle = OL; for (let i = 0; i < 16; i++) { g.save(); g.translate(c, c); g.rotate(i / 16 * T); path(g, [[-0.1, -r - 0.03], [0.09, -r - 0.03], [0.15, -r + 0.2], [-0.16, -r + 0.2]]); g.fillStyle = '#3d3447'; g.fill(); outline(g, 0.05); g.restore(); }
    circ(g, c, c, r - 0.09); g.fillStyle = '#453b50'; g.fill(); outline(g, 0.06); circ(g, c, c, 0.76); g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 0.05; g.stroke();
    circ(g, c, c, 0.56); g.fillStyle = '#edb93f'; g.fill(); outline(g, 0.065); circ(g, c, c, 0.42); g.fillStyle = '#c98e24'; g.fill(); outline(g, 0.045);
    for (let i = 0; i < 6; i++) { const a = i / 6 * T; bolt(g, c + Math.cos(a) * 0.3, c + Math.sin(a) * 0.3, 0.055); } circ(g, c, c, 0.14); g.fillStyle = '#6b6478'; g.fill(); outline(g, 0.05); rust(g, 1.35, 1.2, 0.1);
  },
  dubb(g) {
    const c = 0.5; for (let i = 0; i < 14; i++) { g.save(); g.translate(c, c); g.rotate(i / 14 * T); path(g, [[-0.045, -0.48], [0, -0.63], [0.045, -0.48]]); g.fillStyle = '#e8ecf4'; g.fill(); outline(g, 0.035); g.restore(); }
    circ(g, c, c, 0.5); g.fillStyle = '#3d3447'; g.fill(); outline(g, 0.05); circ(g, c, c, 0.29); g.fillStyle = '#8fb8d6'; g.fill(); outline(g, 0.05); for (let i = 0; i < 5; i++) { const a = i / 5 * T; circ(g, c + Math.cos(a) * 0.17, c + Math.sin(a) * 0.17, 0.05); g.fillStyle = OL; g.fill(); } circ(g, c, c, 0.07); g.fillStyle = '#f4f2ee'; g.fill(); outline(g, 0.035);
    circ(g, c, c, 0.41); g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 0.04; g.stroke();
  },
  skida(g, pal) { // ligger längst ner i rutan
    tube(g, [[0.5, 0.1], [0.34, 0.68]], 0.08, '#8f8a9c'); tube(g, [[0.5, 0.1], [0.7, 0.68]], 0.08, '#8f8a9c'); circ(g, 0.5, 0.12, 0.09); g.fillStyle = '#e2574c'; g.fill(); outline(g, 0.045);
    const s = () => { g.beginPath(); g.moveTo(-0.12, 0.68); g.lineTo(0.92, 0.68); g.quadraticCurveTo(1.12, 0.66, 1.26, 0.44); g.quadraticCurveTo(1.32, 0.5, 1.3, 0.56); g.quadraticCurveTo(1.18, 0.86, 0.96, 0.86); g.lineTo(-0.08, 0.86); g.closePath(); };
    solid(g, s, pal.a, [-0.12, 0.6, 1.4, 0.28], 0.055); g.strokeStyle = '#fbf4e4'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0.05, 0.77); g.lineTo(0.85, 0.77); g.stroke();
  }
};
function drillBit(g, ph) {
  const s = () => path(g, [[0.62, 0.16], [1.28, 0.5], [0.62, 0.84]]); s(); g.fillStyle = '#c3c9d6'; g.fill(); g.save(); g.clip(); g.strokeStyle = '#6f7690'; g.lineWidth = 0.07;
  for (let i = -1; i < 5; i++) { const x = 0.62 + ((i + ph) * 0.18); g.beginPath(); g.moveTo(x, 0.95); g.lineTo(x + 0.18, 0.05); g.stroke(); } g.restore(); s(); outline(g, 0.055);
}

const cache = new Map(); let SC = 96;
function sprite(t, rot = 0, paint = 'mint', dmg = 0, S = SC) {
  const k = t + rot + paint + dmg + S; let c = cache.get(k); if (c) return c;
  const d = PARTS[t], w = d.w + PAD * 2, h = d.h + PAD * 2; c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
  const g = c.getContext('2d'); g.scale(S, S); g.translate(PAD, PAD);
  if (rot) { g.translate(0.5, 0.5); g.rotate(rot * Math.PI / 2); g.translate(-0.5, -0.5); }
  DRAW[t](g, PAINTS[paint] || PAINTS.mint, {});
  if (dmg) { // sprickor
    const R = MS.rng(t.length * 31 + dmg); g.lineCap = 'round'; for (let i = 0; i < dmg * 2; i++) { let x = d.w * (0.2 + 0.6 * R()), y = d.h * (0.2 + 0.6 * R()), a = R() * T; const p = [[x, y]]; for (let j = 0; j < 4; j++) { a += (R() - 0.5) * 1.6; x += Math.cos(a) * 0.15; y += Math.sin(a) * 0.15; p.push([x, y]); } path(g, p, false); g.strokeStyle = OL; g.lineWidth = 0.06; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.015; g.stroke(); }
  }
  c.S = S; cache.set(k, c); return c;
}

// Föraren: skrothandlare med dykarhjälm i mässing. Origo i badkarets mitt, y neråt, i rutor.
function driver(g, o) {
  const { lean = 0, bob = 0, blink = 0, hurt = 0, gas = 0, look = 0 } = o; g.save();
  g.save(); g.translate(-0.28, -0.25); g.rotate(lean * 0.6);
  const torso = () => { g.beginPath(); g.moveTo(-0.3, 0.4); g.lineTo(-0.27, -0.3); g.quadraticCurveTo(0, -0.46, 0.24, -0.28); g.lineTo(0.3, 0.4); g.closePath(); }; solid(g, torso, '#c65f7e', [-0.3, -0.4, 0.6, 0.8]);
  g.strokeStyle = '#8a3b57'; g.lineWidth = 0.09; g.beginPath(); g.moveTo(0.05, -0.34); g.lineTo(0.08, 0.4); g.stroke(); box(g, -0.2, 0.02, 0.19, 0.17, 0.02, '#edb93f', 0.035);
  // arm till ratten
  g.lineCap = 'round'; const hx = 0.72 + gas * 0.05, hy = -0.08; for (const [c, w] of [[OL, 0.24], ['#c65f7e', 0.14]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0.08, -0.16); g.quadraticCurveTo(0.34, 0.14, hx - 0.06, hy); g.stroke(); }
  circ(g, hx, hy, 0.105); g.fillStyle = '#6b4a33'; g.fill(); outline(g, 0.05);
  // hjälm
  g.translate(0.02, -0.66 + bob); g.rotate(-lean * 0.4 + hurt * 0.2); box(g, -0.26, 0.25, 0.52, 0.12, 0.05, '#a86c26', 0.055);
  solid(g, () => circ(g, 0, 0, 0.35), '#dea044', [-0.35, -0.35, 0.7, 0.7]); for (let i = 0; i < 7; i++) { const a = -2.9 + i * 0.42; bolt(g, Math.cos(a) * 0.285, Math.sin(a) * 0.285, 0.022); }
  box(g, -0.1, -0.45, 0.2, 0.12, 0.04, '#a86c26', 0.05); circ(g, -0.26, 0.05, 0.09); g.fillStyle = '#a86c26'; g.fill(); outline(g, 0.045);
  circ(g, 0.11, 0.0, 0.225); g.fillStyle = '#a86c26'; g.fill(); outline(g, 0.05); circ(g, 0.11, 0, 0.17); g.fillStyle = '#f2c39b'; g.fill(); g.save(); g.clip();
  g.fillStyle = OL; for (const ex of [0.09, 0.2]) { if (blink || hurt > 0.4) { g.fillRect(ex - 0.03, -0.045, 0.06, 0.022); } else { circ(g, ex + look * 0.015, -0.035, 0.024); g.fill(); } }
  g.fillStyle = '#8a4a24'; g.beginPath(); g.ellipse(0.08, 0.075, 0.085, 0.045, 0.25, 0, T); g.ellipse(0.2, 0.075, 0.085, 0.045, -0.25, 0, T); g.fill(); circ(g, 0.15, 0.025, 0.035); g.fillStyle = '#e59d76'; g.fill();
  g.fillStyle = 'rgba(255,255,255,.45)'; path(g, [[0.0, -0.16], [0.08, -0.17], [-0.02, 0.1], [-0.08, 0.06]]); g.fill();
  if (hurt > 0.3) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 0.018; g.beginPath(); g.moveTo(0.14, -0.16); g.lineTo(0.1, -0.05); g.lineTo(0.17, 0.02); g.lineTo(0.13, 0.12); g.moveTo(0.1, -0.05); g.lineTo(0, -0.01); g.stroke(); } g.restore();
  circ(g, 0.11, 0, 0.17); outline(g, 0.035); g.restore();
  // ratt
  tube(g, [[0.74, 0], [0.5, -0.33]], 0.06, '#3a3344'); g.save(); g.translate(0.48, -0.35); g.rotate(-0.9 + lean); g.beginPath(); g.ellipse(0, 0, 0.24, 0.06, 0, 0, T); g.strokeStyle = OL; g.lineWidth = 0.12; g.stroke(); g.strokeStyle = '#6b4a33'; g.lineWidth = 0.055; g.stroke(); g.restore();
  g.restore();
}
function drum(g, a) { g.save(); g.translate(0.5, 0.59); g.rotate(a); g.fillStyle = '#7fb4cf'; g.beginPath(); g.arc(0, 0, 0.2, 0.3, 2.6); g.fill(); g.fillStyle = '#f285a2'; circ(g, 0.07, 0.06, 0.055); g.fill(); g.fillStyle = '#ffd95a'; circ(g, -0.08, 0.05, 0.045); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.03; g.beginPath(); g.arc(0, 0, 0.17, 3.6, 4.6); g.stroke(); g.restore(); }

MS.art = { sprite, driver, drum, drillBit, solid, box, circ, rr, path, tube, bolt, rust, text, outline, OL, PAD, setScale: s => { if (s !== SC) { SC = s; cache.clear(); } } };
})(globalThis);
