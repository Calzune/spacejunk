// Mål att jobba mot: dagens uppdrag, medaljer, samlingen och vraken som fylls på. Rör aldrig skärmen.
(function (G) {
'use strict';
const MS = G.MS, { PLANETS, PLANET_ORDER } = MS, RANK = ['', 'brons', 'silver', 'guld'];
const kr = n => Math.round(n).toLocaleString('sv-SE'), tid = s => { const t = Math.round(s * 10) / 10, m = Math.floor(t / 60), r = (t - m * 60).toFixed(1).replace('.', ','); return `${m}:${r.length < 4 ? '0' : ''}${r}`; };

// Prylarna som ligger högt upp längs banorna. Ordningen är platsen på banan.
const FINDS = { moon: [['anka', 'Gummianka'], ['disko', 'Discokula'], ['klocka', 'Väckarklocka'], ['tomte', 'Trädgårdstomte']], mars: [['kaktus', 'Kaktus'], ['gram', 'Grammofon'], ['kagla', 'Bowlingkägla'], ['kanna', 'Kaffepanna']], europa: [['glass', 'Glasstrut'], ['pingvin', 'Pingvin'], ['lava', 'Lavalampa'], ['snoglob', 'Snöglob']],
  io: [['grill', 'Klotgrill'], ['chili', 'Chilifrukt'], ['post', 'Brandpost'], ['marsh', 'Marshmallowpinne']], djungel: [['papegoja', 'Papegoja'], ['banan', 'Banan'], ['trumma', 'Bongotrumma'], ['orkide', 'Orkidé']],
  titan: [['ubat', 'Leksaksubåt'], ['fyr', 'Fyrtorn'], ['cyklop', 'Cyklop och snorkel'], ['flaska', 'Flaskpost']], balte: [['robot', 'Plåtrobot'], ['ufo', 'Flygande tefat'], ['radio', 'Kassettradio'], ['hund', 'Rymdhund']],
  ocea: [['sjohast', 'Sjöhäst'], ['ankare', 'Ankare'], ['kista', 'Skattkista'], ['krabba', 'Krabba']], klock: [['gok', 'Gökur'], ['nyckel', 'Uppdragsnyckel'], ['speldosa', 'Speldosa'], ['sanduhr', 'Timglas']], virvel: [['kompass', 'Kompass'], ['kub', 'Pusselkub'], ['snurra', 'Snurra'], ['katt', 'Vinkande katt']],
  tivoli: [['popcorn', 'Popcorn'], ['nalle', 'Nallebjörn'], ['karhast', 'Karusellhäst'], ['spakula', 'Spåkula']] };
const HATS = { ingen: 'Ingen hatt', party: 'Partyhatt', tratt: 'Tratt', propeller: 'Propellerkeps', kock: 'Kockmössa', cylinder: 'Cylinderhatt', krona: 'Krona', luva: 'Tomteluva', cowboy: 'Cowboyhatt', viking: 'Vikingahjälm', haj: 'Hajmössa', brod: 'Hamburgare', antenn: 'Antenner', vulkan: 'Vulkan', gloria: 'Gloria', dykar: 'Cyklop', blackf: 'Bläckfisk', kugg: 'Urmakarhatt', planet: 'Egen planet', clown: 'Clownperuk' }, HAT_ORDER = ['party', 'tratt', 'propeller', 'kock', 'cylinder', 'krona'];

// ---------- medaljer ----------
const MEDALS = {
  tid: { name: 'Fart', need: (n, r) => r === 1 ? 'Nå målet' : `Nå målet under ${tid(n)}`, ok: (n, s, r) => s.goal && (r === 1 || s.time <= n) },
  konst: { name: 'Konster', need: n => `Få ${n} konstpoäng i en runda`, ok: (n, s) => s.trick >= n },
  mutt: { name: 'Muttrar', need: n => `Plocka ${n} % av muttrarna`, ok: (n, s) => s.nutShare * 100 >= n }
};
const medalPay = (id, r) => Math.round([0, 80, 160, 320][r] * PLANETS[id].mult);
// Vilka nya medaljer rundan gav. have = {tid, konst, mutt} med 0–3.
function medals(id, st, have = {}) { const out = []; for (const k of Object.keys(MEDALS)) for (let r = (have[k] || 0) + 1; r <= 3; r++) { if (!MEDALS[k].ok(PLANETS[id].medals[k][r - 1], st, r)) break; out.push({ k, r, pay: medalPay(id, r) }); } return out; }
const medalNext = (id, k, r) => r >= 3 ? '' : MEDALS[k].need(PLANETS[id].medals[k][r], r + 1);

// ---------- dagens uppdrag ----------
// n: mål för den som nått Månen, Mars, Europa. sum: räknas ihop över dagens alla rundor, annars gäller bästa rundan.
const JOBS = {
  kor: { n: [500, 900, 1500], sum: true, text: n => `Kör ${kr(n)} meter sammanlagt`, v: s => s.dist }, mutt: { n: [60, 110, 170], sum: true, text: n => `Plocka ${n} muttrar`, v: s => s.nuts },
  volt: { n: [3, 4, 6], sum: true, text: n => `Gör ${n} volter`, v: s => s.flips }, luft: { n: [25, 35, 60], sum: true, text: n => `Sväva ${n} sekunder sammanlagt`, v: s => s.air },
  broms: { n: [15, 40, 60], sum: true, text: n => `Ladda ${n} kJ genom att bromsa`, v: s => s.regen / 1000 }, kross: { n: [0, 5, 12], sum: true, text: n => `Krossa ${n} hinder`, v: s => s.smashed },
  kombo: { n: [2, 3, 4], text: n => `Få en kombo på ×${n}`, v: s => s.combo }, hopp: { n: [14, 17, 22], text: n => `Hoppa ${n} meter i ett enda hopp`, v: s => s.jump },
  hel: { n: [120, 220, 320], text: n => `Kör ${n} meter i en runda utan att tappa en del`, v: s => s.cleanDist }, last: { n: [120, 220, 320], text: n => `Frakta kylskåpet ${n} meter`, v: s => s.cargoDist }, dag: { n: [200, 300, 400], text: n => `Nå ${n} meter på Dagens bana`, v: s => s.daily ? s.dist : 0 }
};
// Efter Europa växer belöningen för varje ny värld, men uppdragen blir inte svårare.
const pay = (a, lv) => Math.round(a[Math.min(2, lv)] * Math.pow(1.45, Math.max(0, lv - 2)) / 10) * 10, jobPay = lv => pay([100, 200, 350], lv), allPay = lv => pay([150, 300, 500], lv);
// Tre uppdrag för dagen. lv = antal världar man har klarat.
function dayJobs(key, lv) { lv = Math.min(2, lv); let h = 7; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0; const R = MS.rng(h), pool = Object.keys(JOBS).filter(k => JOBS[k].n[lv]), out = []; while (out.length < 3) { const k = pool.splice(Math.floor(R() * pool.length), 1)[0]; if (out.length === 2 && !out.some(o => !JOBS[o.id].sum) && JOBS[k].sum && pool.some(q => !JOBS[q].sum)) continue; out.push({ id: k, n: JOBS[k].n[lv], p: 0, done: false }); } return out; }
// Räknar in en runda. Returnerar uppdragen som blev klara.
function dayAdd(jobs, st) { const out = []; for (const j of jobs) { if (j.done || !JOBS[j.id]) continue; const v = JOBS[j.id].v(st) || 0; j.p = JOBS[j.id].sum ? j.p + v : Math.max(j.p, v); if (j.p >= j.n) { j.p = j.n; j.done = true; out.push(j); } } return out; }

// ---------- vrak som fylls på ----------
// Ett vrak man redan hittat har något nytt varje dag: en hatt som saknas, en fulladdning eller skrot.
function crate(key, id, i, hats) { let h = 11 + i * 7919; for (const c of key + id) h = (h * 33 + c.charCodeAt(0)) >>> 0; const R = MS.rng(h), a = R(), hat = HAT_ORDER.find(q => !hats.includes(q)); if (hat && a < 0.4) return { hat }; if (a > 0.82) return { full: true, pay: Math.round(40 * PLANETS[id].mult) }; return { pay: Math.round((70 + R() * 90) * PLANETS[id].mult / 5) * 5 }; }

Object.assign(MS, { FINDS, HATS, HAT_ORDER, MEDALS, RANK, JOBS, medals, medalNext, medalPay, dayJobs, dayAdd, jobPay, allPay, crate, findPay: id => Math.round(60 * PLANETS[id].mult), tid });
if (typeof module !== 'undefined') module.exports = MS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
