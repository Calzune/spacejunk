// Himmel, bakgrund, mark och föremål på banan.
(function (G) {
'use strict';
const MS = G.MS, A = MS.art, OL = A.OL, T = Math.PI * 2, sin = Math.sin;
const THEME = {
  moon: { sky: ['#15113a', '#3b2b78', '#a06aa8'], haze: '#c98fb4', layers: [['#54418a', 0.06, 'dune', 1.5, 2.6], ['#6a559c', 0.14, 'crater', 0.6, 2.2], ['#8471b0', 0.3, 'dune', -0.6, 1.7]], top: '#fff3ea', ground: '#cbb8d6', deep: '#8570a6', line: '#b19cc6', dust: '#e9dcea', dark: true },
  mars: { sky: ['#2f6f98', '#8fb6ac', '#f6cd95'], haze: '#f8d9a8', layers: [['#e3a67c', 0.05, 'mesa', 1.7, 3.6], ['#cf7a55', 0.13, 'mesa', 0.6, 3], ['#ad5334', 0.28, 'dune', -0.7, 1.9]], top: '#ffa261', ground: '#c04f2e', deep: '#7a2823', line: '#a33f27', dust: '#f0a070' },
  europa: { sky: ['#0b2f4a', '#247c8c', '#c3ebd4'], haze: '#dff6e4', layers: [['#86ccc9', 0.05, 'peak', 1.4, 3.4], ['#5fb0b8', 0.13, 'peak', 0.4, 2.8], ['#3d8b9b', 0.28, 'dune', -0.8, 1.8]], top: '#ffffff', ground: '#aee2ea', deep: '#3b859c', line: '#c0644a', dust: '#ffffff' }
};
// Jämnt "brus" för bakgrunderna.
const N = (x, s) => (sin(x * 0.9 + s) + sin(x * 0.37 + s * 2.3) * 1.3 + sin(x * 1.83 + s * 0.7) * 0.45) / 2.75;
const SHAPE = {
  dune: (x, s) => N(x * 0.42, s) * 0.5 + 0.35,
  mesa: (x, s) => { const v = N(x * 0.5, s), q = Math.min(1, Math.max(0, (v + 0.12) * 5)); return q * (0.55 + 0.3 * Math.round(sin(x * 0.21 + s) * 1.5) / 1.5) + 0.12 + N(x * 1.6, s) * 0.04; },
  peak: (x, s) => { const a = Math.abs(((x * 0.33 + s) % 2 + 2) % 2 - 1), b = Math.abs(((x * 0.19 + s * 1.7) % 2 + 2) % 2 - 1); return Math.pow(a, 1.3) * 0.5 + Math.pow(b, 1.6) * 0.6 + 0.05; },
  crater: (x, s) => N(x * 0.5, s) * 0.32 + 0.3
};
const stars = (() => { const R = MS.rng(3), o = []; for (let i = 0; i < 90; i++) o.push([R(), R() * 0.75, 0.5 + R() * 1.4, R() * T]); return o; })();

function sky(g, w, h, id, t, camx) {
  const th = THEME[id], gr = g.createLinearGradient(0, 0, 0, h * 0.82); th.sky.forEach((c, i) => gr.addColorStop(i / 2, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (id === 'moon') {
    g.fillStyle = '#fff'; for (const s of stars) { g.globalAlpha = (1 - s[1]) * (0.55 + 0.35 * sin(t * 1.3 + s[3])); g.fillRect(s[0] * w, s[1] * h, s[2] * h / 380, s[2] * h / 380); } g.globalAlpha = 1;
    earth(g, w * 0.74 - camx * 0.05, h * 0.27, h * 0.17);
  } else if (id === 'mars') {
    const x = w * 0.68 - camx * 0.04, y = h * 0.44, r = h * 0.07; for (const [k, a] of [[5, 0.14], [3.2, 0.2], [2, 0.3]]) { g.globalAlpha = a; g.fillStyle = '#bfe6f5'; A.circ(g, x, y, r * k); g.fill(); } g.globalAlpha = 1; g.fillStyle = '#f5fdff'; A.circ(g, x, y, r); g.fill();
    g.fillStyle = '#e6d9c4'; A.circ(g, w * 0.24, h * 0.17, h * 0.035); g.fill(); g.fillStyle = 'rgba(90,60,90,.28)'; A.circ(g, w * 0.24 + h * 0.012, h * 0.177, h * 0.026); g.fill();
  } else {
    g.fillStyle = '#fff'; for (const s of stars) if (s[1] < 0.35) { g.globalAlpha = 0.5 * (1 - s[1] / 0.35); g.fillRect(s[0] * w, s[1] * h, s[2] * h / 420, s[2] * h / 420); } g.globalAlpha = 1; jupiter(g, w * 0.7 - camx * 0.05, h * 0.25, h * 0.33);
  }
}
function earth(g, x, y, r) {
  g.fillStyle = 'rgba(150,200,255,.16)'; A.circ(g, x, y, r * 1.22); g.fill(); g.save(); A.circ(g, x, y, r); g.fillStyle = '#4f9fe0'; g.fill(); g.clip();
  g.fillStyle = '#7ccf9a'; for (const [a, b, c, d] of [[-0.35, -0.35, 0.42, 0.3], [-0.15, 0.25, 0.25, 0.4], [0.5, -0.1, 0.3, 0.42], [0.35, -0.65, 0.3, 0.15]]) { g.beginPath(); g.ellipse(x + a * r, y + b * r, c * r, d * r, a, 0, T); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineCap = 'round'; g.lineWidth = r * 0.09; for (const [a, b, c] of [[-0.7, -0.1, 0.6], [0, 0.12, 0.7], [-0.4, 0.62, 0.7], [-0.1, -0.55, 0.5]]) { g.beginPath(); g.moveTo(x + a * r, y + b * r); g.quadraticCurveTo(x + (a + c / 2) * r, y + (b - 0.12) * r, x + (a + c) * r, y + b * r); g.stroke(); }
  g.fillStyle = 'rgba(20,14,60,.5)'; g.beginPath(); g.arc(x, y, r * 1.02, 0, T); g.arc(x - r * 0.45, y - r * 0.3, r * 1.15, 0, T, true); g.fill('evenodd'); g.restore();
}
function jupiter(g, x, y, r) {
  g.save(); A.circ(g, x, y, r); g.fillStyle = '#f1cfa2'; g.fill(); g.clip(); g.translate(x, y); g.rotate(-0.18);
  const b = [[-0.92, 0.2, '#dba878'], [-0.6, 0.13, '#f8e3c2'], [-0.42, 0.22, '#c9825a'], [-0.12, 0.16, '#f8e3c2'], [0.08, 0.2, '#d6976a'], [0.36, 0.1, '#f8e3c2'], [0.5, 0.18, '#cf8c62'], [0.76, 0.3, '#dba878']];
  for (const [yy, hh, c] of b) { g.fillStyle = c; g.beginPath(); g.moveTo(-r, yy * r); for (let i = 0; i <= 14; i++) g.lineTo(-r + i / 7 * r, (yy + 0.02 * sin(i * 1.9 + yy * 9)) * r); for (let i = 14; i >= 0; i--) g.lineTo(-r + i / 7 * r, (yy + hh + 0.02 * sin(i * 1.4 + yy * 5)) * r); g.fill(); }
  g.fillStyle = '#b8533c'; g.beginPath(); g.ellipse(-0.35 * r, 0.19 * r, 0.21 * r, 0.11 * r, 0, 0, T); g.fill(); g.strokeStyle = '#f8e3c2'; g.lineWidth = r * 0.03; g.stroke();
  g.fillStyle = 'rgba(20,60,90,.42)'; g.beginPath(); g.arc(0, 0, r * 1.02, 0, T); g.arc(-r * 0.4, -r * 0.35, r * 1.18, 0, T, true); g.fill('evenodd'); g.restore();
}
// Bakre lager. Z = pixlar per meter.
function layers(g, w, h, id, camx, camy, Z) {
  const th = THEME[id]; th.layers.forEach(([col, par, kind, base, amp], i) => {
    const u = h / 9, y0 = h * 0.72 - base * u * 0.7 + camy * Z * par * 0.35, off = camx * Z * par / u, f = SHAPE[kind], s = i * 2.7 + 1;
    const gr = g.createLinearGradient(0, y0 - amp * u, 0, y0 + u * 1.6); gr.addColorStop(0, col); gr.addColorStop(1, th.haze); g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, h); const st = Math.max(6, w / 150); for (let x = 0; x <= w + st; x += st) g.lineTo(x, y0 - f(x / u + off, s) * amp * u); g.lineTo(w + 9, h); g.closePath(); g.fill();
    // enkla detaljer som följer lagret
    const step = 5.5 - i, a0 = Math.floor(off / step); g.save(); for (let k = a0 - 1; k < a0 + w / u / step + 2; k++) { const X = (k * step + sin(k * 7.3) * 1.2 - off) * u, yy = y0 - f(X / u + off, s) * amp * u; detail(g, id, i, k, X, yy, u, th, col); } g.restore();
  });
}
function detail(g, id, i, k, X, y, u, th, col) {
  const v = Math.abs(sin(k * 12.9)); g.globalAlpha = 1;
  if (id === 'moon' && i === 1) { g.fillStyle = 'rgba(40,24,90,.32)'; g.beginPath(); g.ellipse(X, y + u * (0.5 + v * 0.3), u * (0.35 + 0.3 * v), u * 0.1, 0, 0, T); g.fill(); g.fillStyle = 'rgba(255,235,245,.22)'; g.beginPath(); g.ellipse(X, y + u * (0.57 + v * 0.3), u * (0.33 + 0.3 * v), u * 0.06, 0, 0, Math.PI); g.fill(); }
  else if (id === 'moon' && i === 2 && k % 4 === 0) lander(g, X, y + u * 0.1, u * 0.5);
  else if (id === 'mars' && i < 2 && v > 0.5) { g.strokeStyle = 'rgba(90,30,40,.18)'; g.lineWidth = u * 0.06; g.beginPath(); g.moveTo(X - u * 0.5, y + u * 0.45); g.lineTo(X + u * 0.6, y + u * 0.45); g.moveTo(X - u * 0.3, y + u * 0.75); g.lineTo(X + u * 0.8, y + u * 0.75); g.stroke(); }
  else if (id === 'mars' && i === 2 && k % 3 === 0) { g.fillStyle = '#8d3d2a'; g.beginPath(); g.ellipse(X, y + u * 0.05, u * (0.2 + v * 0.25), u * (0.15 + v * 0.18), 0, 0, T); g.fill(); g.fillStyle = 'rgba(255,190,140,.35)'; g.beginPath(); g.ellipse(X - u * 0.05, y - u * 0.04, u * (0.12 + v * 0.15), u * 0.06, -0.3, 0, T); g.fill(); }
  else if (id === 'europa' && i < 2) { g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(X, y); g.lineTo(X + u * 0.35, y + u * 0.7); g.lineTo(X + u * 0.05, y + u * 0.5); g.lineTo(X - u * 0.12, y + u * 0.75); g.closePath(); g.fill(); }
  else if (id === 'europa' && k % 3 === 0) { g.fillStyle = 'rgba(214,248,250,.55)'; for (let q = 0; q < 3; q++) { const s = u * (0.25 + 0.2 * Math.abs(sin(k + q))); g.beginPath(); g.moveTo(X + q * u * 0.22 - s * 0.2, y + u * 0.1); g.lineTo(X + q * u * 0.22 + (q - 1) * s * 0.3, y - s); g.lineTo(X + q * u * 0.22 + s * 0.25, y + u * 0.1); g.fill(); } }
}
function lander(g, x, y, s) { g.fillStyle = '#5a478a'; g.fillRect(x - s * 0.4, y - s * 1.2, s * 0.8, s * 0.55); g.beginPath(); g.moveTo(x - s * 0.25, y - s * 1.2); g.lineTo(x, y - s * 1.6); g.lineTo(x + s * 0.3, y - s * 1.2); g.fill(); g.strokeStyle = '#5a478a'; g.lineWidth = s * 0.08; g.beginPath(); g.moveTo(x - s * 0.35, y - s * 0.7); g.lineTo(x - s * 0.75, y); g.moveTo(x + s * 0.35, y - s * 0.7); g.lineTo(x + s * 0.75, y); g.moveTo(x, y - s * 0.7); g.lineTo(x, y - s * 0.2); g.stroke(); }

// Marken. view = {x0,x1,X(),Y(),Z}
function ground(g, w, h, tr, view) {
  const th = THEME[tr.id], { X, Y, Z } = view, P = tr.pts; let a = 0; while (a < P.length - 1 && P[a + 1][0] < view.x0) a++; let b = a; while (b < P.length - 1 && P[b][0] < view.x1) b++;
  const line = (dy = 0) => { g.beginPath(); for (let i = a; i <= b; i++) g[i === a ? 'moveTo' : 'lineTo'](X(P[i][0]), Y(P[i][1]) + dy); };
  const fill = (dy, col) => { line(dy); g.lineTo(X(P[b][0]), h + 40); g.lineTo(X(P[a][0]), h + 40); g.closePath(); g.fillStyle = col; g.fill(); };
  const mid = Y(tr.hAt((view.x0 + view.x1) / 2)), gr = g.createLinearGradient(0, mid - Z, 0, mid + Z * 6); gr.addColorStop(0, th.ground); gr.addColorStop(1, th.deep);
  fill(0, gr); fill(Z * 0.95, 'rgba(50,16,70,.1)'); fill(Z * 2.3, 'rgba(50,16,70,.12)');
  // nergrävt skrot och sten
  for (let k = Math.floor(view.x0 / 2.7) - 1; k <= view.x1 / 2.7 + 1; k++) { const v = Math.abs(sin(k * 78.2)), x = k * 2.7 + v * 1.6, y = tr.hAt(x) - 1.15 - v * 2.6; buried(g, k, X(x), Y(y), Z * (0.22 + v * 0.22), th, tr.id); }
  if (tr.id === 'europa') { g.strokeStyle = th.line; g.lineWidth = Z * 0.07; g.globalAlpha = 0.6; for (let k = Math.floor(view.x0 / 6) - 1; k <= view.x1 / 6 + 1; k++) { const x = k * 6 + 2 * sin(k * 3), y = tr.hAt(x); g.beginPath(); g.moveTo(X(x), Y(y - 0.3)); g.quadraticCurveTo(X(x + 1.4 * sin(k)), Y(y - 1.6), X(x + 2.2 * sin(k * 5)), Y(y - 4.5)); g.stroke(); } g.globalAlpha = 1; }
  g.lineJoin = 'round'; g.lineCap = 'round'; line(Z * 0.1); g.strokeStyle = th.top; g.lineWidth = Z * 0.26; g.stroke(); line(Z * 0.24); g.strokeStyle = 'rgba(60,20,70,.2)'; g.lineWidth = Z * 0.06; g.stroke(); line(0); g.strokeStyle = OL; g.lineWidth = Math.max(2, Z * 0.075); g.stroke();
}
function buried(g, k, x, y, s, th, id) {
  const v = ((k * 37) % 11 + 11) % 11; g.save(); g.translate(x, y); g.rotate(sin(k * 9.1) * 1.4); g.globalAlpha = 0.5; g.fillStyle = th.deep; g.strokeStyle = th.deep; g.lineWidth = s * 0.28;
  if (v < 5) { g.beginPath(); g.ellipse(0, 0, s, s * 0.68, 0, 0, T); g.fill(); g.globalAlpha = 0.18; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-s * 0.2, -s * 0.2, s * 0.5, s * 0.22, 0, 0, T); g.fill(); }
  else if (v === 5) { A.circ(g, 0, 0, s * 0.9); g.stroke(); A.circ(g, 0, 0, s * 0.2); g.fill(); } else if (v === 6) { g.fillRect(-s * 1.3, -s * 0.16, s * 2.2, s * 0.32); A.circ(g, s * 1.05, 0, s * 0.42); g.stroke(); } else if (v === 7) { g.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? s : s * 0.72, a = i / 16 * T; g.lineTo(Math.cos(a) * r, sin(a) * r); } g.fill(); }
  else if (v === 8) { g.fillRect(-s * 0.7, -s * 0.9, s * 1.4, s * 1.8); g.fillRect(-s * 0.25, -s * 1.2, s * 0.5, s * 0.3); }
  g.restore();
}

// Föremål. Ritas i pixlar med Z per meter.
const nut = (g, x, y, r, spin) => { const sq = Math.max(0.25, Math.abs(Math.cos(spin))); g.save(); g.translate(x, y); g.scale(sq, 1); g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * T + 0.52; g.lineTo(Math.cos(a) * r, sin(a) * r); } g.closePath(); g.fillStyle = '#ffc53d'; g.fill(); g.strokeStyle = OL; g.lineWidth = r * 0.24; g.lineJoin = 'round'; g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-r * 0.55, -r * 0.62, r * 1.1, r * 0.22); A.circ(g, 0, 0, r * 0.38); g.fillStyle = '#a8641a'; g.fill(); g.lineWidth = r * 0.18; g.stroke(); g.restore(); };
const can = (g, x, y, r, t) => { g.save(); g.translate(x, y + sin(t * 3) * r * 0.12); g.fillStyle = 'rgba(120,255,190,.25)'; A.circ(g, 0, 0, r * (1.55 + 0.12 * sin(t * 5))); g.fill(); g.scale(r, r); A.box(g, -0.55, -0.7, 1.1, 1.45, 0.16, '#37c48b', 0.13); g.fillStyle = '#fbf4e4'; g.fillRect(-0.42, -0.22, 0.84, 0.62); A.path(g, [[0.1, -0.2], [-0.26, 0.15], [0, 0.15], [-0.08, 0.42], [0.28, 0.04], [0.04, 0.04]]); g.fillStyle = '#e2453a'; g.fill(); A.box(g, -0.22, -0.95, 0.44, 0.24, 0.05, '#edb93f', 0.11); g.restore(); };
function block(g, id, x, y, w, h, hp, v) {
  g.save(); g.translate(x, y);
  if (id === 'europa') { const s = () => A.path(g, [[-w * 0.62, 0], [-w * 0.5, -h * 0.7], [-w * 0.12, -h * 1.06], [w * 0.3, -h * 0.86], [w * 0.6, -h * 0.3], [w * 0.66, 0]]); s(); const gr = g.createLinearGradient(0, -h, 0, 0); gr.addColorStop(0, '#f2ffff'); gr.addColorStop(1, '#7fd3e6'); g.fillStyle = gr; g.fill(); A.path(g, [[-w * 0.12, -h * 1.06], [w * 0.3, -h * 0.86], [w * 0.6, -h * 0.3], [w * 0.66, 0], [w * 0.1, 0]]); g.fillStyle = 'rgba(40,120,170,.28)'; g.fill(); s(); g.strokeStyle = OL; g.lineWidth = w * 0.13; g.lineJoin = 'round'; g.stroke(); }
  else { const n = Math.max(2, Math.round(h / w)), hh = h / n; for (let i = 0; i < n; i++) { g.save(); g.translate(sin(i * 3 + v * 9) * w * 0.12, -i * hh); g.scale(w, hh); const c = ['#e2574c', '#4c8fb8', '#edb93f', '#8f8a9c'][(i + Math.floor(v * 4)) % 4]; A.box(g, -0.56, -1, 1.12, 0.98, 0.1, c, 0.11); g.strokeStyle = 'rgba(40,10,50,.35)'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(-0.5, -0.66); g.lineTo(0.5, -0.66); g.moveTo(-0.5, -0.32); g.lineTo(0.5, -0.32); g.stroke(); g.restore(); } }
  if (hp < 100) { g.strokeStyle = OL; g.lineWidth = w * 0.09; g.beginPath(); g.moveTo(-w * 0.2, -h * 0.9); g.lineTo(w * 0.1, -h * 0.6); g.lineTo(-w * 0.2, -h * 0.4); if (hp < 60) { g.lineTo(w * 0.2, -h * 0.15); g.moveTo(w * 0.1, -h * 0.6); g.lineTo(w * 0.45, -h * 0.5); } g.stroke(); }
  g.restore();
}
function wreck(g, x, y, Z, got, i, t) { // havererad kapsel med flagga
  g.save(); g.translate(x, y); g.scale(Z, Z); g.save(); g.rotate(-0.22); const c = got ? '#a59db3' : '#f4efe6'; A.solid(g, () => { g.beginPath(); g.moveTo(-1.15, 0.25); g.quadraticCurveTo(-0.95, -1.5, 0.1, -1.6); g.quadraticCurveTo(1.05, -1.4, 1.2, 0.25); g.closePath(); }, c, [-1.2, -1.6, 2.4, 1.85], 0.09);
  A.circ(g, 0.05, -0.78, 0.36); g.fillStyle = got ? '#4b4358' : '#ffd95a'; g.fill(); A.outline(g, 0.08); g.fillStyle = '#e2574c'; g.fillRect(-1.05, -0.2, 2.15, 0.2); A.rust(g, -0.65, -0.55, 0.2); A.rust(g, 0.75, 0.05, 0.16); g.restore();
  A.tube(g, [[1.5, 0.1], [1.5, -2.7]], 0.07, '#cfd3dc'); const f = sin(t * 3) * 0.08; g.beginPath(); g.moveTo(1.5, -2.7); g.quadraticCurveTo(2, -2.85 + f, 2.55, -2.6 - f); g.lineTo(2.5, -2.05 - f); g.quadraticCurveTo(2, -2.2 + f, 1.5, -2.05); g.closePath(); g.fillStyle = got ? '#8f8a9c' : '#37c48b'; g.fill(); A.outline(g, 0.07); A.text(g, got ? '✓' : String(i + 1), 2.0, -2.38, 0.42, got ? '#fff' : OL); g.restore();
}
function goal(g, x, y, Z, t) { g.save(); g.translate(x, y); g.scale(Z, Z); A.tube(g, [[-0.1, 0.1], [-0.1, -4]], 0.14, '#fbf4e4'); A.tube(g, [[3, 0.1], [3, -4]], 0.14, '#fbf4e4'); for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#fbf4e4' : OL; g.fillRect(-0.1 + i * 0.31, -4.5 + j * 0.31, 0.32, 0.32); } g.strokeStyle = OL; g.lineWidth = 0.08; g.strokeRect(-0.1, -4.5, 3.1, 0.62); g.restore(); }
function sign(g, x, y, Z, s, rec) { g.save(); g.translate(x, y); g.scale(Z, Z); A.tube(g, [[0, 0.1], [0, -1]], 0.07, '#8b6a4a'); g.rotate(sin(x) * 0.03); A.box(g, -0.62, -1.5, 1.24, 0.56, 0.08, rec ? '#ffc53d' : '#f4e2c0', 0.07); A.text(g, s, 0, -1.2, 0.36, OL); g.restore(); }
function junk(g, k, x, y, Z) { // småskräp i kanten
  const v = ((k * 29) % 9 + 9) % 9; if (v > 4) return; g.save(); g.translate(x, y); g.scale(Z, Z); if (v === 0) { A.box(g, -0.15, -0.36, 0.3, 0.4, 0.04, '#e2574c', 0.05); g.fillStyle = '#fbf4e4'; g.fillRect(-0.13, -0.22, 0.26, 0.09); } else if (v === 1) { A.circ(g, 0, -0.2, 0.24); g.fillStyle = '#3d3447'; g.fill(); A.outline(g, 0.05); A.circ(g, 0, -0.2, 0.1); g.fillStyle = '#8f8a9c'; g.fill(); } else if (v === 2) { A.tube(g, [[-0.3, 0], [0, -0.5], [0.12, 0]], 0.05, '#8f8a9c'); } else if (v === 3) { g.rotate(0.3); A.box(g, -0.22, -0.3, 0.44, 0.34, 0.03, '#4c8fb8', 0.05); g.fillStyle = '#12303f'; g.fillRect(-0.15, -0.24, 0.24, 0.2); } g.restore(); }

MS.world = { THEME, sky, layers, ground, nut, can, block, wreck, goal, sign, junk, earth, jupiter };
})(globalThis);
