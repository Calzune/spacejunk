// Verkstaden: rutnät, delar, drag och släpp, köp och uppgradering.
(function (G) {
'use strict';
const MS = G.MS, X = MS.gfx, T = X.T, P3 = MS.parts3d, { PARTS, COLS, ROWS, CELL, MAXLVL, GRID: R } = MS, PI = Math.PI, $ = id => document.getElementById(id);
const TAN = Math.tan(19 * PI / 180), FLAT = { len: 40, seed: 0, hAt: () => 0, gAt: () => 0, zones: [], pits: [], bridges: [], geysers: [], bounce: [], belts: [], mags: [], stops: [], finds: [], pts: [[-90, 0], [130, 0]], wrecks: [], coins: [], cells: [], blocks: [], rocks: [], storms: [] };
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const nut = '<svg viewBox="0 0 24 24" style="width:1.15em;height:1.15em;vertical-align:-.22em"><use href="#i-nut"/></svg>';

// R är rutnätet som man får bygga i just nu. Det växer när man når målet i nya världar.
const wide = () => R.c1 - R.c0, high = () => R.r1 - R.r0;
const Q = {
  drag: null, card: null, scroll: 0, vel: 0, undo: [], rot: {}, pop: 0,
  get S() { return MS.app.S; }, get build() { return this.S.builds[this.S.slot]; }, set build(b) { this.S.builds[this.S.slot] = b; },
  used(t) { return this.build.filter(p => p.t === t).length + (this.drag && this.drag.t === t && this.drag.on ? 1 : 0); },
  get cap() { return MS.reach(MS.app.goals()).lvl; }, // högsta nivån man får uppgradera till än så länge
  free(t) { return (this.S.inv[t] || 0) - this.used(t); },
  open() { this.closeCard(); this.tools(false); this.refresh(); if (!this.S.seen.build && this.S.runs > 0) { this.S.seen.build = 1; this.hint = 'Dra delar från lådan upp till rutnätet'; } else if (!this.S.runs) this.hint = 'Bygget är klart att provas. Tryck på Kör!'; else this.hint = ''; this.refresh(); },

  geo() { // rutnätets läge på skärmen
    const { W: w, H: h, em } = MS.app.view, top = 4.3 * em, bot = h - 6.5 * em - 1.1 * em, cs = Math.min((bot - top) / high(), (w - 22.6 * em) / wide()); const gw = cs * wide(), x = 11.7 * em + (w - 22.4 * em - gw) / 2; return { cs, x, y: top + (bot - top - cs * high()) / 2, w: gw, h: cs * high() };
  },
  cellAt(px, py) { const o = this.geo(); return [Math.floor((px - o.x) / o.cs) + R.c0, Math.floor((py - o.y) / o.cs) + R.r0]; },
  push() { this.undo.push(JSON.stringify(this.build)); if (this.undo.length > 40) this.undo.shift(); },

  refresh() {
    const S = this.S, b = this.build; this.chk = MS.check(b); $('skrot').textContent = Math.floor(S.skrot).toLocaleString('sv-SE'); $('undo').disabled = !this.undo.length; $('paint').hidden = S.paints.length < 2; $('paint').firstElementChild.style.background = MS.PAINTS[S.paint].a;
    $('mapName').textContent = S.daily.on ? 'Dagens bana' : MS.PLANETS[S.planet].name + (S.inf.on && S.goal[S.planet] ? ' ∞' : '');
    const seg = $('slots'); if (!seg.children.length) for (let i = 0; i < 3; i++) { const x = el('button', 'pl steelp', String(i + 1)); x.setAttribute('aria-label', 'Bygge ' + (i + 1)); x.onclick = () => { this.undo = []; S.slot = i; MS.snd.tap(); this.closeCard(); this.refresh(); MS.app.save(); }; seg.append(x); } [...seg.children].forEach((x, i) => x.setAttribute('aria-pressed', i === S.slot));
    const s = this.sum = MS.summary(b, S.lvl), bar = (n, v) => `<div><span>${n}</span><i><b style="width:${Math.round(Math.min(1, v) * 100)}%"></b></i></div>`; let tip = '';
    if (this.chk.ok) { if (s.nose) tip = 'Tung nos. Den tippar framåt.'; else if (s.climb < 0.5) tip = 'Reser sig lätt. Flytta bakhjulet bakåt eller tyngden framåt.'; }
    $('stats').innerHTML = bar('Vikt', s.mass / 260) + bar('Energi', s.energy / 80) + bar('Kraft', s.power / 8000) + bar('Klättring', s.climb / 2) + (tip ? `<p>${tip}</p>` : this.hint ? `<p>${this.hint}</p>` : '');
    $('warn').textContent = this.chk.msg; $('go').disabled = !this.chk.ok; this.tray(); this.models(); if (this.card) this.showCard(this.card.t, this.card.i);
  },
  // Flytta eller spegla hela bygget på en gång.
  tools(on = $('tools').hidden) { $('tools').hidden = !on; $('toolB').setAttribute('aria-pressed', on); if (on) this.closeCard(); $('stats').hidden = on || !!this.card; },
  whole(q) { if (!q) { MS.snd.no(); MS.app.vib(25); return; } this.push(); this.build = q; this.pop = 1; this.popAt = 'alla'; this.hint = ''; this.closeCard(); MS.snd.place(); MS.app.vib(10); MS.app.save(); this.refresh(); $('stats').hidden = !$('tools').hidden; },
  // Lådan byggs en gång. Sedan ändras bara det som är nytt, så att ett pågående drag inte tappar sitt element.
  tray() {
    const S = this.S, st = $('strip'); if (!st.children.length) for (const t of MS.ORDER) { const it = el('div', 'it pl'); it.dataset.t = t; it.innerHTML = `<div class="ph"></div><p></p><span></span>${PARTS[t].cargo ? '' : '<u>' + '<i></i>'.repeat(MAXLVL) + '</u><em></em>'}<svg viewBox="0 0 24 24"><use href="#i-lock"/></svg>`; st.append(it); }
    for (const it of st.children) { const t = it.dataset.t, d = PARTS[t], have = S.inv[t] || 0, L = S.lvl[t] || 0, f = this.free(t), k = t + S.paint; if (it.dataset.k !== k) { it.dataset.k = k; const c = document.createElement('canvas'), ic = this.icon(t); c.width = ic.width; c.height = ic.height; c.getContext('2d').drawImage(ic, 0, 0); it.firstElementChild.replaceChildren(c); }
      it.className = 'it pl' + (have ? f <= 0 ? ' none' : '' : ' lock') + (this.card && this.card.t === t ? ' sel' : ''); it.querySelector('p').textContent = have ? d.name : 'Hittas i vrak'; const n = it.querySelector('span'); n.textContent = f; n.hidden = !have; it.querySelector('svg').style.display = have ? 'none' : ''; const u = it.querySelector('u'), e = it.querySelector('em'); if (u) { u.hidden = !have; [...u.children].forEach((x, i) => { x.className = L >= MAXLVL - i ? 'on' : MAXLVL - i > this.cap ? 'no' : ''; }); e.hidden = !have || L >= this.cap || S.skrot < MS.upPrice(t, L); } } // Det man äger ligger först, med kylen direkt efter badkaret. Det som är kvar att hitta ligger sist.
    const w = q => { const t = q.dataset.t, i = MS.ORDER.indexOf(t); return (S.inv[t] ? 0 : 100) + (PARTS[t].cargo ? 0.5 : i); }, l = [...st.children].sort((a, b) => w(a) - w(b)); if (l.some((q, i) => st.children[i] !== q)) st.append(...l); this.move(0);
  },
  icon(t) { return P3.icon(t, this.S.paint); },
  move(dx) { const max = Math.max(0, $('strip').scrollWidth - MS.app.view.W); this.scroll = Math.max(-max, Math.min(0, this.scroll + dx)); $('strip').style.transform = `translateX(${this.scroll}px)`; },

  // kort med information om en del
  showCard(t, i) {
    const S = this.S, d = PARTS[t], L = S.lvl[t] || 0, own = S.inv[t] || 0, c = $('card'); this.card = { t, i }; $('tools').hidden = true; $('toolB').setAttribute('aria-pressed', false); const pl = i !== undefined && this.build[i]; $('stats').hidden = true; c.hidden = false; c.classList.toggle('r', !!pl && pl.c < 4); const placed = i !== undefined && this.build[i] && this.build[i].t === t;
    let h = `<header><h3>${d.name}</h3>${placed && d.rot ? '<button class="rot ib pl steelp" aria-label="Vrid"><svg viewBox="0 0 24 24"><use href="#i-again"/></svg></button>' : ''}${placed ? '<button class="del ib pl steelp" aria-label="Ta bort"><svg viewBox="0 0 24 24"><use href="#i-bin"/></svg></button>' : ''}<button class="x" aria-label="Stäng">✕</button></header><p>${d.info}</p>`; if (!d.cargo) h += `<div class="dots">${Array.from({ length: MAXLVL }, (_, k) => `<i class="${k < L ? 'on' : k >= this.cap ? 'no' : ''}"></i>`).join('')}<span>${L < MAXLVL ? 'Nivå ' + L : 'Fullt uppgraderad'}</span></div>`; if (!d.cargo && L < MAXLVL && L >= this.cap) h += `<p class="cap">Nå målet i ${MS.app.goals() ? 'en värld till' : 'första världen'} så går det att uppgradera mer.</p>`; if (!d.cargo && L < this.cap) h += `<ul class="gain">${MS.gain(t, L, MS.PLANETS[MS.app.now()].surf, this.build, S.lvl).map(q => `<li><span>${q[0]}</span><b>${q[1]}</b><i></i><b class="n">${q[2]}</b></li>`).join('')}</ul>`;
    const sets = !placed && this.free(t) > 0; h += `<div class="acts${sets ? ' tre' : ''}">${sets ? '<button class="set pl steelp">Sätt på bilen</button>' : ''}`; if (!d.cargo && L < this.cap) h += `<button class="up pl green" ${S.skrot < MS.upPrice(t, L) ? 'disabled' : ''}>Uppgradera<small>${nut} ${MS.upPrice(t, L)}</small></button>`; if (!d.one) h += `<button class="buy pl brass" ${S.skrot < MS.buyPrice(t, own) ? 'disabled' : ''}>Köp en till<small>${nut} ${MS.buyPrice(t, own)}</small></button>`;
    c.innerHTML = h + '</div>';
    const on = (s, f) => { const b = c.querySelector(s); if (b) b.onclick = f; }; on('.x', () => { this.closeCard(); this.refresh(); });
    on('.set', () => { const q = this.spot(t); if (!q) { MS.snd.no(); this.closeCard(); this.hint = 'Det finns ingen ledig plats för ' + d.name.toLowerCase() + '. Flytta på något först.'; this.refresh(); return; } this.push(); this.build.push(q); this.pop = 1; this.popAt = q; this.land(q); this.hint = ''; MS.snd.place(); MS.app.vib(12); MS.app.save(); this.showCard(t, this.build.length - 1); this.refresh(); });
    on('.up', () => { S.skrot -= MS.upPrice(t, L); S.lvl[t] = L + 1; this.burst(t); MS.snd.buy(); MS.app.save(); this.refresh(); }); on('.buy', () => { S.skrot -= MS.buyPrice(t, own); S.inv[t] = own + 1; MS.snd.buy(); MS.app.save(); this.refresh(); });
    on('.rot', () => { this.push(); const p = this.build[i]; p.rot = (p.rot + 1) % 4; this.rot[t] = p.rot; MS.snd.place(); MS.app.save(); this.refresh(); }); on('.del', () => { this.push(); this.build.splice(i, 1); MS.snd.place(); this.closeCard(); MS.app.save(); this.refresh(); });
  },
  // Bästa lediga plats för en del: där inget annat flyttas och delen sitter fast. Hjul hamnar långt ner och långt isär, resten nära badkaret men helst inte under det.
  spot(t) {
    const b = this.build, d = PARTS[t], seat = b.find(q => q.t === 'stol'), whl = b.filter(q => PARTS[q.t].kind !== 'solid'), rot = this.rot[t] || 0; let best = null, top = -1e9; const x = (q, e) => q.c + e.w / 2;
    for (let r = R.r0; r <= R.r1 - d.h; r++) for (let c = R.c0; c <= R.c1 - d.w; c++) { const q = { t, c, r, rot }, f = MS.fits(b, q); if (!f.ok || f.hit.length) continue; if (MS.check([...b, q]).loose.includes(b.length)) continue; const m = seat ? x(q, d) - x(seat, PARTS.stol) : 0, v = d.kind === 'solid' ? -Math.abs(m) - (seat ? Math.abs(r + d.h - 1 - seat.r) * 0.6 + (r + d.h - 1 > seat.r && t !== 'fjader' ? 9 : 0) : 0) + (t === 'borr' ? c : t === 'slack' ? -c : 0) : r * 4 + Math.min(...whl.map(w => Math.abs(x(w, PARTS[w.t]) - x(q, d))), 6); if (v > top) { top = v; best = q; } }
    return best;
  },
  closeCard() { this.card = null; $('card').hidden = true; $('stats').hidden = !$('tools').hidden; },

  // pekare
  down(p, e) {
    if (e.target.closest('button,#card,#tools')) return; const tray = e.target.closest('#tray');
    if (tray) { const it = e.target.closest('.it'); this.press = { tray: true, p, t0: performance.now(), s0: this.scroll, t: it && it.dataset.t, x: p[0], y: p[1], lx: p[0], touch: e.pointerType !== 'mouse' }; this.vel = 0; return; }
    const [c, r] = this.cellAt(p[0], p[1]), i = MS.occupancy(this.build).get(MS.key(c, r)); if (i === undefined) { if (this.card) { this.closeCard(); this.refresh(); } return; } this.press = { i, t: this.build[i].t, x: p[0], y: p[1], touch: e.pointerType !== 'mouse' };
  },
  moveP(p) {
    const q = this.press; if (this.drag) { this.place(p); return; } if (!q) return; const dx = p[0] - q.x, dy = p[1] - q.y;
    // Delen följer med så fort fingret lämnar lådan uppåt, också om draget är snett. Åt sidan inne i lådan rullar man den.
    if (q.tray) { q.p = p; if (q.t && ((!q.sc && dy < -8 && -dy > Math.abs(dx) * 0.55) || p[1] < this.trayTop())) { if (q.sc) { this.move(q.s0 - this.scroll); this.vel = 0; } if (!(this.S.inv[q.t] > 0)) { this.press = null; return; } if (this.free(q.t) <= 0) { this.press = null; MS.snd.no(); this.showCard(q.t); this.refresh(); return; } this.begin(q.t, this.rot[q.t] || 0, null, q.touch, p); return; } if (Math.abs(dx) > 7) q.sc = true; if (q.sc) { this.vel = p[0] - q.lx; this.move(this.vel); q.lx = p[0]; } return; }
    if (Math.hypot(dx, dy) > 7) { this.push(); const o = this.build[q.i]; this.build.splice(q.i, 1); this.begin(o.t, o.rot, o, q.touch, p); this.closeCard(); this.refresh(); }
  },
  trayTop() { return MS.app.view.H - 6.7 * MS.app.view.em; },
  begin(t, rot, from, touch, p) { this.drag = { t, rot, from, touch, on: true }; this.press = null; if (!from) this.push(); const m = this.dragM = P3.skin(P3.make(t)); if (t === 'stol') { const d = P3.driver(MS.app.look()); P3.poseDriver(d, {}); m.add(d); } this.turn(m, t, rot); this.sc.add(m); MS.snd.tap(); this.place(p); this.tray(); this.models(); },
  place(p) { const o = this.geo(), D = this.drag, d = PARTS[D.t], off = D.touch ? o.cs * (0.7 + d.h / 2) : 0, gx = p[0], gy = p[1] - off; const m = this.dragM; m.position.set(this.wx(gx) * 0.93, this.wy(gy), 0.75);
    const c = Math.round((gx - o.x) / o.cs - d.w / 2) + R.c0, r = Math.round((gy - o.y) / o.cs - d.h / 2) + R.r0; D.cell = { t: D.t, c, r, rot: D.rot }; D.inside = gx > o.x - o.cs * 0.6 && gx < o.x + o.w + o.cs * 0.6 && gy > o.y - o.cs * 0.6 && gy < o.y + o.h + o.cs * 0.6; if (D.inside) { D.cell.c = Math.max(R.c0, Math.min(R.c1 - d.w, c)); D.cell.r = Math.max(R.r0, Math.min(R.r1 - d.h, r)); } D.fit = D.inside ? MS.fits(this.build, D.cell) : null; },
  upP(p, cancel) {
    const q = this.press; this.press = null;
    if (this.drag) { const D = this.drag; this.drag = null; this.sc.remove(this.dragM); this.dragM = null; const back = () => { if (D.from) this.build.push(D.from); else this.undo.pop(); };
      if (cancel) back(); else if (D.inside && D.fit && D.fit.ok) { this.build = this.build.filter((_, i) => !D.fit.hit.includes(i)); this.build.push(D.cell); this.pop = 1; this.popAt = D.cell; this.land(D.cell); this.hint = ''; MS.snd.place(); MS.app.vib(12); } else if (D.inside) { back(); MS.snd.no(); this.hint = D.fit && D.fit.head ? 'Föraren behöver plats ovanför badkaret. Prova bredvid.' : 'Där får den inte plats.'; } else if (D.from && D.t !== 'stol') MS.snd.place(); else back(); MS.app.save(); this.refresh(); return; }
    if (!q || cancel) return; if (q.tray) { if (q.sc || !q.t) return; if (!(this.S.inv[q.t] > 0)) { const f = MS.app.where(q.t); this.hint = f ? `Finns i ${f}` : ''; MS.snd.no(); this.closeCard(); this.refresh(); return; } MS.snd.tap(); this.showCard(q.t); this.refresh(); return; }
    MS.snd.tap(); this.showCard(q.t, q.i); this.refresh();
  },

  // ---------- 3D-scenen ----------
  wx(px) { const o = this.geo(); return ((px - o.x) / o.cs + R.c0 - COLS / 2) * CELL; }, wy(py) { const o = this.geo(); return (ROWS - R.r0 - (py - o.y) / o.cs) * CELL + 0.03; },
  pos(p) { const d = PARTS[p.t]; return [(p.c + d.w / 2 - COLS / 2) * CELL, (ROWS - p.r - d.h / 2) * CELL + 0.03]; },
  turn(m, t, rot) { m.rotation.z = PARTS[t].rot ? -rot * PI / 2 : 0; },
  prep() { // bygger scenen för den planet som är vald
    const id = this.S.daily.on ? MS.app.daily().id : this.S.planet; if (this.id === id && this.wq === X.q) { this.frame(); return; } this.gk = ''; if (this.world) { this.fx.dispose(); this.world.dispose(); } this.id = id; this.wq = X.q; const w = this.world = new MS.world3d.World(id, FLAT, { bare: true }), sc = this.sc = w.scene; this.fx = new MS.Fx(sc); this.cam = new T.PerspectiveCamera(38, 2, 1.5, 700); this.grp = new T.Group(); sc.add(this.grp); this.rig = this.tiles = null; this.frame(); 
    const box = () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), X.glow({ depthTest: false, uniforms: { c: { value: new T.Color() }, a: { value: 1 }, f: { value: 0.35 }, s: { value: new T.Vector2(1, 1) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform vec2 s; uniform float a, f; void main(){ vec2 d = (0.5 - abs(u - 0.5)) * s; float e = min(d.x, d.y); gl_FragColor = vec4(c * 1.4, a * max(f, smoothstep(0.05, 0.035, e))); }' })); m.renderOrder = 9; m.visible = false; sc.add(m); return m; }; this.fitM = box(); this.selM = box(); this.redM = Array.from({ length: 12 }, box);
    this.com = new T.Mesh(new T.PlaneGeometry(0.24, 0.24), X.glow({ depthTest: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D map; varying vec2 u; void main(){ gl_FragColor = texture2D(map, u); }', uniforms: { map: { value: X.canvasTex(96, 96, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(48, 48, 38, 0, 7); g.fill(); g.fillStyle = '#1a0f1c'; for (const a of [0, PI]) { g.beginPath(); g.moveTo(48, 48); g.arc(48, 48, 38, a, a + PI / 2); g.fill(); } g.strokeStyle = '#1a0f1c'; g.lineWidth = 9; g.beginPath(); g.arc(48, 48, 40, 0, 7); g.stroke(); }, 'com') } } })); this.com.renderOrder = 10; sc.add(this.com); this.models();
  },
  // Ställningen som bygget hänger i och rutorna. Görs om när rutnätet har vuxit.
  frame() {
    const k = R.c0 + ',' + R.r0, sc = this.sc, W = wide(); if (this.gk === k) return; this.gk = k; if (this.rig) sc.remove(this.rig); if (this.tiles) { sc.remove(this.tiles); this.tiles.geometry.dispose(); this.tiles.dispose(); }
    const a = W * CELL / 2 + 0.17, b = high() * CELL + 0.2, rig = MS.world3d.kitGroup('rig' + k, q => { for (const x of [-1, 1]) for (const z of [-0.62, 0.42]) { q.box('yellow', 0.16, b + 0.3, 0.16, [x * a, b / 2 - 0.05, z], undefined, { r: 0.02 }); q.box('steel2', 0.36, 0.12, 0.36, [x * a, 0.03, z]); q.bolt(x * a, b * 0.3, z + 0.08, 1); q.bolt(x * a, b * 0.7, z + 0.08, 1); } for (const x of [-1, 1]) { q.box('steel2', 0.1, 0.1, 1.0, [x * a, b * 0.98, -0.1]); q.box('steel2', 0.08, 0.08, 1.0, [x * a, b * 0.45, -0.1]); q.sph('lamp', 0.075, [x * a, b + 0.24, 0.42]); q.cyl('brass', 0.09, 0.11, 0.08, [x * a, b + 0.17, 0.42]); } for (const z of [-0.62, 0.42]) { q.box('yellow', a * 2 + 0.16, 0.15, 0.13, [0, b + 0.06, z], undefined, { r: 0.02 }); } for (let i = 0, n = wide() - 2; i < n; i++) q.dec('dHaz', 0.36, 0.09, [-a + 0.5 + i * (a * 2 - 1) / (n - 1), b + 0.06, 0.488]); q.box('steel', 0.5, 0.16, 1.16, [0, b + 0.2, -0.1]); q.cyl('brass', 0.12, 0.12, 0.4, [0, b + 0.33, -0.1], [PI / 2, 0, 0], { n: 16 }); }); sc.add(rig); this.rig = rig;
    // rutorna
    const pg = new T.PlaneGeometry(CELL * 0.92, CELL * 0.92), gm = this.gm = X.glow({ uniforms: { t: X.U.time }, vertexShader: 'attribute float k; varying vec2 u; varying float q; void main(){ u = uv; q = k; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 u; varying float q; uniform float t; void main(){ vec2 d = abs(u - 0.5); float e = max(d.x, d.y); float c = smoothstep(0.5, 0.47, e); float b = smoothstep(0.445, 0.47, e), n = step(0.3, min(d.x, d.y)); vec3 col = q > 0.5 ? vec3(1.0, 0.5, 0.2) : vec3(0.35, 0.92, 1.0); float a = b * (0.3 + 0.5 * n) * c; gl_FragColor = vec4(mix(vec3(0.07, 0.04, 0.14), col, clamp(b * (0.4 + 0.6 * n) + (q > 0.5 ? 0.3 : 0.06), 0.0, 1.0)), max(a, 0.46 * c)); }' }), n = W * high(), im = this.tiles = new T.InstancedMesh(pg, gm, n), M = new T.Matrix4(); this.tk = new T.InstancedBufferAttribute(new Float32Array(n), 1); pg.setAttribute('k', this.tk); for (let r = R.r0; r < R.r1; r++) for (let c = R.c0; c < R.c1; c++) im.setMatrixAt((r - R.r0) * W + c - R.c0, M.makeTranslation((c + 0.5 - COLS / 2) * CELL, (ROWS - r - 0.5) * CELL + 0.03, -0.42)); im.renderOrder = 2; im.frustumCulled = false; sc.add(im);
  },
  models() { // delarna i bygget
    if (!this.grp) return; P3.paint(this.S.paint, MS.app.look().skick); const b = this.build, occ = MS.occupancy(b), sp = MS.springs(b), g = this.grp; g.clear(); this.pm = b.map((p, i) => { const m = P3.skin(P3.make(p.t)), [x, y] = this.pos(p), d = PARTS[p.t]; m.position.set(x, y, 0); this.turn(m, p.t, p.rot); if (p.t === 'fjader') m.rotation.z = -(sp[i] || 0) * PI / 2; if (p.t === 'stol') { this.drv = P3.driver(MS.app.look()); m.add(this.drv); } g.add(m); if (d.kind === 'wheel') { const s = MS.supports(b, occ, i)[0]; if (s) { const a = MS.world3d.kitGroup('arm', () => {}), ax = MS.world3d.kitGroup('axle' + (p.t === 'grov' ? 2 : 1), () => {}); a.position.set(x, y, 0); a.rotation.z = Math.atan2(-s.dy, s.dx) - PI / 2; a.scale.y = (s.dx ? d.w : d.h) * CELL / 2 + 0.07; ax.position.set(x, y, 0); ax.rotation.z = a.rotation.z; g.add(a, ax); } } return m; });
    const seat = b.find(p => p.t === 'stol'), head = seat ? MS.headCells(seat).map(c => MS.key(c[0], c[1])) : []; for (let r = R.r0; r < R.r1; r++) for (let c = R.c0; c < R.c1; c++) this.tk.setX((r - R.r0) * wide() + c - R.c0, head.includes(MS.key(c, r)) ? 1 : 0); this.tk.needsUpdate = true;
  },
  frameOn(m, p, col, f, z = 0.36) { const d = PARTS[p.t], [x, y] = this.pos(p), u = m.material.uniforms; m.visible = true; m.position.set(x, y, z); m.scale.set(d.w * CELL, d.h * CELL, 1); u.s.value.set(d.w * CELL, d.h * CELL); u.c.value.set(col); u.f.value = f; },
  land(p) { if (!this.fx) return; const d = PARTS[p.t], [x, y] = this.pos(p); for (let i = 0; i < 14; i++) this.fx.glow(x + (Math.random() - 0.5) * d.w * CELL, y + (Math.random() - 0.5) * d.h * CELL, 0.35, (Math.random() - 0.5) * 5, Math.random() * 4 - 1, Math.random() * 2, '#ffb040', 0.09, 0.4, 2.6, 9); },
  burst(t) { this.build.forEach(p => { if (p.t !== t) return; const d = PARTS[t], [x, y] = this.pos(p); for (let i = 0; i < 26; i++) this.fx.glow(x + (Math.random() - 0.5) * d.w * CELL, y + (Math.random() - 0.5) * d.h * CELL, 0.38, (Math.random() - 0.5) * 1.5, 0.6 + Math.random() * 2.6, 0, '#8dff6a', 0.13, 0.8, 2.6, -1); }); },

  busy() { return !!(this.press || this.drag || this.pop > 0 || Math.abs(this.vel) > 0.3 || this.fx.A.l.length || this.fx.B.l.length); },
  update(dt) { this.t = (this.t || 0) + dt; { const q = this.press; if (q && q.tray && q.t && !q.sc && this.free(q.t) > 0 && performance.now() - q.t0 > 320) { MS.app.vib(15); this.begin(q.t, this.rot[q.t] || 0, null, q.touch, q.p); } } if (!this.press && Math.abs(this.vel) > 0.3) { this.move(this.vel); this.vel *= Math.pow(0.02, dt); } if (this.pop > 0) this.pop = Math.max(0, this.pop - dt * 5); this.fx.update(dt, 4, () => 0); },
  // Närbild i garderoben: föraren eller hela bilen till vänster om panelen.
  close(t, kind, dt) {
    const { W, H, em } = MS.app.view, cam = this.cam, b = this.build, seat = b.find(p => p.t === 'stol'), car = kind === 'skick' || kind === 'spar', [sx, sy] = seat ? this.pos(seat) : [0, 1.5], free = Math.max(0.2, (W - 25 * em) / W); let x = sx - 0.12, y = sy + 0.42, h = 1.75; if (car && b.length) { const q = b.map(p => [...this.pos(p), PARTS[p.t]]), lo = i => Math.min(...q.map(p => p[i] - (i ? p[2].h : p[2].w) * CELL / 2)), hi = i => Math.max(...q.map(p => p[i] + (i ? p[2].h : p[2].w) * CELL / 2)); x = (lo(0) + hi(0)) / 2; y = (lo(1) + hi(1)) / 2 + 0.2; h = Math.max(2.4, (hi(1) - lo(1)) * 1.5, (hi(0) - lo(0)) * 1.3 / (W / H * free)); }
    const v = this.cl || (this.cl = [x, y, h]), f = 1 - Math.pow(0.0015, dt); v[0] += (x - v[0]) * f; v[1] += (y - v[1]) * f; v[2] += (h - v[2]) * f; const d = v[2] / (2 * TAN), tx = v[0] + v[2] * W / H * (1 - free) / 2; cam.aspect = W / H; cam.near = 0.8; cam.far = 700; cam.fov = 38; cam.position.set(tx + 0.25 * d, v[1] + 0.06 * d, d * 0.97); cam.lookAt(tx, v[1], 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.cx = tx;
  },
  draw(t, near, dt = 0.016) {
    const { W, H } = MS.app.view, o = this.geo(), b = this.build, cam = this.cam, k = CELL / o.cs, vh = H * k, vw = W * k, dist = vh / (2 * TAN), cx = 0, cy = 2.35, n = 1.5, f = 700, x0 = this.wx(0), y1 = this.wy(0), q = n / dist;
    if (near) { this.close(t, near, dt); if (near === 'spar') { const w = b.filter(p => PARTS[p.t].kind === 'wheel').sort((p, q) => p.c - q.c)[0]; if (w) { const [x, y] = this.pos(w); this.fx.trail(MS.app.look().spar, x - 0.15, y - (PARTS[w.t].r || 0.3) * 0.8, 0.35, -3, dt); } } } else { this.cl = null;
    // Rak kamera med förskjuten bild: rutnätet ligger exakt där fingret trycker, men delarna får djup.
    cam.position.set(cx, cy, dist); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(); cam.fov = 38; cam.projectionMatrix.makePerspective((x0 - cx) * q, (x0 + vw - cx) * q, (y1 - cy) * q, (y1 - vh - cy) * q, n, f, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.near = n; cam.far = f; } this.tiles.visible = !near;
    b.forEach((p, i) => { const m = this.pm[i]; if (!m) return; m.scale.setScalar(this.pop && (this.popAt === p || this.popAt === 'alla') ? 1 + this.pop * 0.2 : 1); if (p.t === 'svang') P3.pose(m, { drum: -t * 1.5 }); else if (p.t === 'motor') P3.pose(m, { fan: -t * 3 }); else if (p.t === 'borr') P3.pose(m, { drill: t * 3 }); else if (p.t === 'flakt') P3.pose(m, { fan: t * 2 }); }); if (this.drv) P3.poseDriver(this.drv, { t, look: this.drag ? 0.6 : Math.sin(t * 0.4) * 0.8, bob: Math.sin(t * 2) * 0.006, speed: 1.5 }); if (this.dragM) { this.dragM.rotation.y = Math.sin(t * 3) * 0.12; this.dragM.rotation.x = 0.1; }
    const D = this.drag; if (D && D.inside && D.fit) this.frameOn(this.fitM, D.cell, D.fit.ok ? '#5dff8a' : '#ff4a3a', 0.4); else this.fitM.visible = false; const L = this.chk ? this.chk.loose : []; this.redM.forEach((m, i) => { const p = b[L[i]]; if (p) { this.frameOn(m, p, '#ff3a2a', 0.22 + 0.2 * Math.sin(t * 7)); } else m.visible = false; }); const c = this.card && b[this.card.i]; if (c) this.frameOn(this.selM, c, '#ffffff', 0.08); else this.selM.visible = false;
    this.com.visible = !!(this.sum && this.sum.mass && !D && !near); if (this.com.visible) this.com.position.set((this.sum.cx - COLS / 2) * CELL, (ROWS - this.sum.cy) * CELL + 0.03, 0.34); this.world.update(near ? this.cx : cx, 1.4, t); this.world.skyG.rotation.y = near ? 0.24 : 0; MS.power(1); const th = this.world.th; X.render(this.sc, cam, { sh: [0, 1.9, 4.6], expo: th.expo, gain: th.gain, lift: th.lift, haze: th.haze });
  }
};
MS.garage = Q;
})(globalThis);
