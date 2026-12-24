// Prishyllan: en pokal för varje värld, medaljerna på hyllkanten och allt man har hittat. Ritas i en egen liten scen.
(function (G) {
'use strict';
const MS = G.MS, X = MS.gfx, T = X.T, P3 = MS.parts3d, { PLANET_ORDER: PO, PLANETS, PAINTS } = MS, FOV = 24, TAN = Math.tan(FOV / 2 * Math.PI / 180);
const CW = 2, KANT = 0.2, DJUP = 1.15, NK = Math.ceil(PO.length / 2), BRED = NK * CW, HL = { sun: '#ffe6bc', sunI: 3.1, dir: [-3.4, 6, 6.5], hemi: ['#b9c6ff', '#5a3a34', 1.05], rim: [0.25, 0.28, 0.5], back: ['#8fb8ff', 1.2, [4, 2, -4]], env: 'shop', envK: 0.75 };
const C = (s, d = new T.Color()) => d.set(s), enc = v => Math.round(Math.sqrt(Math.max(0, Math.min(1, v))) * 255);

// En rad om varje sak.
const TXT = {
  anka: 'Den enda besättningsmedlemmen som aldrig klagar.', disko: 'Lyser upp varje krater. Dansgolv saknas.', klocka: 'Ringer klockan sju. Oklart i vilken tidszon.', tomte: 'Han stod redan där när raketen landade.',
  kaktus: 'Vattnas en gång per århundrade.', gram: 'Spelar bara en låt. Den är åtta minuter lång.', kagla: 'De nio andra letas det fortfarande efter.', kanna: 'Fortfarande varm. Ingen vågar fråga varför.',
  glass: 'Smälter inte här ute. Den har försökt.', pingvin: 'Tog fel buss vid Sydpolen.', lava: 'Lugnande sällskap under långa nätter.', snoglob: 'Skaka den och det snöar på riktigt.',
  grill: 'Behövs egentligen inte på en vulkanmåne.', chili: 'Mildare än marken den låg på.', post: 'Närmaste vatten finns 400 miljoner mil bort.', marsh: 'Perfekt grillad på tre sekunder.',
  papegoja: 'Kan två ord: ”gasa” och ”aj”.', banan: 'Halare än isen på Europa.', trumma: 'Svamparna i Lyra studsar i takt med den.', orkide: 'Trivs bäst när man sjunger för den.',
  ubat: 'Plats för en mycket liten kapten.', fyr: 'Blinkar åt förbipasserande månar.', cyklop: 'Rätt utrustning, fel himlakropp.', flaska: 'På lappen står det: ”Köp mjölk”.',
  robot: 'Säger bip. Menar oftast väl.', ufo: 'Så det var så här små de var.', radio: 'Bandet har fastnat sedan 1986.', hund: 'Duktig hund. Bästa hunden i hela bältet.',
  sjohast: 'Galopperar högst två meter i timmen.', ankare: 'Tur att ingen har kastat loss än.', kista: 'Fylld med muttrar. Allas favorit.', krabba: 'Går åt sidan för ingen.',
  gok: 'Göken har semester varannan timme.', nyckel: 'Drar upp hela planeten om man orkar.', speldosa: 'Melodin sitter i huvudet i en vecka.', sanduhr: 'Sanden rinner uppåt på tisdagar.',
  popcorn: 'Fortfarande varma. Ingen vet hur länge de legat där.', nalle: 'Högsta vinsten på lyckohjulet.', karhast: 'Har sprungit varv i hundra år utan att bli trött.', spakula: 'Säger att du snart hittar mer skrot.',
  kompass: 'Pekar alltid mot det svarta hålet.', kub: 'Löst sig själv när ingen tittade.', snurra: 'Har snurrat sedan universum bildades.', katt: 'Vinkar hej. Eller hejdå. Svårt att veta.'
};

// ---------- former ----------
let pok, gpok, ram = {};
const pokal = () => { if (pok) return pok; const k = new P3.Kit(); k.lathe('guld', [[0, 0], [0.27, 0], [0.27, 0.05], [0.2, 0.09], [0.075, 0.13], [0.055, 0.25], [0.09, 0.31], [0.055, 0.35], [0.2, 0.43], [0.3, 0.58], [0.325, 0.72], [0.29, 0.72], [0.25, 0.6], [0, 0.5]], [0, 0, 0], undefined, { n: 32 }); k.both(s => k.tube('guld', [[s * 0.29, 0.66, 0], [s * 0.47, 0.68, 0], [s * 0.45, 0.5, 0], [s * 0.24, 0.45, 0]], 0.026, { seg: 9 })); k.box('svart', 0.6, 0.1, 0.42, [0, -0.05, 0], undefined, { r: 0.02 }); return (pok = Object.values(k.n).flatMap(m => P3.bake(m))); };
let stja; const stjarna = () => stja || (stja = (() => { const k = new P3.Kit(), p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, q = i % 2 ? 0.2 : 0.43; p.push(new T.Vector2(Math.cos(a) * q, Math.sin(a) * q)); } k.add('guld', new T.ExtrudeGeometry(new T.Shape(p), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }), [0, 0.68, -0.035]); k.lathe('guld', [[0, 0], [0.26, 0], [0.26, 0.05], [0.18, 0.09], [0.06, 0.13], [0.045, 0.3], [0, 0.32]], [0, 0, 0], undefined, { n: 28 }); k.box('svart', 0.6, 0.1, 0.42, [0, -0.05, 0], undefined, { r: 0.02 }); return Object.values(k.n).flatMap(m => P3.bake(m)); })());
let medl; const medalj = () => medl || (medl = (() => { const k = new P3.Kit(); k.z('guld', 0.08, 0.08, 0.03, [0, 0, 0], { n: 28 }); k.z('guld', 0.05, 0.05, 0.02, [0, 0, 0.014], { n: 20 }); return Object.values(k.n).flatMap(m => P3.bake(m)); })());
const vagg = () => { const k = new P3.Kit(); for (let i = -4; i <= 4; i++) { k.box(i % 2 ? 'steel2' : 'dark', 1.96, 15, 0.1, [i * 2, 1.6, -DJUP - 0.32], undefined, { r: 0.03 }); for (let j = 0; j < 11; j++) k.bolt(i * 2 - 0.86, -3.7 + j * 1.05, -DJUP - 0.26, 1.3); } return Object.values(k.n).flatMap(m => P3.bake(m)); };
// Själva hyllan, för en viss höjd på facken.
const stomme = ch => { const key = ch.toFixed(2); if (ram[key]) return ram[key]; const k = new P3.Kit(), H = ch * 2 + KANT, w = BRED / 2;
  for (const y of [0, ch]) { k.box('wood', BRED, 0.09, DJUP, [0, y + KANT - 0.045, -DJUP / 2], undefined, { r: 0.012 }); k.box('wood', BRED, KANT, 0.07, [0, y + KANT / 2, -0.01], undefined, { r: 0.014 }); k.box('brass', BRED, 0.022, 0.02, [0, y + KANT - 0.012, 0.032], undefined, { r: 0.005 }); }
  k.box('wood', BRED + 0.3, 0.09, DJUP + 0.1, [0, H + 0.03, -DJUP / 2], undefined, { r: 0.016 });
  for (let i = 0; i <= NK; i++) { const x = -w + i * CW, out = i === 0 || i === NK; k.box(out ? 'yellow' : 'wood', out ? 0.13 : 0.06, H, out ? DJUP + 0.06 : DJUP, [x, H / 2, -DJUP / 2], undefined, { r: 0.012 }); if (out) for (const y of [0.1, ch + 0.1, H - 0.12]) k.bolt(x, y, 0.045, 1.2); else for (const y of [KANT / 2, ch + KANT / 2]) k.bolt(x, y, 0.035, 1); if (i < NK) for (const y of [ch, H]) { k.cyl('brass', 0.05, 0.07, 0.05, [x + CW / 2, y - 0.05, -0.3], undefined, { n: 12 }); k.sph('lamp', 0.05, [x + CW / 2, y - 0.09, -0.3]); } }
  return (ram[key] = jamn(Object.values(k.n).flatMap(m => P3.bake(m)), slit(0.5))); };
const lada = (m, w, h, d) => { const k = new P3.Kit(); k.box(m, w, h, d, [0, 0, 0], undefined, { r: 0.02 }); return P3.bake(k.n['']); };
let fond, steg, vag; const box = g => { if (!g.userData.b) { g.computeBoundingBox(); g.userData.b = g.boundingBox; } return g.userData.b; };

// Slår ihop många färdiga modeller till en enda. q: { g, M, f } där f ändrar hörnens färg.
const v3 = new T.Vector3(), n3 = new T.Matrix3();
function ihop(l) {
  const N = l.reduce((s, q) => s + q.g.attributes.position.count, 0), P = new Float32Array(N * 3), Q = new Int8Array(N * 4), V = new Float32Array(N * 2), A = { aC: new Uint8Array(N * 4), aM: new Uint8Array(N * 4), aR: new Uint8Array(N * 4) }, I = []; let o = 0;
  for (const { g, M, f } of l) { const a = g.attributes, n = a.position.count, p = a.position.array, q = a.normal.array; n3.setFromMatrix4(M); for (let i = 0; i < n; i++) { v3.fromArray(p, i * 3).applyMatrix4(M).toArray(P, (o + i) * 3); v3.set(q[i * 4], q[i * 4 + 1], q[i * 4 + 2]).applyMatrix3(n3).normalize(); Q[(o + i) * 4] = v3.x * 127; Q[(o + i) * 4 + 1] = v3.y * 127; Q[(o + i) * 4 + 2] = v3.z * 127; } V.set(a.uv.array, o * 2); for (const k in A) A[k].set(a[k].array, o * 4); if (f) f(A, o, n); for (const e of g.index.array) I.push(o + e); o += n; }
  const g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(X.small(Uint32Array.from(I), N), 1)); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 4, true)); g.setAttribute('uv', new T.BufferAttribute(V, 2)); for (const k in A) g.setAttribute(k, new T.BufferAttribute(A[k], 4, true)); return g;
}
const col = new T.Color(), farg = (s, metal, rough) => (A, o, n) => { C(s, col); const r = enc(col.r), g = enc(col.g), b = enc(col.b); for (let i = o; i < o + n; i++) { A.aC[i * 4] = r; A.aC[i * 4 + 1] = g; A.aC[i * 4 + 2] = b; A.aC[i * 4 + 3] = 0; A.aM[i * 4] = metal * 255; A.aM[i * 4 + 1] = rough * 255; A.aM[i * 4 + 2] = 0; A.aM[i * 4 + 3] = 0; } };
const slit = k => (A, o, n) => { for (let i = o; i < o + n; i++) A.aM[i * 4 + 2] = 255 - (255 - A.aM[i * 4 + 2]) * k; }, GULD = farg('#ffc233', 0.42, 0.3), jamn = (l, f) => l.map(q => q.m === 'steel' ? { m: 'steel', g: ihop([{ g: q.g, M: new T.Matrix4(), f }]) } : q);
const skugga = farg('#1d1a28', 0, 0.95), RANG = ['#2b2733', '#c9743c', '#d5dde8', '#ffc93e'].map((c, i) => farg(c, i ? 0.3 : 0.1, i ? 0.35 : 0.8));
const M4 = (x, y, z, s = 1, ry = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s));
const delar = t => Object.values(P3.prefab(t)).flat();

const Q = {
  ch: 1.6, pop: null,
  // Var hyllan ligger på skärmen. s är pixlar per meter.
  geo() { const { W, H, em } = MS.app.view, top = 4.05 * em, bot = H - 3.1 * em, s = Math.min((W - 1.8 * em) / (BRED + 0.3), (bot - top) / (1.35 * 2 + KANT + 0.1)), ch = Math.min(2.5, ((bot - top) / s - KANT - 0.1) / 2), h = (ch * 2 + KANT + 0.08) * s; return { W, H, s, ch, y0: bot - Math.max(0, bot - top - h) / 2 }; },
  open(S) {
    this.shut(); const o = this.geo(), sc = this.sc = new T.Scene(), sun = this.sun = new T.Vector3(-0.55, 0.5, 0.7); this.ch = o.ch; this.cam = new T.PerspectiveCamera(FOV, 2, 1, 80); for (const l of [vag || (vag = jamn(vagg(), slit(0.25))), stomme(o.ch)]) for (const q of l) sc.add(P3.mesh(q)); this.kl = []; this.S = S;
    fond = fond || lada('wood2', CW - 0.06, 1, 0.05); steg = steg || lada('wood2', 0.86, 0.26, 0.4); this.todo = Array.from({ length: NK * 2 }, (_, i) => i); this.pop = null; this.t0 = performance.now();
    const v = this.sloja = new T.Mesh(new T.PlaneGeometry(60, 60), X.glow({ depthTest: false, uniforms: { a: { value: 0 } }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float a; void main(){ gl_FragColor = vec4(0.03, 0.015, 0.06, a); }' })); v.position.z = 0.4; v.renderOrder = 20; v.visible = false; sc.add(v);
  },
  shut() { if (!this.sc) return; this.close(); this.sc.traverse(m => { if (m.userData.egen) m.geometry.dispose(); }); this.sc = null; this.kl = []; this.todo = []; },
  plats(i) { const n = NK, r = i < n ? 1 : 0; return [(i % n - (n - 1) / 2) * CW, r * this.ch + KANT]; },
  // Kontraktens stjärna. Den går från mörk till brons, silver och guld.
  rang() { const S = this.S, k = MS.kSum(S) / (MS.KONTRAKT.length * 3); return k >= 1 ? 3 : k >= 0.6 ? 2 : k >= 0.25 ? 1 : 0; },
  sista(i) { const [x, y] = this.plats(i), l = [], add = (g, M, f) => l.push({ g, M, f }), kk = Math.min(1.15, (this.ch - 0.62) / 1.12), n = this.rang(), M = M4(x, y + (this.ch - KANT) / 2 + 0.03, -DJUP + 0.03); M.multiply(new T.Matrix4().makeScale(1, this.ch - KANT + 0.02, 1)); add(fond[0].g, M, n === 3 ? farg('#3a6ad8', 0.1, 0.5) : farg('#4b3427', 0, 0.85)); add(steg[0].g, M4(x, y + 0.13, -0.62)); for (const q of stjarna()) if (q.m === 'steel') add(q.g, M4(x, y + 0.32, -0.55, kk), RANG[n]); const m = P3.mesh({ g: ihop(l), m: 'steel' }); m.userData.egen = 1; this.sc.add(m); },
  // Ett fack i taget, så att skärmen öppnas direkt.
  fack(i) {
    if (i >= PO.length) return this.sista(i);
    const p = PO[i], S = this.S, [x, y] = this.plats(i), l = [], add = (g, M, f) => l.push({ g, M, f }), full = S.finds[p].length === 4, mal = !!S.goal[p], kk = Math.min(1.15, (this.ch - 0.62) / 1.12);
    { const M = M4(x, y + (this.ch - KANT) / 2 + 0.03, -DJUP + 0.03); M.multiply(new T.Matrix4().makeScale(1, this.ch - KANT + 0.02, 1)); add(fond[0].g, M, full ? farg(PAINTS[PLANETS[p].set].a, 0.1, 0.5) : farg('#4b3427', 0, 0.85)); }
    for (const dx of [0]) add(steg[0].g, M4(x + dx, y + 0.13, -0.62)); const cy = y + 0.32; for (const q of pokal()) if (q.m === 'steel') add(q.g, M4(x, cy, -0.6, kk), mal ? GULD : farg('#5a5866', 0.55, 0.6));
    MS.FINDS[p].forEach((f, j) => { const got = S.finds[p].includes(j), ds = delar('s_' + f[0]), solid = ds.filter(q => q.m === 'steel'), b = new T.Box3(); for (const q of solid) b.union(box(q.g)); const w = Math.max(b.max.x - b.min.x, 0.7 * (b.max.z - b.min.z)), h = b.max.y - b.min.y, s = Math.min(0.42 / w, 0.52 / h), M = M4(x + (j - 1.5) * 0.47, y - b.min.y * s, -0.2, s, -0.35); for (const q of solid) add(q.g, M, got ? null : skugga); if (got) for (const q of ds) if (q.m !== 'steel') { const m = P3.mesh(q); m.applyMatrix4(M); this.sc.add(m); } });
    ['tid', 'konst', 'mutt'].forEach((k, j) => { for (const q of medalj()) add(q.g, M4(x + 0.52 + j * 0.17, y - KANT / 2, 0.045), RANG[(S.medal[p] || {})[k] || 0]); });
    const m = P3.mesh({ g: ihop(l), m: 'steel' }); m.userData.egen = 1; this.sc.add(m); const b = X.body(p, 0.27 * kk, this.sun, X.q ? 2 : 1); b.position.set(x, cy + 0.8 * kk, -0.6); b.rotation.z = 0.3; b.userData.un.dim.value = mal ? 1 : MS.app.open(p) ? 0.3 : 0.05; this.sc.add(b); this.kl[i] = b;
  },
  // Rektangeln på skärmen för en sak (j 0–3) eller pokalen (j = -1), i pixlar.
  rekt(i, j) { const o = this.geo(), [x, y] = this.plats(i), a = j < 0 ? [x - 0.45, y + 0.6, x + 0.45, y + this.ch - KANT] : [x + (j - 1.5) * 0.47 - 0.235, y - 0.02, x + (j - 1.5) * 0.47 + 0.235, y + 0.58]; return [o.W / 2 + a[0] * o.s, o.y0 - a[3] * o.s, (a[2] - a[0]) * o.s, (a[3] - a[1]) * o.s]; },
  namn(i) { const o = this.geo(), [x, y] = this.plats(i); return [o.W / 2 + (x - CW / 2 + 0.1) * o.s, o.y0 - y * o.s, 1.3 * o.s, KANT * o.s]; },
  // Lyfter fram en sak ur hyllan så att man ser den på nära håll.
  show(i, j) {
    this.close(); const p = PO[i], g = new T.Group(), inre = new T.Group(); let r;
    if (i >= PO.length) { for (const q of jamn(stjarna(), RANG[this.rang()])) inre.add(P3.mesh(q)); inre.position.y = -0.52; r = 0.62; this.klot = null; } else
    if (j < 0) { gpok = gpok || jamn(pokal(), GULD); for (const q of gpok) inre.add(P3.mesh(q)); const b = X.body(p, 0.27, this.sun, X.q ? 2 : 1); b.position.y = 0.8; b.rotation.z = 0.3; inre.add(b); inre.position.y = -0.52; r = 0.62; this.klot = b; } else { const m = P3.make('s_' + MS.FINDS[p][j][0]), b = new T.Box3().setFromObject(m), c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()); m.position.sub(c); inre.add(m); r = Math.max(s.x * 0.8, s.y, s.z * 0.8) / 2; this.klot = null; }
    g.add(inre); g.traverse(m => { if (m.isMesh) { m.renderOrder += 30; m.frustumCulled = false; } }); const [x, y] = this.plats(i); this.pop = { g, t: 0, r, from: [x + (j < 0 ? 0 : (j - 1.5) * 0.47), y + (j < 0 ? 0.9 : 0.25)] }; this.sc.add(g);
  },
  close() { if (this.pop && this.sc) { this.sc.remove(this.pop.g); this.sloja.visible = false; } this.pop = null; this.klot = null; },
  draw(t, dt) {
    if (!this.sc) this.open(MS.app.S); const o = this.geo(), cam = this.cam, vh = o.H / o.s, vw = o.W / o.s, d = vh / (2 * TAN), T1 = this.ch * 2 + KANT, cy = T1 * 0.66, y1 = o.y0 / o.s, n = 1, q = n / d; if (Math.abs(o.ch - this.ch) > 0.03) { MS.app.goalsUI(); return; }
    if (this.todo.length && performance.now() - this.t0 > 60) this.fack(this.todo.shift());
    cam.position.set(0, cy, d); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(); cam.projectionMatrix.makePerspective(-vw / 2 * q, vw / 2 * q, (y1 - cy) * q, (y1 - vh - cy) * q, n, 80, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.near = n; cam.far = 80;
    this.kl.forEach((b, i) => { if (b) b.userData.ball.rotation.y = t * 0.22 + i * 1.3; }); const P = this.pop; if (P) { P.t = Math.min(1, P.t + dt * 3.2); const e = 1 - Math.pow(1 - P.t, 3), s = (T1 * 0.31) / P.r; P.g.position.set(P.from[0] * (1 - e), P.from[1] + (T1 * 0.52 - P.from[1]) * e, 0.3 + 1.6 * e); P.g.scale.setScalar(0.3 + (s - 0.3) * e); P.g.rotation.set(0.12, -0.4 + Math.sin(t * 0.9) * 0.8 + (1 - e) * 5, 0); this.sloja.visible = true; this.sloja.material.uniforms.a.value = 0.72 * e; if (this.klot) this.klot.userData.ball.rotation.y = t * 0.5; }
    X.U.time.value = t; X.light(HL); X.render(this.sc, cam, { sh: [0, T1 / 2, 5.8], ink: 0.8, vig: 0.7 });
  }
};
MS.hylla = Object.assign(Q, { TXT });
})(globalThis);
