// Kontrakt: specialkörningar med lånade bilar och egna regler. Två för varje värld. Rör aldrig skärmen.
(function (G) {
'use strict';
const MS = G.MS, b = (t, c, r, rot = 0) => ({ t, c, r, rot }), { PLANETS, PLANET_ORDER } = MS;
// Bilarna är ritade på ett eget rutnät och bryr sig inte om hur stor verkstaden är.
const BIL = {
  studs: [b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('svang', 4, 1), b('boll', 2, 3), b('boll', 6, 3)],
  raket: [b('slack', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('slack', 3, 1), b('svang', 6, 1), b('fjader', 3, 3), b('fjader', 6, 3), b('latt', 3, 4), b('latt', 6, 4)],
  fart: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('motor', 7, 1), b('svang', 3, 1), b('grov', 2, 3), b('grov', 7, 3)],
  borr: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('borr', 8, 2), b('borr', 8, 1), b('ram', 7, 1), b('svang', 3, 1), b('grov', 2, 3), b('grov', 6, 3)],
  is: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('svang', 7, 1), b('fjader', 2, 3), b('fjader', 7, 3), b('dubb', 2, 4), b('dubb', 7, 4)],
  kyl: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('last', 2, 0), b('svang', 7, 1), b('fjader', 2, 3), b('fjader', 7, 3), b('dubb', 2, 4), b('dubb', 7, 4), b('dubb', 5, 3)],
  panna: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('fjader', 2, 3), b('fjader', 5, 3), b('fjader', 7, 3), b('panna', 2, 4), b('panna', 5, 4), b('panna', 7, 4)],
  flyg: [b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('paraply', 3, 1), b('paraply', 6, 1), b('vinge', 1, 2), b('vinge', 7, 2), b('svang', 4, 3), b('fjader', 3, 3), b('fjader', 6, 3), b('panna', 3, 4), b('panna', 6, 4)],
  svamp: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('svang', 6, 1), b('boll', 1, 3), b('boll', 7, 3)],
  surf: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('vinge', 0, 2), b('vinge', 8, 2), b('svang', 3, 1), b('grov', 2, 3), b('grov', 6, 3)],
  bat: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('ring', 1, 2), b('ring', 8, 2), b('flakt', 2, 1), b('flakt', 3, 1), b('grov', 2, 3), b('grov', 6, 3)],
  luft: [b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('ballong', 3, 1), b('ballong', 6, 1), b('ballong', 7, 2), b('flakt', 2, 2), b('latt', 3, 3), b('latt', 6, 3)],
  magnet: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('magnet', 4, 3), b('magnet', 5, 3), b('grov', 2, 3), b('grov', 6, 3)],
  sol: [b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('sol', 1, 2), b('sol', 7, 2), b('sol', 2, 1), b('fjader', 3, 3), b('fjader', 6, 3), b('latt', 3, 4), b('latt', 6, 4)],
  bubbla: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('ballong', 3, 1), b('ballong', 6, 1), b('flakt', 1, 2), b('grov', 2, 3), b('grov', 6, 3)],
  mina: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('kil', 8, 2), b('kil', 8, 1), b('ram', 7, 1), b('ram', 6, 1), b('svang', 3, 1), b('grov', 2, 3), b('grov', 6, 3)],
  hopp: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('dom', 4, 3), b('dom', 5, 3), b('svang', 3, 1), b('svang', 7, 1), b('fjader', 2, 3), b('fjader', 7, 3), b('kugg', 2, 4), b('kugg', 7, 4)],
  kugg: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('svang', 3, 1), b('fjader', 2, 3), b('fjader', 5, 3), b('fjader', 7, 3), b('kugg', 2, 4), b('kugg', 5, 4), b('kugg', 7, 4)],
  tramp: [b('mikro', 3, 2), b('stol', 4, 2), b('cykel', 6, 1), b('cykel', 7, 1), b('motor', 2, 2), b('svang', 3, 1), b('grov', 2, 3), b('grov', 6, 3)],
  monster: [b('batteri', 1, 2), b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('motor', 7, 1), b('motor', 6, 1), b('borr', 8, 2), b('svang', 3, 1), b('svang', 2, 1), b('grov', 1, 3), b('grov', 4, 3), b('grov', 7, 3)],
  kula: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('ballong', 3, 1), b('ballong', 6, 1), b('svang', 7, 1), b('boll', 1, 3), b('boll', 7, 3)],
  final: [b('batteri', 2, 2), b('batteri', 3, 2), b('stol', 4, 2), b('motor', 6, 2), b('motor', 7, 2), b('fyrv', 2, 1), b('fyrv', 3, 1), b('orgel', 6, 1), b('svang', 7, 1), b('fjader', 2, 3), b('fjader', 7, 3), b('kugg', 2, 4), b('kugg', 7, 4)]
};
// typ: tid = nå målet fort, langt = så långt som möjligt, konst = poäng för hopp och volter. st = gränserna för en, två och tre stjärnor.
// regel: g = tyngden gånger så mycket, bat = batteriet gånger så mycket, tid = sekunder innan det är slut.
const K = [
  { id: 'moon1', p: 'moon', name: 'Månstudsaren', bil: 'studs', L: 4, typ: 'tid', len: 500, regel: { g: 0.55 }, text: 'Nästan ingen tyngd och bollar till hjul. Studsa i mål!' },
  { id: 'moon2', p: 'moon', name: 'Raketposten', bil: 'raket', L: 4, typ: 'konst', len: 900, regel: { tid: 60 }, text: 'Två brandsläckare och en minut. Samla poäng i luften!' },
  { id: 'mars1', p: 'mars', name: 'Rusningstid', bil: 'fart', L: 4, typ: 'langt', len: 1200, regel: { tid: 60 }, text: 'Tre motorer. Hur långt hinner du på en minut?' },
  { id: 'mars2', p: 'mars', name: 'Blockbrytaren', bil: 'borr', L: 5, typ: 'tid', len: 550, regel: {}, text: 'Dubbla borrar och en bana full av skrot. Kör rakt igenom!' },
  { id: 'europa1', p: 'europa', name: 'Isprinsessan', bil: 'is', L: 5, typ: 'konst', len: 1100, regel: { tid: 75, g: 0.8 }, text: 'Dubbla tvättmaskiner snurrar fort. Visa upp dina bästa volter!' },
  { id: 'europa2', p: 'europa', name: 'Kylig leverans', bil: 'kyl', L: 5, typ: 'tid', len: 550, regel: {}, text: 'Kylen står högt på taket. Få fram den utan att välta.' },
  { id: 'io1', p: 'io', name: 'Het stekpanna', bil: 'panna', L: 7, typ: 'tid', len: 600, regel: {}, text: 'Tre stekpannor klarar lavan. Klarar du tiden?' },
  { id: 'io2', p: 'io', name: 'Gejserflyget', bil: 'flyg', L: 5, typ: 'konst', len: 1200, regel: { tid: 75 }, text: 'Paraplyer och vingar. Låt gejsrarna göra jobbet!' },
  { id: 'djungel1', p: 'djungel', name: 'Svampkungen', bil: 'svamp', L: 6, typ: 'langt', len: 1500, regel: { tid: 75, g: 0.7 }, text: 'Bollar på studsande svampar. Så långt du kan på 75 sekunder.' },
  { id: 'djungel2', p: 'djungel', name: 'Trädtoppsurfaren', bil: 'surf', L: 6, typ: 'tid', len: 700, regel: {}, text: 'Strykbrädor som vingar. Ju mer fart, desto längre svävar du.' },
  { id: 'titan1', p: 'titan', name: 'Sjökaptenen', bil: 'bat', L: 6, typ: 'tid', len: 700, regel: {}, text: 'Badringar och fläktar. Över sjöarna, inte genom dem!' },
  { id: 'titan2', p: 'titan', name: 'Lätt som en fjäder', bil: 'luft', L: 6, typ: 'langt', len: 1500, regel: { tid: 75 }, text: 'Tre ballongknippen och en liten fläkt. Fånga luften.' },
  { id: 'balte1', p: 'balte', name: 'Magnetfoten', bil: 'magnet', L: 7, typ: 'tid', len: 700, regel: {}, text: 'Dubbla magneter håller dig kvar på plåten.' },
  { id: 'balte2', p: 'balte', name: 'Solsken', bil: 'sol', L: 7, typ: 'langt', len: 1800, regel: { bat: 0.3 }, text: 'Batteriet är nästan slut, men solen skiner. Ingen tidsgräns.' },
  { id: 'ocea1', p: 'ocea', name: 'Bubbelbilen', bil: 'bubbla', L: 7, typ: 'langt', len: 1800, regel: { tid: 90 }, text: 'Rid på bubblorna och strömmarna i 90 sekunder.' },
  { id: 'ocea2', p: 'ocea', name: 'Minsveparen', bil: 'mina', L: 9, typ: 'tid', len: 620, regel: {}, text: 'Bepansrad nos. Minorna får gärna smälla.' },
  { id: 'klock1', p: 'klock', name: 'Hoppjerkan', bil: 'hopp', L: 9, typ: 'konst', len: 1500, regel: { tid: 90, g: 0.75 }, text: 'Två domkrafter. Hoppa i takt med klockan!' },
  { id: 'klock2', p: 'klock', name: 'I kuggarna', bil: 'kugg', L: 10, typ: 'tid', len: 700, regel: {}, text: 'Tre par kugghjul mot tusen. Håll takten.' },
  { id: 'virvel1', p: 'virvel', name: 'Trampbilen', bil: 'tramp', L: 8, typ: 'langt', len: 2000, regel: { bat: 0.5 }, text: 'Två motionscyklar och en mikrovågsugn. Trampa så långt det går!' },
  { id: 'virvel2', p: 'virvel', name: 'Monstret', bil: 'monster', L: 10, typ: 'tid', len: 900, regel: {}, text: 'Fyra motorer, sex traktorhjul och ett svart hål. Håll i dig!' },
  { id: 'tivoli1', p: 'tivoli', name: 'Kanonkulan', bil: 'kula', L: 10, typ: 'tid', len: 900, regel: { g: 0.8 }, text: 'Ballonger i taket och bollar till hjul. In i kanonen och flyg!' },
  { id: 'tivoli2', p: 'tivoli', name: 'Sista föreställningen', bil: 'final', L: 10, typ: 'konst', len: 1700, regel: { tid: 90 }, text: 'Fyrverkerier på taket och orgeln på högsta volym. Bjud på en show!' }
];
// Gränserna är satta efter testföraren i test/kontrakt.js: tre stjärnor är ungefär dess bästa körning.
const GRANS = {
  moon1: [0, 82, 71], moon2: [60, 130, 220], mars1: [340, 440, 520], mars2: [0, 88, 74], europa1: [80, 200, 340], europa2: [0, 88, 72], io1: [0, 86, 69], io2: [250, 550, 950], djungel1: [450, 580, 675], djungel2: [0, 98, 87],
  titan1: [0, 80, 62], titan2: [330, 410, 445], balte1: [0, 90, 76], balte2: [650, 950, 1250], ocea1: [480, 600, 685], ocea2: [0, 102, 92], klock1: [40, 70, 105], klock2: [0, 108, 90], virvel1: [900, 1250, 1500], virvel2: [0, 100, 79], tivoli1: [0, 148, 128], tivoli2: [250, 420, 580]
};
K.forEach((k, i) => { k.seed = 900 + i * 13; k.st = GRANS[k.id] || (k.typ === 'tid' ? [0, 90, 75] : k.typ === 'konst' ? [50, 120, 200] : [200, 350, 500]); });
// Antal stjärnor för en körd runda.
const stars = (k, r) => k.typ === 'tid' ? (r.over !== 'goal' ? 0 : r.st.time <= k.st[2] ? 3 : r.st.time <= k.st[1] ? 2 : 1) : k.st.filter(g => (k.typ === 'konst' ? r.st.trick : r.st.dist) >= g).length;
const kLvl = k => { const l = {}; for (const q of BIL[k.bil]) l[q.t] = k.L; delete l.last; return l; }, tracks = {};
const kTrack = k => { if (!tracks[k.id]) { const t = MS.makeTrack(k.p, k.seed, k.len); t.wrecks = []; t.finds = []; tracks[k.id] = t; } return tracks[k.id]; };
const kOpen = (S, k) => !!S.goal[k.p], kPay = k => Math.round(300 * PLANETS[k.p].mult / 10) * 10, kSum = S => Object.values(S.kon || {}).reduce((a, n) => a + n, 0);
Object.assign(MS, { KONTRAKT: K, BIL, kStars: stars, kLvl, kTrack, kOpen, kPay, kSum });
if (typeof module !== 'undefined') module.exports = MS;
})(globalThis);
