// Kör banorna med en enkel förare. node test/bot.js
require('../js/data.js'); require('../js/track.js'); const MS = require('../js/sim.js');
function drive(o, skill = 1, top = 10.5) {
  const track = o.track || MS.makeTrack(o.planet, o.seed, o.len), run = new MS.Run({ ...o, track }); let i = 0, mark = 0, markT = 0, back = 0; run.tries = 0;
  while (!run.over && i++ < 60 * 340) {
    const p = run.chassis.getPosition(), v = run.chassis.getLinearVelocity(), a = run.chassis.getAngle(), inp = {};
    const look = Math.max(1.5, v.x * 0.6), sl = Math.atan2(track.hAt(p.x + look) - track.hAt(p.x), look);
    if (!run.grounded) { const tgt = Math.atan2(track.hAt(p.x + look + 1) - track.hAt(p.x + look - 1), 2), e = Math.atan2(Math.sin(a - tgt), Math.cos(a - tgt)) + run.chassis.getAngularVelocity() * 0.35; if (e > 0.18) inp.brake = true; else if (e < -0.18) inp.gas = true; }
    else { const lim = skill > 0.5 ? (sl < -0.25 ? top * 0.8 : top) : 99; if (v.x > lim + 1.5) inp.brake = true; else if (v.x < lim) inp.gas = true; if (a - sl > 0.55 && v.x > 1) inp.gas = false; }
    if (p.x > mark + 0.6) { mark = p.x; markT = run.t; } else if (run.t - markT > 3.5 && !back) { back = run.t + 2.2; run.tries++; }
    if (back) { if (run.t < back) { inp.gas = false; inp.brake = true; } else { inp.gas = true; inp.brake = false; if (run.t > back + 4) { back = 0; markT = run.t; if (run.tries > 5) run.quit(); } } }
    if (run.rockets.length && sl > 0.4 && v.x < 4 && run.grounded) inp.boost = true;
    run.step(inp);
  }
  return run;
}
module.exports = { drive, MS };
if (require.main === module) {
  const B = MS.START_BUILD, b = (t, c, r, rot = 0) => ({ t, c, r, rot });
  const mid = [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('kil', 7, 2, 0), b('fjader', 3, 3), b('fjader', 6, 3), b('latt', 3, 4), b('latt', 6, 4), b('svang', 3, 1)];
  const big = [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('grov', 2, 3), b('grov', 6, 3)];
  const ice = [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('borr', 8, 2, 0), b('fjader', 2, 3), b('fjader', 7, 3), b('dubb', 2, 4), b('dubb', 7, 4), b('dubb', 5, 3)];
  const L = n => Object.fromEntries(MS.ORDER.map(t => [t, n]));
  const show = (n, o, k) => { const r = drive(o, k), s = r.st; console.log(n.padEnd(26), MS.check(o.build).msg || 'ok', '|', r.over, 'm', s.dist.toFixed(0), 't', r.t.toFixed(0), 'E', (r.E / 1000).toFixed(0) + '/' + (r.cap / 1000).toFixed(0), 'hj', r.helmet.toFixed(0), 'trasigt', s.broken, 'luft', s.maxAir.toFixed(1), 'volt', s.flips, 'kross', s.smashed, 'v', s.maxV.toFixed(1), 'regen', (s.regen / 1000).toFixed(0), 'M', r.M.toFixed(0)); };
  show('mån start', { build: B, planet: 'moon' }); show('mån start fullgas', { build: B, planet: 'moon' }, 0);
  show('mån start niv2', { build: B, planet: 'moon', lvl: L(2) }); show('mån mid niv1', { build: mid, planet: 'moon', lvl: L(1) }); show('mån big niv2', { build: big, planet: 'moon', lvl: L(2) });
  show('mars mid niv1', { build: mid, planet: 'mars', lvl: L(1) }); show('mars big niv1', { build: big, planet: 'mars', lvl: L(1) }); show('mars big niv3', { build: big, planet: 'mars', lvl: L(3) }); show('mars big niv5', { build: big, planet: 'mars', lvl: L(5) });
  show('europa big niv3', { build: big, planet: 'europa', lvl: L(3) }); show('europa ice niv2', { build: ice, planet: 'europa', lvl: L(2) }); show('europa ice niv4', { build: ice, planet: 'europa', lvl: L(4) }); show('europa ice niv5', { build: ice, planet: 'europa', lvl: L(5) });
}
