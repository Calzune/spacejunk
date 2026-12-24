// En körrunda: fysik, skador, energi och poäng. Rör inte skärmen, så den kan köras i node.
(function (G) {
'use strict';
const MS = G.MS, pl = G.planck || (typeof require !== 'undefined' ? require('../lib/planck.min.js') : null);
const V = (x, y) => new pl.Vec2(x, y), { CELL: C, PARTS } = MS, DT = 1 / 60;
const OWN = -1, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
let EFF = 0.62;            // hur mycket av batteriet som blir rörelse
const DIRS = [[1, 0], [0, -1], [-1, 0], [0, 1]]; // rot 0 höger, 1 ner, 2 vänster, 3 upp (y uppåt)

class Run {
  constructor({ build, planet, lvl = {}, track, have = [], free = false, verk = {}, regel = {} }) { // have: samlarsaker man redan har. free: provkörning, batteriet tar aldrig slut
    this.free = free; this.P = regel.g ? { ...MS.PLANETS[planet], g: MS.PLANETS[planet].g * regel.g } : MS.PLANETS[planet]; this.batK = regel.bat || 1; this.tidMax = regel.tid || 0; this.g = this.P.g; this.jumpT = 0; this.jacked = false; this.planet = planet; this.track = track; this.lvl = lvl;
    this.world = new pl.World({ gravity: V(0, -this.P.g) });
    this.t = 0; this.storm = 0; this.events = []; this.hits = []; this.loose = []; this.over = null; this.endT = 0;
    this.st = { dist: 0, coins: 0, flips: 0, maxAir: 0, broken: 0, smashed: 0, regen: 0, maxV: 0, clean: true, dist250clean: false, cleanDist: 0,
      wheels: build.filter(p => PARTS[p.t].kind === 'wheel').length, studs: build.some(p => p.t === 'dubb'), cargo: false, cargoDist: 0, bonus: 0, nuts: 0, trick: 0, combo: 0, jump: 0, air: 0, time: 0, geysers: 0, bounces: 0, swim: 0, gaps: 0, bubbles: 0, mines: 0, gears: 0, lifts: 0, portals: 0, shots: 0 };
    this.best = 0; this.bestT = 0; this.air = 0; this.spin = 0; this.lastA = 0; this.fuelOut = false; this.wreckGot = []; this.crash = 0; this.combo = 0; this.comboT = -99; this.stop = false; this.wet = 0; this.lavaT = 0; this.pit = 0; this.verk = { barg: verk.barg || 0, lina: verk.lina || 0 }; this.drag = verk.magnet ? 0.8 + 0.4 * verk.magnet : 0; this.komT = 6.5 + 0.9 * (verk.termos || 0);
    this._ground(); this._rover(build); this._events();
    this.coins = track.coins.map(c => ({ ...c })); this.cells = track.cells.map(c => ({ ...c })); this.finds = (track.finds || []).filter(f => !have.includes(f.i)).map(f => ({ ...f }));
    for (let i = 0; i < 20; i++) this.world.step(DT, 8, 3); // låt fjädringen sätta sig
    this.events.length = 0; this.hits.length = 0; for (const p of this.parts) p.hp = p.max; this.helmet = 100;
    this._snap();
  }
  l(t) { return this.lvl[t] || 0; }

  _ground() {
    const tr = this.track, b = this.world.createBody();
    this.gfix = b.createFixture(new pl.Chain(tr.pts.map(p => V(p[0], p[1]))), { friction: 1, filterCategoryBits: 2, userData: { ground: true } });
    // Block, stenar, broar och svampar får kroppar först när bilen närmar sig. Långa banor kostar då inget extra.
    this.blocks = tr.blocks.map(o => ({ ...o, body: null, dead: false })); this.rocks = tr.rocks.map(o => ({ ...o, body: null })); this.bridges = (tr.bridges || []).map(o => ({ ...o, planks: null })); this.shrooms = (tr.bounce || []).map(o => ({ ...o, body: null, cool: 0, hit: 0 })); this.geysers = (tr.geysers || []).map(o => ({ ...o, t: -1, got: false })); this.gb = b;
    // Rörliga saker: stora kugghjul, hissar, pendlar och minor.
    const own = l => (l || []).map(o => ({ ...o, body: null })); this.gears = own(tr.gears); this.lifts = own(tr.lifts).map(o => ({ ...o, up: 0, on: false })); this.pends = own(tr.pends); this.mines = own(tr.mines); this.cols = (tr.cols || []).map(o => ({ ...o })); this.ports = (tr.ports || []).map(o => ({ ...o })); this.guns = (tr.guns || []).map(o => ({ ...o, t: -1 })); this.soft = (tr.soft || []).map(o => ({ ...o, cool: 0, hit: 0 })); this.seesaws = own(tr.seesaws); this.gun = null;
    this._spawn(0);
  }
  _spawn(x) {
    const W = this.world, X = this.spawnX = x + 8, ok = o => !o.body && !o.gone && o.x < X + 50;
    for (const k of this.blocks) if (ok(k)) { k.body = W.createBody({ position: V(k.x, k.y + k.h / 2 - 0.1) }); k.body.createFixture(new pl.Box(k.w / 2, k.h / 2), { friction: 0.3, userData: { block: k } }); }
    for (const o of this.rocks) if (ok(o)) {
      const bd = o.body = W.createBody({ type: 'dynamic', position: V(o.x, o.y), angularDamping: 0.6 }), pts = o.pts = [];
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, r = o.r * (0.82 + 0.18 * Math.sin(i * 2.4 + o.v * 9)); pts.push(V(Math.cos(a) * r, Math.sin(a) * r)); }
      bd.createFixture(new pl.Polygon(pts), { density: 60, friction: 0.8, userData: { rock: true } });
    }
    for (const o of this.shrooms) if (ok(o)) { o.body = W.createBody({ position: V(o.x, o.y) }); const q = []; for (let i = 0; i < 7; i++) { const a = Math.PI * i / 6; q.push(V(Math.cos(a) * o.r, Math.sin(a) * 0.3 - 0.06)); } o.body.createFixture(new pl.Polygon(q), { friction: 0.9, userData: { ground: true, shroom: o } }); }
    for (const o of this.gears) if (ok(o)) { o.body = W.createBody({ type: 'kinematic', position: V(o.x, o.y), angularVelocity: o.w }); const u = { ground: true, gear: o, metal: true }, n = Math.round(o.r * 4.4); o.n = n; o.body.createFixture(new pl.Circle(o.r - 0.08), { friction: 1, userData: u }); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, q = (r, k) => V(Math.cos(a + k / r) * r, Math.sin(a + k / r) * r); o.body.createFixture(new pl.Polygon([q(o.r - 0.14, -0.27), q(o.r - 0.14, 0.27), q(o.r + 0.05, 0.17), q(o.r + 0.05, -0.17)]), { friction: 1, userData: u }); } }
    for (const o of this.lifts) if (!o.body && o.a < X + 50) { o.body = W.createBody({ type: 'kinematic', position: V((o.a + o.b) / 2, o.y - 0.16) }); o.body.createFixture(new pl.Box((o.b - o.a) / 2 - 0.12, 0.16), { friction: 1, userData: { ground: true, metal: true } }); o.x = (o.a + o.b) / 2; }
    for (const o of this.pends) if (ok(o)) { o.top = o.y + o.L + 1.55; const a = o.A * Math.sin(o.ph); o.body = W.createBody({ type: 'dynamic', position: V(o.x + Math.sin(a) * o.L, o.top - Math.cos(a) * o.L), gravityScale: 1.9, angle: a }); o.body.createFixture(new pl.Circle(0.52), { density: 15 / 0.85, friction: 0.2, restitution: 0.1, userData: { pend: o } }); W.createJoint(new pl.RevoluteJoint({}, this.gb, o.body, V(o.x, o.top))); }
    // Gungbrädan står med vänster ände mot marken tills någon kör över mitten.
    for (const o of this.seesaws) if (ok(o)) { const th = o.th = Math.asin(o.H / o.L), bd = o.body = W.createBody({ type: 'dynamic', position: V(o.x, o.y + o.H), angularDamping: 0.8 }); bd.createFixture(new pl.Box(o.L, 0.09), { density: 60 / (o.L * 0.36), friction: 1, filterMaskBits: 0xFFFF ^ 2, userData: { ground: true, metal: true, gung: o } }); W.createJoint(new pl.RevoluteJoint({ enableLimit: true, lowerAngle: -th, upperAngle: th }, this.gb, bd, V(o.x, o.y + o.H))); bd.setTransform(V(o.x, o.y + o.H), th); bd._o = [o.x, o.y + o.H, th]; }
    for (const o of this.mines) if (ok(o)) { o.body = W.createBody({ type: 'kinematic', position: V(o.x, o.y) }); o.body.createFixture(new pl.Circle(0.4), { friction: 0.2, userData: { mine: o } }); }
    for (const o of this.bridges) if (!o.planks && o.a < X + 50) {
      const n = o.n, w = (o.b - o.a) / n; o.planks = []; let prev = this.gb, ax = o.a;
      for (let i = 0; i <= n; i++) { if (i < n) { const bd = W.createBody({ type: 'dynamic', position: V(o.a + w * (i + 0.5), o.y - 0.08), angularDamping: 1.2, linearDamping: 0.15 }); bd.createFixture(new pl.Box(w / 2 * 1.02, 0.08), { density: 26 / (w * 0.16), friction: 0.9, filterGroupIndex: -2, userData: { ground: true, plank: true } }); W.createJoint(new pl.RevoluteJoint({}, prev, bd, V(ax, o.y - 0.08))); o.planks.push(bd); prev = bd; ax += w; } else W.createJoint(new pl.RevoluteJoint({}, prev, this.gb, V(o.b, o.y - 0.08))); }
      for (const bd of o.planks) { const p = bd.getPosition(); bd._o = [p.x, p.y, 0]; }
    }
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
      const d = PARTS[b.t], [lx, ly] = local(b), L = this.l(b.t), k = f => MS.boost(b.t, L, f), hp = d.hp * (1 + (d.cargo ? 0 : 0.2) * L) * k('hp');
      return { i, t: b.t, d, rot: b.rot || 0, lx, ly, L, hp, max: hp, alive: true, on: true, cool: 0, body: null, c: b.c, r: b.r, mass: d.mass * k('mass'), grip: k('grip'), vmax: (d.vmax || 0) * k('vmax'), eff: k('eff'), eco: k('eco') };
    });
    for (const p of this.parts) if (p.d.kind === 'solid') { p.body = this.chassis; this._fix(this.chassis, p); }
    const s = this.parts.find(p => p.t === 'stol'); this.seat = s;
    this.headFix = this.chassis.createFixture(new pl.Circle(V(s.lx - 0.15, s.ly + 0.55), 0.19), { density: 14, friction: 0.4, filterGroupIndex: OWN, userData: { head: true } });
    this.wheels = [];
    for (const p of this.parts) if (p.d.kind !== 'solid') {
      const sup = MS.supports(build, occ, p.i); p.sup = sup.map(a => a.j); const a = sup[0], soft = build[a.j].t === 'fjader'; p.soft = soft;
      const bd = this.world.createBody({ type: 'dynamic', position: V(p.lx, p.ly + y0), angularDamping: 0.05 }); p.body = bd; p.dir = [a.dx, -a.dy]; p.ski = p.d.kind === 'ski';
      if (p.ski) bd.createFixture(new pl.Polygon([V(-0.36, -0.06), V(-0.36, -0.2), V(0.3, -0.2), V(0.5, -0.02), V(0.44, 0.02), V(0.2, -0.08)]), { density: p.mass / 0.1, friction: 0, filterGroupIndex: OWN, userData: { part: p } });
      else bd.createFixture(new pl.Circle(p.d.r), { density: p.mass / (Math.PI * p.d.r * p.d.r), friction: 0.9, restitution: p.d.bounce || 0, filterGroupIndex: OWN, userData: { part: p } });
      p.joint = this.world.createJoint(new pl.WheelJoint({ enableMotor: true, maxMotorTorque: 0, motorSpeed: 0, frequencyHz: soft ? 2.7 : 5.5, dampingRatio: soft ? 0.75 : 0.8 }, this.chassis, bd, bd.getPosition(), V(-p.dir[0], -p.dir[1])));
      this.wheels.push(p);
    }
    this._totals(); this.E = this.cap; this.left = this.tidMax;
  }
  _fix(body, p) {
    const f = body.createFixture(this._shape(p), { friction: p.t === 'kil' ? 0.12 : 0.35, filterGroupIndex: OWN, userData: { part: p } }), m = { massData: 0 };
    const md = { mass: 0, center: V(0, 0), I: 0 }; f.getShape().computeMass(md, 1); f.setDensity(p.mass / Math.max(0.01, md.mass)); p.fix = f; body.resetMassData();
  }
  _totals() {
    const on = this.parts.filter(p => p.alive && p.on), old = this.cap;
    this.cap = 0; this.pow = 0; this.tq = 0; this.gyro = 0; this.gyroL = this.l('svang'); this.helm = MS.boost('stol', this.l('stol'), 'helm'); this.eco = MS.boost('motor', this.l('motor'), 'eco'); this.tuff = MS.boost('fjader', this.l('fjader'), 'eff'); const pw = MS.boost('motor', this.l('motor'), 'power');
    for (const p of on) { if (p.d.energy) this.cap += MS.energyOf(p.t, p.L) * 1000; if (p.t === 'motor') { this.pow += MS.motorPower(p.L); this.tq += 150 * (1 + 0.14 * p.L) * pw; } if (p.t === 'svang') { this.gyro++; this.gyroK = p.eff; } }
    this.cap *= this.batK; if (old && this.cap < old) this.E *= this.cap / old;
    this.wheels = this.wheels.filter(p => p.alive && p.on); this.drive = this.wheels.filter(p => !p.ski);
    this.fans = on.filter(p => p.t === 'flakt'); this.wings = on.filter(p => p.t === 'vinge'); this.brollys = on.filter(p => p.t === 'paraply'); this.rings = on.filter(p => p.d.float); this.pull = on.reduce((q, p) => q + (p.t === 'magnet' ? 260 * (1 + 0.16 * p.L) * p.eff : 0), 0); this.sun = on.reduce((q, p) => q + (p.t === 'sol' ? 110 * (1 + 0.16 * p.L) * p.eff : 0), 0) * (this.P.sun || 1);
    this.ballo = on.filter(p => p.t === 'ballong'); this.jacks = on.filter(p => p.t === 'dom'); this.vac = on.filter(p => p.t === 'sug'); this.reach = this.vac.length ? MS.suck(this.vac[0].L) * (1 + 0.25 * (this.vac.length - 1)) : 0; this.bikes = on.filter(p => p.t === 'cykel'); this.cakes = on.filter(p => p.t === 'fyrv'); this.organ = on.filter(p => p.t === 'orgel').reduce((a, p, i) => a + MS.spel(p.L) * (i ? 0.5 : 1), 0); if (this.raket === undefined) this.raket = this.cakes.reduce((a, p) => a + Math.round(3 * MS.boost('fyrv', p.L, 'antal')), 0);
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
      if (p.ski) f = 0.035 * MS.slide(p.L) / p.eff; else if (p.d.grip) f = p.d.grip[o.ground && !o.metal ? S : 'sten'] * (1 + 0.06 * p.L) * p.grip * (1 - 0.4 * (p.mud || 0)); else f = (p.t === 'kil' ? 0.12 : 0.35) * (S === 'is' ? 0.35 : 1);
      c.setFriction(f); if (p.d.bounce) c.setRestitution(Math.min(0.8, p.d.bounce * p.eff));
    };
    w.on('begin-contact', c => {
      const fa = c.getFixtureA(), fb = c.getFixtureB(), a = fa.getUserData() || {}, b = fb.getUserData() || {};
      const mine = a.part || a.head ? a : b.part || b.head ? b : null; if (!mine) return; const o = mine === a ? b : a; if (o.part || o.head) return;
      const m = c.getWorldManifold(null); if (!m || !m.points[0]) return;
      const q = m.points[0], va = fa.getBody().getLinearVelocityFromWorldPoint(q), vb = fb.getBody().getLinearVelocityFromWorldPoint(q);
      const vn = Math.abs((vb.x - va.x) * m.normal.x + (vb.y - va.y) * m.normal.y);
      if (o.shroom) { this.hits.push({ shroom: o.shroom, vn, x: q.x, y: q.y }); return; }
      if (o.mine) { this.hits.push({ mine: o.mine, part: mine.part, vn, x: q.x, y: q.y }); return; } if (o.gear && !o.gear.got) o.gear.got = 1; if (o.pend) { this.hits.push({ part: mine.part, head: mine.head, vn: vn * (mine.head ? 0.36 : 0.7), x: q.x, y: q.y, pend: o.pend }); return; }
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
    if (this.chassis.getPosition().x > this.spawnX) this._spawn(this.chassis.getPosition().x); this._snap(); const ch = this.chassis, vel = ch.getLinearVelocity(), pos = ch.getPosition(); this.t += DT;
    const dead = !!this.over, gas = inp.gas && !dead, brk = inp.brake && !dead, has = this.E > 0, n = this.drive.length;
    // markkontakt
    let wg = 0; for (const p of this.wheels) { p.gr = this._touch(p.body); if (p.gr) wg++; } const cg = this._touch(ch); this.grounded = wg > 0 || cg; this.wheelsDown = wg;
    // Med tomt batteri är bromsen en ren broms: hjulen låses tills man släpper, åt vilket håll bygget än rullar.
    if (!brk) this.stop = false; else if (!has) this.stop = true;
    // hjul
    this.load = 0; this.charging = 0; const inv = 60, ang = ch.getAngle(), avel = ch.getAngularVelocity();
    const front = this.wheels.length ? this.wheels.reduce((a, b) => b.lx > a.lx ? b : a) : null;
    const mag = this.pull && this.grounded ? this.pull : 0; let cap = (this.M * this.g + mag) * Math.max(0.35, Math.cos(ang)) * this.lean * 1.12; if (front && !front.gr && this.grounded && avel > 0.25 && Math.cos(ang) > 0) cap *= 0.45;
    for (const p of this.drive) {
      const j = p.joint, w = j.getJointSpeed(), aw = Math.abs(w), r = p.d.r; let sp = 0, tq = 0.4;
      if (gas && has && this.pow) {
        sp = -p.vmax / r; tq = Math.min(this.tq, cap * r, this.pow / Math.max(aw, 3)) / n; if (!this.grounded) tq = Math.min(tq, 6);
      } else if (this.stop) { sp = 0; tq = p.gr ? this.M * this.g * r * 0.95 / n : 4;
      } else if (brk) {
        if (vel.x > 0.9) { sp = 0; tq = this.M * this.g * r * 0.75 / n; if (!p.gr) tq = 4; }
        else if (has && this.pow) { sp = 6 / r; tq = Math.min(this.tq, this.pow / Math.max(aw, 3)) / n; if (!this.grounded) tq = Math.min(tq, 6); }
      } else if (!has) tq = this.M * this.g * r * 0.035 / n;
      // Energin räknas på hur fort bygget rör sig, inte på hur fort hjulen spinner. Annars tar batteriet slut på sekunder i en brant.
      const mt = Math.abs(j.getMotorTorque(inv)), used = mt * aw, work = mt * Math.min(aw, Math.abs(vel.x) / r * 1.15);
      if (gas && has && this.pow) { this.E -= work * DT / EFF * this.eco; this.load += used; }
      else if (brk && vel.x > 0.9 && p.gr) { const c = Math.min(used * 0.75, 2600 / n); if (this.E < this.cap) { this.E = Math.min(this.cap, this.E + c * DT); this.st.regen += c * DT; } this.charging += c; }
      else if (brk && !this.stop && has && this.pow) this.E -= work * DT / EFF;
      j.setMotorSpeed(sp); j.setMaxMotorTorque(tq);
    }
    if (!dead) this.E -= (gas ? 200 * this.eco + 130 : 130) * DT;
    for (const p of this.wheels) if (p.ski) { // skidan hålls i linje med chassit
      const d = p.body.getAngle() - ch.getAngle(), w = p.body.getAngularVelocity() - ch.getAngularVelocity(), I = p.body.getInertia(); p.body.applyTorque(-I * (260 * d + 24 * w), true);
    }
    this._zones(ch, gas && has, brk && has && !this.stop, dead); this._gear(ch, gas && has, brk, mag);
    // brandsläckare
    this.boosting = false;
    if (inp.boost && !dead && has && this.rockets.length) for (const p of this.rockets) {
      const [dx, dy] = DIRS[p.rot], f = ch.getWorldVector(V(dx, dy)), F = 420 * (1 + 0.12 * p.L) * p.eff; ch.applyForce(V(f.x * F, f.y * F), ch.getWorldPoint(V(p.lx, p.ly)), true); this.E -= 3000 * (1 - 0.06 * p.L) * p.eco * DT; this.boosting = true;
    }
    this._jump(inp.boost && !dead && has); this._smäll(inp.boost && !dead);
    // luftkontroll
    const I = ch.getInertia(), av = ch.getAngularVelocity();
    if (!this.grounded && this.wet < 0.15) {
      const pow = 1.5 + Math.min(3, this.gyro) * 2.2 * (1 + 0.18 * this.gyroL) * (this.gyroK || 1), dir = (gas ? 1 : 0) - (brk && !this.stop ? 1 : 0);
      if (dir && Math.abs(av) < 5.5) ch.applyTorque(I * pow * dir * 1.6, true); else if (!dir && this.gyro) ch.applyTorque(-I * av * 2.2 * Math.min(2, this.gyro), true);
    }
    // storm
    this.storm = 0; for (const s of this.track.storms) if (pos.x > s[0] && pos.x < s[1]) { const g = 0.6 + 0.4 * Math.sin(this.t * 1.7) * Math.sin(this.t * 0.6 + 1); this.storm = g; ch.applyForceToCenter(V(-this.M * this.g * 0.17 * g, 0), true); }
    // borr
    this.drilling = false;
    for (const p of this.drills) { const [dx, dy] = DIRS[p.rot], q = ch.getWorldPoint(V(p.lx + dx * 0.5, p.ly + dy * 0.5)); p.spin = has;
      for (const k of this.blocks) if (!k.dead && Math.abs(q.x - k.x) < k.w / 2 + 0.22 && q.y > k.y - 0.3 && q.y < k.y + k.h + 0.2 && has) { k.hp -= 260 * (1 + 0.25 * p.L) * p.eff * DT; this.E -= 400 * DT; this.drilling = true; this.drillAt = q; if (k.hp <= 0) this.hits.push({ smash: k, x: k.x, y: q.y, vn: 0, clean: true }); } }
    for (const o of this.shrooms) { if (o.cool > 0) o.cool -= DT; if (o.hit > 0) o.hit -= DT; }
    if (this.free) this.E = this.cap; if (this.E < 0) this.E = 0;

    this._moving(ch); this.world.step(DT, 8, 3); this._after(dead); this._ports(ch);
  }

  // Lava, gyttja och metansjöar. s = hur stor del av delen som ligger under ytan.
  _zones(ch, gas, brk, dead) {
    const px = ch.getPosition().x, wasWet = this.wet, n = this.parts.length, g = this.g; this.wet = 0; this.zone = null; for (const p of this.parts) { p.mud = 0; if (p.heat > 0) p.heat -= DT * 0.5; }
    for (const z of this.track.zones || []) { if (z.b < px - 6 || z.a > px + 6) continue; let sum = 0, hot = null, wetN = 0;
      for (const p of this.parts) { if (!p.alive || !p.on) continue; const solid = p.d.kind === 'solid', q = solid ? ch.getWorldPoint(V(p.lx, p.ly)) : p.body.getPosition(); if (q.x < z.a || q.x > z.b) continue; const hh = p.d.r || p.d.h * C / 2, sub = clamp((z.y - q.y + hh) / (2 * hh), 0, 1); if (sub <= 0) continue; sum += sub; wetN++; const bd = p.body, v = bd.getLinearVelocityFromWorldPoint(q);
        if (z.k === 'lava') { if (!p.d.heat) { p.heat = Math.min(1.4, (p.heat || 0) + DT * (1 + sub)); hot = [q.x, z.y]; if (p.heat > 0.6 && !dead) { p.cook = true; p.hp -= p.max * 0.34 * DT; if (p.hp <= 0) this._break(p, q.x, q.y); } } if (p.alive) bd.applyForce(V(-v.x * this.M * 0.35 * sub / n, 0), q, true); }
        else if (z.k === 'gyttja') { if (!solid) { p.mud = sub; const k = this.M * 1.15 * sub * clamp(0.42 / p.d.r || 1, 0.6, 1.5) / Math.max(1, this.wheels.length); bd.applyForce(V(-v.x * k, -v.y * k * 0.6), q, true); } else bd.applyForce(V(-v.x * this.M * 0.5 * sub / n, 0), q, true); }
        else { const k = this.M * (0.5 + 0.05 * Math.hypot(v.x, v.y)) * sub / n; bd.applyForce(V(-v.x * k, MS.floats(p.t, p.L) * g * sub - v.y * k * 2.4), q, true); if (!solid && (gas || brk)) bd.applyForce(V((gas ? 1 : -0.7) * this.M * 0.5 / Math.max(1, this.wheels.length) * sub, 0), q, true); } }
      if (!sum) continue; this.zone = z; if (z.k === 'lava') { if (hot && this.t > this.lavaT) { this.lavaT = this.t + 0.1; this.events.push({ k: 'lava', x: hot[0], y: hot[1] }); } } else if (z.k === 'gyttja') { if (wetN && Math.abs(ch.getLinearVelocity().x) > 2 && this.t > this.lavaT) { this.lavaT = this.t + 0.09; this.events.push({ k: 'mud', x: px, y: z.y }); } }
      else { this.wet = sum / n; const I = ch.getInertia(); ch.applyTorque(-I * (Math.sin(ch.getAngle()) * 3.2 + ch.getAngularVelocity() * 2.4) * Math.min(1, this.wet * 2.5), true); if (!dead) this.E -= 260 * this.wet * DT; const v = ch.getLinearVelocity(); if (!wasWet && this.wet) this.events.push({ k: 'splash', x: px + 0.6, y: z.y, v: Math.hypot(v.x * 0.5, v.y) }); if (!this.grounded && v.x > 0 && !this.over) this.st.swim += v.x * DT; } }
  }
  // Delar som arbetar själva, och det som banan gör med bilen: gejsrar, rullband och magnetkranar.
  _gear(ch, gas, brk, mag) {
    const P = this.P, M = this.M, v = ch.getLinearVelocity(), pos = ch.getPosition(), a = ch.getAngle(), I = ch.getInertia(), up = (F, x = 0) => ch.applyForceToCenter(V(x, F), true), air = P.air, tr = this.track; this.brolly = false; this.glide = 0; this.blow = false;
    if (mag) { const f = ch.getWorldVector(V(0, -1)); ch.applyForceToCenter(V(f.x * mag, f.y * mag), true); }
    if (this.sun && !this.over) this.E = Math.min(this.cap, this.E + this.sun * DT);
    if (this.fans.length && gas) { for (const p of this.fans) { const [dx, dy] = DIRS[p.rot], f = ch.getWorldVector(V(dx, dy)), F = 95 * (1 + 0.14 * p.L) * p.eff * Math.min(1.3, 0.4 + 0.6 * air); ch.applyForceToCenter(V(f.x * F, f.y * F), true); this.E -= 330 * p.eco * DT; } this.blow = true; }
    if (!this.grounded && this.wet < 0.1) {
      if (this.brollys.length && v.y < -1) { let F = 0; for (const p of this.brollys) F += 16 * (1 + 0.12 * p.L) * p.eff * air * v.y * v.y; up(Math.min(F, M * this.g * 0.95 + M * 2 * Math.max(0, -v.y - 3))); ch.applyTorque(-I * (Math.sin(a) * 1.6 + ch.getAngularVelocity() * 0.9), true); this.brolly = true; }
      if (this.wings.length) { const sp = Math.hypot(v.x, v.y); if (sp > 3 && v.x > 0) { const va = Math.atan2(v.y, v.x), e = Math.atan2(Math.sin(a - va), Math.cos(a - va)); let F = 0; for (const p of this.wings) F += 2.5 * (1 + 0.14 * p.L) * p.eff * air * sp * sp; F = Math.min(F * clamp(1 + 1.5 * Math.sin(e), 0, 1.7), M * this.g * 0.84); up(F * v.x / sp, -F * v.y / sp); this.glide = F / (M * this.g); if (!gas && !brk) ch.applyTorque(-I * (e * 1.1 + ch.getAngularVelocity() * 0.5), true); } }
    }
    for (const g of this.geysers) { if (g.t < 0) { if (pos.x > g.x - 6.5 && pos.x < g.x + 1 && !this.over) { g.t = 0; this.events.push({ k: 'steam', x: g.x, y: g.y }); } continue; } if (g.x < pos.x - 40) { if (g.t > 5) continue; } g.t += DT; g.on = g.t > 0.5 && g.t < 2.1; if (g.t > 4.8 && Math.abs(pos.x - g.x) > 8) { g.t = -1; g.got = false; }
      if (!g.on) continue; if (!g.blew) { g.blew = true; this.events.push({ k: 'geyser', x: g.x, y: g.y, h: g.h }); } const wide = g.w / 2 + (this.brollys.length ? 0.5 : 0); let n = 0, m = 0, sx = 0; for (const p of this.parts) if (p.alive && p.on) { m++; const q = p.d.kind === 'solid' ? ch.getWorldPoint(V(p.lx, p.ly)) : p.body.getPosition(); if (Math.abs(q.x - g.x) < wide + p.d.w * C / 2 && q.y < g.y + g.h) { n++; sx += q.x; } }
      if (n) { const vt = Math.sqrt(1.15 * this.g * g.h) * (this.brollys.length ? 1.15 : 1), F = M * (this.g + clamp((vt - v.y) * 7, 0, 30)) * Math.min(1, n / m * 2.4); ch.applyForce(V(0, F), V(pos.x + (sx / n - pos.x) * 0.1, pos.y), true); if (!g.got && v.y > 2.2) { g.got = true; if (!this.over) this.st.geysers++; } } }
    for (const g of this.geysers) if (g.t < 0 || g.t > 2.1) g.blew = false;
    for (const b of tr.belts || []) if (this.grounded && pos.x > b.a && pos.x < b.b && v.x < 13) { up(0, M * 5.5); this.onBelt = true; }
    for (const m of tr.mags || []) { const dx = m.x - pos.x, dy = m.y - pos.y, d = Math.hypot(dx, dy); if (d < m.r && d > 0.5) { const F = M * this.g * (0.25 + 1.1 * (1 - d / m.r)) * (this.pull ? 1.25 : 1) * (v.y > 2.5 ? 0.2 : 1); up(F * Math.max(0, dy) / d, F * 0.5 * dx / d); this.tug = 0.2; } } if (this.tug > 0) this.tug -= DT;
    // över ett hål i bältet
    const h = (tr.pits || []).find(q => pos.x > q.a && pos.x < q.b); if (h) this.pit = h; else if (this.pit) { if (pos.x >= this.pit.b && !this.over && !this.pit.done) { this.st.gaps++; this.pit.done = this; } this.pit = 0; }
  }

  _after(dead) {
    const ch = this.chassis, pos = ch.getPosition(), vel = ch.getLinearVelocity(), P = this.P;
    for (const p of this.parts) { if (p.cool > 0) p.cool -= DT; if (p.flash > 0) p.flash -= DT; }
    this.crash *= 0.9;
    const hits = this.hits; this.hits = [];
    for (const h of hits) {
      if (h.smash) {
        const k = h.smash; if (k.gone) continue; k.gone = true; k.dead = true; this.world.destroyBody(k.body); this.st.smashed++; this.st.bonus += 5 * P.mult; this.events.push({ k: 'smash', b: k, x: h.x, y: h.y });
        if (!h.clean) { const v = ch.getLinearVelocity(); ch.setLinearVelocity(V(v.x * 0.8, v.y)); if (h.part) this._hurt(h.part, h.part.t === 'borr' ? 0 : h.part.t === 'kil' ? 8 : 26, h.x, h.y); else this.helmet -= 55 / this.helm; }
        continue;
      }
      if (h.shroom) { const o = h.shroom; if (o.cool > 0) continue; o.cool = 0.6; o.hit = 0.7; const u = Math.max(o.v, Math.min(o.v * 1.35, h.vn * 0.8)); for (const b of [ch, ...this.wheels.map(p => p.body)]) { const w = b.getLinearVelocity(); b.setLinearVelocity(V(w.x, Math.max(w.y, u))); } ch.setAngularVelocity(ch.getAngularVelocity() * 0.3); if (!this.over) this.st.bounces++; this.events.push({ k: 'bounce', x: o.x, y: o.y, v: u }); continue; }
      if (h.mine) { this._boom(h.mine, h.part); continue; } if (h.pend) { if (this.t - (h.pend.hit || -9) > 0.5) this.events.push({ k: 'dong', x: h.x, y: h.y, v: h.vn }); if (this.t - (h.pend.hit || -9) > 1.4) { h.pend.soft = this.t + 1.2; h.pend.body.getFixtureList().setSensor(true); const cv = ch.getLinearVelocity().x; h.pend.body.setLinearVelocity(V((cv >= 0 ? 1 : -1) * 5.5, 1.5)); ch.setAngularVelocity(ch.getAngularVelocity() * 0.35); } h.pend.hit = this.t; }
      if (this.soft.length && this._mjuk(h, ch)) continue;
      if (h.head) { const d = (h.vn - 1.6) * 34; if (d > 0 && !dead) { this.helmet -= d / this.helm; this.crash = 1; this.miss(); this.events.push({ k: 'head', x: h.x, y: h.y, d }); } continue; }
      const p = h.part; if (!p || !p.alive || p.cool > 0) continue;
      if (h.vn > 1.2) this.events.push({ k: 'bump', x: h.x, y: h.y, v: h.vn, w: p.d.kind !== 'solid' });
      const th = p.d.th * (p.soft ? (1.45 + 0.08 * this.l('fjader')) * this.tuff : 1) * (p.on ? 1 : 0.6), over = h.vn - th;
      if (over > 0) { const d = over * 30; p.cool = 0.12; this.crash = Math.max(this.crash, Math.min(1, d / 80)); if (d > 14) this.miss(); this._hurt(p, d, h.x, h.y); if (p.on && p.d.kind === 'solid') for (const o of this.parts) if (o !== p && o.alive && o.on && o.d.kind === 'solid' && Math.abs(o.lx - p.lx) + Math.abs(o.ly - p.ly) < C * 1.55) this._hurt(o, d * 0.3, h.x, h.y); }
    }
    // plocka upp. Dammsugaren drar till sig det som ligger nära.
    if (this.drag && !this.over) { const R = this.drag; for (const c of this.coins) if (!c.got && Math.abs(c.x - pos.x) < R + 1) { const dx = pos.x - c.x, dy = pos.y - c.y, d = Math.hypot(dx, dy); if (d < R + 1 && d > 0.1) { const k = Math.min(1, (6 + Math.abs(vel.x)) * DT / d); c.x += dx * k; c.y += dy * k; c.fly = true; } } }
    if (this.reach && !this.over && this.E > 0) { const q = ch.getWorldPoint(V(this.vac[0].lx, this.vac[0].ly)), R = this.reach; for (const l of [this.coins, this.cells]) for (const c of l) if (!c.got && Math.abs(c.x - q.x) < R) { const dx = q.x - c.x, dy = q.y - c.y, d = Math.hypot(dx, dy); if (d < R && d > 0.1) { const k = Math.min(1, (9 + Math.abs(vel.x)) * DT / d); c.x += dx * k; c.y += dy * k; c.fly = true; } } }
    const near = (o, m) => { if (Math.abs(o.x - pos.x) > 5) return false; const q = ch.getLocalPoint(V(o.x, o.y)); for (const p of this.parts) if (p.alive && p.on) { if (Math.abs(q.x - p.lx) < p.d.w * C / 2 + m && Math.abs(q.y - p.ly) < p.d.h * C / 2 + m) return true; } return false; };
    if (!this.over) {
      for (const c of this.coins) if (!c.got && near(c, 0.32)) { c.got = true; this.st.nuts++; this.st.coins += 2 * P.mult; this.events.push({ k: 'coin', x: c.x, y: c.y }); }
      for (const c of this.cells) if (!c.got && near(c, 0.4)) { c.got = true; this.E = Math.min(this.cap, this.E + this.P.cell * 1000); this.events.push({ k: 'cell', x: c.x, y: c.y }); }
      for (const c of this.finds) if (!c.got && near(c, 0.42)) { c.got = true; this.events.push({ k: 'find', i: c.i, x: c.x, y: c.y }); }
      if (this.track.endless) { const k = this.track.stops[this.gate || 0]; if (k && pos.x > k) { this.gate = (this.gate || 0) + 1; const pay = Math.round((20 + 15 * this.gate) * P.mult); this.st.bonus += pay; this.E = Math.min(this.cap, this.E + this.cap * 0.2); this.events.push({ k: 'gate', x: k, pay }); } }
      this.track.wrecks.forEach((w, i) => { if (pos.x > w && !this.wreckGot.includes(i)) { this.wreckGot.push(i); this.events.push({ k: 'wreck', i, x: w }); } });
    }
    // sträcka, luft och volter
    const s = this.st, a = ch.getAngle(); if (!this.over && pos.x > s.dist) { s.dist = pos.x; if (s.clean) s.cleanDist = pos.x; if (s.dist >= 250 && s.clean) s.dist250clean = true; }
    if (!this.over) { s.maxV = Math.max(s.maxV, vel.x); s.cargo = this.parts.some(p => p.d.cargo && p.alive && p.on); if (s.cargo) s.cargoDist = s.dist; }
    if (pos.x > this.best + 0.3) { this.best = pos.x; this.bestT = this.t; }
    if (!this.grounded && this.wet < 0.1) { if (!this.air) this.jx = pos.x; this.air += DT; this.spin += a - this.lastA; if (!this.over) { s.air += DT; if (this.air > s.maxAir) s.maxAir = this.air; } }
    else { if (this.air > 0.25) this._land(a, pos); this.air = 0; this.spin = 0; }
    this.lastA = a;
    for (const o of this.loose) o.t += DT;
    if (this.loose.length > 14) { const o = this.loose.shift(); this._drop(o); }
    // slut?
    if (this.E <= 0 && !this.fuelOut) { this.fuelOut = true; this.events.push({ k: 'empty' }); } if (this.E > 0) this.fuelOut = false;
    if (!this.over) {
      const v = Math.hypot(vel.x, vel.y), idle = this.t - this.bestT; this.still = v < 0.25 && Math.abs(ch.getAngularVelocity()) < 0.3 ? (this.still || 0) + DT : 0;
      const canMove = this.E > 0 && ((this.pow && this.drive.some(p => p.gr || p.mud || this.wet)) || this.rockets.length || this.fans.length || (this.jacks.length && this.E > 2000) || this.inCol || this.flow > 0 || this.gun || (this.cakes.length && this.raket > 0));
      const halt = this.stop && v < 0.35; this.halt = halt ? (this.halt || 0) + DT : 0;
      if (this.tidMax) this.left = Math.max(0, this.tidMax - this.t);
      if (pos.x >= this.track.len) this._end('goal'); else if (this.tidMax && this.t >= this.tidMax) this._end('tid');
      else if (this.helmet <= 0) { this.helmet = 0; this._end('helmet'); }
      else if ((this.E <= 0 && (this.still > 1.2 || idle > 6)) || this.halt > (this.E < this.cap * 0.06 ? 0.45 : 1.6)) this._end('energy');
      else if (!canMove && this.still > 2.6) { if (!this._up('barg')) this._end('stuck'); }
      else if (this.verk.barg > 0 && this.still > 3 && Math.cos(ch.getAngle() - Math.atan2(this.track.hAt(pos.x + 1) - this.track.hAt(pos.x - 1), 2)) < -0.3) this._up('barg');
      else if (this.pit && pos.y < this.track.hAt(pos.x) - 5) { if (!this._up('lina')) this._end('fall'); }
      else if (pos.y < this.track.hAt(pos.x) - 12) this._end('stuck');
    } else this.endT += DT;
  }
  // Allt som rör sig av sig självt: kugghjulen snurrar, hissarna går när man kör på, pendlarna svänger och minorna guppar.
  _moving(ch) {
    const pos = ch.getPosition(), x = pos.x, t = this.t, near = (o, d = 40) => o.body && Math.abs(o.x - x) < d;
    for (const o of this.gears) if (o.got === 1) { o.got = 2; if (!this.over) this.st.gears++; }
    for (const o of this.lifts) if (near(o)) { const p = o.body.getPosition(), top = o.y + o.h - 0.16, lo = o.y - 0.16, rear = Math.min(...this.wheels.map(w => w.body.getPosition().x), x), on = (o.on ? x > o.a + 0.4 : rear > o.a + 0.25 || x > o.x + 1.3) && x < o.b + 0.4 && pos.y > p.y, under = x > o.a - 3 && x < o.b + 1.5 && pos.y < p.y - 0.4; if (on && !o.on && this.grounded) { o.on = true; this.events.push({ k: 'lift', x: o.x, y: p.y }); } if (o.on && !on && !under && (x > o.b + 4.5 || x < o.a - 2)) { if (x > o.b && !o.got && !this.over) { o.got = true; this.st.lifts++; } o.on = false; } const far = Math.max(...this.wheels.map(w => w.body.getPosition().x), x); if (far > o.a + 0.2 && x < o.b && pos.y > p.y && top - p.y > 0.35 && !this.over) { const vx = ch.getLinearVelocity().x; if (vx > 1.8) { o.grip = t; for (const b of [ch, ...this.wheels.map(w => w.body)]) { const q = b.getLinearVelocity(); if (q.x > 1.8) b.setLinearVelocity(V(1.8 + (q.x - 1.8) * 0.87, q.y)); } } } const goal = o.on ? top : lo, d = goal - p.y, v = clamp(d * 5, -1.6, 2.4); if (o.on && on && d > 0.05 && !this.over && this.cap) this.E = Math.min(this.cap, this.E + this.cap * 0.05 / 60); o.body.setLinearVelocity(V(0, Math.abs(d) < 0.004 ? 0 : v)); }
    for (const o of this.pends) if (o.soft && t > o.soft && Math.hypot(o.body.getPosition().x - x, o.body.getPosition().y - pos.y) > 2.6) { o.soft = 0; o.body.getFixtureList().setSensor(false); }
    for (const o of this.pends) if (near(o) && t - (o.hit || -9) > 2.5) { const p = o.body.getPosition(), v = o.body.getLinearVelocity(), a = Math.atan2(p.x - o.x, o.top - p.y), G = this.g * 1.9, e = 0.5 * (v.x * v.x + v.y * v.y) + G * o.L * (1 - Math.cos(a)), want = G * o.L * (1 - Math.cos(o.A)), s = Math.hypot(v.x, v.y), f = clamp((want - e) * 2, -19, 28), ux = Math.cos(a), uy = Math.sin(a), sg = s > 0.05 ? Math.sign(v.x * ux + v.y * uy) : 1; o.body.applyForceToCenter(V(ux * f * sg, uy * f * sg), true); }
    for (const o of this.mines) if (near(o)) { const p = o.body.getPosition(); o.body.setLinearVelocity(V(0, (o.y + o.a * Math.sin(o.w * t + o.ph) - p.y) / DT)); }
    // tyngdkraften ändras mjukt i zonerna
    const z = this.track.gz && this.track.gz.length ? this.track.gz.find(q => x > q.a && x < q.b) : null, want = z ? z.g : this.P.g; if (Math.abs(this.g - want) > 0.01) { this.g += (want - this.g) * 0.09; this.world.setGravity(V(0, -this.g)); } this.gzone = z;
    const M = this.M, v = ch.getLinearVelocity();
    // vattnet bromsar och strömmarna skjuter på
    if (this.P.water) { const sp = Math.hypot(v.x, v.y), k = this.P.water * M / 120 * (0.6 + sp); ch.applyForceToCenter(V(-v.x * k, -v.y * k), true); ch.applyTorque(-ch.getInertia() * (ch.getAngularVelocity() * 0.9 + Math.sin(ch.getAngle()) * 1.5), true); }
    this.flow = 0; for (const f of this.track.flows || []) if (x > f.a && x < f.b && pos.y < this.track.hAt(x) + f.h + 0.6) { const k = f.f > 0 ? clamp((12.5 - v.x) / 5, 0, 1) : clamp((v.x + 3) / 4, 0, 1); ch.applyForceToCenter(V(M * f.f * k, 0), true); this.flow = f.f; }
    this.inCol = null; for (const c of this.cols) if (Math.abs(x - c.x) < c.w / 2 + 0.8 && pos.y < c.y + c.h && pos.y > c.y - 1) { const vt = Math.sqrt(1.5 * this.g * c.h), top = clamp((c.y + c.h - pos.y) / 1.5, 0, 1); ch.applyForceToCenter(V(M * 2.6 * clamp((9 - v.x) / 5, 0, 1), M * (this.g + clamp((vt - v.y) * 5, 0, 20)) * (0.35 + 0.65 * top)), true); ch.applyTorque(-ch.getInertia() * Math.sin(ch.getAngle()) * 2.2, true); this.inCol = c; if (!c.got) { c.got = true; if (!this.over) this.st.bubbles++; this.events.push({ k: 'bubbel', x: c.x, y: c.y + 1 }); } }
    // gungbrädan faller tillbaka när ingen är på den
    for (const o of this.seesaws) if (near(o) && (x < o.a - 0.5 || x > o.b + 1.5)) { const a = o.body.getAngle(); if (a < o.th - 0.01) o.body.applyTorque(o.body.getInertia() * 5 * (1.2 - o.body.getAngularVelocity()), true); }
    this._kanon(ch);
    // ballongerna lyfter i sina snören, och cykeln laddar när bilen rullar
    for (const p of this.ballo) ch.applyForce(V(0, Math.min(MS.lift(p.L), M * 0.6 / this.ballo.length) * this.g), ch.getWorldPoint(V(p.lx, p.ly + 0.7)), true);
    this.pedal = 0; if (this.bikes.length && !this.over) { const s = Math.abs(v.x); if (this.grounded && s > 1) { const w = Math.min(1, s / 7) * (this.load > 40 ? 0.22 : 1), F = this.bikes.reduce((a, p) => a + MS.pedal(p.L), 0) * w; this.E = Math.min(this.cap, this.E + F * DT); this.pedal = w; } }
  }
  // Hoppborgen: inget går sönder, och hårda landningar studsar.
  _mjuk(h, ch) {
    const o = this.soft.find(q => h.x > q.a - 0.3 && h.x < q.b + 0.3); if (!o || h.y > this.track.hAt(h.x) + 0.9) return false; if (h.head) { const d = (h.vn - 5) * 20; if (d > 0 && !this.over) this.helmet -= d / this.helm; }
    if (h.vn > 1.7 && this.t > o.cool) { o.cool = this.t + 0.28; o.hit = this.t; o.hx = h.x; const u = Math.min(6.5, h.vn * 0.66); for (const b of [ch, ...this.wheels.map(p => p.body)]) { const w = b.getLinearVelocity(); b.setLinearVelocity(V(w.x, Math.max(w.y, u))); } ch.setAngularVelocity(ch.getAngularVelocity() * 0.55); if (h.vn > 3 && !this.over) this.st.bounces++; if (h.vn > 2.4) this.events.push({ k: 'borg', x: h.x, y: h.y, v: h.vn }); } return true;
  }
  // Kanonen fångar bilen, siktar i en dryg halv sekund och skjuter den till hoppborgen på andra sidan.
  _kanon(ch) {
    if (!this.guns.length) return; const p = ch.getPosition(), list = [ch, ...this.wheels.map(q => q.body)], AIM = 0.66;
    if (!this.gun && !this.over) { const o = this.guns.find(q => q.t < 0 && p.x > q.x && p.x < q.x + 3 && p.y < q.y + 15); if (o) { o.t = 0; this.gun = o; this.events.push({ k: 'ladda', x: o.x, y: o.y }); } }
    const o = this.gun; if (!o) return; o.t += DT; this.still = this.halt = 0; this.bestT = this.t; const a = ch.getAngle(), err = Math.atan2(Math.sin(AIM - a), Math.cos(AIM - a));
    const ex = o.x + 0.9 - p.x, ey = o.y + 2.1 - p.y; if (o.t < 0.85 || (o.t < 2.4 && Math.hypot(ex, ey) > 0.6)) { const w = clamp(err * 7, -5, 5), vx = clamp(ex * 7, -9, 9), vy = clamp(ey * 7, -11, 11); for (const b of list) { const q = b.getPosition(); b.setLinearVelocity(V(vx - w * (q.y - p.y), vy + w * (q.x - p.x))); b.setAngularVelocity(w); } return; }
    // banan räknas ut så att bilen landar mitt på borgen, även när ballonger bär en del av vikten
    let li = 0; for (const q of this.ballo) li += Math.min(MS.lift(q.L), this.M * 0.6 / this.ballo.length); const g = this.g * (1 - li / this.M), dx = o.x2 - p.x, dy = o.y2 + 1.3 - p.y, tn = Math.tan(0.76), c = Math.cos(0.76), v = Math.sqrt(g * dx * dx / (2 * c * c * Math.max(2, dx * tn - dy)));
    for (const b of list) { b.setLinearVelocity(V(v * c, v * Math.sin(0.76))); b.setAngularVelocity(-0.12); } this.gun = null; if (!this.over) this.st.shots++; this.events.push({ k: 'skott', x: p.x, y: p.y, v });
  }
  // Fyrverkeritårtan: en raket i taget ger en knuff framåt och lite uppåt.
  _smäll(on) {
    if (this.fyrT > 0) this.fyrT -= DT; if (!on) { this.fyrD = false; return; } if (this.fyrD || !this.cakes.length || this.fyrT > 0 || !(this.free || this.raket > 0) || this.gun) return; this.fyrD = true; this.fyrT = 0.55; if (!this.free) this.raket--;
    const ch = this.chassis, k = this.cakes.reduce((a, p, i) => a + MS.knuff(p.L) * (i ? 0.35 : 1), 0), f = ch.getWorldVector(V(0.97, 0.24)); for (const b of [ch, ...this.wheels.map(p => p.body)]) { const w = b.getLinearVelocity(); b.setLinearVelocity(V(w.x + f.x * k, w.y + f.y * k)); }
    const c = this.cakes[0], q = ch.getWorldPoint(V(c.lx, c.ly)); this.events.push({ k: 'raket', x: q.x, y: q.y, n: this.raket, dx: f.x, dy: f.y });
  }
  // Domkraften skjuter ifrån när man trycker, om bilen står på något.
  _jump(on) {
    if (this.jumpT > 0) this.jumpT -= DT; if (!on) { this.jacked = false; return; } if (this.jacked || !this.jacks.length || this.jumpT > 0 || !this.grounded) return; const j = this.jacks, h = j.reduce((a, p, i) => a + MS.hop(p.L) * (i ? 0.5 : 1), 0), v = Math.sqrt(2 * this.g * h), u = this.chassis.getWorldVector(V(0, 1)); this.jacked = true; this.jumpT = 0.9; this.E -= 1800 * j.reduce((a, p) => a + p.eco, 0);
    for (const b of [this.chassis, ...this.wheels.map(p => p.body)]) { const w = b.getLinearVelocity(); b.setLinearVelocity(V(w.x + u.x * v * 0.5, Math.max(0, w.y) + v * Math.max(0.5, u.y))); } this.chassis.setAngularVelocity(this.chassis.getAngularVelocity() * 0.4); this.events.push({ k: 'jack', x: this.chassis.getPosition().x, y: this.chassis.getPosition().y });
  }
  _boom(o, part) {
    if (o.gone) return; o.gone = true; const m = o.body.getPosition(), c = this.chassis.getPosition(), dx = c.x - m.x, dy = c.y - m.y + 0.4, d = Math.hypot(dx, dy) || 1; this.events.push({ k: 'boom', x: m.x, y: m.y }); this.world.destroyBody(o.body); o.body = null; if (!this.over) this.st.mines++;
    for (const b of [this.chassis, ...this.wheels.map(p => p.body)]) { const w = b.getLinearVelocity(); b.setLinearVelocity(V(w.x + dx / d * 3.2, w.y + Math.max(1.2, dy / d * 3.6))); } this.miss(); if (part && !['kil', 'borr'].includes(part.t)) this._hurt(part, 62, m.x, m.y); else if (!part) this.helmet -= 30 / this.helm;
  }
  // Portalen flyttar hela bilen till andra sidan. Farten följer med.
  // Verktyg från väggen i verkstaden: bärgningsarmen ställer bilen på hjulen, räddningslinan lyfter den ur ett hål.
  _up(kind) {
    if (!(this.verk[kind] > 0) || !this.drive.length || this.E <= this.cap * 0.02) return false; const ch = this.chassis, T = this.track, p = ch.getPosition(), ox = p.x, oy = p.y, inne = (l, x) => (l || []).find(q => x > q.a - 1.5 && x < q.b + 1.5); let x = ox;
    for (let i = 0; i < 6; i++) { const z = inne(T.pits, x) || inne(T.gears, x) || inne(T.bridges, x) || inne(T.dips, x) || inne(T.lifts, x); if (!z) break; x = z.b + 2.6; } x = Math.min(x, T.len - 2); if (this.pit) this.pit.done = this;
    const A = ch.getAngle(), sl = Math.atan2(T.hAt(x + 1) - T.hAt(x - 1), 2), c = Math.cos(sl - A), s = Math.sin(sl - A), rot = (dx, dy) => [dx * c - dy * s, dx * s + dy * c], list = [ch, ...this.wheels.map(q => q.body)], at = list.map(b => { const q = b.getPosition(); return rot(q.x - ox, q.y - oy); }); let y = -1e9;
    const låg = (q, r) => { y = Math.max(y, T.hAt(x + q[0]) - q[1] + r); }; this.wheels.forEach((w, i) => låg(at[i + 1], w.d.r || 0.5)); for (const q of this.parts) if (q.on && q.alive && q.d.kind !== 'wheel') { const w = ch.getWorldPoint(V(q.lx, q.ly)); låg(rot(w.x - ox, w.y - oy), 0.4); } y += 0.3;
    list.forEach((b, i) => { b.setTransform(V(x + at[i][0], y + at[i][1]), b.getAngle() + sl - A); b.setLinearVelocity(V(0, 0)); b.setAngularVelocity(0); b._o = [x + at[i][0], y + at[i][1], b.getAngle()]; });
    this.verk[kind]--; this.still = this.halt = this.pit = this.air = this.spin = 0; this.lastA = sl; this.bestT = this.t; this.miss(); this.st.barg = (this.st.barg || 0) + 1; this.events.push({ k: 'barg', kind, n: this.verk[kind], x, y, dx: x - ox, dy: y - oy }); return true;
  }
  _ports(ch) {
    if (!this.ports.length || this.over) return; const p = ch.getPosition(); for (const o of this.ports) { if (o.used || p.x < o.x || p.x > o.x + 3 || p.y > o.y + 6) continue; o.used = true; const dx = o.x2 - p.x, dy = o.y2 - o.y + 0.25; for (const b of [ch, ...this.wheels.map(q => q.body)]) { const q = b.getPosition(), v = b.getLinearVelocity(); b.setTransform(V(q.x + dx, q.y + dy), b.getAngle()); b.setLinearVelocity(V(Math.max(v.x, 7.5), Math.max(0, v.y))); if (b._o) { b._o[0] += dx; b._o[1] += dy; } } this.jx = (this.jx || p.x) + dx; this.pit = 0; this.st.portals++; this.E = Math.min(this.cap, this.E + this.cap * 0.03); this.events.push({ k: 'portal', x: o.x, y: o.y, x2: o.x2, y2: o.y2, dx, dy }); break; }
  }
  // Landning: volter, långhopp och snygga landningar ger poäng. Flera konster i rad utan krasch ger kombo.
  _land(a, pos) {
    const s = this.st, P = this.P, f = Math.floor((Math.abs(this.spin) + 1.1) / 6.283), len = pos.x - this.jx, sl = Math.atan2(this.track.hAt(pos.x + 0.6) - this.track.hAt(pos.x - 0.6), 1.2), off = Math.abs(Math.atan2(Math.sin(a - sl), Math.cos(a - sl))); if (this.air > 0.9) this.events.push({ k: 'land', air: this.air, x: pos.x, y: pos.y }); if (this.over || !this.wheelsDown || off > 1.2) return;
    s.jump = Math.max(s.jump, len); let pts = 0; if (f > 0) { s.flips += f; pts += 25 * f; this.E = Math.min(this.cap, this.E + this.cap * 0.12 * f); } const far = this.air > 1.1 && len > 9; if (far) pts += Math.round(len * 0.5); if (!pts) return; const soft = off < 0.2; if (soft) pts += 5;
    this.combo = this.t - this.comboT < this.komT ? this.combo + 1 : 1; this.comboT = this.t; s.combo = Math.max(s.combo, this.combo); pts = Math.round(pts * (1 + 0.5 * Math.min(4, this.combo - 1))); s.trick += pts; const lön = pts * P.mult * (1 + this.organ); s.bonus += lön; if (this.organ) this.orgT = this.t; this.events.push({ k: 'trick', orgel: this.organ > 0, f, len: far ? len : 0, soft, pts: Math.round(lön), c: this.combo, x: pos.x, y: pos.y });
  }
  miss() { if (this.combo > 1 && this.t - this.comboT < this.komT) this.events.push({ k: 'miss' }); this.combo = 0; this.comboT = -99; }
  _drop(o) { for (const p of this.parts) if (p.body === o.body) { p.alive = false; p.body = null; p.gone = true; } this.world.destroyBody(o.body); }
  _end(why) { this.over = why; this.st.time = this.t; this.events.push({ k: 'over', why }); }
  quit() { if (!this.over) this._end('quit'); }

  _snap() { const f = b => { const p = b.getPosition(); b._o = [p.x, p.y, b.getAngle()]; }; f(this.chassis); for (const p of this.wheels) f(p.body); for (const l of this.loose) f(l.body); for (const r of this.rocks) if (r.body) f(r.body); const x = this.chassis.getPosition().x; for (const o of this.bridges) if (o.planks && o.b > x - 20 && o.a < x + 20) for (const b of o.planks) f(b); for (const l of [this.gears, this.lifts, this.pends, this.mines, this.seesaws]) for (const o of l) if (o.body && Math.abs(o.x - x) < 24) f(o.body); }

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
