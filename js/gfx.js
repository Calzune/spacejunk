// Grafikmotorn: renderare, ljus, material, efterbehandling och bakade texturer.
(function (G) {
'use strict';
const MS = G.MS, T = G.THREE, N = 512;

// ---------- brus och texturer ----------
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
function vnoise(x, y, s = 0, per = 0) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = per ? (a, b) => hash(mod(a, per), mod(b, per), s) : (a, b) => hash(a, b, s); const a = q(xi, yi), b = q(xi + 1, yi), c = q(xi, yi + 1), d = q(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, oct = 4, s = 0, per = 0) { let a = 0.5, r = 0; for (let i = 0; i < oct; i++) { r += a * vnoise(x, y, s + i * 17, per); x *= 2; y *= 2; per *= 2; a *= 0.5; } return r / (1 - a * 2); }
function dataTex(data, n, srgb) { const t = new T.DataTexture(data, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; }
// En normalkarta (rg), höjd (b) och skavanker (a) ur en höjdfunktion som upprepar sig.
function reliefTex(h, n, k, extra) { const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x], c = v => Math.max(0, Math.min(255, v)); d[i * 4] = c(127.5 - dx * k * 127); d[i * 4 + 1] = c(127.5 - dy * k * 127); d[i * 4 + 2] = c(h[i] * 255); d[i * 4 + 3] = extra ? c(extra[i] * 255) : 255; } return dataTex(d, n); }
function stamp(h, n, cx, cy, r, f) { const R = Math.ceil(r * 1.6); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const q = Math.hypot(x, y) / r; if (q < 1.6) { const i = mod(Math.round(cy) + y, n) * n + mod(Math.round(cx) + x, n); h[i] += f(q); } } }
const texCache = {}, tex = (k, f) => texCache[k] || (texCache[k] = f());
const groundTex = id => tex('g' + id, () => { const n = N, h = new Float32Array(n * n), R = MS.rng(id.length * 31);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n; let q; if (id === 'moon') q = 0.3 + 0.4 * fbm(u * 8, v * 8, 6, 3, 8); else if (id === 'mars') q = 0.3 + 0.28 * fbm(u * 8, v * 8, 6, 5, 8) + 0.16 * Math.abs(Math.sin((v * 14 + fbm(u * 4, v * 4, 3, 9, 4) * 2.2) * Math.PI)); else if (id === 'djungel') q = 0.3 + 0.34 * fbm(u * 9, v * 9, 6, 15, 9) + 0.16 * Math.pow(1 - Math.min(1, Math.abs(fbm(u * 6, v * 6, 4, 33, 6) - 0.5) * 12), 2);
    else if (id === 'titan') q = 0.34 + 0.12 * fbm(u * 8, v * 8, 5, 25, 8) + 0.2 * Math.abs(Math.sin((v * 9 + u * 3 + fbm(u * 4, v * 4, 3, 19, 4) * 1.6) * Math.PI));
    else if (id === 'balte') { const k = 6, px = u * k, py = v * k, ix = Math.floor(px), iy = Math.floor(py), on = vnoise(ix * 1.7 + 3, iy * 1.7 + 3, 6) > 0.52, ex = Math.min(px - ix, 1 - px + ix), ey = Math.min(py - iy, 1 - py + iy), e = Math.min(ex, ey), bolt = Math.hypot(ex - 0.13, ey - 0.13) < 0.035; q = on ? (e < 0.03 ? 0.25 : bolt ? 0.72 : 0.56 + 0.05 * fbm(u * 30, v * 30, 2, 3, 30)) : 0.26 + 0.36 * fbm(u * 8, v * 8, 6, 3, 8); }
    else { const a = fbm(u * 5, v * 5, 5, 7, 5), b = fbm(u * 7, v * 7, 4, 21, 7); q = 0.5 + 0.14 * a - 0.3 * Math.pow(1 - Math.min(1, Math.abs(a - 0.5) * 16), 2) * 0.7 - 0.2 * Math.pow(1 - Math.min(1, Math.abs(b - 0.5) * 22), 2); } h[y * n + x] = q; }
  if (id === 'moon' || id === 'balte') { for (let i = 0; i < (id === 'moon' ? 150 : 40); i++) { const r = 3 + Math.pow(R(), 5) * 34, k = 0.16 + R() * 0.1; stamp(h, n, R() * n, R() * n, r, q => k * (q < 1 ? (q * q - 1) * 0.8 + 0.25 * q : 0.25 * Math.pow(Math.max(0, 1.6 - q) / 0.6, 2))); } }
  if (id !== 'europa') for (let i = 0; i < 240; i++) { const r = 1.6 + R() * R() * 5, k = 0.1 + R() * 0.14; stamp(h, n, R() * n, R() * n, r, q => q < 1 ? k * Math.sqrt(1 - q * q) : 0); }
  return reliefTex(h, n, id === 'europa' ? 7 : 6); });
// Slitage: avskavd färg, repor och bucklor. a = var färgen släppt.
const wearTex = () => tex('wear', () => { const n = N, h = new Float32Array(n * n), m = new Float32Array(n * n), R = MS.rng(77);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, a = fbm(u * 6, v * 6, 6, 41, 6), i = y * n + x; m[i] = Math.max(0, Math.min(1, a)); h[i] = 0.5 + 0.12 * fbm(u * 3, v * 3, 3, 13, 3) + 0.05 * fbm(u * 30, v * 30, 2, 4, 30); }
  for (let i = 0; i < 110; i++) { let x = R() * n, y = R() * n; const a = (R() < 0.7 ? 0.1 : 1.3) + (R() - 0.5), L = 10 + R() * 90, k = 0.05 + R() * 0.08; for (let s = 0; s < L; s++) { const j = mod(Math.round(y), n) * n + mod(Math.round(x), n); h[j] -= k; m[j] = Math.min(1, m[j] + 0.16); x += Math.cos(a); y += Math.sin(a); } }
  return reliefTex(h, n, 4, m); });
const softDot = () => tex('dot', () => { const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - 31.5, y - 31.5) / 32, a = Math.max(0, 1 - r); d.set([255, 255, 255, 255 * a * a * (3 - 2 * a)], (y * n + x) * 4); } return dataTex(d, n); });
function canvasTex(w, h, draw, key) { const f = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }; return key ? tex('c' + key, f) : f(); }

// ---------- ljus ----------
// Allt målas av samma lilla ljusmodell: sol i mjuka steg, himmel och mark, baklys, eldsken och en påhittad studio att spegla sig i.
// Bilden lagras i halva ljusstyrkan (SC), så att starka ljus får plats i vanliga åtta bitar. Det är mycket billigare för mobilen än flyttal.
const v3 = (x = 0, y = 0, z = 0) => ({ value: new T.Vector3(x, y, z) }), col = c => ({ value: new T.Color(c || '#000') }), SC = 0.5;
const U = { time: { value: 0 }, dim: col('#fff'), wear: { value: null }, rim: col(), sunD: v3(0, 1, 0), sunC: col(), sky: col(), gnd: col(), backD: v3(0, 0, -1), backC: col(), fogC: col(), fogR: { value: new T.Vector2(1e5, 1e-6) }, e0: col(), e1: col(), e2: col(), eL: { value: 8 }, ptP: v3(), ptC: col(), shM: { value: new T.Matrix4() }, shT: { value: null }, pA: col('#45bfa9'), pB: col('#2b8779'), en: { value: new T.Vector2(1, 1) }, enC: col('#7be06a') };
const ENV = { moon: ['#0d0b24', '#4b3f7a', '#8f7fa8', 9], mars: ['#4a5560', '#d99a6a', '#9a4a2a', 7], europa: ['#08202f', '#3c8f9c', '#bfe9ee', 8], io: ['#1c1020', '#c06a3c', '#7a3020', 7], djungel: ['#0a2a30', '#5aa88a', '#3a6a34', 8], titan: ['#3a2418', '#d09a58', '#8a6444', 7], balte: ['#080a1a', '#3c4488', '#5a5a80', 10], shop: ['#1a1428', '#6a5a78', '#4a3a40', 10] };
// th: sun, sunI, dir, hemi [himmel, mark, styrka], rim [r,g,b], back [färg, styrka, riktning], env, envK, fog, fogD
function light(th) {
  U.dim.value.setRGB(1, 1, 1);
  const e = ENV[th.env || 'shop'], c = (u, q, k = 1) => u.value.set(q).multiplyScalar(k), PI = Math.PI, k = th.envK ?? 0.4; c(U.sunC, th.sun, th.sunI / PI); U.sunD.value.set(...th.dir).normalize(); c(U.e0, e[0]); c(U.e1, e[1]); c(U.e2, e[2]); U.eL.value = e[3]; const A = new T.Color(e[0]), B = new T.Color(e[1]), D = new T.Color(e[2]), L = new T.Color('#fff2dc').multiplyScalar(e[3] * 0.05);
  c(U.sky, th.hemi[0], th.hemi[2] / PI); U.sky.value.add(A.lerp(B, 0.6).add(L).multiplyScalar(k)); c(U.gnd, th.hemi[1], th.hemi[2] / PI); U.gnd.value.add(D.multiplyScalar(0.6).lerp(B, 0.35).multiplyScalar(k)); U.rim.value.setRGB(...th.rim); const b = th.back || [null, 1.3, [5, 3, -6]]; if (b[0]) c(U.backC, b[0], b[1] / PI); else U.backC.value.setRGB(...th.rim).multiplyScalar(b[1] / PI); U.backD.value.set(...b[2]).normalize();
  if (th.fog) { c(U.fogC, th.fog); fog(th.fogD[0], th.fogD[1]); } else fog(1e5, 2e5);
}
const fog = (a, b) => U.fogR.value.set(a, 1 / (b - a));

// ---------- material ----------
const VB = `uniform mat4 uShM; uniform vec3 uPtP, uPtC; varying vec3 vP, vN, vS, vFl; varying float vF;
void place(vec3 p, vec3 n){
#ifdef USE_INSTANCING
  mat4 M = modelMatrix * instanceMatrix;
#else
  mat4 M = modelMatrix;
#endif
  vec4 w = M * vec4(p, 1.0), e = viewMatrix * w; vP = w.xyz; vN = normalize(mat3(M) * n); vF = -e.z; gl_Position = projectionMatrix * e; vS = (uShM * vec4(w.xyz + vN * 0.03, 1.0)).xyz; vec3 q = uPtP - w.xyz; float l = dot(q, q); vFl = uPtC * ((0.35 + 0.65 * max(dot(vN, q) * inversesqrt(l + 0.01), 0.0)) / (0.6 + l)); }
`;
const FB = `#define SC 0.5
uniform vec3 uSunD, uSunC, uSky, uGnd, uBackD, uBackC, uRim, uFogC; uniform vec2 uFogR; uniform float uTime; uniform sampler2DShadow uShT; varying vec3 vP, vN, vS, vFl; varying float vF;
float shade(){ vec2 a = abs(vS.xy - 0.5); float m = max(a.x, a.y); if (m > 0.495 || vS.z > 1.0) return 1.0;
#ifdef SOFT
  vec2 o = vec2(1.1 / 1024.0, 0.45 / 1024.0); float s = (texture(uShT, vec3(vS.xy + o, vS.z)) + texture(uShT, vec3(vS.xy - o, vS.z)) + texture(uShT, vec3(vS.xy + vec2(-o.y, o.x), vS.z)) + texture(uShT, vec3(vS.xy + vec2(o.y, -o.x), vS.z))) * 0.25;
#else
  float s = texture(uShT, vS);
#endif
  return mix(s, 1.0, smoothstep(0.42, 0.495, m)); }
float toon(float d){ d = clamp(d, 0.0, 1.0); return d * 0.385 + smoothstep(0.03, 0.2, d) * 0.375 + smoothstep(0.42, 0.6, d) * 0.24; }
vec3 lit(vec3 N, float sh){ return uSunC * (toon(dot(N, uSunD)) * sh) + mix(uGnd, uSky, N.y * 0.5 + 0.5) + uBackC * max(dot(N, uBackD), 0.0) + vFl; }
vec3 rimL(vec3 N, vec3 V, float k){ float f = 1.0 - clamp(dot(N, V), 0.0, 1.0); return uRim * (f * f * f * k * (0.675 + 0.325 * N.y)); }
vec3 done(vec3 c){ return mix(c, uFogC, clamp((vF - uFogR.x) * uFogR.y, 0.0, 1.0)) * SC; }
`;
const baseU = () => ({ uTime: U.time, uSunD: U.sunD, uSunC: U.sunC, uSky: U.sky, uGnd: U.gnd, uBackD: U.backD, uBackC: U.backC, uRim: U.rim, uFogC: U.fogC, uFogR: U.fogR, uShM: U.shM, uShT: U.shT, uPtP: U.ptP, uPtC: U.ptC });
const lits = []; // alla ljussatta material, så att kvaliteten kan bytas
function shader(vs, fs, un = {}, o = {}) { const m = new T.ShaderMaterial({ vertexShader: VB + vs, fragmentShader: FB + fs, uniforms: { ...baseU(), ...un }, ...o }); m.defines = { ...(o.defines || {}) }; if (X.q > 0) m.defines.SOFT = m.defines.BUMP = 1; lits.push(m); return m; }
// Genomskinligt och självlysande. Skalar ljuset rätt och låter markens märke i alfakanalen vara i fred.
const KEEP = { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: 200, blendDstAlpha: T.OneFactor };
function glow(o) { const add = o.blending === T.AdditiveBlending, i = o.fragmentShader.lastIndexOf('}'); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, ...(add ? { premultipliedAlpha: true } : KEEP), ...o, fragmentShader: o.fragmentShader.slice(0, i) + ` gl_FragColor.rgb *= ${SC.toFixed(1)};${add ? ' gl_FragColor.a = 0.0;' : ''} }` }); return m; }

// Delar, skrot och byggda saker: färg, metall, slitage och glöd ligger i hörnen, så att en hel del ritas i ett enda anrop.
// aC färg (roten ur) och lackflagga, aM metall, grovhet, slitage, glöd, aR rost eller glödfärg och energicell.
const PV = `attribute vec4 aC, aM, aR; uniform vec3 uPA, uPB; varying vec4 vC, vM, vR; varying vec2 vU;
void main(){ vC = vec4(aC.rgb * aC.rgb * (aC.a < 0.25 ? vec3(1.0) : aC.a < 0.75 ? uPA : uPB), aC.a); vM = aM; vR = vec4(aR.rgb * aR.rgb, aR.a); vU = uv; place(position, normal); }`;
const ENVF = `uniform vec3 uE0, uE1, uE2; uniform float uEL;
vec3 envc(vec3 r, float ro){ float y = r.y, w = ro * ro, n = 0.045 / (0.045 + w); vec3 c = y > 0.0 ? mix(uE1, uE0, sqrt(y)) : mix(uE1 * 0.6, uE2 * 0.75, smoothstep(0.0, -0.25 - ro * 0.3, y)); c = mix(c, (uE0 + uE1 + uE2) * 0.32, ro * 0.6);
  vec3 a = vec3(dot(r, vec3(-0.526, 0.601, 0.601)), dot(r, vec3(0.155, 0.698, -0.698)), dot(r, vec3(0.786, 0.437, 0.437))); vec3 k = smoothstep(vec3(0.955, 0.9, 0.96) - w * 1.1, vec3(0.985, 0.985, 0.985) - w * 0.25, a); return c + uEL * n * (vec3(1.3, 1.23, 1.1) * k.x + vec3(0.48, 0.52, 0.6) * k.y + vec3(0.28, 0.33, 0.4) * k.z); }
`;
// skick: hur bilens metall ser ut. xyz = färg, w = 0 vanlig, 1 omlackerad, 2 oljeskimmer. slit = hur mycket färgen släppt.
const partMat = (skick, slit) => shader(PV, `uniform sampler2D tWear; uniform vec4 uSk; uniform float uWr; uniform vec2 uEn; uniform vec3 uEnC; varying vec4 vC, vM, vR; varying vec2 vU;
${ENVF}void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP), alb = vC.rgb, rust = vR.rgb; float ro = vM.y, me = vM.x, wo = step(0.02, vM.z);
  vec4 w = texture2D(tWear, vU * 0.9); float g = texture2D(tWear, vU * 0.23 + 0.37).a, th = 0.48 + 0.5 * vM.z + uWr, q = w.a * 0.75 + g * 0.45, chip = smoothstep(th, th + 0.03, q) * wo, edge = smoothstep(th - 0.035, th, q) * wo - chip;
  alb *= mix(1.0, 0.86 + 0.28 * g, wo); alb = mix(alb, rust * (0.55 + w.b * 1.1), max(chip, 0.0)); alb = mix(alb, vec3(0.62, 0.6, 0.62), max(edge, 0.0) * 0.7); ro = clamp(ro + (g - 0.5) * 0.35 * wo, 0.05, 1.0); ro = mix(ro, 0.92, chip); me = mix(mix(me, 0.25, chip), 0.9, max(edge, 0.0) * 0.6);
  if (uSk.w > 0.5) { float m = step(0.35, vM.x) * (1.0 - step(0.2, vC.a)); vec3 t = uSk.w > 1.5 ? 0.42 + 0.4 * cos(6.283 * (vP.x * 0.22 + vP.y * 0.4 + N.z * 0.5 - uTime * 0.12 + vec3(0.0, 0.33, 0.67))) : uSk.xyz; alb = mix(alb, t * (0.62 + 1.1 * sqrt(dot(vC.rgb, vec3(0.4, 0.4, 0.2)))), m * (1.0 - 0.8 * chip)); me = mix(me, 0.62, m * (1.0 - chip)); ro = mix(ro, ro * 0.55, m * (1.0 - chip)); }
#ifdef BUMP
  { vec3 dx = dFdx(vP), dy = dFdy(vP); vec2 ux = dFdx(vU), uy = dFdy(vU); vec3 tg = dx * uy.y - dy * ux.y, bt = dy * ux.x - dx * uy.x; float iv = inversesqrt(max(max(dot(tg, tg), dot(bt, bt)), 1e-20)); vec2 bn = (w.rg - 0.5) * wo; N = normalize(N + (tg * bn.x + bt * bn.y) * iv); }
#endif
  float sh = shade(), nv = clamp(dot(N, V), 0.0, 1.0), f = 1.0 - nv, f5 = f * f * f * f * f; vec3 F0 = mix(vec3(0.04), alb, me), F = F0 + max(vec3(1.0 - ro), F0) * f5 * 0.7; vec3 c = alb * (1.0 - me) * lit(N, sh) + envc(reflect(-V, N), ro) * F * 0.72;
  float h = max(dot(N, normalize(uSunD + V)), 0.0), a2 = max(ro * ro * ro * ro, 0.002), d = h * h * (a2 - 1.0) + 1.0; c += uSunC * F * (max(dot(N, uSunD), 0.0) * sh * min(a2 / (d * d) * 0.3 / (0.3 + ro), 6.0)); c += alb * me * (vFl + uBackC * 0.15);
  if (vM.w > 0.01) { float k = vM.w * 3.0; if (vR.a > 0.1) { float y = (vR.a - 0.2) * 1.25, on = 1.0 - smoothstep(-0.012, 0.012, y - uEn.x * 1.05 + 0.025), ed = smoothstep(0.075, 0.0, abs(y - uEn.x * 1.05 + 0.055)) * step(0.02, uEn.x) * step(uEn.x, 0.985); c = mix(c * 0.4 + uEnC * k * 0.12 * step(0.004, uEn.x), c * 0.3 + uEnC * k * uEn.y * (0.82 + 0.3 * f), on) + uEnC * ed * k * 0.55; } else c += vR.rgb * k; }
  gl_FragColor = vec4(done(c + rimL(N, V, 1.0)), 1.0); }`, { uSk: skick || { value: new T.Vector4(0, 0, 0, 0) }, uWr: slit || { value: 0 }, tWear: U.wear, uPA: U.pA, uPB: U.pB, uEn: U.en, uEnC: U.enC, uE0: U.e0, uE1: U.e1, uE2: U.e2, uEL: U.eL });
// Bilder på ytor: klistermärken, skyltar och målbanér.
const imgMat = (map, o = {}) => shader('varying vec2 vU; void main(){ vU = uv; place(position, normal); }', `uniform sampler2D map; varying vec2 vU; void main(){ vec4 q = texture2D(map, vU); ${o.solid ? '' : 'if (q.a < 0.02) discard;'} vec3 N = normalize(vN); ${o.side ? 'if (!gl_FrontFacing) N = -N;' : ''} gl_FragColor = vec4(done(q.rgb * lit(N, shade())), q.a); }`, { map: { value: map } }, o.solid ? { side: o.side || T.FrontSide } : { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...KEEP });
const glassMat = (c, a, k) => shader('void main(){ place(position, normal); }', `uniform vec3 uC; uniform vec2 uA; ${ENVF}void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float f = 1.0 - clamp(dot(N, V), 0.0, 1.0); vec3 e = envc(reflect(-V, N), 0.06); f = f * f * f; vec3 c = uC * lit(N, 1.0) * uA.x + e * (0.045 + 0.6 * f) * uA.y + uRim * f * 0.4; float a = clamp(uA.x + f * 0.35 + max(e.r, e.g) * 0.05 * uA.y, 0.0, 1.0); gl_FragColor = vec4(done(c), a); }`, { uC: col(c), uA: { value: new T.Vector2(a, k) }, uE0: U.e0, uE1: U.e1, uE2: U.e2, uEL: U.eL }, { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: 200, blendDstAlpha: T.OneFactor });
// Växter och sten. aN normal och vaj (eller -1 = sten), aK färg (roten ur) och glöd, aU läge i stentexturen.
const floraMat = () => shader(`attribute vec4 aN, aK; attribute vec2 aU; uniform float uTime; varying vec4 vC; varying vec3 vU; void main(){ vC = vec4(aK.rgb * aK.rgb, aK.a * 2.0);
#ifdef USE_INSTANCING_COLOR
  vC.rgb *= instanceColor;
#endif
  vU = vec3(aU * 8.0, step(aN.w, -0.5)); vec3 p = position; float w = max(aN.w, 0.0); p.x += sin(uTime * 1.5 + p.x * 1.7 + p.z) * 0.06 * w; place(p, aN.xyz); }`, `uniform sampler2D tWear; varying vec4 vC; varying vec3 vU; void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP), a = vC.rgb; float g = texture2D(tWear, vU.xy * 0.55).a * 0.66 + texture2D(tWear, vU.xy * 0.16 + 0.3).a * 0.44, r = texture2D(tWear, vU.xy * 0.3 + 0.7).a; a *= mix(1.0, (0.62 + 0.62 * floor(g * 8.0) * 0.125) * (1.0 - 0.6 * smoothstep(0.012, 0.004, abs(r - 0.5))), vU.z); gl_FragColor = vec4(done(a * (lit(N, shade()) + vC.a) + rimL(N, V, 0.7)), 1.0); }`, { tWear: U.wear });
const M1 = {}, once = (k, f) => M1[k] || (M1[k] = f());

// ---------- fullskärmspass ----------
const quadG = new T.BufferGeometry(); quadG.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); quadG.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const quadC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadM = new T.Mesh(quadG), quadS = new T.Scene(); quadM.frustumCulled = false; quadM.matrixAutoUpdate = false; quadS.add(quadM);
// Bildytorna är alltid lika stora. Sänks upplösningen används bara en del av dem (uS), så att det går att ändra mitt i en körning utan att något behöver byggas om.
const UVS = { value: new T.Vector4(1, 1, 1, 1) }, part1 = (x = 1, y = 1, w = 0, h = 0) => UVS.value.set(x, y, w ? x - 0.5 / w : 1, h ? y - 0.5 / h : 1);
const VS = 'uniform vec4 uS; varying vec2 vUv, vQ; void main(){ vQ = uv; vUv = uv * uS.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (fs, un, defines = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'uniform vec4 uS;\n' + fs, uniforms: { ...un, uS: UVS }, defines, depthTest: false, depthWrite: false });
const NOISE = `float h3(vec3 p){ p = fract(p * 0.3183099 + vec3(0.1, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 p){ float a = 0.5, r = 0.0; for (int i = 0; i < 7; i++) { r += a * n3(p); p = p * 2.03 + 11.7; a *= 0.5; } return r; }`;
const DOWN = pass('uniform sampler2D t; uniform vec2 px; uniform float cut; varying vec2 vUv; vec3 s(vec2 o){ return texture2D(t, min(vUv + o * px, uS.zw)).rgb; } void main(){ vec3 c = (s(vec2(-1.0)) + s(vec2(1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0))) * 0.25; if (cut > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(cut, cut * 1.7, l); } gl_FragColor = vec4(c, 1.0); }', { t: { value: null }, px: { value: new T.Vector2() }, cut: { value: 0 } });
const UP = pass('uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){ vec2 l = uS.zw; vec3 c = texture2D(t, min(vUv + px, l)).rgb + texture2D(t, vUv - px).rgb + texture2D(t, min(vUv + vec2(px.x, -px.y), l)).rgb + texture2D(t, min(vUv + vec2(-px.x, px.y), l)).rgb; gl_FragColor = vec4(c * 0.25, 1.0); }', { t: { value: null }, px: { value: new T.Vector2() } }); UP.blending = T.AdditiveBlending; UP.transparent = true;
// Slutbilden: glöd, tuschlinjer ur djupet, färgton, damm och mörka hörn.
const outU = { tS: { value: null }, dustA: col(), dustB: col(), storm: { value: 0 }, sec: { value: 0 }, sx: { value: 0 }, t: { value: null }, b: { value: null }, bloom: { value: 0.5 }, vig: { value: 0.45 }, grain: { value: 0.02 }, expo: { value: 1 }, lift: col(), gain: col('#fff'), dp: { value: null }, px: { value: new T.Vector2() }, ink: { value: 1 }, nf: { value: 1 }, ang: { value: 0.001 }, nearD: { value: 1 }, inkC: col('#1a0f1c'), haze: col('#6a4a5a'), fade: { value: 0 }, fadeC: col('#fff') };
const outPass = (defs) => pass(`uniform sampler2D t, b, dp; uniform vec2 px; uniform sampler2D tS; uniform vec3 dustA, dustB; uniform float storm, sec, sx, bloom, vig, grain, expo, ink, nf, ang, nearD, fade; uniform vec3 lift, gain, inkC, haze, fadeC; varying vec2 vUv, vQ;
  float q(vec2 o){ return 1.0 - texture2D(dp, min(vUv + o, uS.zw)).r * nf; }
  vec3 tm(vec3 x){ x *= 0.72; vec3 a = x * (2.51 * x + 0.03), c = a / (x * (2.43 * x + 0.59) + 0.14); float l = dot(x, vec3(0.2126, 0.7152, 0.0722)), lm = l * (2.51 * l + 0.03) / (l * (2.43 * l + 0.59) + 0.14); vec3 k = x * lm / max(l, 1e-4); return clamp(mix(c, k, 0.35), 0.0, 1.0); }
  void main(){ vec2 d = vQ - 0.5; float r2 = dot(d, d); vec4 s = texture2D(t, vUv); vec3 c = s.rgb;
#ifdef BLOOM
    c += texture2D(b, vUv).rgb * bloom;
#endif
    c *= 2.0; float c0 = q(vec2(0.0));
    if (ink > 0.0) { vec2 g = gl_FragCoord.xy; float w = 1.0 + 0.28 * sin(g.x * 0.041 + g.y * 0.017) * sin(g.y * 0.047 - g.x * 0.013), k = 1.0 / (max(c0, 1e-6) * ang * w), z = 1.0 / max(c0, 1e-5); vec2 o = px * w; vec2 a = abs(vec2(q(vec2(o.x, 0.0)) + q(vec2(-o.x, 0.0)), q(vec2(0.0, o.y)) + q(vec2(0.0, -o.y))) - 2.0 * c0) * k;
#ifdef FINE
      vec2 e2 = abs(vec2(q(o) + q(-o), q(vec2(o.x, -o.y)) + q(vec2(-o.x, o.y))) - 2.0 * c0) * k * 0.7; vec4 A = vec4(a, e2); A = s.a < 0.5 ? smoothstep(0.035, 0.09, A * ang * w) : smoothstep(0.75, 2.1, A); float e = clamp(dot(A, vec4(0.42)), 0.0, 1.0);
#else
      a = s.a < 0.5 ? smoothstep(0.035, 0.09, a * ang * w) : smoothstep(0.8, 2.0, a); float e = clamp(dot(a, vec2(0.75)), 0.0, 1.0);
#endif
      float far = smoothstep(10.0, 70.0, z * nearD); c = mix(c, mix(inkC, haze, far * 0.75), e * ink * (1.0 - far * 0.62) * step(1e-4, c0)); }
    c = tm(c * expo * gain + lift); 
#ifdef STORM
    { vec2 p = vec2(vQ.x * 0.55 + sx, vQ.y - vQ.x * 0.16); float n = texture2D(tS, vec2(p.x + sec * 0.32, p.y * 0.62)).r * 0.62 + texture2D(tS, vec2(p.x * 1.7 + sec * 0.85, p.y * 1.9 + 0.37)).g * 0.38; float far = 1.0 - smoothstep(0.03, 0.14, c0); vec3 dust = mix(dustA, dustB, smoothstep(0.25, 0.75, n)); c = mix(c, dust, storm * clamp(0.16 + 0.55 * smoothstep(0.3, 0.75, n) + 0.62 * far, 0.0, 0.93)); }
#endif
    c *= 1.0 - vig * smoothstep(0.12, 0.62, r2); c = mix(c, fadeC, fade); c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
#ifdef FINE
    c += (fract(sin(dot(gl_FragCoord.xy + sec, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * grain;
#endif
    gl_FragColor = vec4(c, s.a); }`, outU, defs), OUTS = {}, OUT = (b, f, st = 0) => OUTS[b + '' + f + st] || (OUTS[b + '' + f + st] = outPass({ ...(b ? { BLOOM: 1 } : {}), ...(f ? { FINE: 1 } : {}), ...(st ? { STORM: 1 } : {}) }));
// Stormens strimmor, bakade en gång: två lager utdraget brus som upprepar sig utan skarv.
const stormTex = () => tex('storm', () => { const n = 256, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, i = (y * n + x) * 4, k = (s, px, py) => { let r = 0, w = 0.62; for (let o = 0; o < 3; o++) { const X1 = u * px * (1 << o), Y1 = v * py * (1 << o), xi = Math.floor(X1), yi = Math.floor(Y1), f = X1 - xi, g = Y1 - yi, sx = f * f * (3 - 2 * f), sy = g * g * (3 - 2 * g), h = (a, b) => hash(mod(a, px << o), mod(b, py << o), s + o); r += w * ((h(xi, yi) * (1 - sx) + h(xi + 1, yi) * sx) * (1 - sy) + (h(xi, yi + 1) * (1 - sx) + h(xi + 1, yi + 1) * sx) * sy); w *= 0.45; } return r; }; d[i] = Math.min(255, k(3, 3, 9) * 262); d[i + 1] = Math.min(255, k(9, 5, 22) * 262); d[i + 3] = 255; } const t = dataTex(d, n); t.anisotropy = 1; return t; });
// Kantutjämning på den färdiga bilden (FXAA). Kostar en bråkdel av att rita varje bildpunkt fyra gånger.
const AA = pass(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv; float L(vec3 c){ return dot(c, vec3(0.3, 0.59, 0.11)); } vec3 T2(vec2 p){ return texture2D(t, min(p, uS.zw)).rgb; }
  void main(){ vec3 m = T2(vUv); float a = L(T2(vUv + px * vec2(-1.0, 1.0))), b = L(T2(vUv + px)), c = L(T2(vUv - px)), d = L(T2(vUv + px * vec2(1.0, -1.0))), M = L(m), lo = min(M, min(min(a, b), min(c, d))), hi = max(M, max(max(a, b), max(c, d))); if (hi - lo < max(0.05, hi * 0.11)) { gl_FragColor = vec4(m, 1.0); return; }
    vec2 v = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); float r = max((a + b + c + d) * 0.03125, 0.0078), i = 1.0 / (min(abs(v.x), abs(v.y)) + r); v = clamp(v * i, -7.0, 7.0) * px; vec3 A = 0.5 * (T2(vUv - v * 0.1667) + T2(vUv + v * 0.1667)), B = A * 0.5 + 0.25 * (T2(vUv - v * 0.5) + T2(vUv + v * 0.5)); float l = L(B); gl_FragColor = vec4(l < lo || l > hi ? A : B, 1.0); }`, { t: { value: null }, px: { value: new T.Vector2() } });

// Tre nivåer. Upplösningen kan dessutom sänkas steglöst med scale, så att spelet håller 60 bilder per sekund.
const LEVELS = [{ dpr: 1, ms: 0, sh: 512, bloom: 0, lush: 0.6, fine: 0 }, { dpr: 1.4, ms: 0, sh: 768, bloom: 3, lush: 1, fine: 0 }, { dpr: 2, ms: 4, sh: 1024, bloom: 4, lush: 1, fine: 1 }];
const RT = (w, h, o = {}) => { const t = new T.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false, ...o }); if (!o.raw) t.texture.colorSpace = T.SRGBColorSpace; return t; };
const shCam = new T.OrthographicCamera(-4, 4, 4, -4, 1, 40), shMat = new T.ShaderMaterial({ colorWrite: false, side: T.DoubleSide, vertexShader: `void main(){
#ifdef USE_INSTANCING
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
#else
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#endif
}`, fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }' }), bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); shCam.layers.set(1);
const X = {
  T, U, SC, fbm, vnoise, hash, light, fog, shader, glow, groundTex, wearTex, softDot, canvasTex, NOISE, pass, imgMat, glassMat, KEEP, q: 1, level: LEVELS[1], scale: 1, ok: false, calls: 0,
  get part() { return once('part', () => partMat()); }, skick: { value: new T.Vector4() }, slit: { value: 0 }, get partR() { return once('partR', () => partMat(this.skick, this.slit)); }, get flora() { return once('flora', floraMat); },
  init(canvas) {
    try { this.r = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) { return false; }
    const r = this.r; r.shadowMap.enabled = false; r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.info.autoReset = false; r.setPixelRatio(1); r.setClearColor(0, 1); r.debug.checkShaderErrors = /localhost|127\./.test(location.hostname); U.wear.value = wearTex(); this.shadow(LEVELS[0].sh); this.ok = true;
    canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => location.reload()); return true;
  },
  shadow(n) { if (this.sh && this.sh.width === n) return; if (this.sh) { this.sh.depthTexture.dispose(); this.sh.dispose(); } const t = this.sh = new T.WebGLRenderTarget(n, n, { generateMipmaps: false }), d = t.depthTexture = new T.DepthTexture(n, n, T.UnsignedIntType); d.compareFunction = 515; d.magFilter = d.minFilter = T.LinearFilter; U.shT.value = d; this.r.setRenderTarget(t); this.r.clear(); this.r.setRenderTarget(null); },
  // Byter nivå. Skuggning och kanter påverkas direkt, växternas täthet när världen byggs nästa gång.
  setQ(q) { const ch = this.q !== q; this.q = q; this.level = LEVELS[q]; if (this.r) this.shadow(this.level.sh); if (ch) for (const m of lits) { if (q > 0) m.defines.SOFT = m.defines.BUMP = 1; else { delete m.defines.SOFT; delete m.defines.BUMP; } m.needsUpdate = true; } if (this.W) this.size(this.W, this.H); },
  // Ändrar bara hur stor del av ytorna som används. Kostar ingenting.
  setScale(k) { this.scale = k; if (this.fw) { this.pw = Math.max(2, Math.round(this.fw * k)); this.ph = Math.max(2, Math.round(this.fh * k)); } },
  // fw, fh: ytornas storlek. pw, ph: så mycket som ritas just nu.
  size(w, h) { this.W = w; this.H = h; const L = this.level, d = Math.min(L.dpr, G.devicePixelRatio || 1), fw = Math.max(2, Math.round(w * d)), fh = Math.max(2, Math.round(h * d)); this.asp = w / h; if (this.fw === fw && this.fh === fh && this.lv === L) return this.setScale(this.scale); this.fw = fw; this.fh = fh; this.lv = L; this.r.setSize(fw, fh, false);
    for (const t of [this.rt, this.fin, ...(this.bl || [])]) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); } this.rt = RT(fw, fh, { samples: L.ms, depthBuffer: true }); this.rt.depthTexture = new T.DepthTexture(fw, fh, T.UnsignedIntType); this.fin = RT(fw, fh, { raw: 1 }); this.bl = []; let a = fw >> 2, b = fh >> 2; for (let i = 0; i < L.bloom && b > 6; i++) { this.bl.push(RT(Math.max(2, a), Math.max(2, b))); a >>= 1; b >>= 1; } this.setScale(this.scale); },
  // Använd bara w×h av ytan t.
  view(t, w, h) { t.viewport.set(0, 0, w, h); t.scissor.set(0, 0, w, h); t.scissorTest = w < t.width || h < t.height; t.uw = w; t.uh = h; return t; },
  from(t) { part1(t.uw / t.width, t.uh / t.height, t.width, t.height); return t.texture; },
  fs(m, to) { quadM.material = m; this.r.setRenderTarget(to); this.r.render(quadS, quadC); },
  // Skugga från det som rör sig: en liten karta som följer rovern. at = [x, y, halva bredden]
  castShadow(scene, at) { const r = this.r, L = this.sh, d = U.sunD.value, k = at[2], st = 2 * k / L.width, sn = v => Math.round(v / st) * st; Object.assign(shCam, { left: -k, right: k, top: k, bottom: -k }); shCam.updateProjectionMatrix(); shCam.position.set(sn(at[0]), sn(at[1]), 0).addScaledVector(d, 20); shCam.up.set(0, 0, -1); shCam.lookAt(sn(at[0]), sn(at[1]), 0); shCam.updateMatrixWorld(); U.shM.value.copy(bias).multiply(shCam.projectionMatrix).multiply(shCam.matrixWorldInverse); scene.overrideMaterial = shMat; r.setRenderTarget(L); r.render(scene, shCam); scene.overrideMaterial = null; },
  render(scene, cam, o = {}) {
    const r = this.r, u = outU, L = this.level; r.info.reset(); u.storm.value = o.storm || 0; u.sec.value = U.time.value % 600; u.sx.value = (o.sx || 0) % 200; r.autoClear = true; if (o.sh) this.castShadow(scene, o.sh); else U.shM.value.makeScale(0, 0, 0).setPosition(9, 9, 9); r.setRenderTarget(this.view(this.rt, this.pw, this.ph)); r.render(scene, cam);
    let src = this.rt; const n = this.bl.length; for (let i = 0; i < n; i++) { const t = this.bl[i], q = 4 << i; DOWN.uniforms.t.value = this.from(src); DOWN.uniforms.px.value.set(1 / src.width, 1 / src.height); DOWN.uniforms.cut.value = i ? 0 : 0.5; this.fs(DOWN, this.view(t, Math.min(t.width, Math.max(2, Math.round(this.pw / q))), Math.min(t.height, Math.max(2, Math.round(this.ph / q))))); src = t; } r.autoClear = false; for (let i = n - 1; i > 0; i--) { UP.uniforms.t.value = this.from(this.bl[i]); UP.uniforms.px.value.set(0.75 / this.bl[i].width, 0.75 / this.bl[i].height); this.fs(UP, this.bl[i - 1]); } r.autoClear = true;
    this.ink(u, this.rt, cam, o); u.t.value = this.from(this.rt); u.b.value = n ? this.bl[0].texture : null; u.bloom.value = o.bloom ?? 0.3; u.vig.value = o.vig ?? 0.5; u.grain.value = 0.022; u.expo.value = o.expo ?? 1; u.gain.value.set(o.gain || '#fff'); u.lift.value.set(o.lift || '#000'); u.fade.value = o.fade || 0; if (o.fade) u.fadeC.value.set(o.fadeC || '#fff'); const st = u.storm.value > 0.01; if (st) { u.tS.value = stormTex(); u.dustA.value.set(o.dustA || '#9c5e34'); u.dustB.value.set(o.dustB || '#fabc7c'); }
    this.fs(OUT(n ? 1 : 0, L.fine, st ? 1 : 0), this.view(this.fin, this.pw, this.ph)); AA.uniforms.t.value = this.from(this.fin); AA.uniforms.px.value.set(1 / this.fw, 1 / this.fh); this.fs(AA, null); part1();
  },
  ink(u, rt, cam, o) { const H = rt.uh || rt.height, w = Math.max(1, H / 520) * (o.pen || 1); u.dp.value = rt.depthTexture; u.px.value.set(w / rt.width, w / rt.height); u.ink.value = o.ink ?? 0.92; u.nf.value = (cam.far - cam.near) / cam.far; u.nearD.value = cam.near; u.ang.value = 2 * Math.tan(cam.fov * Math.PI / 360) / H * w; u.inkC.value.set(o.inkC || '#1a0f1c'); u.haze.value.set(o.haze || '#6a4a5a'); },
  // Mäter hur många millisekunder en bild kostar på riktigt, genom att vänta in grafikkortet.
  bench(draw, ms = 160) { const g = this.r.getContext(), px = new Uint8Array(4), one = () => { draw(); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); }; one(); const a = []; const t0 = performance.now(); let t = t0; do { one(); const n = performance.now(); a.push(n - t); t = n; } while (t - t0 < ms && a.length < 24); a.sort((x, y) => x - y); return a[a.length >> 2]; },
  // Ritar en scen till en egen liten bild med genomskinlig bakgrund.
  still(scene, cam, w, h, expo = 1) {
    const r = this.r, a = RT(w, h, { samples: 4, depthBuffer: true }), b = RT(w, h, { raw: 1 }), u = outU; a.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); this.ink(u, a, cam, { pen: 1.6 * 520 / Math.max(h, 520) }); r.setClearColor(0, 0); r.autoClear = true; U.shM.value.makeScale(0, 0, 0).setPosition(9, 9, 9); r.setRenderTarget(a); r.render(scene, cam); u.t.value = a.texture; u.b.value = null; u.bloom.value = u.storm.value = u.vig.value = u.grain.value = u.fade.value = 0; u.expo.value = expo; u.gain.value.set('#fff'); u.lift.value.set('#000'); this.fs(OUT(0, 1), b);
    const d = new Uint8Array(w * h * 4); r.readRenderTargetPixels(b, 0, 0, w, h, d); r.setRenderTarget(null); r.setClearColor(0, 1); a.depthTexture.dispose(); a.dispose(); b.dispose(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(d.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(im, 0, 0); return c;
  },
  bake(key, w, h, fs, un = {}) { return tex('b' + key, () => { const t = RT(w, h, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); t.texture.wrapS = T.RepeatWrapping; t.texture.anisotropy = 4; const m = pass(NOISE + fs, un); this.r.autoClear = true; this.fs(m, t); this.r.setRenderTarget(null); m.dispose(); return t.texture; }); },
  // Fotograferar en hel scen till en bild som sedan kan visas som en vanlig yta.
  photo(key, w, h, scene, cam) { return tex('f' + key, () => { const t = RT(w, h, { samples: 4, depthBuffer: true, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); t.texture.anisotropy = 4; this.r.autoClear = true; this.r.setRenderTarget(t); this.r.render(scene, cam); this.r.setRenderTarget(null); return t.texture; }); }
};

// ---------- himlakroppar, bakade en gång och sedan vanliga klot ----------
const SPH = 'varying vec2 vUv; vec3 P(){ float a = vUv.x * 6.28318, b = (vUv.y - 0.5) * 3.14159; return vec3(cos(b) * cos(a), sin(b), cos(b) * sin(a)); }';
// Gasjättar: samma band i olika färger.
const gas = (a, b, c, d) => SPH + `void main(){ vec3 p = P(); float y = p.y; float w = fb(p * vec3(3.0, 8.0, 3.0) + 2.0) - 0.5, w2 = fb(p * vec3(8.0, 24.0, 8.0) + w * 3.0) - 0.5, b = y * 8.0 + w * 0.8 + w2 * 0.5, s = 0.5 + 0.5 * sin(b * 2.0), s2 = 0.5 + 0.5 * sin(b * 5.1 + 1.0); vec3 c = mix(${a}, ${b}, s); c = mix(c, ${c}, s2 * 0.35); c = mix(c, ${d}, smoothstep(0.55, 0.95, s) * 0.5); gl_FragColor = vec4(c, 0.0); }`;
const BODY = {
  gasen: gas('vec3(0.1, 0.36, 0.5)', 'vec3(0.36, 0.72, 0.72)', 'vec3(0.2, 0.24, 0.56)', 'vec3(0.8, 0.95, 0.86)'), saturn: gas('vec3(0.72, 0.5, 0.26)', 'vec3(0.95, 0.8, 0.52)', 'vec3(0.6, 0.42, 0.28)', 'vec3(1.0, 0.93, 0.76)'),
  earth: SPH + `void main(){ vec3 p = P(); float w = fb(p * 2.0 + 3.0), h = fb(p * 2.4 + w * 1.4 + 1.3); float land = smoothstep(0.5, 0.53, h); float lat = abs(p.y); vec3 sea = mix(vec3(0.01, 0.055, 0.2), vec3(0.02, 0.2, 0.42), smoothstep(0.36, 0.5, h)); vec3 g = mix(vec3(0.05, 0.16, 0.04), vec3(0.42, 0.31, 0.14), smoothstep(0.4, 0.62, fb(p * 5.0 + 7.0))); g = mix(g, vec3(0.16, 0.12, 0.07), smoothstep(0.6, 0.72, h)); vec3 c = mix(sea, g, land); c = mix(c, vec3(0.85, 0.9, 0.95), smoothstep(0.78, 0.9, lat + 0.18 * (h - 0.5)));
    vec3 q = p * 3.2; q += 0.9 * vec3(fb(q + 1.0), fb(q + 5.0), fb(q + 9.0)); float cl = smoothstep(0.47, 0.72, fb(q * vec3(1.0, 1.9, 1.0) + 4.0)); c = mix(c, vec3(0.92, 0.95, 1.0), cl * 0.92); gl_FragColor = vec4(c, 1.0 - land); }`,
  jupiter: SPH + `void main(){ vec3 p = P(); float y = p.y; vec3 q = p * vec3(3.0, 9.0, 3.0); float w = fb(q + 2.0) - 0.5, w2 = fb(p * vec3(8.0, 26.0, 8.0) + w * 3.0) - 0.5; float b = y * 9.0 + w * 1.1 + w2 * 0.55; float s = 0.5 + 0.5 * sin(b * 2.0), s2 = 0.5 + 0.5 * sin(b * 4.7 + 1.0); vec3 c = mix(vec3(0.62, 0.32, 0.16), vec3(0.95, 0.82, 0.62), s); c = mix(c, vec3(0.42, 0.18, 0.09), s2 * 0.32); c = mix(c, vec3(0.98, 0.93, 0.83), smoothstep(0.55, 0.9, s) * 0.45); c = mix(c, vec3(0.38, 0.4, 0.44), smoothstep(0.72, 1.0, abs(y)) * 0.7);
    vec2 e = vec2(atan(p.z, p.x) - 1.55, y + 0.36) / vec2(0.36, 0.13); float r = length(e), a = atan(e.y, e.x); float sw = fb(vec3(r * 5.0, a * 1.2 + r * 5.0, 3.0)); c = mix(c, mix(vec3(0.62, 0.16, 0.07), vec3(0.86, 0.42, 0.22), sw), smoothstep(1.05, 0.82, r)); c = mix(c, vec3(0.97, 0.9, 0.78), smoothstep(0.25, 0.0, abs(r - 1.12)) * 0.6); gl_FragColor = vec4(c, 0.0); }`,
  moon: SPH + `float cr(vec3 p, float s, out float ray){ vec3 i = floor(p * s), f = fract(p * s); float m = 0.0; ray = 0.0; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 g = vec3(x, y, z), o = vec3(h3(i + g), h3(i + g + 7.3), h3(i + g + 3.1)); float r = 0.12 + 0.3 * h3(i + g + 9.7); float d = length(g + o - f) / r; if (d < 1.5) m += d < 1.0 ? -(1.0 - d * d) * 0.6 + 0.25 * d : 0.25 * (1.5 - d) * 2.0; } return m; } void main(){ vec3 p = P(); float r; float h = cr(p, 2.6, r) * 1.0 + cr(p + 4.0, 6.0, r) * 0.6 + cr(p + 9.0, 14.0, r) * 0.35; float m = smoothstep(0.46, 0.58, fb(p * 1.7 + 5.0)); vec3 c = mix(vec3(0.5, 0.46, 0.53), vec3(0.23, 0.2, 0.29), m * 0.85) * (0.8 + 0.35 * h + 0.35 * (fb(p * 12.0) - 0.4)); gl_FragColor = vec4(max(c, 0.03), 0.0); }`,
  mars: SPH + `void main(){ vec3 p = P(); float a = fb(p * 2.2 + 2.0), b = fb(p * 6.0 + a * 3.0); vec3 c = mix(vec3(0.62, 0.23, 0.09), vec3(0.86, 0.46, 0.22), a * 1.3 - 0.1); c = mix(c, vec3(0.2, 0.075, 0.05), smoothstep(0.52, 0.68, fb(p * 1.9 + 9.0 + b * 0.5)) * 0.85); c *= 0.75 + 0.5 * b; float v = abs(p.y + 0.12 + 0.12 * (fb(p * 3.0 + 1.0) - 0.5)); c *= 1.0 - 0.5 * smoothstep(0.035, 0.0, v) * smoothstep(0.1, 0.5, p.z); c = mix(c, vec3(0.95, 0.92, 0.9), smoothstep(0.88, 0.93, abs(p.y) + 0.12 * (b - 0.5))); gl_FragColor = vec4(c, 0.0); }`,
  europa: SPH + `float ln(vec3 p, float s, float k){ float v = fb(p * s + k); return smoothstep(0.018, 0.0, abs(v - 0.5)); } void main(){ vec3 p = P(); float a = fb(p * 3.0 + 2.0); vec3 c = mix(vec3(0.62, 0.74, 0.78), vec3(0.93, 0.95, 0.92), a * 1.4 - 0.1); c = mix(c, vec3(0.6, 0.4, 0.26), smoothstep(0.5, 0.75, fb(p * 1.8 + 6.0)) * 0.55); float l = 0.0; for (int i = 0; i < 5; i++) { float f = float(i); vec3 n = normalize(vec3(sin(f * 2.4), cos(f * 1.7), sin(f * 3.9 + 1.0))); float d = dot(p, n) - 0.4 * sin(f * 5.0) + 0.09 * (fb(p * 4.0 + f) - 0.5); l = max(l, smoothstep(0.016, 0.002, abs(d))); } l = max(l, ln(p, 2.2, 3.0) * 0.8); l = max(l, ln(p, 4.0, 8.0) * 0.6); c = mix(c, vec3(0.42, 0.17, 0.09), l * 0.8); gl_FragColor = vec4(c, 0.0); }`,
  io: SPH + `void main(){ vec3 p = P(); float a = fb(p * 2.6 + 2.0), b = fb(p * 7.0 + a * 2.0); vec3 c = mix(vec3(0.62, 0.36, 0.05), vec3(0.8, 0.6, 0.2), a * 1.5 - 0.2); c = mix(c, vec3(0.45, 0.13, 0.04), smoothstep(0.52, 0.7, fb(p * 2.1 + 8.0))); c = mix(c, vec3(0.8, 0.76, 0.55), smoothstep(0.6, 0.76, fb(p * 2.9 + 13.0)) * 0.6); c *= 0.7 + 0.6 * b; float g = 0.0;
    for (int i = 0; i < 9; i++) { float f = float(i); vec3 n = normalize(vec3(sin(f * 2.4), cos(f * 1.9) * 0.8, sin(f * 4.1 + 1.0))); float d = length(p - n) + 0.05 * (b - 0.5), r = 0.09 + 0.05 * sin(f * 3.0); c = mix(c, vec3(0.5, 0.13, 0.05), smoothstep(r * 2.1, r, d) * 0.7); c = mix(c, vec3(0.06, 0.03, 0.03), smoothstep(r, r * 0.7, d)); g = max(g, smoothstep(r * 0.6, r * 0.1, d)); } c = mix(c, vec3(1.0, 0.36, 0.04), g); float v = smoothstep(0.02, 0.0, abs(fb(p * 3.4 + 20.0) - 0.5)) * smoothstep(0.5, 0.65, a); c = mix(c, vec3(1.0, 0.4, 0.06), v * 0.8); gl_FragColor = vec4(c, 0.0); }`,
  djungel: SPH + `void main(){ vec3 p = P(); float w = fb(p * 2.2 + 11.0), h = fb(p * 2.7 + w * 1.5 + 4.0), land = smoothstep(0.42, 0.45, h); vec3 sea = mix(vec3(0.01, 0.16, 0.2), vec3(0.05, 0.46, 0.44), smoothstep(0.3, 0.43, h)), g = mix(vec3(0.05, 0.3, 0.1), vec3(0.32, 0.6, 0.14), fb(p * 6.0 + 2.0) * 1.4 - 0.2); g = mix(g, vec3(0.42, 0.16, 0.42), smoothstep(0.55, 0.7, fb(p * 4.0 + 17.0)) * 0.75); g *= 0.7 + 0.6 * fb(p * 15.0); vec3 c = mix(sea, g, land), q = p * 2.8; q += 0.8 * vec3(fb(q + 1.0), fb(q + 5.0), fb(q + 9.0)); c = mix(c, vec3(0.86, 0.97, 0.9), smoothstep(0.5, 0.74, fb(q * vec3(1.0, 1.8, 1.0) + 2.0)) * 0.85); gl_FragColor = vec4(c, 1.0 - land); }`,
  titan: SPH + `void main(){ vec3 p = P(); float a = fb(p * vec3(2.0, 4.0, 2.0) + 3.0), b = fb(p * 5.0 + a * 2.0); vec3 c = mix(vec3(0.72, 0.42, 0.12), vec3(0.93, 0.66, 0.26), a * 1.4 - 0.15); c = mix(c, vec3(0.42, 0.22, 0.1), smoothstep(0.52, 0.72, fb(p * 1.8 + 7.0)) * 0.7); float s = smoothstep(0.56, 0.62, fb(p * 3.0 + 21.0)) * smoothstep(0.15, 0.6, p.y); c = mix(c, vec3(0.03, 0.17, 0.2), s); c = mix(c, vec3(0.97, 0.78, 0.44), smoothstep(0.45, 0.8, fb(p * vec3(1.5, 6.0, 1.5) + b)) * 0.4 * (1.0 - s)); gl_FragColor = vec4(c, s); }`,
  balte: SPH + `void main(){ vec3 p = P(); float h = 0.0; for (int k = 0; k < 2; k++) { float s = k == 0 ? 2.4 : 6.0; vec3 i = floor(p * s), f = fract(p * s); for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 g = vec3(x, y, z), o = vec3(h3(i + g), h3(i + g + 7.3), h3(i + g + 3.1)); float r = 0.2 + 0.3 * h3(i + g + 9.7), d = length(g + o - f) / r; if (d < 1.4) h += d < 1.0 ? -(1.0 - d * d) * 0.7 + 0.2 * d : 0.5 * (1.4 - d); } } float a = fb(p * 3.0 + 6.0); vec3 c = mix(vec3(0.24, 0.23, 0.33), vec3(0.5, 0.44, 0.5), a) * (0.85 + 0.4 * h); float m = smoothstep(0.55, 0.58, fb(p * 2.2 + 31.0)); vec2 q = vUv * vec2(26.0, 13.0), e = abs(fract(q) - 0.5); vec3 st = mix(vec3(0.46, 0.27, 0.13), vec3(0.4, 0.46, 0.54), h3(vec3(floor(q), 2.0))) * (1.0 - 0.6 * step(0.43, max(e.x, e.y))); c = mix(c, st, m); float li = step(0.9, h3(vec3(floor(q * 2.0), 5.0))) * m * smoothstep(0.3, 0.1, length(fract(q * 2.0) - 0.5)); c = mix(c, vec3(1.0, 0.85, 0.4), li); gl_FragColor = vec4(max(c, 0.03), 0.0); }`
};
const ATM = { gasen: ['#7affe0', 0.5, 1.015], saturn: ['#ffdca0', 0.3, 1.012], earth: ['#5fa8ff', 1.5, 1.045], jupiter: ['#ffcf9a', 0.35, 1.012], moon: ['#cbb8ff', 0.1, 1.01], mars: ['#ff9a5c', 0.6, 1.025], europa: ['#9ff0ff', 0.5, 1.02], io: ['#ff9a3a', 0.5, 1.02], djungel: ['#6affb0', 1.0, 1.035], titan: ['#ffb04a', 1.7, 1.06], balte: ['#a08aff', 0.12, 1.01] };
X.body = (id, r, sun, q = 1) => { // ett klot med dag, natt och atmosfär
  const g = new T.Group(), at = ATM[id], map = X.bake('p' + id, q > 1 ? 1024 : 512, q > 1 ? 512 : 256, BODY[id]), un = { t: { value: map }, sun: { value: sun.clone().normalize() }, at: { value: new T.Color(at[0]).multiplyScalar(at[1]) }, dim: { value: 1 } };
  const vs = 'varying vec3 vN, vV; varying vec2 vUv; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }';
  const m = new T.Mesh(new T.SphereGeometry(r, 48, 30), glow({ transparent: false, depthWrite: true, blending: 0, uniforms: un, vertexShader: vs, fragmentShader: 'uniform sampler2D t; uniform vec3 sun, at; uniform float dim; varying vec3 vN, vV; varying vec2 vUv; void main(){ vec3 n = normalize(vN), v = normalize(vV); vec4 c = texture2D(t, vec2(vUv.x, vUv.y)); float e = 0.0; vec2 px = vec2(1.0 / 1024.0, 1.0 / 512.0); float l = dot(c.rgb, vec3(0.33)), dx = dot(texture2D(t, vUv + vec2(px.x * 2.0, 0.0)).rgb, vec3(0.33)) - l, dy = dot(texture2D(t, vUv + vec2(0.0, px.y * 2.0)).rgb, vec3(0.33)) - l; float d = dot(n, sun) - dx * 1.6 + dy * 0.8; float k = smoothstep(-0.08, 0.75, d); vec3 o = c.rgb * (k * 1.9 + 0.018); vec3 h = normalize(sun + v); o += c.a * pow(max(dot(n, h), 0.0), 40.0) * 0.9 * vec3(1.0, 0.9, 0.7) * step(0.01, k); float f = pow(1.0 - max(dot(n, v), 0.0), 2.6); o += at * f * smoothstep(-0.25, 0.5, dot(n, sun)); gl_FragColor = vec4(o * dim, 1.0); }' })); g.add(m); g.userData = { ball: m, un };
  const h = new T.Mesh(new T.SphereGeometry(r * (at[2] * 1.06), 40, 24), glow({ uniforms: { ...un, k: { value: 1 } }, vertexShader: vs, side: T.BackSide, blending: T.AdditiveBlending, fragmentShader: 'uniform vec3 sun, at; uniform float dim; varying vec3 vN, vV; void main(){ float d = max(dot(normalize(vN), -normalize(vV)), 0.0); float f = pow(d * 2.6, 3.0) * 0.55; gl_FragColor = vec4(at * min(f, 0.8) * smoothstep(-0.45, 0.6, dot(normalize(vN), sun)) * dim, 1.0); }' })); g.add(h); return g;
};
MS.gfx = X;
})(globalThis);
