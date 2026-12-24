// Verkstaden: rutnät, delar, drag och släpp, köp och uppgradering.
(function (G) {
'use strict';
const MS = G.MS, A = MS.art, W = MS.world, { PARTS, COLS, ROWS, CELL, MAXLVL } = MS, OL = A.OL, $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const nut = '<svg viewBox="0 0 24 24" style="width:1.15em;height:1.15em;vertical-align:-.22em"><use href="#i-nut"/></svg>';

const Q = {
  drag: null, card: null, scroll: 0, vel: 0, undo: [], rot: {}, pop: 0,
  get S() { return MS.app.S; }, get build() { return this.S.builds[this.S.slot]; }, set build(b) { this.S.builds[this.S.slot] = b; },
  used(t) { return this.build.filter(p => p.t === t).length + (this.drag && this.drag.t === t && this.drag.on ? 1 : 0); },
  free(t) { return (this.S.inv[t] || 0) - this.used(t); },
  open() { this.closeCard(); this.refresh(); if (!this.S.seen.build && this.S.runs > 0) { this.S.seen.build = 1; this.hint = 'Dra delar från lådan upp till rutnätet'; } else if (!this.S.runs) this.hint = 'Bygget är klart att provas. Tryck på Kör!'; else this.hint = ''; this.refresh(); },

  geo() { // rutnätets läge på skärmen
    const { W: w, H: h, em } = MS.app.view, top = 4.1 * em, bot = h - 6.1 * em - 1.5 * em, cs = Math.min((bot - top) / ROWS, (w - 21.5 * em) / COLS); const gw = cs * COLS, x = 11.2 * em + (w - 21 * em - gw) / 2; return { cs, x, y: top + (bot - top - cs * ROWS) / 2, w: gw, h: cs * ROWS };
  },
  cellAt(px, py) { const o = this.geo(); return [Math.floor((px - o.x) / o.cs), Math.floor((py - o.y) / o.cs)]; },
  push() { this.undo.push(JSON.stringify(this.build)); if (this.undo.length > 40) this.undo.shift(); },

  refresh() {
    const S = this.S, b = this.build; this.chk = MS.check(b); $('skrot').textContent = Math.floor(S.skrot).toLocaleString('sv-SE'); $('undo').disabled = !this.undo.length; $('paint').hidden = S.paints.length < 2; $('paint').firstElementChild.style.background = MS.PAINTS[S.paint].a;
    $('mapName').textContent = S.daily.on ? 'Dagens bana' : MS.PLANETS[S.planet].name;
    const seg = $('slots'); if (!seg.children.length) for (let i = 0; i < 3; i++) { const x = el('button', '', String(i + 1)); x.setAttribute('aria-label', 'Bygge ' + (i + 1)); x.onclick = () => { this.undo = []; S.slot = i; MS.snd.tap(); this.closeCard(); this.refresh(); MS.app.save(); }; seg.append(x); } [...seg.children].forEach((x, i) => x.setAttribute('aria-pressed', i === S.slot));
    const s = this.sum = MS.summary(b, S.lvl), bar = (n, v) => `<div><span>${n}</span><i><b style="width:${Math.round(Math.min(1, v) * 100)}%"></b></i></div>`; let tip = '';
    if (this.chk.ok) { if (s.nose) tip = 'Tung nos. Den tippar framåt.'; else if (s.climb < 0.5) tip = 'Reser sig lätt. Flytta bakhjulet bakåt eller tyngden framåt.'; }
    $('stats').innerHTML = bar('Vikt', s.mass / 260) + bar('Energi', s.energy / 150) + bar('Kraft', s.power / 8000) + bar('Klättring', s.climb / 2) + (tip ? `<p>${tip}</p>` : this.hint ? `<p>${this.hint}</p>` : '');
    $('warn').textContent = this.chk.msg; $('go').disabled = !this.chk.ok; this.tray(); if (this.card) this.showCard(this.card.t, this.card.i);
  },
  tray() {
    const S = this.S, st = $('strip'); st.textContent = '';
    for (const t of MS.ORDER) {
      const d = PARTS[t], have = S.inv[t] || 0, it = el('div', 'it'); it.dataset.t = t;
      if (!have) { it.classList.add('lock'); it.innerHTML = '<svg viewBox="0 0 24 24"><use href="#i-lock"/></svg><p>Hittas i vrak</p>'; st.append(it); continue; }
      const c = this.icon(t); it.append(c, el('p', '', d.name)); const f = this.free(t); it.append(el('span', '', String(f))); if (f <= 0) it.classList.add('none'); if (this.card && this.card.t === t) it.classList.add('sel');
      if (!d.cargo) { const u = el('u'); for (let i = MAXLVL; i > 0; i--) u.append(el('i', (S.lvl[t] || 0) >= i ? 'on' : '')); it.append(u); if ((S.lvl[t] || 0) < MAXLVL && S.skrot >= MS.upPrice(t, S.lvl[t] || 0)) it.append(el('em')); } st.append(it);
    }
    this.move(0);
  },
  icon(t) { const d = PARTS[t], px = 96, n = Math.max(d.w, d.h) + 0.5, c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), k = px / Math.max(1.75, n); g.translate(px / 2, px / 2 + (d.h === 1 && t === 'stol' ? px * 0.12 : 0)); MS.drawPart(g, t, 0, k, { paint: this.S.paint, drill: 0.01 }); return c; },
  move(dx) { const max = Math.max(0, $('strip').scrollWidth - MS.app.view.W); this.scroll = Math.max(-max, Math.min(0, this.scroll + dx)); $('strip').style.transform = `translateX(${this.scroll}px)`; },

  // kort med information om en del
  showCard(t, i) {
    const S = this.S, d = PARTS[t], L = S.lvl[t] || 0, own = S.inv[t] || 0, c = $('card'); this.card = { t, i }; $('stats').hidden = true; c.hidden = false; const placed = i !== undefined && this.build[i] && this.build[i].t === t;
    let h = `<h3>${d.name}</h3><button class="x" aria-label="Stäng">✕</button><p>${d.info}</p>`; if (!d.cargo) h += `<div class="dots">${Array.from({ length: MAXLVL }, (_, k) => `<i class="${k < L ? 'on' : ''}"></i>`).join('')}<span>${L < MAXLVL ? d.up : 'Fullt uppgraderad'}</span></div>`;
    h += '<div class="acts">'; if (!d.cargo && L < MAXLVL) h += `<button class="up" ${S.skrot < MS.upPrice(t, L) ? 'disabled' : ''}>Uppgradera<small>${nut} ${MS.upPrice(t, L)}</small></button>`; if (!d.one) h += `<button class="buy" ${S.skrot < MS.buyPrice(t, own) ? 'disabled' : ''}>Köp en till<small>${nut} ${MS.buyPrice(t, own)}</small></button>`;
    if (placed) { if (d.rot) h += '<button class="rot">Vrid</button>'; h += '<button class="del">Ta bort</button>'; } c.innerHTML = h + '</div>';
    const on = (s, f) => { const b = c.querySelector(s); if (b) b.onclick = f; }; on('.x', () => { this.closeCard(); this.refresh(); });
    on('.up', () => { S.skrot -= MS.upPrice(t, L); S.lvl[t] = L + 1; this.flash = { t, k: 1 }; MS.snd.buy(); MS.app.save(); this.refresh(); }); on('.buy', () => { S.skrot -= MS.buyPrice(t, own); S.inv[t] = own + 1; MS.snd.buy(); MS.app.save(); this.refresh(); });
    on('.rot', () => { this.push(); const p = this.build[i]; p.rot = (p.rot + 1) % 4; this.rot[t] = p.rot; MS.snd.place(); MS.app.save(); this.refresh(); }); on('.del', () => { this.push(); this.build.splice(i, 1); MS.snd.place(); this.closeCard(); MS.app.save(); this.refresh(); });
  },
  closeCard() { this.card = null; $('card').hidden = true; $('stats').hidden = false; },

  // pekare
  down(p, e) {
    if (e.target.closest('button,#card')) return; const tray = e.target.closest('#tray');
    if (tray) { const it = e.target.closest('.it'); this.press = { tray: true, t: it && it.dataset.t, x: p[0], y: p[1], lx: p[0], touch: e.pointerType !== 'mouse' }; this.vel = 0; return; }
    const [c, r] = this.cellAt(p[0], p[1]), i = MS.occupancy(this.build).get(MS.key(c, r)); if (i === undefined) { if (this.card) { this.closeCard(); this.refresh(); } return; } this.press = { i, t: this.build[i].t, x: p[0], y: p[1], touch: e.pointerType !== 'mouse' };
  },
  moveP(p) {
    const q = this.press; if (this.drag) { this.place(p); return; } if (!q) return; const dx = p[0] - q.x, dy = p[1] - q.y;
    if (q.tray) { if (!q.sc && q.t && dy < -8 && -dy > Math.abs(dx) * 0.8) { if (!(this.S.inv[q.t] > 0)) { this.press = null; return; } if (this.free(q.t) <= 0) { this.press = null; MS.snd.no(); this.showCard(q.t); this.refresh(); return; } this.begin(q.t, this.rot[q.t] || 0, null, q.touch, p); return; } if (Math.abs(dx) > 7) q.sc = true; if (q.sc) { this.vel = p[0] - q.lx; this.move(this.vel); q.lx = p[0]; } return; }
    if (Math.hypot(dx, dy) > 7) { this.push(); const o = this.build[q.i]; this.build.splice(q.i, 1); this.begin(o.t, o.rot, o, q.touch, p); this.closeCard(); this.refresh(); }
  },
  begin(t, rot, from, touch, p) { this.drag = { t, rot, from, touch, on: true }; this.press = null; const gh = $('ghost'), o = this.geo(), d = PARTS[t], k = MS.app.view.dpr, w = (d.w + 0.8) * o.cs, h = (d.h + 0.8 + (t === 'stol' ? 1.4 : 0)) * o.cs; gh.width = w * k; gh.height = h * k; gh.style.width = w + 'px'; gh.style.height = h + 'px'; const g = gh.getContext('2d'); g.scale(k, k); g.translate(w / 2, h - (d.h / 2 + 0.4) * o.cs); MS.drawPart(g, t, rot, o.cs, { paint: this.S.paint, drill: 0.01, driver: t === 'stol' ? {} : null }); gh.hidden = false; if (!from) this.push(); MS.snd.tap(); this.place(p); this.tray(); },
  place(p) { const o = this.geo(), D = this.drag, d = PARTS[D.t], off = D.touch ? o.cs * (0.7 + d.h / 2) : 0, gx = p[0], gy = p[1] - off, gh = $('ghost'); gh.style.transform = `translate(${gx - gh.offsetWidth / 2}px,${gy - gh.offsetHeight + (d.h / 2 + 0.4) * o.cs}px)`;
    const c = Math.round((gx - o.x) / o.cs - d.w / 2), r = Math.round((gy - o.y) / o.cs - d.h / 2); D.cell = { t: D.t, c, r, rot: D.rot }; D.inside = gx > o.x - o.cs * 0.6 && gx < o.x + o.w + o.cs * 0.6 && gy > o.y - o.cs * 0.6 && gy < o.y + o.h + o.cs * 0.6; if (D.inside) { D.cell.c = Math.max(0, Math.min(COLS - d.w, c)); D.cell.r = Math.max(0, Math.min(ROWS - d.h, r)); } D.fit = D.inside ? MS.fits(this.build, D.cell) : null; },
  upP(p, cancel) {
    const q = this.press; this.press = null;
    if (this.drag) { const D = this.drag; this.drag = null; $('ghost').hidden = true; const back = () => { if (D.from) this.build.push(D.from); else this.undo.pop(); };
      if (cancel) back(); else if (D.inside && D.fit && D.fit.ok) { this.build = this.build.filter((_, i) => !D.fit.hit.includes(i)); this.build.push(D.cell); this.pop = 1; this.popAt = D.cell; this.hint = ''; MS.snd.place(); } else if (D.inside) { back(); MS.snd.no(); } else if (D.from && D.t !== 'stol') MS.snd.place(); else back(); MS.app.save(); this.refresh(); return; }
    if (!q || cancel) return; if (q.tray) { if (q.sc || !q.t) return; if (!(this.S.inv[q.t] > 0)) { const f = MS.app.where(q.t); this.hint = f ? `Finns i ${f}` : ''; MS.snd.no(); this.closeCard(); this.refresh(); return; } MS.snd.tap(); this.showCard(q.t); this.refresh(); return; }
    MS.snd.tap(); this.showCard(q.t, q.i); this.refresh();
  },

  update(dt) { if (!this.press && Math.abs(this.vel) > 0.3) { this.move(this.vel); this.vel *= Math.pow(0.02, dt); } if (this.pop > 0) this.pop = Math.max(0, this.pop - dt * 5); if (this.flash && (this.flash.k -= dt * 2) <= 0) this.flash = null; }
};
Q.draw = function (g, w, h, t, em) {
  const S = this.S, o = this.geo(), cs = o.cs, Z = cs / CELL, id = S.daily.on ? MS.app.daily().id : S.planet, Y0 = o.y + o.h + cs * 0.05, cx = o.x + o.w / 2, X = x => x * Z + cx, Y = y => Y0 - y * Z;
  W.sky(g, w, h, id, t, 0); W.layers(g, w, h, id, 0, -1, h / 7.4); W.ground(g, w, h, { id, pts: [[-90, 0], [90, 0]], hAt: () => 0 }, { x0: -cx / Z - 1, x1: (w - cx) / Z + 1, X, Y, Z });
  g.save(); g.scale(cs, cs); const L = o.x / cs - 0.3, R = (o.x + o.w) / cs + 0.3, top = o.y / cs - 0.18, bot = Y0 / cs; A.tube(g, [[L, bot], [L, top], [R, top], [R, bot]], 0.13, '#edb93f'); g.restore();
  // rutor
  const b = this.build, occ = MS.occupancy(b), D = this.drag, seat = b.find(p => p.t === 'stol'), head = seat ? MS.headCells(seat).map(c => MS.key(c[0], c[1])) : []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const k = MS.key(c, r), hd = head.includes(k); g.fillStyle = hd ? 'rgba(35,26,43,.2)' : 'rgba(255,255,255,.26)'; A.rr(g, o.x + c * cs + cs * 0.05, o.y + r * cs + cs * 0.05, cs * 0.9, cs * 0.9, cs * 0.14); if (!occ.has(k) || PARTS[b[occ.get(k)].t].kind !== 'solid') g.fill(); }
  if (D && D.inside && D.fit) { const d = PARTS[D.t]; g.fillStyle = D.fit.ok ? 'rgba(55,196,139,.75)' : 'rgba(226,69,58,.7)'; A.rr(g, o.x + D.cell.c * cs, o.y + D.cell.r * cs, d.w * cs, d.h * cs, cs * 0.16); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = cs * 0.05; g.stroke(); }
  // delar
  const sp = MS.springs(b), rank = { fjader: 0, stol: 1 }, ord = b.map((p, i) => i).sort((p, q) => (PARTS[b[p].t].kind !== 'solid' ? 3 : rank[b[p].t] ?? 2) - (PARTS[b[q].t].kind !== 'solid' ? 3 : rank[b[q].t] ?? 2)), loose = new Set(this.chk ? this.chk.loose : []);
  g.lineCap = 'round'; b.forEach((p, i) => { const d = PARTS[p.t]; if (d.kind !== 'wheel') return; const s = MS.supports(b, occ, i)[0]; if (!s) return; const x = o.x + (p.c + d.w / 2) * cs, y = o.y + (p.r + d.h / 2) * cs; for (const [c, lw] of [[OL, 0.28], ['#8f8a9c', 0.15]]) { g.strokeStyle = c; g.lineWidth = lw * cs; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s.dx * (d.w / 2 + 0.08) * cs, y + s.dy * (d.h / 2 + 0.08) * cs); g.stroke(); } });
  for (const i of ord) { const p = b[i], d = PARTS[p.t]; g.save(); g.translate(o.x + (p.c + d.w / 2) * cs, o.y + (p.r + d.h / 2) * cs); if (this.pop && this.popAt === p) { const k = 1 + this.pop * 0.18; g.scale(k, k); } if (loose.has(i)) g.globalAlpha = 0.6 + 0.35 * Math.sin(t * 7); MS.drawPart(g, p.t, p.rot, cs, { paint: S.paint, dir: sp[i] || 0, drum: t * 1.5, drill: t * 0.6, driver: p.t === 'stol' ? { blink: Math.sin(t * 0.9) > 0.985, look: D ? 1 : Math.sin(t * 0.4) > 0 ? 1 : -1, bob: Math.sin(t * 2) * 0.008 } : null, flash: this.flash && this.flash.t === p.t ? this.flash.k * 0.4 : 0 });
    if (loose.has(i)) { g.globalAlpha = 0.45; g.fillStyle = '#e2453a'; A.rr(g, -d.w * cs / 2, -d.h * cs / 2, d.w * cs, d.h * cs, cs * 0.14); g.fill(); } if (this.card && this.card.i === i) { g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = cs * 0.07; A.rr(g, -d.w * cs / 2, -d.h * cs / 2, d.w * cs, d.h * cs, cs * 0.16); g.stroke(); } g.restore(); }
  // tyngdpunkt
  if (this.sum && this.sum.mass) { const x = o.x + this.sum.cx * cs, y = o.y + this.sum.cy * cs, r = cs * 0.15; g.save(); g.translate(x, y); A.circ(g, 0, 0, r); g.fillStyle = '#fff'; g.fill(); g.fillStyle = OL; for (const a of [0, Math.PI]) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, a, a + Math.PI / 2); g.fill(); } A.circ(g, 0, 0, r); g.strokeStyle = OL; g.lineWidth = cs * 0.045; g.stroke(); g.restore(); g.fillStyle = '#fff'; g.strokeStyle = OL; g.lineWidth = cs * 0.05; A.path(g, [[x - cs * 0.16, o.y - cs * 0.02], [x + cs * 0.16, o.y - cs * 0.02], [x, o.y + cs * 0.22]]); g.fill(); g.stroke(); }
};
MS.garage = Q;
})(globalThis);
