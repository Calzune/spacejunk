// En körrunda: fysik, skador, energi och poäng. Rör inte skärmen, så den kan köras i node.
(function (G) {
'use strict';
const MS = G.MS, pl = G.planck || (typeof require !== 'undefined' ? require('../lib/planck.min.js') : null);
const V = (x, y) => new pl.Vec2(x, y), { CELL: C, PARTS } = MS, DT = 1 / 60;
const OWN = -1, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
let EFF = 0.62;            // hur mycket av batteriet som blir rörelse
const DIRS = [[1, 0], [0, -1], [-1, 0], [0, 1]]; // rot 0 höger, 1 ner, 2 vänster, 3 upp (y uppåt)

class Run {
  constructor({ build, planet, lvl = {}, track, have = [], free = false }) { // have: samlarsaker man redan har. free: provkörning, batteriet tar aldrig slut
    this.free = free; this.P = MS.PLANETS[planet]; this.planet = planet; this.track = track; this.lvl = lvl;
    this.world = new pl.World({ gravity: V(0, -this.P.g) });
    this.t = 0; this.storm = 0; this.events = []; this.hits = []; this.loose = []; this.over = null; this.endT = 0;
    this.st = { dist: 0, coins: 0, flips: 0, maxAir: 0, broken: 0, smashed: 0, regen: 0, maxV: 0, clean: true, dist250clean: false, cleanDist: 0,
      wheels: build.filter(p => PARTS[p.t].kind === 'wheel').length, studs: build.some(p => p.t === 'dubb'), cargo: false, bonus: 0, nuts: 0, trick: 0, combo: 0, jump: 0, air: 0, time: 0 };
    this.best = 0; this.bestT = 0; this.air = 0; this.spin = 0; this.lastA = 0; this.fuelOut = false; this.wreckGot = []; this.crash = 0; this.combo = 0; this.comboT = -99; this.stop = false;
    this._ground(); this._rover(build); this._events();
    this.coins = track.coins.map(c => ({ ...c })); this.cells = track.cells.map(c => ({ ...c })); this.finds = (track.finds || []).filter(f => !have.includes(f.i)).map(f => ({ ...f }));
    for (let i = 0; i < 20; i++) this.world.step(DT, 8, 3); // låt fjädringen sätta sig
    this.events.length = 0; this.hits.length = 0; for (const p of this.parts) p.hp = p.max; this.helmet = 100;
    this._snap();
  }
  l(t) { return this.lvl[t] || 0; }

  _ground() {
    const tr = this.track, b = this.world.createBody();
    this.gfix = b.createFixture(new pl.Chain(tr.pts.map(p => V(p[0], p[1]))), { friction: 1, userData: { ground: true } });
    this.blocks = tr.blocks.map(o => {
      const bd = this.world.createBody({ position: V(o.x, o.y + o.h / 2 - 0.1) }), k = { ...o, body: bd, dead: false };
      bd.createFixture(new pl.Box(o.w / 2, o.h / 2), { friction: 0.3, userData: { block: k } }); return k;
    });
    this.rocks = tr.rocks.map(o => {
      const bd = this.world.createBody({ type: 'dynamic', position: V(o.x, o.y), angularDamping: 0.6 }), pts = [];
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, r = o.r * (0.82 + 0.18 * Math.sin(i * 2.4 + o.v * 9)); pts.push(V(Math.cos(a) * r, Math.sin(a) * r)); }
      bd.createFixture(new pl.Polygon(pts), { density: 60, friction: 0.8, userData: { rock: true } });
      return { ...o, body: bd, pts };
    });
  }

  _shape(p) { // form i chassits koordinater
    const d = PARTS[p.t], h = C / 2 * 0.98, x = p.lx, y = p.ly;
    if (p.t === 'kil') { const c = [[-h, h], [h, h], [h, -h], [-h, -h]]; const tri = [[3, 2, 0], [0, 3, 1], [1, 0, 2], [2, 1, 3]][p.rot]; return new pl.Polygon(tri.map(i => V(x + c[i][0], y + c[i][1]))); }
    if (p.t === 'stol') return new pl.Polygon([V(x - C * 0.96, y + h * 0.7), V(x + C * 0.96, y + h * 0.7), V(x + C * 0.86, y - h * 0.7), V(x + C * 0.68, y - h), V(x - C * 0.68, y - h), V(x - C * 0.86, y - h * 0.7)]);
    if (p.t === 'borr') { const [dx, dy] = DIRS[p.rot], nx = -dy, ny = dx; const q = (a, b) => V(x + dx * a + nx * b, y + dy * a + ny * b); return new pl.Polygon([q(-h, -h * 0.8), q(h * 0.3, -h * 0.75), q(h * 1.5, 0), q(h * 0.3, h * 0.75), q(-h, h * 0.8)]); }
    return new pl.Box(d.w * C / 2 * 0.98, d.h * C / 2 * 0.98, V(x, y));
  }

  _rover(build) {
    const local = p => { const d = PARTS[p.t]; return [(p.c + d.w / 2 - 5.5) * C, -(p.r + d.h / 2 - 2.5) * C]; };
    let low = 9; for (const p of build) { const d = PARTS[p.t], y = local(p)[1] - d.h * C / 2; if (y < low) low = y; }
    const y0 = -low + 0.05; this.chassis = this.world.createBody({ type: 'dynamic', position: V(0, y0), angularDamping: 0.05 });
    const occ = MS.occupancy(build);
    this.build = build; this.parts = build.map((b, i) => {
      const d = PARTS[b.t], [lx, ly] = local(b), L = this.l(b.t), hp = d.hp * (1 + (d.cargo ? 0 : 0.2) * L);
      return { i, t: b.t, d, rot: b.rot || 0, lx, ly, L, hp, max: hp, alive: true, on: true, cool: 0, body: null, c: b.c, r: b.r };
    });
    for (const p of this.parts) if (p.d.kind === 'solid') { p.body = this.chassis; this._fix(this.chassis, p); }
    const s = this.parts.find(p => p.t === 'stol'); this.seat = s;
    this.headFix = this.chassis.createFixture(new pl.Circle(V(s.lx - 0.15, s.ly + 0.55), 0.19), { density: 14, friction: 0.4, filterGroupIndex: OWN, userData: { head: true } });
    this.wheels = [];
    for (const p of this.parts) if (p.d.kind !== 'solid') {
      const sup = MS.supports(build, occ, p.i); p.sup = sup.map(a => a.j); const a = sup[0], soft = build[a.j].t === 'fjader'; p.soft = soft;
      const bd = this.world.createBody({ type: 'dynamic', position: V(p.lx, p.ly + y0), angularDamping: 0.05 }); p.body = bd; p.dir = [a.dx, -a.dy]; p.ski = p.d.kind === 'ski';
      if (p.ski) bd.createFixture(new pl.Polygon([V(-0.36, -0.06), V(-0.36, -0.2), V(0.3, -0.2), V(0.5, -0.02), V(0.44, 0.02), V(0.2, -0.08)]), { density: p.d.mass / 0.1, friction: 0, filterGroupIndex: OWN, userData: { part: p } });
      else bd.createFixture(new pl.Circle(p.d.r), { density: p.d.mass / (Math.PI * p.d.r * p.d.r), friction: 0.9, filterGroupIndex: OWN, userData: { part: p } });
      p.joint = this.world.createJoint(new pl.WheelJoint({ enableMotor: true, maxMotorTorque: 0, motorSpeed: 0, frequencyHz: soft ? 2.7 : 5.5, dampingRatio: soft ? 0.75 : 0.8 }, this.chassis, bd, bd.getPosition(), V(-p.dir[0], -p.dir[1])));
      this.wheels.push(p);
    }
    this._totals(); this.E = this.cap;
  }
  _fix(body, p) {
    const f = body.createFixture(this._shape(p), { friction: p.t === 'kil' ? 0.12 : 0.35, filterGroupIndex: OWN, userData: { part: p } }), m = { massData: 0 };
    const md = { mass: 0, center: V(0, 0), I: 0 }; f.getShape().computeMass(md, 1); f.setDensity(p.d.mass / Math.max(0.01, md.mass)); p.fix = f; body.resetMassData();
  }
  _totals() {
    const on = this.parts.filter(p => p.alive && p.on), old = this.cap;
    this.cap = 0; this.pow = 0; this.tq = 0; this.gyro = 0; this.gyroL = this.l('svang');
    for (const p of on) { if (p.d.energy) this.cap += p.d.energy * (1 + MS.ELVL * p.L) * 1000; if (p.t === 'motor') { this.pow += MS.motorPower(p.L); this.tq += 150 * (1 + 0.14 * p.L); } if (p.t === 'svang') this.gyro++; }
    if (old && this.cap < old) this.E *= this.cap / old;
    this.wheels = this.wheels.filter(p => p.alive && p.on); this.drive = this.wheels.filter(p => !p.ski);
    this.rockets = on.filter(p => p.t === 'slack'); this.drills = on.filter(p => p.t === 'borr');
    this.M = this.chassis.getMass() + this.wheels.reduce((s, p) => s + p.body.getMass(), 0);
    // Hur mycket kraft hjulen kan ge innan bygget stegrar sig: lång och låg tål mer än kort och hög.
    const q = this.chassis.getLocalCenter(), rear = Math.min(...this.wheels.map(p => p.lx), 9), bot = Math.min(...this.wheels.map(p => p.ly - (p.d.r || 0.2)), 9);
    this.lean = this.wheels.length ? clamp((q.x - rear) / Math.max(0.3, q.y - bot), 0.22, 3) : 1;
  }

  _events() {
    const w = this.world, S = this.P.surf;
    const grip = c => {
      const a = c.getFixtureA().getUserData() || {}, b = c.getFixtureB().getUserData() || {}, p = a.part || b.part, o = a.part ? b : a;
      const k = a.block || b.block; if (k && k.dead) { c.setEnabled(false); return; }
      if (!p) return; let f;
      if (p.ski) f = 0.035 * (1 - 0.12 * p.L); else if (p.d.grip) f = p.d.grip[o.ground ? S : 'sten'] * (1 + 0.06 * p.L); else f = (p.t === 'kil' ? 0.12 : 0.35) * (S === 'is' ? 0.35 : 1);
      c.setFriction(f);
    };
    w.on('begin-contact', c => {
      const fa = c.getFixtureA(), fb = c.getFixtureB(), a = fa.getUserData() || {}, b = fb.getUserData() || {};
      const mine = a.part || a.head ? a : b.part || b.head ? b : null; if (!mine) return; const o = mine === a ? b : a; if (o.part || o.head) return;
      const m = c.getWorldManifold(null); if (!m || !m.points[0]) return;
      const q = m.points[0], va = fa.getBody().getLinearVelocityFromWorldPoint(q), vb = fb.getBody().getLinearVelocityFromWorldPoint(q);
      const vn = Math.abs((vb.x - va.x) * m.normal.x + (vb.y - va.y) * m.normal.y);
      if (o.block && !o.block.dead && (!mine.part || mine.part.on)) { if (vn * this.M > o.block.tough) { o.block.dead = true; c.setEnabled(false); this.hits.push({ smash: o.block, part: mine.part, x: q.x, y: q.y, vn }); return; } }
      this.hits.push({ part: mine.part, head: mine.head, vn, x: q.x, y: q.y, rock: o.rock });
    });
    w.on('pre-solve', grip);
  }

  _hurt(p, dmg, x, y) {
    if (!p.alive || dmg <= 0) return; p.hp -= dmg; p.flash = 0.25;
    if (p.hp <= 0) this._break(p, x, y);
  }
  _break(p, x, y) {
    if (!p.alive) return; p.alive = false; this.st.broken++; this.st.clean = false; this.events.push({ k: 'lost', p, x, y, on: p.on });
    if (p.d.kind === 'solid') { if (p.on && p.t === 'stol') { p.alive = true; p.hp = 1; this.helmet = 0; return; } p.body.destroyFixture(p.fix); }
    else { if (p.joint) { this.world.destroyJoint(p.joint); p.joint = null; } this.world.destroyBody(p.body); p.body = null; }
    if (p.on) this._regroup();
  }
  _regroup() { // delar som tappat kontakten med badkaret ramlar av
    const alive = this.parts.map(p => p.alive && p.on), con = MS.connected(this.build, alive), off = this.parts.filter(p => p.alive && p.on && !con.has(p.i));
    for (const p of this.wheels) if (p.alive && p.on && con.has(p.i) && !p.sup.some(j => alive[j] && con.has(j))) off.push(p);
    const solids = off.filter(p => p.d.kind === 'solid'), seen = new Set();
    for (const s of solids) if (!seen.has(s)) { // varje sammanhängande klump blir en egen kropp
      const grp = [s]; seen.add(s);
      for (let i = 0; i < grp.length; i++) for (const o of solids) if (!seen.has(o) && MS.neighbours(this.build[grp[i].i]).some(([c, r]) => MS.cellsOf(this.build[o.i]).some(q => q[0] === c && q[1] === r))) { seen.add(o); grp.push(o); }
      const ch = this.chassis, bd = this.world.createBody({ type: 'dynamic', position: ch.getPosition(), angle: ch.getAngle() });
      const va = ch.getLinearVelocityFromWorldPoint(ch.getWorldPoint(V(s.lx, s.ly)));
      for (const p of grp) { ch.destroyFixture(p.fix); p.on = false; p.body = bd; this._fix(bd, p); }
      bd.setLinearVelocity(va); bd.setAngularVelocity(ch.getAngularVelocity() + (Math.sin(this.t * 77) * 2)); this.loose.push({ body: bd, t: 0 });
    }
    for (const p of off) if (p.d.kind !== 'solid') { p.on = false; if (p.joint) { this.world.destroyJoint(p.joint); p.joint = null; } this.loose.push({ body: p.body, t: 0 }); }
    if (off.length) { this.st.clean = false; this.st.broken += off.length; this.events.push({ k: 'loose', n: off.length }); }
    this._totals();
  }

  _touch(body) { let e = body.getContactList(), g = false; while (e) { if (e.contact.isTouching() && e.contact.isEnabled()) { const a = e.contact.getFixtureA().getUserData() || {}, b = e.contact.getFixtureB().getUserData() || {}; if (a.ground || b.ground || a.block || b.block) { g = true; break; } } e = e.next; } return g; }

  step(inp) {
    this._snap(); const ch = this.chassis, vel = ch.getLinearVelocity(), pos = ch.getPosition(); this.t += DT;
    const dead = !!this.over, gas = inp.gas && !dead, brk = inp.brake && !dead, has = this.E > 0, n = this.drive.length;
    // markkontakt
    let wg = 0; for (const p of this.wheels) { p.gr = this._touch(p.body); if (p.gr) wg++; } const cg = this._touch(ch); this.grounded = wg > 0 || cg; this.wheelsDown = wg;
    // Med tomt batteri är bromsen en ren broms: hjulen låses tills man släpper, åt vilket håll bygget än rullar.
    if (!brk) this.stop = false; else if (!has) this.stop = true;
    // hjul
    this.load = 0; this.charging = 0; const inv = 60, ang = ch.getAngle(), avel = ch.getAngularVelocity();
    const front = this.wheels.length ? this.wheels.reduce((a, b) => b.lx > a.lx ? b : a) : null;
    let cap = this.M * this.P.g * Math.max(0.35, Math.cos(ang)) * this.lean * 1.12; if (front && !front.gr && this.grounded && avel > 0.25 && Math.cos(ang) > 0) cap *= 0.45;
    for (const p of this.drive) {
      const j = p.joint, w = j.getJointSpeed(), aw = Math.abs(w), r = p.d.r; let sp = 0, tq = 0.4;
      if (gas && has && this.pow) {
        sp = -p.d.vmax / r; tq = Math.min(this.tq, cap * r, this.pow / Math.max(aw, 3)) / n; if (!this.grounded) tq = Math.min(tq, 6);
      } else if (this.stop) { sp = 0; tq = p.gr ? this.M * this.P.g * r * 0.95 / n : 4;
      } else if (brk) {
        if (vel.x > 0.9) { sp = 0; tq = this.M * this.P.g * r * 0.75 / n; if (!p.gr) tq = 4; }
        else if (has && this.pow) { sp = 6 / r; tq = Math.min(this.tq, this.pow / Math.max(aw, 3)) / n; if (!this.grounded) tq = Math.min(tq, 6); }
      } else if (!has) tq = this.M * this.P.g * r * 0.035 / n;
      // Energin räknas på hur fort bygget rör sig, inte på hur fort hjulen spinner. Annars tar batteriet slut på sekunder i en brant.
      const mt = Math.abs(j.getMotorTorque(inv)), used = mt * aw, work = mt * Math.min(aw, Math.abs(vel.x) / r * 1.15);
      if (gas && has && this.pow) { this.E -= work * DT / EFF; this.load += used; }
      else if (brk && vel.x > 0.9 && p.gr) { const c = Math.min(used * 0.75, 2600 / n); if (this.E < this.cap) { this.E = Math.min(this.cap, this.E + c * DT); this.st.regen += c * DT; } this.charging += c; }
      else if (brk && !this.stop && has && this.pow) this.E -= work * DT / EFF;
      j.setMotorSpeed(sp); j.setMaxMotorTorque(tq);
    }
    if (!dead) this.E -= (gas ? 330 : 130) * DT;
    for (const p of this.wheels) if (p.ski) { // skidan hålls i linje med chassit
      const d = p.body.getAngle() - ch.getAngle(), w = p.body.getAngularVelocity() - ch.getAngularVelocity(), I = p.body.getInertia(); p.body.applyTorque(-I * (260 * d + 24 * w), true);
    }
    // brandsläckare
    this.boosting = false;
    if (inp.boost && !dead && has && this.rockets.length) for (const p of this.rockets) {
      const [dx, dy] = DIRS[p.rot], f = ch.getWorldVector(V(dx, dy)), F = 420 * (1 + 0.12 * p.L); ch.applyForce(V(f.x * F, f.y * F), ch.getWorldPoint(V(p.lx, p.ly)), true); this.E -= 3000 * (1 - 0.06 * p.L) * DT; this.boosting = true;
    }
    // luftkontroll
    const I = ch.getInertia(), av = ch.getAngularVelocity();
    if (!this.grounded) {
      const pow = 1.5 + Math.min(3, this.gyro) * 2.2 * (1 + 0.18 * this.gyroL), dir = (gas ? 1 : 0) - (brk && !this.stop ? 1 : 0);
      if (dir && Math.abs(av) < 5.5) ch.applyTorque(I * pow * dir * 1.6, true); else if (!dir && this.gyro) ch.applyTorque(-I * av * 2.2 * Math.min(2, this.gyro), true);
    }
    // storm
    this.storm = 0; for (const s of this.track.storms) if (pos.x > s[0] && pos.x < s[1]) { const g = 0.6 + 0.4 * Math.sin(this.t * 1.7) * Math.sin(this.t * 0.6 + 1); this.storm = g; ch.applyForceToCenter(V(-this.M * this.P.g * 0.17 * g, 0), true); }
    // borr
    this.drilling = false;
    for (const p of this.drills) { const [dx, dy] = DIRS[p.rot], q = ch.getWorldPoint(V(p.lx + dx * 0.5, p.ly + dy * 0.5)); p.spin = has;
      for (const k of this.blocks) if (!k.dead && Math.abs(q.x - k.x) < k.w / 2 + 0.22 && q.y > k.y - 0.3 && q.y < k.y + k.h + 0.2 && has) { k.hp -= 260 * (1 + 0.25 * p.L) * DT; this.E -= 400 * DT; this.drilling = true; this.drillAt = q; if (k.hp <= 0) this.hits.push({ smash: k, x: k.x, y: q.y, vn: 0, clean: true }); } }
    if (this.free) this.E = this.cap; if (this.E < 0) this.E = 0;

    this.world.step(DT, 8, 3); this._after(dead);
  }

  _after(dead) {
    const ch = this.chassis, pos = ch.getPosition(), vel = ch.getLinearVelocity(), P = this.P;
    for (const p of this.parts) { if (p.cool > 0) p.cool -= DT; if (p.flash > 0) p.flash -= DT; }
    this.crash *= 0.9;
    const hits = this.hits; this.hits = [];
    for (const h of hits) {
      if (h.smash) {
        const k = h.smash; if (k.gone) continue; k.gone = true; k.dead = true; this.world.destroyBody(k.body); this.st.smashed++; this.st.bonus += 5 * P.mult; this.events.push({ k: 'smash', b: k, x: h.x, y: h.y });
        if (!h.clean) { const v = ch.getLinearVelocity(); ch.setLinearVelocity(V(v.x * 0.8, v.y)); if (h.part) this._hurt(h.part, h.part.t === 'borr' ? 0 : h.part.t === 'kil' ? 8 : 26, h.x, h.y); else this.helmet -= 55; }
        continue;
      }
      if (h.head) { const d = (h.vn - 1.6) * 34; if (d > 0 && !dead) { this.helmet -= d; this.crash = 1; this.miss(); this.events.push({ k: 'head', x: h.x, y: h.y, d }); } continue; }
      const p = h.part; if (!p || !p.alive || p.cool > 0) continue;
      if (h.vn > 1.2) this.events.push({ k: 'bump', x: h.x, y: h.y, v: h.vn, w: p.d.kind !== 'solid' });
      const th = p.d.th * (p.soft ? 1.45 + 0.08 * this.l('fjader') : 1) * (p.on ? 1 : 0.6), over = h.vn - th;
      if (over > 0) { const d = over * 30; p.cool = 0.12; this.crash = Math.max(this.crash, Math.min(1, d / 80)); if (d > 14) this.miss(); this._hurt(p, d, h.x, h.y); if (p.on && p.d.kind === 'solid') for (const o of this.parts) if (o !== p && o.alive && o.on && o.d.kind === 'solid' && Math.abs(o.lx - p.lx) + Math.abs(o.ly - p.ly) < C * 1.55) this._hurt(o, d * 0.3, h.x, h.y); }
    }
    // plocka upp
    const near = (o, m) => { if (Math.abs(o.x - pos.x) > 5) return false; const q = ch.getLocalPoint(V(o.x, o.y)); for (const p of this.parts) if (p.alive && p.on) { if (Math.abs(q.x - p.lx) < p.d.w * C / 2 + m && Math.abs(q.y - p.ly) < p.d.h * C / 2 + m) return true; } return false; };
    if (!this.over) {
      for (const c of this.coins) if (!c.got && near(c, 0.32)) { c.got = true; this.st.nuts++; this.st.coins += 2 * P.mult; this.events.push({ k: 'coin', x: c.x, y: c.y }); }
      for (const c of this.cells) if (!c.got && near(c, 0.4)) { c.got = true; this.E = Math.min(this.cap, this.E + this.P.cell * 1000); this.events.push({ k: 'cell', x: c.x, y: c.y }); }
      for (const c of this.finds) if (!c.got && near(c, 0.42)) { c.got = true; this.events.push({ k: 'find', i: c.i, x: c.x, y: c.y }); }
      this.track.wrecks.forEach((w, i) => { if (pos.x > w && !this.wreckGot.includes(i)) { this.wreckGot.push(i); this.events.push({ k: 'wreck', i, x: w }); } });
    }
    // sträcka, luft och volter
    const s = this.st, a = ch.getAngle(); if (!this.over && pos.x > s.dist) { s.dist = pos.x; if (s.clean) s.cleanDist = pos.x; if (s.dist >= 250 && s.clean) s.dist250clean = true; }
    if (!this.over) { s.maxV = Math.max(s.maxV, vel.x); s.cargo = this.parts.some(p => p.d.cargo && p.alive && p.on); }
    if (pos.x > this.best + 0.3) { this.best = pos.x; this.bestT = this.t; }
    if (!this.grounded) { if (!this.air) this.jx = pos.x; this.air += DT; this.spin += a - this.lastA; if (!this.over) { s.air += DT; if (this.air > s.maxAir) s.maxAir = this.air; } }
    else { if (this.air > 0.25) this._land(a, pos); this.air = 0; this.spin = 0; }
    this.lastA = a;
    for (const o of this.loose) o.t += DT;
    if (this.loose.length > 14) { const o = this.loose.shift(); this._drop(o); }
    // slut?
    if (this.E <= 0 && !this.fuelOut) { this.fuelOut = true; this.events.push({ k: 'empty' }); } if (this.E > 0) this.fuelOut = false;
    if (!this.over) {
      const v = Math.hypot(vel.x, vel.y), idle = this.t - this.bestT; this.still = v < 0.25 && Math.abs(ch.getAngularVelocity()) < 0.3 ? (this.still || 0) + DT : 0;
      const canMove = this.E > 0 && ((this.pow && this.drive.some(p => p.gr)) || this.rockets.length);
      const halt = this.stop && v < 0.35; this.halt = halt ? (this.halt || 0) + DT : 0;
      if (pos.x >= this.track.len) this._end('goal');
      else if (this.helmet <= 0) { this.helmet = 0; this._end('helmet'); }
      else if ((this.E <= 0 && (this.still > 1.2 || idle > 6)) || this.halt > (this.E < this.cap * 0.06 ? 0.45 : 1.6)) this._end('energy');
      else if (!canMove && this.still > 2.6) this._end('stuck');
      else if (pos.y < this.track.hAt(pos.x) - 12) this._end('stuck');
    } else this.endT += DT;
  }
  // Landning: volter, långhopp och snygga landningar ger poäng. Flera konster i rad utan krasch ger kombo.
  _land(a, pos) {
    const s = this.st, P = this.P, f = Math.floor((Math.abs(this.spin) + 1.1) / 6.283), len = pos.x - this.jx, sl = Math.atan2(this.track.hAt(pos.x + 0.6) - this.track.hAt(pos.x - 0.6), 1.2), off = Math.abs(Math.atan2(Math.sin(a - sl), Math.cos(a - sl))); if (this.air > 0.9) this.events.push({ k: 'land', air: this.air, x: pos.x, y: pos.y }); if (this.over || !this.wheelsDown || off > 1.2) return;
    s.jump = Math.max(s.jump, len); let pts = 0; if (f > 0) { s.flips += f; pts += 25 * f; this.E = Math.min(this.cap, this.E + this.cap * 0.12 * f); } const far = this.air > 1.1 && len > 9; if (far) pts += Math.round(len * 0.5); if (!pts) return; const soft = off < 0.2; if (soft) pts += 5;
    this.combo = this.t - this.comboT < 6.5 ? this.combo + 1 : 1; this.comboT = this.t; s.combo = Math.max(s.combo, this.combo); pts = Math.round(pts * (1 + 0.5 * Math.min(4, this.combo - 1))); s.trick += pts; s.bonus += pts * P.mult; this.events.push({ k: 'trick', f, len: far ? len : 0, soft, pts: Math.round(pts * P.mult), c: this.combo, x: pos.x, y: pos.y });
  }
  miss() { if (this.combo > 1 && this.t - this.comboT < 6.5) this.events.push({ k: 'miss' }); this.combo = 0; this.comboT = -99; }
  _drop(o) { for (const p of this.parts) if (p.body === o.body) { p.alive = false; p.body = null; p.gone = true; } this.world.destroyBody(o.body); }
  _end(why) { this.over = why; this.st.time = this.t; this.events.push({ k: 'over', why }); }
  quit() { if (!this.over) this._end('quit'); }

  _snap() { const f = b => { const p = b.getPosition(); b._o = [p.x, p.y, b.getAngle()]; }; f(this.chassis); for (const p of this.wheels) f(p.body); for (const l of this.loose) f(l.body); for (const r of this.rocks) f(r.body); }

  // Vad rundan gav. best = tidigare rekord på planeten.
  reward(best) {
    const m = this.P.mult, d = Math.floor(this.st.dist), rows = [['Sträcka', Math.round(d * m)], ['Upplockat', Math.round(this.st.coins)]], fresh = Math.max(0, d - Math.floor(best || 0));
    if (fresh) rows.push(['Ny mark', Math.round(fresh * 2 * m)]); if (this.st.bonus) rows.push(['Konster och kross', Math.round(this.st.bonus)]);
    return { rows, sum: rows.reduce((s, r) => s + r[1], 0) };
  }
}
MS.Run = Run; MS.setEff = v => { EFF = v; }; MS.DIRS = DIRS;
if (typeof module !== 'undefined') module.exports = MS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
