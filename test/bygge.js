// Provar att delar bara fäster på sidor som håller: kilens två raka sidor, inte borrens spets och så vidare. node test/bygge.js
require('../js/data.js'); require('../js/track.js'); globalThis.planck = require('../lib/planck.min.js'); require('../js/sim.js'); require('../js/kontrakt.js');
const M = globalThis.MS, D = [[1, 0], [0, 1], [-1, 0], [0, -1]], NAMN = ['höger', 'ner', 'vänster', 'upp'], b = (t, c, r, rot = 0) => ({ t, c, r, rot }), lost = l => M.check(l).loose.length; let bad = 0;
const ok = (n, v, x = '') => { if (!v) { bad++; console.log('FEL', n, x); } };
// Sidorna som håller ska vara samma som de raka sidorna på fysikens trekant.
const R = new M.Run({ planet: 'moon', track: M.makeTrack('moon'), build: M.START_BUILD, lvl: {} });
for (let rot = 0; rot < 4; rot++) { const v = R._shape({ t: 'kil', rot, lx: 0, ly: 0 }).m_vertices, side = [q => q.x > 0.1, q => q.y < -0.1, q => q.x < -0.1, q => q.y > 0.1]; for (let s = 0; s < 4; s++) ok(`kil vridning ${rot} ${NAMN[s]}`, M.holds(b('kil', 0, 0, rot), ...D[s]) === (v.filter(side[s]).length === 2)); }
const seat = b('stol', 4, 3);
ok('kilens raka sida mot badkaret', !lost([seat, b('kil', 6, 3, 0)])); ok('sluttningen mot badkaret', lost([seat, b('kil', 6, 3, 2)]) === 1); ok('del ovanpå sluttningen', lost([seat, b('kil', 6, 3, 0), b('ram', 6, 2)]) === 1); ok('del bredvid sluttningen', lost([seat, b('kil', 6, 3, 0), b('ram', 7, 3)]) === 1);
ok('hjul i sluttningen', lost([seat, b('kil', 6, 3, 1), b('latt', 6, 4)]) === 1); ok('hjul under rak sida', !lost([seat, b('kil', 6, 3, 0), b('latt', 6, 4)])); ok('två kilar rygg mot rygg', !lost([seat, b('ram', 6, 3), b('kil', 6, 2, 3), b('kil', 7, 2, 0)])); ok('förklaringen', /sluttningen/.test(M.check([seat, b('kil', 6, 3, 0), b('ram', 6, 2)]).why));
ok('borrens spets', lost([seat, b('borr', 6, 3), b('ram', 7, 3)]) === 1); ok('ovanpå borren', !lost([seat, b('borr', 6, 3), b('ram', 6, 2)])); ok('framför släckaren', !lost([seat, b('ram', 6, 3), b('slack', 6, 2), b('ram', 7, 2)])); ok('släckaren blåser mot badkaret', lost([seat, b('slack', 6, 3)]) === 1); ok('släckarens munstycke', lost([seat, b('slack', 3, 3), b('ram', 2, 3)]) === 1); ok('fläkten blåser', lost([seat, b('flakt', 3, 3), b('ram', 2, 3)]) === 1);
// Färdiga byggen ska hålla, också spegelvända.
const all = [['start', M.START_BUILD], ...Object.entries(M.BIL)]; for (const [n, l] of all) { ok('bygget ' + n, M.check(l).ok, M.check(l).msg); ok('spegelvänt ' + n, !lost(M.mirror(l))); }
for (const t in M.FRI) for (let rot = 0; rot < (M.PARTS[t].rot ? 4 : 1); rot++) for (const q of [b('ram', 3, 2), b('ram', 4 + M.PARTS[t].w, 2), b('ram', 4, 1), b('ram', 4, 3)]) { const l = [b(t, 4, 2, rot), q], m = M.mirror(l); ok(`spegling ${t} ${rot}`, M.links(l, M.occupancy(l), 1).length === M.links(m, M.occupancy(m), 1).length); }
console.log(all.length + ' byggen', bad ? bad + ' fel' : 'allt ok'); process.exit(bad ? 1 : 0);
