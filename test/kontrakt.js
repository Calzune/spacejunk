// Provar kontrakten med testföraren: node test/kontrakt.js [id]. Visar vad den klarar och hur många stjärnor det ger.
globalThis.planck = require('../lib/planck.min.js'); const { drive, MS } = require('./bot.js'); require('../js/kontrakt.js'); let bad = 0; MS.setGrid(15, 7);
// En förare som slår volter när hoppet är tillräckligt långt.
function show(o, top) {
  const track = o.track, run = new MS.Run(o); let i = 0, mark = 0, markT = 0, back = 0, tries = 0;
  while (!run.over && i++ < 60 * 300) {
    const p = run.chassis.getPosition(), v = run.chassis.getLinearVelocity(), a = run.chassis.getAngle(), w = run.chassis.getAngularVelocity(), inp = {}, look = Math.max(1.5, v.x * 0.6), sl = Math.atan2(track.hAt(p.x + look) - track.hAt(p.x), look);
    if (!run.grounded) { const h = Math.max(0, p.y - track.hAt(p.x) - 1), g = run.g, left = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 2 * g * h))) / g, q = Math.abs(run.spin), rest = (Math.PI * 2 - q % (Math.PI * 2)) / Math.max(2.4, Math.abs(w)); if (left > rest + 0.12 && !(q % 6.283 < 1 && left < 1.5)) inp.gas = true; else { const tgt = Math.atan2(track.hAt(p.x + look + 1) - track.hAt(p.x + look - 1), 2), e = Math.atan2(Math.sin(a - tgt), Math.cos(a - tgt)) + w * 0.35; if (e > 0.18) inp.brake = true; else if (e < -0.18) inp.gas = true; } }
    else { if (v.x > top + 1.5) inp.brake = true; else if (v.x < top) inp.gas = true; if (a - sl > 0.55 && v.x > 1) inp.gas = false; }
    if (run.grounded && sl > 0.15 && v.x > 5) inp.boost = true;
    if (p.x > mark + 0.6) { mark = p.x; markT = run.t; } else if (run.t - markT > 3.5 && !back) { back = run.t + 2.2; tries++; }
    if (back) { if (run.t < back) { inp.gas = false; inp.brake = true; } else { inp.gas = true; inp.brake = false; if (run.t > back + 4) { back = 0; markT = run.t; if (tries > 5) run.quit(); } } }
    run.step(inp);
  }
  return run;
}
for (const k of MS.KONTRAKT.filter(k => !process.argv[2] || process.argv[2].split(',').includes(k.id))) {
  const c = MS.check(MS.BIL[k.bil]), occ = {}; let dubbel = 0; for (const q of MS.BIL[k.bil]) for (const [x, y] of MS.cellsOf(q)) { const n = x + ',' + y; if (occ[n]) dubbel++; occ[n] = 1; }
  const o = { build: MS.BIL[k.bil], planet: k.p, lvl: MS.kLvl(k), track: MS.kTrack(k), regel: k.regel }, l = []; for (const t of [7, 8.5, 10, 11.5, 13]) { l.push(drive(o, 1, t)); if (k.typ === 'konst') l.push(show(o, t)); }
  const v = r => k.typ === 'tid' ? (r.over === 'goal' ? r.st.time : 0) : k.typ === 'konst' ? r.st.trick : r.st.dist, s = l.map(r => MS.kStars(k, r)), fel = !c.ok || dubbel || !s.some(x => x >= 2); if (fel) bad++;
  console.log(fel ? 'FEL' : 'ok ', k.id.padEnd(9), k.typ.padEnd(5), c.ok ? '' : c.msg, dubbel ? 'krockar i rutnätet' : '', JSON.stringify(k.st), l.map((r, i) => `${v(r).toFixed(0)}${'*'.repeat(s[i])}${r.over === 'goal' || r.over === 'tid' ? '' : ':' + r.over + '@' + r.st.dist.toFixed(0)}`).join(' '));
}
console.log(bad ? bad + ' FEL' : 'allt ok'); process.exit(bad ? 1 : 0);
