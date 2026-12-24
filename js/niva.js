// Förarens nivå, utseenden att låsa upp och bedrifter. Rör aldrig skärmen.
(function (G) {
'use strict';
const MS = G.MS, { PLANET_ORDER } = MS;

// ---------- nivåer ----------
const TOP = 50, step = l => 70 + 32 * (l - 1), total = l => { let s = 0; for (let i = 1; i < l; i++) s += step(i); return s; };
// Vilken nivå en viss erfarenhet ger, och hur långt det är till nästa.
function level(xp) { let l = 1, s = 0; while (l < TOP && xp >= s + step(l)) { s += step(l); l++; } return { l, have: xp - s, need: l < TOP ? step(l) : 0, k: l < TOP ? (xp - s) / step(l) : 1 }; }
const levelPay = l => 60 + 30 * l;
// Erfarenhet för en runda. extra: poäng för fynd, uppdrag och medaljer.
const runXp = (st, id, extra = 0) => Math.round(st.dist * 0.25 * (1 + 0.15 * Math.max(0, PLANET_ORDER.indexOf(id))) + Math.min(220, (st.trick || 0) * 0.15) + (st.goal ? 60 : 0) + extra);

// ---------- utseenden ----------
// lv: förarnivån som låser upp. bed: bedriften som låser upp.
const LOOK = {
  drakt: { name: 'Dräkt', items: [
    { id: 'bla', name: 'Blå overall', lv: 1, a: '#2f6fb8', b: '#f0762c' }, { id: 'rod', name: 'Röd racer', lv: 2, a: '#c8322c', b: '#f6ecd8' }, { id: 'oliv', name: 'Mekaniker', lv: 5, a: '#6a7a3a', b: '#e8b43a' }, { id: 'vit', name: 'Astronaut', lv: 9, a: '#e8e6e2', b: '#3a78d8' },
    { id: 'lila', name: 'Trollkarl', lv: 13, a: '#6a3ac0', b: '#ffd24a', mark: 'prick' }, { id: 'rosa', name: 'Pyjamas', lv: 17, a: '#f08ab0', b: '#fff2e0', mark: 'prick' }, { id: 'svart', name: 'Nattspanare', lv: 22, a: '#2a2834', b: '#4affc0' }, { id: 'bi', name: 'Bi', lv: 27, a: '#f2b420', b: '#2a2228', mark: 'rand' },
    { id: 'lavad', name: 'Lavadykare', bed: 'gej20', a: '#5a1e1a', b: '#ff7a1e' }, { id: 'grod', name: 'Grodman', bed: 'sim500', a: '#1f8a5a', b: '#a8f04a', mark: 'prick' }, { id: 'guld', name: 'Guldkostym', lv: 40, a: '#e8b030', b: '#fff0b0', metal: 0.9, rough: 0.25 }, { id: 'krom', name: 'Kromad', bed: 'mal7', a: '#d8e2ee', b: '#5fe9ff', metal: 1, rough: 0.15 },
    { id: 'dyk', name: 'Djuphavsdykare', bed: 'bubb30', a: '#1f5a8a', b: '#ffc62e' }, { id: 'ur', name: 'Urmakare', bed: 'kugg100', a: '#6a3a20', b: '#e8b84a', mark: 'prick' }, { id: 'kosm', name: 'Kosmos', bed: 'mal10', a: '#1c1040', b: '#ff5ad8', mark: 'prick' }, { id: 'cirk', name: 'Cirkusdirektör', bed: 'kan25', a: '#c8243a', b: '#ffd24a', mark: 'rand' }] },
  hjalm: { name: 'Hjälm', items: [
    { id: 'koppar', name: 'Koppar', lv: 1, a: '#d67c40', b: '#35e6ff', metal: 0.85, rough: 0.3 }, { id: 'stal', name: 'Stål', lv: 3, a: '#9aa6b8', b: '#ffb43a', metal: 0.7, rough: 0.35 }, { id: 'brand', name: 'Brandkår', lv: 7, a: '#d8382c', b: '#fff0a0', metal: 0.1, rough: 0.3, kam: 1 }, { id: 'mint', name: 'Mint', lv: 11, a: '#45bfa9', b: '#ff8ad0', metal: 0.1, rough: 0.35 },
    { id: 'natt', name: 'Svart visir', lv: 15, a: '#26242e', b: '#ff3a3a', metal: 0.5, rough: 0.3 }, { id: 'is', name: 'Isblå', lv: 20, a: '#a8e4f4', b: '#e8ffff', metal: 0.3, rough: 0.1 }, { id: 'lila', name: 'Violett', lv: 25, a: '#8a3ad8', b: '#8aff5a', metal: 0.5, rough: 0.25, fena: 1 }, { id: 'guld', name: 'Guld', lv: 33, a: '#ffcb45', b: '#ffffff', metal: 1, rough: 0.18, kam: 1 }, { id: 'tomrum', name: 'Tomrum', bed: 'hal30', a: '#141428', b: '#c84aff', metal: 0.8, rough: 0.15, fena: 1 }, { id: 'mass', name: 'Finputsad', bed: 'hiss25', a: '#e8b84a', b: '#4affc8', metal: 1, rough: 0.2, kam: 1 }, { id: 'nova', name: 'Supernova', bed: 'port25', a: '#ff4a8a', b: '#ffe070', metal: 0.7, rough: 0.12, fena: 1 }] },
  duk: { name: 'Halsduk', items: [
    { id: 'rod', name: 'Röd', lv: 1, a: '#e2453a' }, { id: 'gul', name: 'Gul', lv: 4, a: '#f4c63a' }, { id: 'gron', name: 'Grön', lv: 6, a: '#4ab84a' }, { id: 'rand', name: 'Randig', lv: 10, a: '#e2453a', b: '#fff2e0' }, { id: 'lila', name: 'Lila', lv: 14, a: '#8a4fd8' }, { id: 'svens', name: 'Blågul', lv: 18, a: '#2a6ad0', b: '#ffd23a' }, { id: 'neon', name: 'Neon', lv: 24, a: '#4affc0', glow: 1.3 }, { id: 'eld', name: 'Glödande', lv: 30, a: '#ff6a1e', b: '#ffc83a', glow: 1.6 }] },
  skick: { name: 'Bilens skick', items: [
    { id: 'org', name: 'Välanvänd', lv: 1, a: '#c98336', b: '#8c98a8' }, { id: 'ny', name: 'Nypolerad', lv: 8, a: '#f0b060', b: '#dfe6ee', wear: 1 }, { id: 'rost', name: 'Rosthög', lv: 12, a: '#8a4a24', b: '#5a2e1a', wear: -0.17 }, { id: 'koppar', name: 'Kopparslagare', lv: 16, a: '#e07a48', b: '#a04a26', k: 1, wear: 0.3 }, { id: 'svart', name: 'Svart stål', lv: 21, a: '#3a3a48', b: '#1a1a22', k: 1, wear: 0.4 },
    { id: 'krom', name: 'Kromad', lv: 28, a: '#eef4fa', b: '#a8b4c4', k: 1, wear: 1 }, { id: 'guld', name: 'Guldig', lv: 36, a: '#ffc93e', b: '#b87a14', k: 1, wear: 1 }, { id: 'regn', name: 'Oljeskimmer', bed: 'km100', a: '#c84aff', b: '#4affc0', k: 2, wear: 1 }] },
  flagga: { name: 'Flagga', items: [
    { id: 'ingen', name: 'Ingen', lv: 1, a: '#5a6478', b: '#39404f' }, { id: 'vimpel', name: 'Röd vimpel', lv: 3, a: '#e2382c', b: '#a01f1a' }, { id: 'mal', name: 'Målflagga', lv: 7, a: '#f4f0e6', b: '#23202e' }, { id: 'svensk', name: 'Svensk', lv: 11, a: '#1f63b8', b: '#ffd02e' }, { id: 'regnb', name: 'Regnbåge', lv: 15, a: '#ff5a5a', b: '#5a8aff' }, { id: 'ring', name: 'Ringplanet', lv: 21, a: '#2a1c5a', b: '#ffb84a' }, { id: 'hjarta', name: 'Hjärta', lv: 25, a: '#ff7aa8', b: '#fff2e6' }, { id: 'neon', name: 'Neon', lv: 31, a: '#141226', b: '#4affc0' }, { id: 'skalle', name: 'Pirat', bed: 'kross100', a: '#1c1824', b: '#f4f0e6' }, { id: 'kyl', name: 'Flyttfirma', bed: 'kyl5', a: '#8fd6c6', b: '#d8382c' }, { id: 'guld', name: 'Mästare', bed: 'guld7', a: '#ffc93e', b: '#a8641a' }, { id: 'stj', name: 'Tre stjärnor', bed: 'stj15', a: '#23408a', b: '#ffd02e' }] },
  emblem: { name: 'Märke', items: [
    { id: '07', name: 'Original', lv: 1, a: '#2a1a26', b: '#45bfa9' }, { id: 'nr', name: 'Eget nummer', lv: 2, a: '#2a1a26', b: '#ffc53d' }, { id: 'stjarna', name: 'Stjärna', lv: 5, a: '#ffc53d', b: '#1a0f1c' }, { id: 'blixt', name: 'Blixt', lv: 8, a: '#ffe04a', b: '#1a0f1c' }, { id: 'hjarta', name: 'Hjärta', lv: 10, a: '#ff4a5a', b: '#1a0f1c' }, { id: 'mun', name: 'Hajkäft', lv: 14, a: '#fff6e6', b: '#d8382c' }, { id: 'anka', name: 'Anka', lv: 18, a: '#ffd02e', b: '#ff7f2a' }, { id: 'krona', name: 'Krona', lv: 24, a: '#ffc53d', b: '#d8382c' }, { id: 'oga', name: 'Rymdöga', lv: 29, a: '#5fe9ff', b: '#7a3ad8' }, { id: 'raket', name: 'Raket', bed: 'hopp90', a: '#f4f0e6', b: '#d8382c' }, { id: 'spiral', name: 'Virvel', bed: 'volt150', a: '#c84aff', b: '#1a0f1c' }, { id: 'kugge', name: 'Kugge', bed: 'topp3', a: '#e8b84a', b: '#1a0f1c' }] },
  tuta: { name: 'Tuta', items: [
    { id: 'cykel', name: 'Cykeltuta', lv: 1, a: '#d8dde6', b: '#2b272e' }, { id: 'gammal', name: 'Veteranbil', lv: 4, a: '#c98336', b: '#5a2e1a' }, { id: 'anka', name: 'Gummianka', lv: 9, a: '#ffd02e', b: '#ff7f2a' }, { id: 'lastbil', name: 'Lastbil', lv: 13, a: '#d8382c', b: '#8c98a8' }, { id: 'kuku', name: 'Kuckeliku', lv: 17, a: '#e2453a', b: '#fff2e0' }, { id: 'ko', name: 'Kossa', lv: 22, a: '#fff6e6', b: '#23202e' }, { id: 'robot', name: 'Robot', lv: 27, a: '#8a96b0', b: '#4affc0' }, { id: 'fanfar', name: 'Fanfar', lv: 34, a: '#ffc53d', b: '#a8641a' }, { id: 'visselp', name: 'Ångvissla', bed: 'km25', a: '#d67c40', b: '#dfe6ee' }, { id: 'rymd', name: 'Rymdsirén', bed: 'inf1000', a: '#7a3ad8', b: '#5fe9ff' }] },
  spar: { name: 'Hjulspår', items: [
    { id: 'damm', name: 'Vanligt damm', lv: 1, a: '#d8b090', b: '#a88468' }, { id: 'gnist', name: 'Gnistor', lv: 6, a: '#ffc040', b: '#ff7a1e' }, { id: 'konf', name: 'Konfetti', lv: 12, a: '#e2453a', b: '#37c48b' }, { id: 'bubb', name: 'Bubblor', lv: 16, a: '#8adcff', b: '#e8fbff' }, { id: 'eld', name: 'Eld', lv: 23, a: '#ff6a1e', b: '#ffe070' }, { id: 'stjarn', name: 'Stjärndamm', lv: 29, a: '#ffe89a', b: '#c8a0ff' }, { id: 'regnb', name: 'Regnbåge', lv: 38, a: '#ff5a5a', b: '#5a8aff' }] }
};
// Hattar som inte ligger i vrak låses upp av nivåer och bedrifter.
const HATLV = { luva: { lv: 4 }, cowboy: { lv: 9 }, viking: { lv: 14 }, haj: { lv: 19 }, brod: { lv: 26 }, antenn: { lv: 32 }, vulkan: { bed: 'mal3' }, gloria: { bed: 'inf3000' }, dykar: { lv: 36 }, blackf: { bed: 'min10' }, kugg: { bed: 'spec8' }, planet: { bed: 'saml30' }, clown: { bed: 'mal11' } };
const KINDS = Object.keys(LOOK), item = (k, id) => LOOK[k].items.find(i => i.id === id) || LOOK[k].items[0];
const open = (q, lv, bed = []) => q.bed ? bed.includes(q.bed) : lv >= q.lv;
const START_LOOK = Object.fromEntries(KINDS.map(k => [k, LOOK[k].items[0].id]));
// Allt som låses upp av en bestämd nivå, eller av en bedrift.
const gifts = (key, v) => [...KINDS.flatMap(k => LOOK[k].items.filter(i => i[key] === v && !(key === 'lv' && v === 1)).map(i => ({ kind: k, ...i }))), ...Object.keys(HATLV).filter(h => HATLV[h][key] === v).map(h => ({ kind: 'hatt', id: h, name: MS.HATS[h] }))];

// ---------- verktygsväggen ----------
// Förbättringar av själva verkstaden. Öppnas när Europa är klar, så att början av spelet är som förut.
const VERK = {
  magnet: { name: 'Muttermagnet', max: 5, base: 5000, info: 'Drar muttrar till bilen', now: L => L ? `${(0.8 + 0.4 * L).toFixed(1).replace('.', ',')} m bort` : 'av' },
  vag: { name: 'Skrotvåg', max: 5, base: 7000, info: 'Mer skrot för varje runda', now: L => `+${L * 4} %` },
  kofot: { name: 'Kofot', max: 5, base: 4000, info: 'Mer skrot ur vraken', now: L => `+${L * 30} %` },
  termos: { name: 'Kaffetermos', max: 4, base: 6000, info: 'Kombon håller längre', now: L => `${(6.5 + 0.9 * L).toFixed(1).replace('.', ',')} s` },
  barg: { name: 'Bärgningsarm', max: 3, base: 14000, info: 'Reser bilen när du fastnar', now: L => L ? `${L} per runda` : 'saknas' },
  lina: { name: 'Räddningslina', max: 3, base: 16000, info: 'Drar upp dig ur hålen', now: L => L ? `${L} per runda` : 'saknas' }
};
const verkPris = (k, L) => Math.round(VERK[k].base * Math.pow(1.8, L) / 100) * 100, verkOpen = S => !!S.goal.europa;

// ---------- bedrifter ----------
// v(tot, S) är hur långt man kommit, n målet.
const stj = S => Object.values(S.kon || {}).reduce((a, n) => a + n, 0), goals = S => PLANET_ORDER.filter(p => S.goal[p]).length, best = S => Math.max(0, ...Object.values((S.inf || {}).best || {}));
const BED = [
  { id: 'km1', name: 'Första kilometern', text: 'Kör 1 km sammanlagt', n: 1000, xp: 60, v: t => t.dist }, { id: 'km25', name: 'Långkörare', text: 'Kör 25 km sammanlagt', n: 25000, xp: 200, v: t => t.dist }, { id: 'km100', name: 'Rymdvandrare', text: 'Kör 100 km sammanlagt', n: 100000, xp: 600, v: t => t.dist },
  { id: 'hopp40', name: 'Flygtur', text: 'Hoppa 40 m i ett hopp', n: 40, xp: 80, v: t => t.jump }, { id: 'hopp90', name: 'Långflygare', text: 'Hoppa 90 m i ett hopp', n: 90, xp: 250, v: t => t.jump }, { id: 'luft6', name: 'Tyngdlös', text: 'Sväva 6 sekunder i ett hopp', n: 6, xp: 150, v: t => t.maxAir },
  { id: 'volt10', name: 'Snurrig', text: 'Gör 10 volter sammanlagt', n: 10, xp: 80, v: t => t.flips }, { id: 'volt150', name: 'Centrifug', text: 'Gör 150 volter sammanlagt', n: 150, xp: 300, v: t => t.flips }, { id: 'kombo5', name: 'Kombokung', text: 'Få en kombo på ×5', n: 5, xp: 150, v: t => t.combo },
  { id: 'mutt1', name: 'Mutterjägare', text: 'Plocka 1 000 muttrar', n: 1000, xp: 120, v: t => t.nuts }, { id: 'kross100', name: 'Rivningsfirma', text: 'Krossa 100 hinder', n: 100, xp: 200, v: t => t.smash }, { id: 'kyl5', name: 'Flyttfirma', text: 'Frakta kylen 5 km', n: 5000, xp: 200, v: t => t.cargo },
  { id: 'hel600', name: 'Varsam', text: 'Kör 600 m utan att tappa en del', n: 600, xp: 150, v: t => t.clean }, { id: 'gej20', name: 'Ångkokt', text: 'Åk på 20 gejsrar', n: 20, xp: 200, v: t => t.gey }, { id: 'studs50', name: 'Studsboll', text: 'Studsa på 50 svampar', n: 50, xp: 200, v: t => t.boun },
  { id: 'sim500', name: 'Kapten', text: 'Flyt 500 meter på Titan', n: 500, xp: 200, v: t => t.swim }, { id: 'hal30', name: 'Tomrumshoppare', text: 'Hoppa över 30 hål i Skrotbältet', n: 30, xp: 250, v: t => t.gaps }, { id: 'dag7', name: 'Stammis', text: 'Spela sju olika dagar', n: 7, xp: 200, v: t => t.days },
  { id: 'mal3', name: 'Utforskare', text: 'Nå målet i tre världar', n: 3, xp: 250, v: (t, S) => goals(S) }, { id: 'mal7', name: 'Rymdmästare', text: 'Nå målet i sju världar', n: 7, xp: 800, v: (t, S) => goals(S) }, { id: 'saml14', name: 'Samlare', text: 'Hitta 14 samlarsaker', n: 14, xp: 250, v: (t, S) => PLANET_ORDER.reduce((s, p) => s + S.finds[p].length, 0) },
  { id: 'guld7', name: 'Medaljör', text: 'Ta sju guldmedaljer', n: 7, xp: 300, v: (t, S) => PLANET_ORDER.reduce((s, p) => s + Object.values(S.medal[p]).filter(r => r === 3).length, 0) }, { id: 'inf1000', name: 'Utan slut', text: 'Nå 1 000 m i oändligt läge', n: 1000, xp: 250, v: (t, S) => best(S) }, { id: 'inf3000', name: 'Bortom kartan', text: 'Nå 3 000 m i oändligt läge', n: 3000, xp: 700, v: (t, S) => best(S) },
  { id: 'mal10', name: 'Universums mästare', text: 'Nå målet i tio världar', n: 10, xp: 1500, v: (t, S) => goals(S) }, { id: 'mal11', name: 'Sista biljetten', text: 'Nå målet i alla elva världar', n: 11, xp: 1800, v: (t, S) => goals(S) }, { id: 'kan25', name: 'Kanonkula', text: 'Bli skjuten ur 25 kanoner', n: 25, xp: 300, v: t => t.skott }, { id: 'saml30', name: 'Museichef', text: 'Hitta 30 samlarsaker', n: 30, xp: 500, v: (t, S) => PLANET_ORDER.reduce((s, p) => s + S.finds[p].length, 0) }, { id: 'guld18', name: 'Guldgruva', text: 'Ta 18 guldmedaljer', n: 18, xp: 700, v: (t, S) => PLANET_ORDER.reduce((s, p) => s + Object.values(S.medal[p]).filter(r => r === 3).length, 0) },
  { id: 'bubb30', name: 'Bubbelbad', text: 'Åk med 30 bubbelpelare', n: 30, xp: 250, v: t => t.bub }, { id: 'min10', name: 'Minröjare', text: 'Spräng 10 minor', n: 10, xp: 200, v: t => t.mine }, { id: 'kugg100', name: 'I maskineriet', text: 'Kör över 100 kugghjul', n: 100, xp: 250, v: t => t.gear },
  { id: 'hiss25', name: 'Hissad', text: 'Åk 25 hissar', n: 25, xp: 250, v: t => t.lift }, { id: 'port25', name: 'Genvägen', text: 'Åk genom 25 portaler', n: 25, xp: 300, v: t => t.port }, { id: 'spec8', name: 'Specialist', text: 'Uppgradera åtta delar till nivå 5', n: 8, xp: 300, v: (t, S) => Object.values(S.lvl || {}).filter(l => l >= 5).length }, { id: 'tut50', name: 'Väckarklocka', text: 'Skräm 50 kryp med tutan', n: 50, xp: 150, v: t => t.skram }, { id: 'stj15', name: 'Kontraktsförare', text: 'Samla 15 stjärnor i kontrakten', n: 15, xp: 200, v: (t, S) => stj(S) }, { id: 'stj45', name: 'Stjärnförare', text: 'Samla 45 stjärnor i kontrakten', n: 45, xp: 700, v: (t, S) => stj(S) }, { id: 'verk12', name: 'Mästerverkstad', text: 'Köp tolv steg på verktygsväggen', n: 12, xp: 400, v: (t, S) => Object.values(S.verk || {}).reduce((a, b) => a + b, 0) }, { id: 'topp3', name: 'Fulltrimmad', text: 'Uppgradera tre delar till nivå 10', n: 3, xp: 500, v: (t, S) => Object.values(S.lvl || {}).filter(l => l >= 10).length }
];
const TOT = { sum: { dist: 'dist', flips: 'flips', nuts: 'nuts', smash: 'smashed', cargo: 'cargoDist', gey: 'geysers', boun: 'bounces', swim: 'swim', gaps: 'gaps', bub: 'bubbles', mine: 'mines', gear: 'gears', lift: 'lifts', port: 'portals', skott: 'shots', skram: 'skram' }, max: { jump: 'jump', maxAir: 'maxAir', combo: 'combo', clean: 'cleanDist' } }, TOTS = [...Object.keys(TOT.sum), ...Object.keys(TOT.max), 'days'];
// Räknar in en runda i summorna.
function addTot(t, st) { for (const k in TOT.sum) t[k] = (t[k] || 0) + Math.max(0, st[TOT.sum[k]] || 0); for (const k in TOT.max) t[k] = Math.max(t[k] || 0, st[TOT.max[k]] || 0); return t; }
// Bedrifter som blivit klara men inte är bokförda än.
const newBed = S => BED.filter(b => !S.bed.includes(b.id) && b.v(S.tot, S) >= b.n);

Object.assign(MS, { VERK, verkPris, verkOpen, TOPLVL: TOP, level, levelXp: total, levelPay, runXp, LOOK, LOOK_KINDS: KINDS, lookItem: item, lookOpen: open, START_LOOK, HATLV, gifts, BED, TOTS, addTot, newBed });
if (typeof module !== 'undefined') module.exports = MS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
