// Körskärmen: kamera, ritning, partiklar och mätare.
(function (G) {
'use strict';
const MS = G.MS, A = MS.art, W = MS.world, { CELL, PARTS } = MS, OL = A.OL, T = Math.PI * 2, $ = id => document.getElementById(id);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const calm = G.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;

// Vilket håll varje sängfjäder ska peka, efter hjulet den bär.
function springs(build) { const occ = MS.occupancy(build), m = {}; build.forEach((p, i) => { if (PARTS[p.t].kind === 'solid') return; const s = MS.supports(build, occ, i)[0]; if (s && build[s.j].t === 'fjader') m[s.j] = [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]].find(q => q[0] === s.dx && q[1] === s.dy)[2]; }); return m; }

// Ritar en del med origo i delens mitt. cs = pixlar per ruta.
function drawPart(g, t, rot, cs, o = {}) {
  const d = PARTS[t], c = A.sprite(t, d.rot ? rot : 0, o.paint, o.dmg || 0), w = (d.w + A.PAD * 2) * cs, h = (d.h + A.PAD * 2) * cs; g.save();
  if (t === 'stol' && o.driver) { g.save(); g.scale(cs, cs); A.driver(g, o.driver); g.restore(); }
  if (t === 'fjader') { if (o.dir) g.rotate(o.dir * Math.PI / 2); if (o.squash) { g.translate(0, -cs / 2); g.scale(1, clamp(1 + o.squash, 0.45, 1.7)); g.translate(0, cs / 2); } }
  g.drawImage(c, -w / 2, -h / 2, w, h);
  if (t === 'svang') { g.save(); g.scale(cs, cs); g.translate(-0.5, -0.5); A.drum(g, o.drum || 0); g.restore(); }
  if (t === 'borr' && o.drill) { g.save(); g.rotate(rot * Math.PI / 2); g.scale(cs, cs); g.translate(-0.5, -0.5); A.drillBit(g, (o.drill * 3) % 1); g.restore(); }
  if (o.flash > 0) { g.globalAlpha = o.flash * 2; g.globalCompositeOperation = 'lighter'; g.drawImage(c, -w / 2, -h / 2, w, h); }
  g.restore();
}

const D = {
  run: null, inp: { gas: false, brake: false, boost: false }, acc: 0, parts: [], texts: [], paused: false,
  start(o) { // {build, planet, lvl, track, best, daily}
    this.o = o; this.run = new MS.Run(o); this.fjdir = springs(o.build); this.acc = 0; this.parts = []; this.texts = []; this.paused = false; this.done = false; this.t = 0; this.drum = 0; this.shake = 0; this.bob = 0; this.lean = 0; this.hurt = 0; this.dustT = 0; this.say(''); this.queue = [];
    this.inp.gas = this.inp.brake = this.inp.boost = false; for (const id of ['gas', 'brake', 'boost']) $(id).classList.remove('on');
    const p = this.run.chassis.getPosition(); this.cam = { x: p.x + 3, y: p.y, z: 1 };
    $('boost').hidden = !this.run.rockets.length; $('cargo').hidden = !this.run.parts.some(q => q.d.cargo); $('rec').textContent = o.best ? 'Rekord ' + Math.floor(o.best) + ' m' : ''; this.hud = {};
    if (!MS.app.S.seen.gas) this.say('Håll in <b>gasen</b> till höger', 4);
  },
  say(html, sec = 2.4) { const t = $('toast'); if (!html) { t.classList.remove('on'); this.toastT = 0; return; } t.innerHTML = html; t.classList.add('on'); this.toastT = sec; },
  once(k, html, sec) { const s = MS.app.S.seen; if (s[k]) return; s[k] = 1; this.say(html, sec); },

  update(dt) {
    if (!this.run || this.paused) return; const r = this.run, snd = MS.snd; this.t += dt; this.acc += Math.min(dt, 0.1);
    let n = 0; while (this.acc >= 1 / 60 && n++ < 6) { r.step(this.inp); this.acc -= 1 / 60; this.events(); }
    if (n > 6) this.acc = 0; this.al = clamp(this.acc * 60, 0, 1);
    const v = r.chassis.getLinearVelocity(), pos = r.chassis.getPosition(); if (this.inp.gas) MS.app.S.seen.gas = 1;
    // kamera
    const c = this.cam, f = 1 - Math.pow(0.002, dt), sp = Math.min(1, Math.abs(v.x) / 14), air = Math.min(3, Math.max(0, pos.y - r.track.hAt(pos.x) - 2)); c.x = lerp(c.x, pos.x + 2.6 + v.x * 0.32, 1 - Math.pow(0.0005, dt)); c.y = lerp(c.y, lerp(pos.y, r.track.hAt(pos.x + 4) + 1.2, 0.45), f); c.z = lerp(c.z, 1 - sp * 0.25 - air * 0.06, 1 - Math.pow(0.15, dt));
    // förare
    const ax = this.lv === undefined ? 0 : (v.x - this.lv) / Math.max(dt, 0.001), ay = this.lvy === undefined ? 0 : (v.y - this.lvy) / Math.max(dt, 0.001); this.lv = v.x; this.lvy = v.y; this.lean = lerp(this.lean, clamp(-ax * 0.03, -0.3, 0.3), 0.15); this.bob = lerp(this.bob, clamp(ay * 0.006, -0.09, 0.09), 0.25); this.hurt = Math.max(0, this.hurt - dt * 0.8);
    this.drum += dt * (2 + (r.grounded ? 0 : 14)); this.shake = Math.max(0, this.shake - dt * 2.4); if (this.toastT > 0 && (this.toastT -= dt) <= 0) $('toast').classList.remove('on');
    // damm och ångor
    const th = W.THEME[r.planet]; this.dustT += dt; if (this.dustT > 0.03) { this.dustT = 0; for (const w of r.wheels) if (w.gr) { const slip = Math.abs(w.ski ? 0 : w.joint.getJointSpeed() * w.d.r) - Math.abs(v.x), k = Math.min(1, Math.abs(v.x) / 12) * 0.35 + (slip > 1.5 ? 0.7 : 0); if (Math.random() < k) { const q = w.body.getPosition(); this.puff(q.x - 0.1, q.y - (w.d.r || 0.2) * 0.9, th.dust, -v.x * 0.1 - (slip > 1.5 ? 2 : 0), 0.5 + Math.random(), 0.1 + Math.random() * 0.13); } }
      const m = r.parts.find(p => p.t === 'motor' && p.alive && p.on); if (m && this.inp.gas && r.E > 0 && Math.random() < 0.5) { const q = r.chassis.getWorldPoint({ x: m.lx - 0.25, y: m.ly + 0.36 }); this.puff(q.x, q.y, '#6b6478', v.x * 0.5 - 0.6, 0.9, 0.09 + Math.random() * 0.06, 0.7); }
      if (r.boosting) for (const p of r.rockets) for (let i = 0; i < 3; i++) { const [dx, dy] = MS.DIRS[p.rot], q = r.chassis.getWorldPoint({ x: p.lx - dx * 0.42, y: p.ly - dy * 0.42 }), u = r.chassis.getWorldVector({ x: -dx, y: -dy }), s = 5 + Math.random() * 3; this.puff(q.x, q.y, '#fbfdff', v.x + u.x * s + Math.random() - 0.5, v.y + u.y * s + Math.random() - 0.5, 0.13 + Math.random() * 0.15, 0.9); }
      if (r.drilling) for (let i = 0; i < 2; i++) this.spark(r.drillAt.x, r.drillAt.y, r.planet === 'europa' ? '#e4fbff' : '#ffcf60', 4); }
    for (const p of this.parts) { p.t += dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; if (p.k === 'puff') { p.vx *= 0.96; p.vy *= 0.96; } } this.parts = this.parts.filter(p => p.t < p.life); if (this.parts.length > 220) this.parts.splice(0, this.parts.length - 220);
    for (const p of this.texts) p.t += dt; this.texts = this.texts.filter(p => p.t < 1.2);
    // ljud
    const rev = r.drive.length ? Math.min(1, Math.abs(r.drive[0].joint.getJointSpeed()) / 45) : 0; snd.engine(rev, this.inp.gas && r.E > 0 ? 1 : 0, r.pow > 0 && r.E > 0 && !r.over); snd.rocket(r.boosting); snd.wind(r.storm);
    // tips
    if (r.grounded && v.x > 7 && r.track.hAt(pos.x + 2) < pos.y - 2.4 && pos.x > 20) this.once('regen', '<b>Bromsa</b> i nedförsbackar så laddas batteriet', 4); if (r.air > 0.7 && pos.x > 30) this.once('air', 'I luften: gas lyfter nosen, broms sänker den', 4); if (r.storm) this.once('storm', 'Sandstorm! Vinden trycker dig bakåt', 3);
    this.mirror(); if (r.over && r.endT > (r.over === 'goal' ? 1.8 : 1.1) && !this.done) { this.done = true; snd.quiet(); MS.app.finish(r, this.o); }
  },
  puff(x, y, c, vx, vy, s, life = 0.8) { this.parts.push({ k: 'puff', x, y, vx, vy, c, s, life, t: 0, g: 0, a: 0, w: 0 }); },
  spark(x, y, c, s) { this.parts.push({ k: 'spark', x, y, vx: (Math.random() - 0.7) * s, vy: (Math.random() - 0.2) * s, c, s: 0.05 + Math.random() * 0.06, life: 0.5, t: 0, g: 8, a: 0, w: 0 }); },
  shard(x, y, c, s, v) { this.parts.push({ k: 'shard', x, y, vx: (Math.random() - 0.4) * v, vy: Math.random() * v, c, s, life: 1.3, t: 0, g: this.run.P.g * 1.3, a: Math.random() * 6, w: (Math.random() - 0.5) * 14, n: 3 + Math.floor(Math.random() * 3) }); },
  float(x, y, s) { this.texts.push({ x, y, s, t: 0 }); },
  events() {
    const r = this.run, snd = MS.snd;
    for (const e of r.events) {
      if (e.k === 'coin') { snd.coin(); for (let i = 0; i < 3; i++) this.spark(e.x, e.y, '#ffd95a', 4); } else if (e.k === 'cell') { snd.cell(); this.float(e.x, e.y + 0.6, 'Laddat!'); for (let i = 0; i < 8; i++) this.spark(e.x, e.y, '#7dffc4', 6); }
      else if (e.k === 'bump') { snd.bump(e.v); if (e.v > 3) for (let i = 0; i < 5; i++) this.puff(e.x, e.y + 0.1, W.THEME[r.planet].dust, (Math.random() - 0.5) * 5, Math.random() * 1.6, 0.14 + Math.random() * 0.14); if (!e.w && e.v > 2) for (let i = 0; i < 5; i++) this.spark(e.x, e.y, '#ffcf60', 6); }
      else if (e.k === 'head') { snd.crash(0.6); this.hurt = 1; this.shake = Math.max(this.shake, 0.5); } else if (e.k === 'lost') { snd.lost(); this.shake = 0.8; const a = e.p.t, q = e.p; for (let i = 0; i < 9; i++) this.shard(e.x, e.y, ['#8f8a9c', MS.PAINTS[this.o.paint].a, '#b9a58a'][i % 3], 0.09 + Math.random() * 0.13, 7); this.say(PARTS[a].name + ' gick sönder', 1.6); }
      else if (e.k === 'loose') { snd.crash(0.9); this.shake = 0.8; this.say(e.n > 1 ? e.n + ' delar lossnade' : 'En del lossnade', 1.6); }
      else if (e.k === 'smash') { snd.smash(); this.shake = Math.max(this.shake, 0.35); const ice = r.planet === 'europa'; for (let i = 0; i < 14; i++) this.shard(e.b.x + (Math.random() - 0.5) * 0.6, e.b.y + Math.random() * e.b.h, ice ? ['#e9fbff', '#a8e2ef', '#7fcbe0'][i % 3] : ['#e2574c', '#4c8fb8', '#edb93f'][i % 3], 0.1 + Math.random() * 0.16, 6); }
      else if (e.k === 'flip') { snd.flip(); this.float(e.x, e.y + 1.4, e.n > 1 ? e.n + ' volter!' : 'Volt!'); } else if (e.k === 'wreck') MS.app.wreck(e.i, this.o); else if (e.k === 'empty') { this.say('Batteriet är slut. Rulla så långt det går!', 2.4); }
      else if (e.k === 'over') { if (e.why === 'goal') { snd.win(); this.say('<b>I mål!</b>', 3); const p = r.chassis.getPosition(); for (let i = 0; i < 60; i++) this.shard(p.x + (Math.random() - 0.3) * 8, p.y + 3 + Math.random() * 3, ['#e2453a', '#ffc53d', '#37c48b', '#f285a2', '#4a79ea'][i % 5], 0.12, 6); } else snd.over(); }
    }
    if (r.crash > 0.3) { snd.crash(Math.min(1, r.crash)); this.shake = Math.max(this.shake, r.crash); r.crash = 0; } r.events.length = 0;
  },
  mirror() { // uppdatera mätarna bara när något ändras
    const r = this.run, h = this.hud, set = (k, v, f) => { if (h[k] !== v) { h[k] = v; f(v); } };
    set('d', Math.max(0, Math.floor(r.st.dist)), v => { $('dist').firstChild.textContent = v; }); set('g', Math.round(r.st.coins + r.st.bonus), v => { $('got').textContent = v; });
    const e = r.cap ? r.E / r.cap : 0; set('e', Math.round(e * 200) / 2, v => { $('ringV').style.strokeDasharray = v + ' 100'; }); set('low', e < 0.22, v => $('ring').classList.toggle('low', v)); set('chg', r.charging > 150, v => $('ring').classList.toggle('chg', v));
    set('h', Math.max(0, Math.round(r.helmet)), v => { $('helm').style.width = v + '%'; $('helm').style.background = v < 40 ? 'var(--red)' : ''; }); const c = r.parts.find(p => p.d.cargo); if (c) set('c', c.alive && c.on ? Math.max(0, Math.round(c.hp / c.max * 100)) : 0, v => { $('cargoB').style.width = v + '%'; $('cargoB').style.background = v < 40 ? 'var(--red)' : ''; });
    const best = this.o.best || 0; if (best > 20) set('rec', r.st.dist > best, v => { if (v) { $('rec').textContent = 'Nytt rekord!'; MS.snd.flip(); } });
  },

  draw(g, w, h, t, em) {
    const r = this.run; if (!r) return; const c = this.cam, Z = h / 6.3 * c.z, al = this.al || 0, sh = calm ? 0 : this.shake * this.shake * h * 0.02, ox = w * 0.5 + (Math.random() - 0.5) * sh, oy = h * 0.6 + (Math.random() - 0.5) * sh;
    const X = x => (x - c.x) * Z + ox, Y = y => oy - (y - c.y) * Z, view = { x0: c.x - ox / Z - 1, x1: c.x + (w - ox) / Z + 1, X, Y, Z }, tr = r.track, id = r.planet;
    W.sky(g, w, h, id, t, c.x); W.layers(g, w, h, id, c.x, c.y, h / 7.4);
    const vis = x => x > view.x0 - 3 && x < view.x1 + 3;
    // bakom rovern
    tr.wrecks.forEach((x, i) => { if (vis(x)) W.wreck(g, X(x), Y(tr.hAt(x)), Z, (this.o.found || []).includes(i) || r.wreckGot.includes(i), i, t); }); if (vis(tr.len)) W.goal(g, X(tr.len), Y(tr.hAt(tr.len)), Z, t);
    for (let m = 50; m < tr.len; m += 50) if (vis(m)) W.sign(g, X(m), Y(tr.hAt(m)), Z, String(m)); if (this.o.best > 20 && vis(this.o.best)) W.sign(g, X(this.o.best), Y(tr.hAt(this.o.best)), Z * 1.12, 'REK', true);
    for (let k = Math.floor(view.x0 / 9); k <= view.x1 / 9; k++) { const x = k * 9 + 4; if (x > -7 && x < tr.len) W.junk(g, k, X(x), Y(tr.hAt(x)), Z); }
    for (const b of r.blocks) if (!b.gone && vis(b.x)) W.block(g, id, X(b.x), Y(b.y - 0.1), b.w * Z, b.h * Z, b.hp, b.v);
    for (const q of r.coins) if (!q.got && vis(q.x)) W.nut(g, X(q.x), Y(q.y) + Math.sin(t * 3 + q.x) * Z * 0.04, Z * 0.2, t * 2.6 + q.x * 0.5); for (const q of r.cells) if (!q.got && vis(q.x)) W.can(g, X(q.x), Y(q.y), Z * 0.34, t);
    this.particles(g, X, Y, Z, 'puff'); this.rover(g, X, Y, Z, al, t);
    W.ground(g, w, h, tr, view);
    for (const q of r.rocks) { const b = q.body, o = b._o, p = b.getPosition(); if (!vis(p.x)) continue; g.save(); g.translate(X(lerp(o[0], p.x, al)), Y(lerp(o[1], p.y, al))); g.rotate(-lerp(o[2], b.getAngle(), al)); g.scale(Z, Z); A.solid(g, () => A.path(g, q.pts.map(v => [v.x, -v.y])), W.THEME[id].ground, [-q.r, -q.r, q.r * 2, q.r * 2], 0.06); g.restore(); }
    this.particles(g, X, Y, Z, 'rest');
    if (r.storm || tr.storms.some(s => view.x1 > s[0] && view.x0 < s[1])) this.stormDraw(g, w, h, t, tr, view, X);
    g.textAlign = 'center'; for (const q of this.texts) { const k = q.t / 1.2; g.globalAlpha = 1 - k * k; g.font = `${Z * 0.55}px Stencil, sans-serif`; g.lineWidth = Z * 0.13; g.strokeStyle = OL; g.lineJoin = 'round'; g.strokeText(q.s, X(q.x), Y(q.y + k * 1.2)); g.fillStyle = '#ffc53d'; g.fillText(q.s, X(q.x), Y(q.y + k * 1.2)); } g.globalAlpha = 1;
    this.strip(g, w, h, em);
  },
  particles(g, X, Y, Z, kind) { for (const p of this.parts) { const puff = p.k === 'puff'; if ((kind === 'puff') !== puff) continue; const k = p.t / p.life; g.globalAlpha = puff ? (1 - k) * 0.55 : 1 - k * k; g.fillStyle = p.c; if (puff) { A.circ(g, X(p.x), Y(p.y), p.s * (1 + k * 2) * Z); g.fill(); } else if (p.k === 'spark') { g.fillRect(X(p.x), Y(p.y), p.s * Z, p.s * Z); } else { g.save(); g.translate(X(p.x), Y(p.y)); g.rotate(p.a); g.beginPath(); for (let i = 0; i < p.n; i++) { const a = i / p.n * T; g.lineTo(Math.cos(a) * p.s * Z, Math.sin(a) * p.s * Z * 0.7); } g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = Z * 0.03; g.stroke(); g.restore(); } } g.globalAlpha = 1; },
  rover(g, X, Y, Z, al, t) {
    const r = this.run, cs = CELL * Z, paint = this.o.paint, dm = p => p.hp / p.max < 0.34 ? 2 : p.hp / p.max < 0.7 ? 1 : 0;
    const at = b => { const o = b._o || [b.getPosition().x, b.getPosition().y, b.getAngle()], p = b.getPosition(); return [lerp(o[0], p.x, al), lerp(o[1], p.y, al), lerp(o[2], b.getAngle(), al)]; };
    const ch = at(r.chassis), cosA = Math.cos(ch[2]), sinA = Math.sin(ch[2]), loc = (x, y) => { const dx = x - ch[0], dy = y - ch[1]; return [dx * cosA + dy * sinA, -dx * sinA + dy * cosA]; };
    const body = (list, a) => { g.save(); g.translate(X(a[0]), Y(a[1])); g.rotate(-a[2]);
      for (const p of list) { g.save(); g.translate(p.lx * Z, -p.ly * Z); const o = { paint, dmg: dm(p), flash: p.flash, drum: this.drum * (1 + this.run.gyro * 0), drill: p.t === 'borr' && r.E > 0 ? t * (r.drilling ? 3 : 1) : 0.01 };
        if (p.t === 'fjader') { o.dir = this.fjdir[p.i] || 0; const w = r.wheels.find(q => q.sup[0] === p.i); if (w && p.on) { const q = at(w.body), l = loc(q[0], q[1]); o.squash = -((l[0] - w.lx) * w.dir[0] + (l[1] - w.ly) * w.dir[1]) / CELL; } }
        if (p.t === 'stol') o.driver = { lean: this.lean, bob: this.bob, blink: Math.sin(t * 0.9) > 0.985, hurt: Math.max(this.hurt, r.helmet < 45 ? 0.5 : 0), gas: this.inp.gas ? 1 : 0, look: this.inp.brake ? -1 : 1 };
        drawPart(g, p.t, p.rot, cs, o); g.restore(); } g.restore(); };
    for (const l of r.loose) { const ps = r.parts.filter(p => p.body === l.body); if (!ps.length) continue; if (ps[0].d.kind === 'solid') body(ps, at(l.body)); else this.wheel(g, ps[0], at(l.body), X, Y, Z, dm(ps[0])); }
    // fästen till hjulen
    g.lineCap = 'round'; for (const w of r.wheels) { if (w.ski) continue; const q = at(w.body), sx = w.lx + w.dir[0] * (w.d.w * CELL / 2 + 0.05), sy = w.ly + w.dir[1] * (w.d.h * CELL / 2 + 0.05), ax = ch[0] + sx * cosA - sy * sinA, ay = ch[1] + sx * sinA + sy * cosA; for (const [c, lw] of [[OL, 0.17], ['#8f8a9c', 0.09]]) { g.strokeStyle = c; g.lineWidth = lw * Z; g.beginPath(); g.moveTo(X(ax), Y(ay)); g.lineTo(X(q[0]), Y(q[1])); g.stroke(); } }
    const on = r.parts.filter(p => p.alive && p.on && p.d.kind === 'solid'), rank = { stol: 0, fjader: -1 }; on.sort((a, b) => (rank[a.t] ?? 1) - (rank[b.t] ?? 1)); body(on, ch); for (const w of r.wheels) this.wheel(g, w, at(w.body), X, Y, Z, dm(w));
  },
  wheel(g, p, a, X, Y, Z, dmg) { g.save(); g.translate(X(a[0]), Y(a[1])); g.rotate(-a[2]); drawPart(g, p.t, 0, CELL * Z, { paint: this.o.paint, dmg, flash: p.flash }); g.restore(); },
  stormDraw(g, w, h, t, tr, v, X) { for (const s of tr.storms) { const a = Math.max(0, X(s[0])), b = Math.min(w, X(s[1])); if (b <= a) continue; g.save(); g.beginPath(); g.rect(a, 0, b - a, h); g.clip(); g.fillStyle = 'rgba(205,110,60,.3)'; g.fillRect(a, 0, b - a, h); g.strokeStyle = 'rgba(255,214,160,.6)'; g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const q = Math.abs(Math.sin(i * 91.7)), y = q * h, x = w - ((t * (0.9 + q) * h * 1.5 + i * 131 + v.x0 * 14) % (w + 200)) + 100; g.lineWidth = h * (0.003 + q * 0.005); g.beginPath(); g.moveTo(x, y); g.lineTo(x + h * (0.1 + q * 0.14), y - h * 0.008); g.stroke(); } g.restore(); } },
  strip(g, w, h, em) { // banan i miniatyr
    const r = this.run, tr = r.track, x0 = (r.parts.some(p => p.d.cargo) ? 23 : 16) * em, x1 = w - 12 * em, y = em * 2.5, W1 = x1 - x0; if (W1 < 80) return; const fx = m => x0 + clamp(m / tr.len, 0, 1) * W1;
    if (!this.o.mini) { const a = []; let lo = 99, hi = -99; for (let i = 0; i <= 120; i++) { const v = tr.hAt(i / 120 * tr.len); a.push(v); lo = Math.min(lo, v); hi = Math.max(hi, v); } this.o.mini = a.map(v => (v - lo) / (hi - lo + 1)); }
    g.fillStyle = 'rgba(35,26,43,.72)'; A.rr(g, x0 - em * 0.5, em * 0.6, W1 + em, em * 2.2, em * 0.5); g.fill(); const line = to => { g.beginPath(); g.moveTo(x0, y); const n = Math.ceil(120 * to); for (let i = 0; i <= n; i++) g.lineTo(x0 + Math.min(i / 120, to) * W1, y - this.o.mini[Math.min(120, i)] * em * 1.1); g.lineTo(x0 + to * W1, y); g.closePath(); };
    line(1); g.fillStyle = 'rgba(255,255,255,.32)'; g.fill(); const pr = clamp(r.st.dist / tr.len, 0, 1); if (pr > 0.004) { line(pr); g.fillStyle = '#37c48b'; g.fill(); }
    for (const s of tr.storms) { g.fillStyle = 'rgba(255,150,80,.5)'; g.fillRect(fx(s[0]), em * 0.75, fx(s[1]) - fx(s[0]), em * 0.28); } g.fillStyle = '#7dffc4'; for (const q of r.cells) if (!q.got) g.fillRect(fx(q.x) - em * 0.1, em * 0.85, em * 0.2, em * 0.32);
    tr.wrecks.forEach((q, i) => { const got = (this.o.found || []).includes(i) || r.wreckGot.includes(i); g.fillStyle = got ? 'rgba(255,255,255,.55)' : '#ffc53d'; const x = fx(q); g.fillRect(x, em * 0.8, em * 0.12, y - em * 0.8); g.beginPath(); g.moveTo(x, em * 0.8); g.lineTo(x + em * 0.75, em * 1.08); g.lineTo(x, em * 1.36); g.fill(); });
    if (this.o.best > 5) { g.fillStyle = '#fff'; g.fillRect(fx(this.o.best) - em * 0.06, em * 0.75, em * 0.12, em * 1.9); }
    const p = fx(r.chassis.getPosition().x), i = Math.round(clamp(r.chassis.getPosition().x / tr.len, 0, 1) * 120); A.circ(g, p, y - this.o.mini[i] * em * 1.1, em * 0.34); g.fillStyle = '#e2453a'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = em * 0.13; g.stroke();
  }
};
MS.drive = D; MS.drawPart = drawPart; MS.springs = springs;
})(globalThis);
