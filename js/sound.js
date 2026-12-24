// Allt ljud skapas här med Web Audio. Inga ljudfiler.
(function (G) {
'use strict';
let ac = null, master, eng, engG, engF, eng2, rock, rockG, wind, windG, on = true, noise;
function start() {
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
  const C = G.AudioContext || G.webkitAudioContext; if (!C) return;
  try {
    ac = new C(); master = ac.createGain(); master.gain.value = on ? 0.5 : 0; const cmp = ac.createDynamicsCompressor(); master.connect(cmp); cmp.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    engG = ac.createGain(); engG.gain.value = 0; engF = ac.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 500; eng = ac.createOscillator(); eng.type = 'sawtooth'; eng2 = ac.createOscillator(); eng2.type = 'square'; const g2 = ac.createGain(); g2.gain.value = 0.4;
    eng.connect(engF); eng2.connect(g2); g2.connect(engF); engF.connect(engG); engG.connect(master); eng.frequency.value = 50; eng2.frequency.value = 25; eng.start(); eng2.start();
    const loop = (f, q, type) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(master); s.start(); return g; };
    rockG = loop(1400, 0.6, 'bandpass'); windG = loop(420, 1.6, 'bandpass');
  } catch (e) { ac = null; }
}
function tone(f, t, type = 'sine', v = 0.2, to = f, at = 0) { if (!ac || !on) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0008, n + t); o.connect(g); g.connect(master); o.start(n); o.stop(n + t + 0.02); }
function hiss(t, v, f, q = 0.8, at = 0) { if (!ac || !on) return; const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime + at; s.buffer = noise; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0008, n + t); s.connect(fl); fl.connect(g); g.connect(master); s.start(n, Math.random() * 0.5); s.stop(n + t + 0.02); }
let lastCoin = 0, coinN = 0, lastBump = 0;
const S = {
  start, set(v) { on = v; if (master) master.gain.value = v ? 0.5 : 0; },
  engine(rev, load, live) { if (!ac) return; const n = ac.currentTime, f = 38 + rev * 105; eng.frequency.setTargetAtTime(f, n, 0.06); eng2.frequency.setTargetAtTime(f / 2, n, 0.06); engF.frequency.setTargetAtTime(260 + rev * 700 + load * 700, n, 0.08); engG.gain.setTargetAtTime(live ? 0.05 + load * 0.1 : 0, n, 0.08); },
  rocket(v) { if (ac) rockG.gain.setTargetAtTime(v ? 0.35 : 0, ac.currentTime, 0.05); }, wind(v) { if (ac) windG.gain.setTargetAtTime(v * 0.3, ac.currentTime, 0.3); },
  quiet() { S.engine(0, 0, false); S.rocket(0); S.wind(0); },
  coin() { const t = performance.now(); coinN = t - lastCoin < 500 ? Math.min(9, coinN + 1) : 0; lastCoin = t; const f = 720 * Math.pow(1.06, coinN * 1.6); tone(f, 0.09, 'triangle', 0.16); tone(f * 1.5, 0.2, 'triangle', 0.13, f * 1.5, 0.05); },
  cell() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.17, f, i * 0.06)); },
  bump(v) { const t = performance.now(); if (t - lastBump < 90) return; lastBump = t; const k = Math.min(1, v / 9); tone(95, 0.12, 'sine', 0.25 * k, 45); hiss(0.08, 0.16 * k, 320); },
  crash(k) { hiss(0.35, 0.45 * k, 900, 0.5); tone(210, 0.25, 'square', 0.12 * k, 55); tone(640, 0.3, 'triangle', 0.1 * k, 380); },
  lost() { hiss(0.4, 0.4, 1500, 0.7); [880, 610, 720].forEach((f, i) => tone(f, 0.16, 'square', 0.06, f * 0.7, i * 0.07)); },
  smash() { hiss(0.3, 0.4, 2600, 0.8); [1900, 2400, 1500].forEach((f, i) => tone(f, 0.18, 'triangle', 0.07, f * 0.6, i * 0.03)); },
  wreck() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, f, i * 0.09)); }, flip() { tone(400, 0.25, 'triangle', 0.18, 1100); },
  over() { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, f, i * 0.14)); }, win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, 'square', 0.07, f, i * 0.11)); },
  // Det som hör till världarna efter Europa.
  splash(k) { hiss(0.5, 0.18 + 0.3 * k, 900, 0.5); hiss(0.7, 0.1 + 0.14 * k, 2400, 0.7, 0.08); tone(150, 0.25, 'sine', 0.14 * k, 60); }, steam() { hiss(0.55, 0.16, 3200, 0.7); }, geyser() { hiss(1.4, 0.5, 700, 0.4); hiss(1.2, 0.22, 2600, 0.6, 0.05); tone(70, 0.9, 'sine', 0.22, 130); },
  boing(v) { const k = Math.min(1, v / 14); tone(150 + 60 * k, 0.42, 'sine', 0.26, 520 + 260 * k); tone(300, 0.3, 'triangle', 0.07, 900, 0.03); }, sizzle() { hiss(0.22, 0.2, 4200, 0.9); }, gate() { [523, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, f, i * 0.07)); }, level() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, 0.34, 'triangle', 0.16, f, i * 0.08); tone(f / 2, 0.3, 'square', 0.04, f / 2, i * 0.08); }); },
  // Ocea, Klockverket och Virveln.
  lift() { tone(70, 1.1, 'sawtooth', 0.05, 125); tone(140, 0.9, 'triangle', 0.07, 250, 0.05); hiss(0.25, 0.12, 2600, 0.8); }, jack() { hiss(0.16, 0.34, 2100, 0.7); tone(110, 0.16, 'square', 0.13, 320); tone(330, 0.2, 'triangle', 0.1, 700, 0.05); }, dong(k) { [196, 294, 415, 587].forEach((f, i) => tone(f, 1.5 - i * 0.25, 'sine', (0.2 - i * 0.035) * k, f * 0.995)); hiss(0.06, 0.24 * k, 1500); },
  bell() { [262, 393, 524, 660].forEach((f, i) => tone(f, 2.2 - i * 0.35, 'sine', 0.085 - i * 0.014, f * 0.998)); }, boom() { hiss(0.9, 0.6, 420, 0.4); hiss(0.35, 0.3, 1800, 0.6); tone(90, 0.7, 'sine', 0.36, 28); }, bubble() { for (let i = 0; i < 7; i++) { const f = 300 + Math.random() * 500; tone(f, 0.09, 'sine', 0.09, f * 1.9, i * 0.055); } }, warp() { tone(180, 0.5, 'sine', 0.2, 1500); tone(1400, 0.6, 'triangle', 0.1, 240, 0.22); hiss(0.6, 0.18, 1200, 1.2); },
  // Tivolit: kanonen, luftkuddarna, raketerna och orgeln.
  ladda() { for (let i = 0; i < 5; i++) tone(330 * Math.pow(1.19, i), 0.12, 'square', 0.06, 330 * Math.pow(1.19, i), 0.12 + i * 0.15); }, kanon() { hiss(0.7, 0.6, 380, 0.4); hiss(0.25, 0.28, 2200, 0.6); tone(120, 0.6, 'sine', 0.36, 30); tone(500, 0.7, 'triangle', 0.07, 1500, 0.05); }, kudde(k) { tone(120 + 60 * k, 0.32, 'sine', 0.22, 330 + 120 * k); hiss(0.3, 0.12 + 0.1 * k, 900, 0.5); }, raket(n) { hiss(0.7, 0.4, 2600, 0.7); tone(420, 0.6, 'triangle', 0.1, 1900); hiss(0.4, 0.22, 700, 0.6, 0.05); void n; },
  salut() { hiss(0.5, 0.1, 500, 0.5); tone(95, 0.3, 'sine', 0.09, 45); for (let i = 0; i < 4; i++) hiss(0.05, 0.05, 4200, 0.9, 0.18 + i * 0.07 + Math.random() * 0.05); }, orgel(n) { const L = [[523, 659, 784, 1047, 784, 1047], [587, 740, 880, 1175, 880, 1175], [659, 784, 1047, 1319, 1047, 1319]][n % 3]; L.forEach((f, i) => { tone(f, 0.15, 'square', 0.035, f, i * 0.1); tone(f / 2, 0.15, 'triangle', 0.07, f / 2, i * 0.1); }); },
  // Livet längs vägen: kryp som blir rädda, robotar som hejar och dova muller.
  chirp(r) { const f = 900 + 700 * r; tone(f, 0.07, 'sine', 0.05, f * 1.5); tone(f * 1.2, 0.09, 'sine', 0.05, f * 1.9, 0.09); }, cheer(i) { const f = 420 + (i % 3) * 90; [1, 1.25, 1.5].forEach((k, j) => tone(f * k, 0.1, 'square', 0.028, f * k * 1.06, j * 0.09)); }, rumble(k) { hiss(1.8, 0.3 * k, 110, 0.5); tone(52, 1.5, 'sine', 0.2 * k, 28); },
  // Tutorna. En per val i garderoben.
  horn(id) { const H = { cykel() { for (const a of [0, 0.19]) { tone(430, 0.15, 'square', 0.1, 340, a); tone(645, 0.13, 'triangle', 0.09, 510, a); } }, gammal() { tone(190, 0.42, 'sawtooth', 0.13, 520); tone(500, 0.4, 'sawtooth', 0.12, 230, 0.36); }, anka() { for (const a of [0, 0.17, 0.3]) { tone(760, 0.11, 'square', 0.08, 430, a); tone(1150, 0.08, 'sawtooth', 0.04, 700, a); } }, lastbil() { for (const a of [0, 0.12, 0.24]) [155, 196, 233].forEach(f => tone(f, 0.75, 'sawtooth', 0.045, f * 0.985, a)); }, kuku() { tone(520, 0.12, 'square', 0.08, 600); tone(660, 0.12, 'square', 0.08, 740, 0.14); tone(700, 0.13, 'square', 0.08, 820, 0.28); tone(980, 0.55, 'square', 0.09, 560, 0.42); }, ko() { tone(150, 0.3, 'sawtooth', 0.13, 205); tone(205, 0.75, 'sawtooth', 0.13, 128, 0.24); tone(410, 0.5, 'triangle', 0.05, 256, 0.26); }, robot() { [660, 990, 440, 1320, 880].forEach((f, i) => tone(f, 0.075, 'square', 0.07, f, i * 0.08)); }, fanfar() { [[523, 0], [523, 0.12], [523, 0.24], [784, 0.36], [659, 0.52], [784, 0.64]].forEach(([f, a], i) => { tone(f, i > 2 ? 0.3 : 0.12, 'sawtooth', 0.07, f, a); tone(f * 1.5, i > 2 ? 0.3 : 0.12, 'triangle', 0.05, f * 1.5, a); }); }, visselp() { for (const a of [0, 0.22, 0.44]) { [784, 988, 1175].forEach(f => tone(f * 0.94, 0.5, 'triangle', 0.06, f, a)); hiss(0.4, 0.12, 3600, 0.8, a); } }, rymd() { tone(320, 0.34, 'sine', 0.2, 1500); tone(1500, 0.34, 'sine', 0.18, 320, 0.33); tone(320, 0.4, 'sine', 0.18, 1900, 0.66); } }; (H[id] || H.cykel)(); },
  tap() { tone(520, 0.05, 'square', 0.05, 420); }, place() { tone(180, 0.09, 'square', 0.12, 90); hiss(0.06, 0.2, 1800); }, no() { tone(160, 0.14, 'square', 0.08, 120); }, buy() { tone(660, 0.1, 'triangle', 0.16); tone(990, 0.22, 'triangle', 0.16, 990, 0.07); }
};
G.MS.snd = S;
})(globalThis);
