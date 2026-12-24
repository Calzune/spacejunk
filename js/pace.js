// Håller farten uppe och mäter den. Pace sänker skärpan när bilderna blir sena, Meter visar och sparar hur det gick.
(function (G) {
'use strict';
const MS = G.MS, X = MS.gfx, $ = id => document.getElementById(id), NIVA = ['enkel', 'fin', 'finast'], S = () => MS.app.S;
const LOW = [0.62, 0.55, 0.5], WANT = 9.5, KEY = 'junkstronaut.fart';

// Skärpan kostar ingenting att ändra, så den följer farten hela tiden: ner på en tredjedels sekund, upp igen när det har gått bra en stund.
const Pace = {
  n: 0, late: 0, sum: 0, skip: 0, run: 0, runLate: 0, good: 0, top: 1, topT: 0, seg: 0, vain: 0, from: 1, base: 0, hold: 0, low: 0,
  set(q, k) { X.setQ(q); X.setScale(k); this.clear(); this.top = 1; if (S().q === 'auto') { S().aq = q; S().rs = k; } },
  clear() { this.n = this.late = this.sum = this.good = this.seg = this.vain = this.base = this.hold = 0; },
  // Provkör grafiken och väljer nivå efter hur lång tid en bild tar på just den här telefonen.
  pick() { const m = () => X.bench(() => MS.garage.draw(0)); S().gv = 2; this.set(1, 1); MS.garage.prep(); let t = m(); if (t <= 4.5 && G.devicePixelRatio > 1.4) { this.set(2, 1); if (m() > 8.5) this.set(1, 1); } else if (t > 20) { this.set(0, 1); t = m(); if (t > WANT) this.set(0, Math.max(LOW[0], Math.sqrt(WANT / t))); } else if (t > WANT) this.set(1, Math.max(0.7, Math.sqrt(WANT / t))); },
  add(dt) {
    if (S().q !== 'auto' || dt > 0.3) { this.n = this.late = this.sum = 0; return; } if (this.skip > 0) { this.skip--; return; }
    const l = dt > 0.0205 ? 1 : 0; this.n++; this.sum += dt; this.late += l; this.run++; this.runLate += l; if (this.hold > 0) this.hold--; if (this.topT > 0 && --this.topT === 0) this.top = 1;
    if (this.n < 20) return; const avg = this.sum / this.n, late = this.late; this.n = this.late = this.sum = 0;
    // Många sena bilder: agera direkt. Några få, men hela tiden (runt 50 bilder per sekund): agera efter en sekund.
    this.seg = late > 1 ? this.seg + 1 : 0; const slow = late < 5 && this.seg >= 3;
    if (late < 5 && !slow) { if (late < 2) this.base = this.vain = 0; this.good = late < 2 ? this.good + 1 : 0; if (this.good >= 9 && X.scale < this.top - 0.01) { this.up = X.scale; this.good = 0; X.setScale(S().rs = Math.min(this.top, X.scale * 1.08)); } return; }
    this.good = this.seg = 0; if (this.hold) return; if (this.up) { this.top = this.up; this.topT = 1800; this.up = 0; }
    // Hjälper det inte att rita färre punkter är det något annat som bromsar. Då är det bättre att behålla den skarpa bilden en stund.
    if (this.base) this.vain = avg > this.base * 0.95 ? this.vain + 1 : 0; else this.from = X.scale; this.base = avg; if (this.vain > 2) { X.setScale(S().rs = this.from); this.hold = 900; this.base = this.vain = 0; return; }
    const k = Math.max(LOW[X.q], X.scale * (avg > 0.036 ? 0.74 : slow ? 0.9 : 0.86)); if (k < X.scale) { X.setScale(S().rs = k); this.skip = 3; if (k <= LOW[X.q]) this.low++; }
  },
  // Grafiknivån byts bara mellan rundorna.
  next() { if (S().q === 'auto' && this.run > 60) { if (this.low && this.runLate > this.run * 0.2 && X.q) this.set(X.q - 1, 1); else if (this.runLate < this.run * 0.03 && X.scale < 1) X.setScale(S().rs = Math.min(1, X.scale * 1.12)); } this.run = this.runLate = this.low = 0; this.clear(); this.skip = 12; }
};

// Mätaren. Varje runda delas i sekunder, och de värsta sparas med vad som hände då. Läget 0 syns inte, 1 visar siffran, 2 visar allt.
const Meter = {
  log: [], cur: null, sec: null, hist: new Float32Array(90), hi: 0, showT: 0, frames: 0, js: 0, gpu: 0, wait: [],
  get level() { return S().fps; },
  start(o) { this.cur = { bana: o.planet + (o.free ? ' prov' : o.daily ? ' dagens' : o.endless ? ' oändlig' : ''), delar: o.build.length, motorer: o.build.filter(p => p.t === 'motor').length, n: 0, sum: 0, late: 0, jank: 0, secs: [] }; this.sec = null; },
  stop() { const c = this.cur; if (!c) return; this.cur = null; if (c.n < 120) return; const r = { bana: c.bana, delar: c.delar, motorer: c.motorer, snitt: Math.round(c.n / c.sum), sena: Math.round(c.late / c.n * 100), ryck: c.jank, s: Math.round(c.sum), samst: c.secs.sort((a, b) => a.fps - b.fps).slice(0, 5) }; this.log.unshift(r); this.log.length = Math.min(4, this.log.length); this.last = r; try { localStorage.setItem(KEY, JSON.stringify(this.log)); } catch (e) { } },
  // dt: tiden sedan förra bilden. js: så länge spelet räknade.
  add(dt, js) {
    this.hist[this.hi = (this.hi + 1) % this.hist.length] = dt * 1000; this.frames++; this.showT += dt; this.js += js; this.poll();
    const D = MS.drive, r = D.run, c = this.cur; if (c && r && MS.app.scr === 'drive' && dt < 0.5) { c.n++; c.sum += dt; if (dt > 0.0205) c.late++; if (dt > 0.05) c.jank++; let s = this.sec; if (!s) s = this.sec = { t: 0, n: 0, max: 0, js: 0, gpu: 0, gn: 0, damm: 0, v: 0, storm: 0, nya: 0 }; s.t += dt; s.n++; s.max = Math.max(s.max, dt); s.js += js; s.damm = Math.max(s.damm, D.fx.load); s.v = Math.max(s.v, Math.abs(r.chassis.getLinearVelocity().x)); s.storm = Math.max(s.storm, r.storm || 0); s.nya = Math.max(s.nya, D.world.jobs.length); if (this.gT) { s.gpu += this.gT; s.gn++; this.gT = 0; }
      if (s.t >= 1) { c.secs.push({ fps: Math.round(s.n / s.t), m: Math.round(r.st.dist), max: Math.round(s.max * 1000), js: +(s.js / s.n).toFixed(1), gpu: s.gn ? +(s.gpu / s.gn).toFixed(1) : null, fart: Math.round(s.v), storm: +s.storm.toFixed(1), damm: +s.damm.toFixed(2), bygger: s.nya, skarpa: Math.round(X.scale * 100), niva: X.q }); if (c.secs.length > 400) c.secs.sort((a, b) => a.fps - b.fps).length = 200; this.sec = null; } }
    if (this.level && this.showT > 0.4) { this.show(); this.frames = this.showT = this.js = 0; }
  },
  // Grafikkortets egen tid, på telefoner som låter en mäta den.
  begin() { if (!this.level || this.wait.length > 4) return; const g = X.r.getContext(); if (this.ext === undefined) this.ext = g.getExtension('EXT_disjoint_timer_query_webgl2') || null; if (!this.ext) return; const q = g.createQuery(); g.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.wait.push(q); this.on = true; },
  end() { if (!this.on) return; this.on = false; X.r.getContext().endQuery(this.ext.TIME_ELAPSED_EXT); },
  poll() { const q = this.wait[0]; if (!q || this.on) return; const g = X.r.getContext(); if (!g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE)) return; const bad = g.getParameter(this.ext.GPU_DISJOINT_EXT), t = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; g.deleteQuery(q); this.wait.shift(); if (!bad && t < 500) { this.gT = t; this.gpu = this.gpu ? this.gpu * 0.8 + t * 0.2 : t; } },
  show() {
    const e = $('fps'), f = Math.round(this.frames / this.showT), h = [...this.hist].filter(Boolean).sort((a, b) => b - a), low = h.length > 20 ? Math.round(1000 / h[Math.floor(h.length * 0.03)]) : f; $('fpsN').textContent = f; e.className = f < 40 ? 'bad' : f < 55 ? 'mid' : ''; const full = this.level === 2 && MS.app.scr === 'drive'; e.toggleAttribute('data-full', full); if (!full) return;
    $('fpsT').textContent = `lägst ${low} · spel ${(this.js / this.frames).toFixed(1)} ms${this.gpu ? ' · grafik ' + this.gpu.toFixed(1) + ' ms' : ''}\n${X.pw}×${X.ph} (${Math.round(X.scale * 100)} %) · ${NIVA[X.q]} · damm ${Math.round(MS.drive.fx.load * 100)} %`;
    const c = $('fpsG'), g = c.getContext('2d'), n = this.hist.length, w = c.width / n; g.clearRect(0, 0, c.width, c.height); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, c.height - 16.7 / 60 * c.height, c.width, 1); for (let i = 0; i < n; i++) { const v = this.hist[(this.hi + 1 + i) % n]; g.fillStyle = v > 34 ? '#ff5a36' : v > 20.5 ? '#ffc53d' : '#7be06a'; const y = Math.min(1, v / 60) * c.height; g.fillRect(i * w, c.height - y, Math.max(1, w - 0.6), y); }
  },
  set(v) { S().fps = v; const e = $('fps'); e.hidden = !v; if (v < 2) e.removeAttribute('data-full'); },
  // Text att klistra in till den som bygger spelet. Innehåller bara telefonens grafik och hur rundorna gick.
  report() {
    let gpu = '?'; try { const g = X.r.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); gpu = g.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : g.RENDERER); } catch (e) { } if (!this.log.length) try { this.log = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { }
    const L = [`Junkstronaut mätrapport`, `Grafik: ${gpu}`, `Skärm: ${innerWidth}×${innerHeight} × ${G.devicePixelRatio}, ${this.hz || '?'} Hz, kärnor ${navigator.hardwareConcurrency || '?'}, ${MS.app.app() ? 'app' : 'webbläsare'}`, `Inställning: ${S().q === 'auto' ? 'automatisk' : NIVA[S().q]}, nu ${NIVA[X.q]} ${Math.round(X.scale * 100)} % (${X.pw}×${X.ph}), bakgrund ${X.lugn ? 'lugn' : 'full'}`];
    for (const r of this.log) { L.push('', `${r.bana}: snitt ${r.snitt} bilder/s i ${r.s} s, ${r.sena} % sena, ${r.ryck} ryck, ${r.delar} delar, ${r.motorer} motorer`); for (const s of r.samst) L.push(`  vid ${s.m} m: ${s.fps} b/s, värst ${s.max} ms, spel ${s.js} ms${s.gpu === null ? '' : ', grafik ' + s.gpu + ' ms'}, fart ${s.fart}, storm ${s.storm}, damm ${s.damm}, bygger ${s.bygger}, skärpa ${s.skarpa} % ${NIVA[s.niva]}`); }
    if (!this.log.length) L.push('', 'Ingen runda mätt än.'); return L.join('\n');
  }
};
// Skärmens takt, mätt på de första bilderna.
Meter.tick = d => { if (Meter.hz || d <= 0) return; const a = Meter.hzL = Meter.hzL || []; a.push(d); if (a.length > 90) { a.sort((x, y) => x - y); Meter.hz = Math.round(1000 / a[30]); Meter.hzL = null; } };
Object.assign(MS, { Pace, Meter });
})(globalThis);
