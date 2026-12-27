// Vehicles, people, trees, textures: everything is made in code, no downloaded models.
import * as T from './lib/three.module.js';
export let seed = 7;
export const setSeed = s => { seed = s; };
export const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export const rr = (a, b) => a + (b - a) * R();
export const pick = a => a[Math.floor(R() * a.length)];
export function cv(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
export function tex(c, rep) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
const FN = '"Nirmala UI","Segoe UI",sans-serif';

// ---- geometry helpers with vertex colours -------------------------------------------------
const col = new T.Color();
export function paint(g, c) { if (g.index) g = g.toNonIndexed(); col.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }
export function merge(L) { let n = 0; L.forEach(g => n += g.attributes.position.count); const o = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) { if (!L.every(g => g.attributes[k])) continue; const a = new Float32Array(n * s); let p = 0; for (const g of L) { a.set(g.attributes[k].array, p); p += g.attributes[k].array.length; } o.setAttribute(k, new T.BufferAttribute(a, s)); } return o; }
const mv = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
const box = (w, h, d, x, y, z, c, r) => paint(mv(new T.BoxGeometry(w, h, d), x, y, z, ...(r || [])), c);
const cyl = (r, l, x, y, z, c, ax = 'x', r2 = r, sg = 18) => { const g = new T.CylinderGeometry(r2, r, l, sg); if (ax == 'x') g.rotateZ(Math.PI / 2); if (ax == 'z') g.rotateX(Math.PI / 2); return paint(g.translate(x, y, z), c); };
const sph = (r, x, y, z, c, sx = 1, sy = 1, sz = 1) => paint(new T.SphereGeometry(r, 18, 14).scale(sx, sy, sz).translate(x, y, z), c);
const cap = (r, l, x, y, z, c, rot) => paint(mv(new T.CapsuleGeometry(r, l, 5, 12), x, y, z, ...(rot || [])), c);
// side profile (z forward = -z, y up) pushed out to a width, soft edges
function prof(pts, w, c, bev = .06) { const s = new T.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); const g = new T.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 6 }); g.rotateY(-Math.PI / 2); g.translate(w / 2 - bev, 0, 0); return paint(g, c); }
function wheel(x, z, r, w = .2) { return [cyl(r, w, x, r, z, '#15161a', 'x', r, 22), cyl(r * .58, w + .02, x, r, z, '#9aa0a8', 'x', r * .58, 16), cyl(r * .2, w + .05, x, r, z, '#33363c')]; }

export const bodyMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .25, envMapIntensity: .9 });
export const mattMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0 });
export const glassMat = new T.MeshStandardMaterial({ color: '#10181f', roughness: .08, metalness: .6, envMapIntensity: 1.5 });
export const tailMat = new T.MeshBasicMaterial({ color: '#ff2a1c' }), headMat = new T.MeshBasicMaterial({ color: '#fff3cf' });
function grp(body, glass, extra = [], matt) { const g = new T.Group(); const a = new T.Mesh(merge(body), bodyMat); a.castShadow = true; g.add(a); if (matt) { const m = new T.Mesh(merge(matt), mattMat); m.castShadow = true; g.add(m); } if (glass && glass.length) g.add(new T.Mesh(merge(glass), glassMat)); extra.forEach(e => g.add(e)); return g; }
const lite = (w, h, x, y, z, m, back) => { const q = new T.Mesh(new T.PlaneGeometry(w, h), m); q.position.set(x, y, z); if (!back) q.rotation.y = Math.PI; return q; };
function label(txt, w, h, x, y, z, { bg = '#fff', fg = '#111', back = true, fs = .62, ry } = {}) { const c = cv(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let z0 = H * fs; do { g.font = `800 ${z0}px ${FN}`; z0 -= 2; } while (g.measureText(txt).width > W * .92 && z0 > 8); g.fillText(txt, W / 2, H / 2 + H * .04); }); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex(c), roughness: .6 })); m.position.set(x, y, z); m.rotation.y = ry !== undefined ? ry : back ? 0 : Math.PI; return m; }
const plate = (code, y, z, yellow) => label(`${code} PK 2027`, .52, .13, 0, y, z, { bg: yellow ? '#f4c414' : '#fff', fs: .74 });

// ---- vehicles. Forward is -z. z=0 is the middle ------------------------------------------
export function car(c, code, suv) {
  const h = suv ? .22 : 0, L = suv ? 2.05 : 1.9, w = 1.72;
  const lower = [[-L, .38], [-L, .72 + h * .6], [-L + .12, .84 + h * .7], [-.95, .98 + h * .8], [L - .35, 1.02 + h * .8], [L, .92 + h * .8], [L, .36], [L - .1, .28], [-L + .1, .28]];
  const cab = suv ? [[-1.0, 1.1], [-.42, 1.62], [.1, 1.72], [1.5, 1.7], [1.86, 1.1]] : [[-1.0, .96], [-.3, 1.4], [.25, 1.48], [.95, 1.44], [1.55, 1.0]];
  const b = [prof(lower, w, c, .1), prof(cab.map(([z, y]) => [z * .93 + .02, y + .03]), w - .32, c, .07)];
  const g = [prof(cab.map(([z, y]) => [z * 1.0, y - .07]), w - .2, '#0', .04)];
  b.push(box(w - .3, .14, .06, 0, .5, -L - .06, '#1a1c20'), box(w - .1, .16, .1, 0, .42, L + .05, '#1d1f24'), box(.16, .1, .2, -w / 2 - .06, 1.05 + h, -.75, c), box(.16, .1, .2, w / 2 + .06, 1.05 + h, -.75, c));
  for (const x of [-w / 2 + .06, w / 2 - .06]) for (const z of [-L + .62, L - .6]) b.push(...wheel(x, z, suv ? .36 : .31));
  const y = .8 + h * .7;
  return Object.assign(grp(b, g, [lite(.34, .16, -.62, y, L + .105, tailMat, 1), lite(.34, .16, .62, y, L + .105, tailMat, 1), lite(.32, .15, -.58, y - .06, -L - .105, headMat), lite(.32, .15, .58, y - .06, -L - .105, headMat), plate(code, .58, L + .11)]), { hw: .95, hl: L + .1 });
}
export function auto(code, top = '#f2c21a', low = '#1c8a45') {
  const b = [prof([[-1.3, .42], [-1.22, .95], [-1.05, 1.02], [-1.0, .42]], .72, low, .06), prof([[-1.02, .4], [-1.02, .5], [.2, .5], [.2, .98], [1.2, .98], [1.25, .4]], 1.3, low, .05), prof([[-1.12, 1.62], [-.95, 1.78], [1.1, 1.8], [1.26, 1.62], [1.26, 1.55], [-1.12, 1.55]], 1.34, top, .06), prof([[1.02, .96], [1.02, 1.6], [1.27, 1.6], [1.3, .96]], 1.3, top, .04)];
  for (const x of [-.6, .6]) b.push(box(.05, .85, .05, x, 1.24, -.98, '#222'), box(.05, .7, .05, x, 1.28, .2, '#222'));
  b.push(box(1.1, .12, .5, 0, .72, .55, '#26262c'), box(1.1, .5, .12, 0, 1.0, .85, '#2c2c34'), cap(.17, .34, 0, 1.02, -.18, '#b58a4c'), sph(.13, 0, 1.4, -.2, '#8a5a3a'), box(.5, .2, .3, 0, .45, 1.4, '#17181b'));
  b.push(...wheel(0, -1.12, .22, .12), ...wheel(-.55, .85, .22, .14), ...wheel(.55, .85, .22, .14));
  const g = [box(1.12, .5, .03, 0, 1.3, -1.06, '#0', [-.2, 0, 0]), box(.62, .26, .03, 0, 1.36, 1.31, '#0')];
  return Object.assign(grp(b, g, [lite(.13, .13, -.52, .8, 1.31, tailMat, 1), lite(.13, .13, .52, .8, 1.31, tailMat, 1), lite(.2, .2, 0, .86, -1.27, headMat), plate(code, .62, 1.32, 1), label(pick(['धीरे चलो', 'माँ का आशीर्वाद', 'फिर मिलेंगे', 'शुभ यात्रा', 'HORN PLEASE']), .95, .2, 0, 1.12, 1.325, { bg: top, fg: '#1a1a1a' })]), { hw: .72, hl: 1.4 });
}
export function erick(code) {
  const c = pick(['#c5262c', '#1d62b8', '#1b8f86', '#7b2d9b']); const b = [prof([[-1.35, .4], [-1.25, 1.0], [-1.05, 1.05], [-1.0, .4]], .7, c, .05), prof([[-1.05, .38], [-1.05, .5], [1.35, .5], [1.35, .38]], 1.05, c, .03), prof([[-1.3, 1.82], [-1.2, 1.9], [1.35, 1.9], [1.42, 1.82]], 1.12, c, .04)];
  for (const x of [-.5, .5]) for (const z of [-1.1, -.25, 1.28]) b.push(box(.035, 1.35, .035, x, 1.15, z, '#c8ccd2'));
  b.push(box(.95, .1, .4, 0, .78, .15, '#32343c'), box(.95, .1, .4, 0, .78, 1.02, '#32343c'), box(.95, .45, .08, 0, 1.02, 1.26, '#3a3d46'), cap(.17, .32, 0, 1.05, -.5, '#e0e0e0'), sph(.13, 0, 1.42, -.5, '#7d5236'), cap(.17, .3, -.22, 1.06, .95, '#d94f70'), sph(.12, -.22, 1.42, .95, '#8d6244'), cap(.17, .3, .24, 1.06, .95, '#3a7fc2'), sph(.12, .24, 1.42, .95, '#7a4f36'));
  b.push(...wheel(0, -1.15, .23, .1), ...wheel(-.46, .85, .23, .1), ...wheel(.46, .85, .23, .1));
  return Object.assign(grp(b, [box(.9, .55, .02, 0, 1.4, -1.2, '#0')], [lite(.12, .12, -.42, .62, 1.41, tailMat, 1), lite(.12, .12, .42, .62, 1.41, tailMat, 1), lite(.18, .18, 0, .9, -1.31, headMat), plate(code, .46, 1.42, 1)]), { hw: .6, hl: 1.45 });
}
export function bus(code, txt, c = '#e8751a', c2 = '#f6efe2') {
  const L = 5.2, w = 2.45; const b = [prof([[-L, .5], [-L, 1.3], [L, 1.3], [L, .5]], w, c, .08), prof([[-L, 1.25], [-L + .1, 2.95], [-L + .4, 3.12], [L - .15, 3.12], [L, 2.95], [L, 1.25]], w, c2, .1), box(w + .02, .12, L * 2, 0, 1.36, 0, '#8a2a12')];
  for (const x of [-w / 2 + .1, w / 2 - .1]) for (const z of [-L + 1.5, L - 1.7]) b.push(...wheel(x, z, .48, .3));
  b.push(box(w + .04, .24, .14, 0, .5, L + .06, '#22242a'));
  const g = []; for (let z = -L + .9; z < L - .8; z += 1.12) for (const s of [-1, 1]) g.push(box(.03, .8, .96, s * (w / 2 + .012), 2.05, z + .4, '#0')); g.push(box(w - .34, 1.05, .04, 0, 2.0, -L - .05, '#0'), box(w - .7, .75, .04, 0, 2.2, L + .02, '#0'));
  return Object.assign(grp(b, g, [lite(.26, .4, -1, 1.05, L + .1, tailMat, 1), lite(.26, .4, 1, 1.05, L + .1, tailMat, 1), lite(.32, .24, -.88, .9, -L - .1, headMat), lite(.32, .24, .88, .9, -L - .1, headMat), label(txt, 1.75, .28, 0, 2.8, L + .13, { bg: '#1c1c1c', fg: '#ffb020' }), label('कृपया दूरी बनाए रखें', 1.7, .24, 0, 1.55, L + .13, { bg: c2, fg: '#8a2a12' }), plate(code, .78, L + .15, 1), label(txt, 1.7, .3, 0, 2.82, -L - .14, { bg: '#1c1c1c', fg: '#ffb020', back: false })]), { hw: 1.3, hl: L + .15 });
}
export function bike(code, shirt, two) {
  const c = pick(['#b21f27', '#1b3f8f', '#22262e', '#2a7a68', '#d8d8dc']), m = pick(['#1c1f26', '#c22', '#e9e9ec', '#274b9c']);
  const b = [prof([[-.72, .5], [-.66, 1.0], [-.5, 1.02], [-.42, .42], [.05, .36], [.12, .74], [.8, .78], [.92, .62], [.6, .34], [-.5, .3]], .34, c, .07), box(.28, .1, .72, 0, .83, .36, '#17181c'), box(.72, .05, .05, 0, 1.08, -.55, '#1b1c20'), ...wheel(0, -.78, .25, .1), ...wheel(0, .66, .25, .11), box(.05, .02, .16, -.42, 1.28, -.5, '#111'), box(.05, .02, .16, .42, 1.28, -.5, '#111')];
  const p = [cap(.2, .36, 0, 1.24, .2, shirt, [-.08, 0, 0]), sph(.155, 0, 1.72, .14, m, 1, 1.02, 1.12), box(.24, .08, .05, 0, 1.7, -.02, '#0b0d12'), cap(.075, .42, -.22, 1.24, -.14, shirt, [1.05, 0, .1]), cap(.075, .42, .22, 1.24, -.14, shirt, [1.05, 0, -.1]), cap(.1, .4, -.15, .82, .02, '#2b3550', [1.35, 0, 0]), cap(.1, .4, .15, .82, .02, '#2b3550', [1.35, 0, 0]), cap(.08, .32, -.16, .52, -.24, '#2b3550'), cap(.08, .32, .16, .52, -.24, '#2b3550')];
  if (two) p.push(cap(.19, .34, 0, 1.28, .62, pick(['#d3497a', '#e6a21c', '#5a3fa6'])), sph(.13, 0, 1.68, .6, '#3a2418'), sph(.115, 0, 1.66, .56, '#9b6a48'));
  return Object.assign(grp(b, null, [lite(.16, .09, 0, .7, .97, tailMat, 1), lite(.2, .14, 0, .92, -.75, headMat), plate(code, .55, .96)], p), { hw: .42, hl: .95 });
}
export function truck(code) {
  const c = pick(['#d8501c', '#1f5fae', '#d6a312']); const b = [prof([[-3.2, .6], [-3.2, 1.5], [-3.0, 2.4], [-1.8, 2.45], [-1.8, .6]], 2.1, c, .08), prof([[-1.7, .8], [-1.7, 2.3], [3.2, 2.3], [3.2, .8]], 2.2, '#8d5b2e', .03), box(2.2, .12, 5, 0, 2.36, .75, c), box(2.24, .1, 5, 0, 1.4, .75, c)];
  for (const x of [-.95, .95]) for (const z of [-2.4, 1.5, 2.5]) b.push(...wheel(x, z, .46, .28));
  return Object.assign(grp(b, [box(1.8, .75, .04, 0, 2.0, -3.18, '#0', [-.2, 0, 0])], [label('HORN  OK  PLEASE', 2.0, .36, 0, 1.95, 3.24, { bg: '#f3c51f', fg: '#b3151b' }), label('देखो मगर प्यार से', 2.0, .26, 0, 1.12, 3.24, { bg: '#1a1a1a', fg: '#ffd34a' }), lite(.2, .2, -.9, .78, 3.25, tailMat, 1), lite(.2, .2, .9, .78, 3.25, tailMat, 1), lite(.26, .22, -.8, 1.0, -3.3, headMat), lite(.26, .22, .8, 1.0, -3.3, headMat), plate(code, .62, 3.25, 1)]), { hw: 1.15, hl: 3.35 });
}
export function cow() { const c = pick(['#e9e2d4', '#7a5236', '#d9c7a8', '#3b322d']); const b = [cap(.36, .95, 0, 1.02, 0, c, [Math.PI / 2, 0, 0]), sph(.2, 0, 1.42, -.72, c, .9, 1.4, 1), cap(.12, .3, 0, 1.42, -.98, c, [1.1, 0, 0]), sph(.24, 0, 1.38, -.42, c), cyl(.025, .26, -.13, 1.72, -.78, '#d8c9a4', 'y', .008), cyl(.025, .26, .13, 1.72, -.78, '#d8c9a4', 'y', .008), cap(.03, .6, 0, .95, .84, c), box(.24, .04, .1, -.25, 1.54, -.76, c), box(.24, .04, .1, .25, 1.54, -.76, c)]; for (const x of [-.2, .2]) for (const z of [-.45, .45]) b.push(cap(.075, .62, x, .38, z, c)); return Object.assign(grp([box(.01, .01, .01, 0, 0, 0, c)], null, [], b), { hw: .45, hl: 1 }); }
export function person() { const s = pick(['#c8433a', '#2f6fb3', '#e4e0d5', '#e3a51e', '#3b8f5a', '#7b4aa8', '#e06b9a']), p = pick(['#2a3047', '#4b4238', '#1d1f24', '#8a8f98']), k = pick(['#8a5a3c', '#a87350', '#6f4630']); const saree = R() < .35; const m = saree ? [paint(new T.ConeGeometry(.3, 1.0, 14).translate(0, .52, 0), s), cap(.17, .3, 0, 1.15, 0, s), sph(.125, 0, 1.56, 0, k), sph(.14, 0, 1.6, .04, '#1a1210')] : [cap(.19, .36, 0, 1.17, 0, s), sph(.12, 0, 1.6, 0, k), sph(.125, 0, 1.65, .025, '#17110e'), cap(.065, .4, -.25, 1.12, 0, s, [0, 0, -.1]), cap(.065, .4, .25, 1.12, 0, s, [0, 0, .1])]; const g = grp([box(.01, .01, .01, 0, 0, 0, s)], null, [], m); g.legs = []; if (!saree) for (const x of [-.09, .09]) { const l = new T.Mesh(merge([cap(.08, .6, 0, -.36, 0, p), box(.11, .07, .24, 0, -.72, -.05, '#2a1c14')]), mattMat); l.position.set(x, .76, 0); l.castShadow = true; g.add(l); g.legs.push(l); } return g; }
export function cart() { const c = pick([['चाय', '#c4452c'], ['गोलगप्पे', '#2f7f5c'], ['मोमोज़', '#d63a5a'], ['जूस', '#e58a18'], ['छोले कुलचे', '#30589e'], ['फल', '#4c8f2e']]); const b = [box(1.7, .1, .95, 0, .85, 0, '#7a4f2a'), box(1.7, .4, .04, 0, .65, .48, c[1]), box(1.7, .4, .04, 0, .65, -.48, c[1]), cyl(.03, 1.6, 0, 1.6, 0, '#ddd', 'y'), paint(new T.ConeGeometry(1.35, .42, 8).translate(0, 2.5, 0), c[1]), ...wheel(-.75, .42, .3, .06), ...wheel(.75, .42, .3, .06), ...wheel(-.75, -.42, .3, .06), ...wheel(.75, -.42, .3, .06)]; for (let i = 0; i < 12; i++) b.push(sph(.09, -.65 + (i % 6) * .25, .98, i < 6 ? -.2 : .15, pick(['#e8622a', '#e4b81e', '#7db13a', '#c92f2f']))); return Object.assign(grp([b[0]], null, [label(c[0], 1.5, .36, 0, .66, .51, { bg: '#fff6d8', fg: c[1] }), label(c[0], 1.5, .36, 0, .66, -.51, { bg: '#fff6d8', fg: c[1], back: false })], b), {}); }

// ---- tree: leaf cards round a crown, light comes softly from outside ---------------------
export function treeGeo(kind) {
  const L = [], T0 = []; const h = kind == 2 ? 6.2 : rr(2.6, 3.4); T0.push(cyl(.2, h, 0, h / 2, 0, '#5b4634', 'y', .12, 8));
  if (kind == 2) { for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, g = new T.PlaneGeometry(.95, 2.9, 1, 4); const p = g.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j) + 1.45; p.setZ(j, -y * y * .16); p.setY(j, y); } g.rotateX(-1.05 - (i % 2) * .4); g.rotateY(a); g.translate(0, h, 0); L.push(g); } }
  else { const n = 34, rx = kind ? 2.5 : 1.9, ry = kind ? 1.7 : 2.3; for (let i = 0; i < n; i++) { const u = rr(-.75, 1), a = rr(0, 6.283), q = Math.sqrt(1 - u * u * .9) * rr(.55, 1); const x = Math.cos(a) * q * rx, y = u * ry * rr(.7, 1), z = Math.sin(a) * q * rx, s = rr(1.5, 2.3); const g = new T.PlaneGeometry(s, s); g.rotateZ(rr(0, 6)); g.rotateX(rr(-1, 1)); g.rotateY(rr(0, 6.283)); g.translate(x, h + ry * .75 + y, z); L.push(g); } for (let i = 0; i < 4; i++) T0.push(paint(mv(new T.CylinderGeometry(.04, .09, 1.9, 6), Math.cos(i * 1.6) * .5, h + .6, Math.sin(i * 1.6) * .5, Math.sin(i * 1.6) * .6, 0, -Math.cos(i * 1.6) * .6), '#5b4634')); }
  const cy = h + (kind == 2 ? 0 : 1.2); L.forEach((g, i) => { L[i] = g = g.toNonIndexed(); const p = g.attributes.position, nn = g.attributes.normal, c = new Float32Array(p.count * 3); const s = rr(.75, 1.1); for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j) - cy, z = p.getZ(j), l = Math.hypot(x, y, z) || 1; nn.setXYZ(j, x / l, y / l * .7 + .4, z / l); const k = s * (.62 + .38 * Math.min(1, (y + 2.2) / 4)); c.set([k, k, k], j * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); });
  return [merge(T0), merge(L)];
}
export const leafTex = palm => tex(cv(256, 256, (g, W) => { if (palm) { for (let i = 0; i < 46; i++) { const y = 250 - i * 5.3; for (const s of [-1, 1]) { g.strokeStyle = pick(['#4d7a33', '#5f8f3b', '#3c6428']); g.lineWidth = 5; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * 60, y - 14, 128 + s * (28 + 82 * Math.sin(i / 46 * 3.1)), y + 16); g.stroke(); } } g.strokeStyle = '#7a8a45'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 256); g.lineTo(128, 6); g.stroke(); return; } for (let i = 0; i < 330; i++) { const a = rr(0, 6.283), r = Math.sqrt(R()) * 112; g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(rr(0, 6.28)); g.fillStyle = pick(['#3f6b2a', '#547f35', '#6a9440', '#345a24', '#7aa24a', '#4a7430']); g.beginPath(); g.ellipse(0, 0, 11, 5, 0, 0, 7); g.fill(); g.restore(); } }));

// ---- walls -------------------------------------------------------------------------------
const noise = (g, W, H, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * a})`; g.fillRect(R() * W, R() * H, rr(1, 5), rr(1, 5)); } };
// one tile = 12.8 m wide x 12.8 m high (4 floors); returns [colour, lit-window mask]
export function facade(k) {
  const lit = cv(512, 512, (g, W, H) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }), e = lit.getContext('2d');
  const win = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); const q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, 'rgba(255,255,255,.32)'); q.addColorStop(.5, 'rgba(255,255,255,.02)'); q.addColorStop(1, 'rgba(255,255,255,.14)'); g.fillStyle = q; g.fillRect(x, y, w, h); if (R() < .42) { e.fillStyle = pick(['#ffcf82', '#ffe2ac', '#fff3d8', '#ffbd62', '#cfe4ff']); e.fillRect(x, y, w, h); } };
  const m = cv(512, 512, (g, W, H) => {
    const base = ['#d9c9ae', '#c9b8a0', '#7f95a8', '#cbbfae', '#b98d6c', '#d3a92e'][k]; g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let f = 0; f < 4; f++) { const y = f * 128;
      if (k == 2) { for (let i = 0; i < 8; i++) win(g, i * 64 + 2, y + 4, 60, 104, pick(['#2b4a63', '#33566f', '#24425a', '#3e6480'])); g.fillStyle = '#c9d2d9'; g.fillRect(0, y + 110, W, 18); }
      else if (k == 5) { for (let i = 0; i < 8; i++) { g.fillStyle = pick(['#d9b23a', '#c99f2a', '#6d6a66', '#8d8983', '#e2c25a', '#b9b3a8']); g.fillRect(i * 64, y, 62, 126); g.fillStyle = 'rgba(0,0,0,.18)'; for (let j = 0; j < 126; j += 9) g.fillRect(i * 64, y + j, 62, 2); if (i % 3 == 1) win(g, i * 64 + 6, y + 20, 50, 84, '#23323f'); } }
      else { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, y + 120, W, 8); for (let i = 0; i < 4; i++) { const x = i * 128; const bal = k != 3 && (i % 2 == 0); win(g, x + 26, y + 28, bal ? 74 : 56, bal ? 86 : 62, pick(['#2c3a44', '#3a4650', '#222c34'])); g.strokeStyle = '#efe6d6'; g.lineWidth = 5; g.strokeRect(x + 26, y + 28, bal ? 74 : 56, bal ? 86 : 62); if (bal) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 8, y + 112, 112, 14); g.fillStyle = pick(['#a34b2f', '#e9dfcc', '#6f7a80']); g.fillRect(x + 8, y + 84, 112, 30); g.fillStyle = 'rgba(0,0,0,.25)'; for (let j = 0; j < 11; j++) g.fillRect(x + 12 + j * 10, y + 86, 3, 26); if (R() < .6) { g.fillStyle = pick(['#c33', '#2a72b5', '#e9b52a', '#fff', '#4a9a5a']); g.fillRect(x + 20 + R() * 40, y + 78, 24, 26); } } else if (R() < .6) { g.fillStyle = '#d9dcdf'; g.fillRect(x + 90, y + 66, 28, 20); g.fillStyle = '#777'; g.beginPath(); g.arc(x + 104, y + 76, 7, 0, 7); g.fill(); } } }
    }
    noise(g, W, H, 1500, .07); for (let i = 0; i < 26 && k != 2; i++) { const x = R() * W; const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'rgba(50,40,30,.16)'); q.addColorStop(1, 'rgba(50,40,30,0)'); g.fillStyle = q; g.fillRect(x, R() * 200, rr(3, 12), rr(80, 260)); }
  });
  return [tex(m, 1), tex(lit, 1)];
}
export const SHOPS = {
  saharanpur: ['वुड कार्विंग हाउस', 'शर्मा किराना स्टोर', 'गुप्ता स्वीट्स', 'मेडिकल स्टोर', 'मोबाइल रिपेयर', 'साड़ी संसार', 'लकड़ी की नक्काशी', 'पंजाबी ढाबा', 'बुक डिपो', 'इलेक्ट्रिकल्स', 'चाय नाश्ता', 'टेलर मास्टर', 'जूता घर', 'आटा चक्की', 'बर्तन भंडार', 'फोटो स्टूडियो'],
  ghaziabad: ['प्रॉपर्टी डीलर', 'डेयरी', 'मोमोज़ पॉइंट', 'CHEMIST 24x7', 'COACHING CENTRE', 'जिम', 'SALON', 'चाट भंडार', 'BAKERY', 'स्टेशनरी', 'हार्डवेयर', 'CAFE', 'बिरयानी हाउस', 'DENTAL CLINIC', 'ड्राई क्लीनर्स', 'सुपर मार्ट'],
  noida: ['TECH SOLUTIONS', 'CAFE', 'MOBILE WORLD', 'BIRYANI', 'FASHION HUB', 'COWORKING', 'जूस सेंटर', 'OPTICALS', 'JEWELLERS', 'पराठा जंक्शन', 'BOOK STORE', 'GYM', 'AI ACADEMY', 'SHOES', 'चाय बार', 'ELECTRONICS']
};
export const signAtlas = (names, glow) => tex(cv(1024, 1024, (g, W) => { const C = [['#b3151b', '#fff'], ['#0d4f9e', '#ffe14a'], ['#f2c21a', '#8a1010'], ['#11743d', '#fff'], ['#fff', '#b3151b'], ['#1b1b1f', '#ffb020'], ['#7a1d7d', '#fff'], ['#e35d12', '#fff']]; names.forEach((n, i) => { const x = i % 2 * 512, y = (i >> 1) * 128, [b, f] = C[(i * 5 + 3) % 8]; g.fillStyle = b; g.fillRect(x, y, 512, 128); g.strokeStyle = f; g.lineWidth = 5; g.strokeRect(x + 8, y + 8, 496, 112); g.fillStyle = f; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 78; do { g.font = `800 ${z}px ${FN}`; z -= 2; } while (g.measureText(n).width > 460); g.fillText(n, x + 256, y + 70); }); }));
export const shutterTex = () => tex(cv(1024, 256, (g, W, H) => { for (let i = 0; i < 4; i++) { const x = i * 256; g.fillStyle = '#8d8476'; g.fillRect(x, 0, 256, H); if (i % 2) { g.fillStyle = pick(['#5d7386', '#7c8a92', '#4f6d5e']); g.fillRect(x + 12, 14, 232, 236); g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 14; y < 250; y += 12) g.fillRect(x + 12, y, 232, 4); } else { g.fillStyle = '#2a201a'; g.fillRect(x + 12, 14, 232, 236); for (let r = 0; r < 4; r++) for (let j = 0; j < 9; j++) { g.fillStyle = pick(['#c8452c', '#e2b02a', '#3f7fb4', '#e8e2d2', '#5a9a52', '#a4589c', '#f08a3c']); g.fillRect(x + 20 + j * 25, 34 + r * 52, 20, 34); } g.fillStyle = 'rgba(255,214,140,.22)'; g.fillRect(x + 12, 14, 232, 236); } } }), 1);
