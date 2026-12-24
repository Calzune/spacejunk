// Matris: olika förare × byggen × nivåer. node test/calib.js
const { drive, MS } = require('./bot.js'); const b = (t, c, r, rot = 0) => ({ t, c, r, rot });
const L = n => Object.fromEntries(MS.ORDER.map(t => [t, n]));
const B = {
  start: MS.START_BUILD,
  bat2: [...MS.START_BUILD, b('batteri', 2, 2), b('ram', 7, 2), b('latt', 7, 3)].filter(p => !(p.t === 'latt' && p.c === 6)).concat([b('latt', 2, 3)]).filter(p => !(p.t === 'latt' && p.c === 3)),
  fjader: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('ram', 7, 2), b('fjader', 2, 3), b('fjader', 7, 3), b('latt', 2, 4), b('latt', 7, 4), b('svang', 3, 1)],
  grov: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('grov', 2, 3), b('grov', 6, 3), b('batteri', 2, 1)],
  borr: [b('batteri', 1, 2), b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('borr', 8, 2, 0), b('grov', 1, 3), b('grov', 6, 3)],
  dubb: [b('batteri', 1, 2), b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('borr', 8, 2, 0), b('fjader', 1, 3), b('fjader', 7, 3), b('dubb', 1, 4), b('dubb', 7, 4), b('dubb', 4, 3)]
};
// Byggen med delar från de nya världarna. bas utan borr spetsar bilen mindre i gropar.
const bas = [b('batteri', 1, 2), b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('borr', 8, 2, 0)];
Object.assign(B, {
  panna: [...bas, b('fjader', 1, 3), b('fjader', 7, 3), b('panna', 1, 4), b('panna', 7, 4), b('paraply', 6, 1)], boll: [...bas, b('vinge', 6, 1), b('boll', 1, 3), b('boll', 6, 3)],
  ring: [...bas, b('ring', 0, 2), b('ring', 6, 1), b('flakt', 2, 1), b('grov', 1, 3), b('grov', 6, 3)], sol: [...bas, b('magnet', 4, 3), b('sol', 6, 1), b('grov', 1, 3), b('grov', 6, 3)],
  bal: [...bas, b('sol', 5, 1), b('ballong', 1, 1), b('ballong', 7, 1), b('sug', 5, 3), b('grov', 1, 3), b('grov', 6, 3)], kugg: [...bas, b('ballong', 1, 1), b('dom', 4, 3), b('flakt', 2, 1), b('fjader', 1, 3), b('fjader', 7, 3), b('kugg', 1, 4), b('kugg', 7, 4)],
  mikro: [b('mikro', 1, 2), b('mikro', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('borr', 8, 2, 0), b('cykel', 7, 0), b('ballong', 1, 1), b('ballong', 2, 1), b('grov', 1, 3), b('grov', 6, 3)],
  tivoli: [b('mikro', 1, 2), b('mikro', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('borr', 8, 2, 0), b('cykel', 7, 0), b('fyrv', 1, 1), b('orgel', 2, 1), b('grov', 1, 3), b('grov', 6, 3)]
});
module.exports = { B };
if (require.main === module) {
const rows = (process.argv[2] ? [process.argv[2].split(',')] : [['moon', 'start', 0], ['moon', 'start', 1], ['moon', 'bat2', 1], ['moon', 'fjader', 1], ['moon', 'fjader', 2], ['moon', 'grov', 2], ['mars', 'fjader', 2], ['mars', 'grov', 2], ['mars', 'grov', 3], ['mars', 'borr', 3], ['mars', 'borr', 4], ['europa', 'grov', 3], ['europa', 'dubb', 2], ['europa', 'dubb', 3], ['europa', 'dubb', 4], ['europa', 'dubb', 5], ['io', 'grov', 4], ['io', 'grov', 6], ['io', 'panna', 5], ['io', 'panna', 7], ['djungel', 'grov', 5], ['djungel', 'panna', 7], ['djungel', 'boll', 6], ['djungel', 'boll', 8], ['titan', 'boll', 7], ['titan', 'grov', 7], ['titan', 'ring', 7], ['titan', 'ring', 9], ['balte', 'ring', 8], ['balte', 'grov', 8], ['balte', 'sol', 8], ['balte', 'sol', 10], ['ocea', 'sol', 9], ['ocea', 'bal', 10], ['klock', 'bal', 10], ['klock', 'kugg', 10], ['virvel', 'bal', 11], ['virvel', 'mikro', 12]]);
for (const [pl, bn, lv] of rows) {
  const out = []; let e = 0, w = 0, br = 0, tt = 0; const why = {};
  for (const lim of [6, 7.5, 9, 10.5, 12, 15]) { const r = drive({ build: B[bn], planet: pl, lvl: L(+lv) }, 1, lim); out.push(Math.round(r.st.dist) + ({ energy: '', goal: '*', helmet: 'h', stuck: 's', quit: 'q', fall: 'f', null: 't' })[r.over]); br += r.st.broken; tt += r.t; why[r.over] = (why[r.over] || 0) + 1; }
  const mean = out.reduce((s, x) => s + parseInt(x), 0) / 6; console.log(String(Math.round(mean)).padStart(4), pl.padEnd(7), bn.padEnd(7), 'niv', lv, out.join(' ').padEnd(36), 'trasigt', br, 'tid', Math.round(tt / 6), JSON.stringify(why), MS.check(B[bn]).msg);
}
}
