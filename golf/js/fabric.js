// 천으로 만든 골프장. "리얼 홈" 디자인(누비 잔디, 실 땀, 단추, 소나무, 철쭉, 벙커, 돌다리, 클럽하우스)을 게임용으로 옮겼어요.
import * as T from '../three/three.module.min.js';
export { T };
export const C = { g: '#12352A', y: '#F2E19B', y2: '#E3C45A', c: '#F4EFE4', clay: '#B4532A', blue: '#5FA3B8', pink: '#EC6FA3' };
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
export const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---- 천과 실의 결 ----
function feltTexture() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'), r = rng(7); x.fillStyle = '#808080'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 5200; i++) {
    const a = r() * 6.28, l = 4 + r() * 12, px = r() * n, py = r() * n, v = r() > .5 ? 255 : 0;
    x.strokeStyle = `rgba(${v},${v},${v},${.05 + r() * .14})`; x.lineWidth = .6 + r() * .9;
    for (const ox of [0, -n, n]) for (const oy of [0, -n, n]) {
      if (px + ox < -20 || px + ox > n + 20 || py + oy < -20 || py + oy > n + 20) continue;
      x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo(px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l, px + ox + Math.cos(a + .8) * l * 1.5, py + oy + Math.sin(a + .8) * l * 1.5); x.stroke();
    }
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
function threadTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#777'; x.fillRect(0, 0, 64, 64);
  for (let i = -4; i < 8; i++) { x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.moveTo(-4, i * 16); x.lineTo(68, i * 16 + 32); x.stroke(); x.strokeStyle = '#111'; x.lineWidth = 3; x.beginPath(); x.moveTo(-4, i * 16 + 7); x.lineTo(68, i * 16 + 39); x.stroke(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 3); return t;
}
const felt = feltTexture(), thread = threadTexture();
const fr = k => { const t = felt.clone(); t.repeat.set(k, k); t.needsUpdate = true; return t; };
const bump = { ground: fr(3), small: fr(2), tree: fr(4) }, mats = {};
export const mat = (col, { k = 'small', bs = 2.2, side = T.FrontSide } = {}) => mats[[col, k, bs, side]] ||= new T.MeshStandardMaterial({ color: col, roughness: 1, bumpMap: bump[k], bumpScale: bs, side });
const threads = {};
export const threadMat = (col, glow = 0) => threads[col + glow] ||= new T.MeshStandardMaterial({ color: col, roughness: .85, bumpMap: thread, bumpScale: 3, emissive: col, emissiveIntensity: glow });

// ---- 땀 한 개 놓기 ----
export const cap = new T.CapsuleGeometry(.5, 1, 4, 8);
const UP = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q = new T.Quaternion(), M = new T.Matrix4(), sc = new T.Vector3(), E = new T.Euler();
export const place = (mesh, i, a, b, r) => { v1.set(...a); v2.set(...b); const L = v1.distanceTo(v2) || .001; sc.set(r * 2, L / 2, r * 2); q.setFromUnitVectors(UP, v3.copy(v2).sub(v1).normalize()); M.compose(v1.add(v2).multiplyScalar(.5), q, sc); mesh.setMatrixAt(i, M); };
const puff = (a, b) => { const g = new T.SphereGeometry(1, a, b), p = g.attributes.position; for (let i = 0; i < p.count; i++) { v1.fromBufferAttribute(p, i); const k = 1 + .09 * Math.sin(v1.x * 9 + 2) * Math.sin(v1.y * 10 + 1) * Math.sin(v1.z * 9) + .05 * Math.sin(v1.x * 23 + v1.y * 7) * Math.sin(v1.z * 21); p.setXYZ(i, v1.x * k, v1.y * k, v1.z * k); } g.computeVertexNormals(); return g; };
export function rounded(w, h, d, r) {
  r = Math.min(r, w / 2 - .001, d / 2 - .001); const s = new T.Shape(), e = Math.min(h * .4, .3), X = w / 2 - e, Z = d / 2 - e, k = Math.max(.01, r - e), P = Math.PI;
  s.moveTo(-X + k, -Z); s.lineTo(X - k, -Z); s.absarc(X - k, -Z + k, k, -P / 2, 0); s.lineTo(X, Z - k); s.absarc(X - k, Z - k, k, 0, P / 2); s.lineTo(-X + k, Z); s.absarc(-X + k, Z - k, k, P / 2, P); s.lineTo(-X, -Z + k); s.absarc(-X + k, -Z + k, k, P, P * 1.5);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(.01, h - e * 2), bevelThickness: e, bevelSize: e, bevelSegments: 3, curveSegments: 6 }); g.rotateX(-P / 2); g.translate(0, -h / 2 + e, 0);
  const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + p.getY(i)) / 6, (p.getZ(i) + p.getY(i)) / 6); return g;
}
const add = (g, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const box = (w, h, d, r, col, o) => new T.Mesh(rounded(w, h, d, r), mat(col, o));
const cyl = (a, b, h, col, n = 24) => new T.Mesh(new T.CylinderGeometry(a, b, h, n), mat(col));
const orb = (r, col) => new T.Mesh(new T.SphereGeometry(r, 28, 20), mat(col));
const stitch = (g, pts, col, r = .16, fill = .6) => { const m = new T.InstancedMesh(cap, threadMat(col, .05), pts.length - 1); for (let i = 0; i < pts.length - 1; i++) place(m, i, pts[i], pts[i].map((v, k) => lerp(v, pts[i + 1][k], fill)), r); g.add(m); return m; };
const ring = (r, n, y) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * 6.2832) * r, y, Math.sin(i / n * 6.2832) * r]);

// 떨어진 자리 = 단추
export function button(col) {
  const g = new T.Group(), m = new T.MeshStandardMaterial({ color: col, roughness: .45 }), b = new T.Mesh(new T.CylinderGeometry(1.15, 1.25, .42, 28), m); g.add(b);
  const rim = new T.Mesh(new T.TorusGeometry(1, .15, 8, 28), m); rim.rotation.x = Math.PI / 2; rim.position.y = .2; g.add(rim);
  const hole = new T.MeshBasicMaterial({ color: '#0B241B' }); for (const [x, z] of [[-.32, -.32], [.32, -.32], [-.32, .32], [.32, .32]]) { const h = new T.Mesh(new T.CircleGeometry(.15, 12), hole); h.rotation.x = -Math.PI / 2; h.position.set(x, .225, z); g.add(h); }
  stitch(g, [[-.32, .27, -.32], [.32, .27, .32]], C.g, .07, 1); stitch(g, [[.32, .27, -.32], [-.32, .27, .32]], C.g, .07, 1);
  return g;
}
// 인형 골퍼: 단추 눈, 모자, 채
export function golfer() {
  const d = new T.Group(), W = '#FFFDF7'; const b = add(d, new T.Mesh(new T.CapsuleGeometry(1.25, 1.7, 8, 24), mat(W)), 0, 2.1, 0); b.scale.set(1, 1, .85);
  add(d, orb(1.15, '#F1CDA8'), 0, 4.75, 0); const c = add(d, new T.Mesh(new T.SphereGeometry(1.22, 28, 14, 0, 6.3, 0, 1.45), mat(C.g)), 0, 4.95, 0); c.rotation.x = -.12; add(d, box(1.7, .22, 1.3, .5, C.g), 0, 5.42, 1.3);
  for (const s of [-1, 1]) { add(d, new T.Mesh(new T.SphereGeometry(.15, 12, 8), new T.MeshStandardMaterial({ color: C.g, roughness: .3 })), s * .4, 4.72, 1.1); add(d, orb(.17, '#E9A48C'), s * .72, 4.42, .86); add(d, box(.85, .5, 1.25, .35, C.clay), s * .55, .25, .25); }
  stitch(d, [[-.28, 4.32, 1.08], [0, 4.2, 1.12], [.28, 4.32, 1.08]], C.clay, .05, .95); stitch(d, [[0, 1.2, 1.12], [0, 1.8, 1.16], [0, 2.4, 1.16], [0, 3, 1.1]], C.clay, .07);
  const arm = new T.Group(); arm.position.set(0, 3.1, .5); d.add(arm); // 팔과 채가 같이 흔들려요
  for (const s of [-1, 1]) { const a = add(arm, new T.Mesh(new T.CapsuleGeometry(.34, 1.4, 6, 12), mat(W)), s * .68, -.75, .8); a.rotation.set(-.85, 0, -s * .6); }
  add(arm, orb(.42, C.y), 0, -1.35, 1.5); const sh = add(arm, cyl(.09, .09, 3.4, '#E8E4D4', 8), 0, -2.05, 2.75); sh.rotation.x = -1.12;
  // 채 셋: 드라이버(큰 나무 머리), 아이언(납작한 쇠), 퍼터
  const dr = add(arm, orb(.72, C.clay), 0, -2.65, 4.25); dr.scale.set(1.25, .72, 1); const ir = add(arm, box(.26, 1.05, 1.15, .1, '#C9D2D0'), 0, -2.55, 4.3); ir.rotation.z = .35; const pt = add(arm, box(.42, .5, 1.7, .15, C.y2), 0, -2.7, 4.2);
  d.userData.club = n => { dr.visible = n === 'driver'; ir.visible = n === 'iron'; pt.visible = n === 'putter'; }; d.userData.club('driver');
  d.userData.arm = arm; return d;
}
function duck(s = 1) { const g = new T.Group(), Y = '#F5CF57'; const b = add(g, orb(1.3, Y), 0, .7, 0); b.scale.set(1, .75, 1.35); add(g, orb(.8, Y), 0, 2, 1); const k = add(g, new T.Mesh(new T.ConeGeometry(.34, .8, 12), mat('#D9683C')), 0, 1.9, 1.95); k.rotation.x = Math.PI / 2; for (const x of [-1, 1]) add(g, new T.Mesh(new T.SphereGeometry(.12, 8, 6), new T.MeshBasicMaterial({ color: C.g })), x * .4, 2.2, 1.65); g.scale.setScalar(s); return g; }

// 하얀 이층집
function clubhouse(S, x, z) {
  const g = new T.Group(), W = '#FFFDF7', G = C.g; g.position.set(x, .2, z); S.add(g);
  const p = add(g, new T.Mesh(new T.CylinderGeometry(21, 22, 2.4, 72), mat('#74BF60', { k: 'ground', bs: 3 })), 0, -.7, 0); p.scale.z = .8; p.castShadow = false;
  const hip = (w, d, h, top, x, y, z) => { const e = new T.CylinderGeometry(top, 1, h, 4, 1); e.rotateY(Math.PI / 4); e.scale(w / 1.4142, 1, d / 1.4142); const m = add(g, new T.Mesh(e.toNonIndexed(), mat(G, { bs: 3 })), x, y + h / 2, z); m.geometry.computeVertexNormals(); };
  add(g, box(27, .9, 17, .8, W), 0, .9, -2.5); add(g, box(18, 11, 9, .6, W), 0, 6.4, -3.4); add(g, box(26.4, .7, 16.4, .8, W), 0, 6.6, -2.5); add(g, box(27.4, .8, 17.4, .8, W), 0, 12, -2.5);
  const col = []; for (let i = 0; i < 8; i++) col.push([-12.4 + i * 3.543, 5.1]); for (const z of [1.4, -2.4, -6.2, -10]) col.push([-12.4, z], [12.4, z]);
  for (const [x, z] of col) { add(g, cyl(.36, .42, 5.2, W, 16), x, 3.8, z); add(g, cyl(.32, .36, 5, W, 16), x, 9.3, z); }
  stitch(g, Array.from({ length: 27 }, (_, i) => [-12.4 + i * .954, 7.9, 5.1]), G, .1, .62);
  hip(29, 19, 5.2, .34, 0, 12.3, -2.5); for (const s of [-1, 1]) stitch(g, Array.from({ length: 10 }, (_, i) => { const t = i / 9; return [s * lerp(14.4, 5, t), 12.5 + t * 5.1, lerp(7, 1, t) + .1]; }), C.y, .14); stitch(g, Array.from({ length: 24 }, (_, i) => [-14 + i * 1.217, 12.7, 7.05]), C.y, .14);
  add(g, box(5, 3.6, 5, .4, W), 0, 18.6, -2.5); for (const x of [-1.1, 1.1]) add(g, box(1.3, 2, .3, .3, '#7FB9CC'), x, 18.8, .1); hip(6.4, 6.4, 3, .02, 0, 20.2, -2.5); add(g, orb(.4, C.y), 0, 23.4, -2.5);
  for (const y of [4, 9.6]) for (const x of [-7, -4.1, 4.1, 7]) { add(g, box(1.5, 2.9, .4, .2, '#8CC3D6'), x, y, 1.2); for (const e of [-1, 1]) add(g, box(.55, 3, .35, .12, G), x + e * 1.12, y, 1.25); }
  add(g, box(2.7, 4.4, .5, .5, G), 0, 3.5, 1.2); add(g, box(2.4, 2.9, .4, .3, '#8CC3D6'), 0, 9.6, 1.2); for (let i = 0; i < 3; i++) add(g, box(6 + i * 1.1, .5, 1.3, .3, W), 0, 1.15 - i * .36, 6.6 + i);
  const bt = button(C.y2); bt.rotation.x = Math.PI / 2; bt.scale.setScalar(1.5); add(g, bt, 0, 6.9, 5.8); // 글자 간판 대신 큰 단추
}

// ---- 물, 섬, 다리의 자리 계산 (그림과 공이 같이 써요) ----
const inW = (w, x, z) => { const dx = x - w.at[0], dz = z - w.at[1], c = Math.cos(w.a), s = Math.sin(w.a), u = (dx * c + dz * s) / w.r[0], v = (-dx * s + dz * c) / w.r[1], an = Math.atan2(v, u); return Math.hypot(u, v) / (1 + .07 * Math.sin(an * 3 + w.at[0]) + .05 * Math.sin(an * 5)); };
export const BW = 4; // 다리 반 너비
export const GREEN = 9.5;

// ---- 홀 하나 짓기 ----
export function buildHole(S, H, seed) {
  const G = new T.Group(); S.add(G); const rand = rng(seed * 97 + 41), water = H.water || [], sand = H.sand || [], isle = H.isle, br = H.bridge, [cx, cz] = H.cup;
  // 길을 부드러운 곡선으로
  const curve = new T.CatmullRomCurve3(H.route.map(([x, z]) => new T.Vector3(x, 0, z))), route = curve.getSpacedPoints(Math.round(curve.getLength() / 2.6)).map(p => [p.x, p.z]);
  const toRoute = (x, z) => { let d = 1e9, at = route[0]; for (const p of [...route, H.cup]) { const e = Math.hypot(p[0] - x, p[1] - z); if (e < d) { d = e; at = p; } } return [d, at]; };
  const wave = (x, z) => 5 * Math.sin(x * .021 + 1) * Math.cos(z * .018) + 3 * Math.sin(z * .035 + x * .01) + 2;
  const wetK = (x, z) => water.reduce((m, w) => Math.min(m, inW(w, x, z)), 9);
  const hill = (x, z) => { let k = ease(clamp((toRoute(x, z)[0] - 19) / 26)); k *= ease(clamp((wetK(x, z) - 1.12) / .6)); if (H.house) k *= ease(clamp((Math.hypot(x - H.house[0], z - H.house[1]) - 24) / 18)); return wave(x, z) * k; };
  const onIsle = (x, z, m = 0) => isle && Math.hypot(x - isle.at[0], z - isle.at[1]) < isle.r + m;
  const onBridge = (x, z) => { if (!br) return null; const u = -(z - br.at[1]), v = x - br.at[0]; return Math.abs(u) < br.half && Math.abs(v) < BW + .4 ? { u, v, y: br.up * Math.cos(u / br.half * Math.PI / 2) + .15 } : null; };
  const bunkerAt = (b, x, z) => { const [bx, bz, r, a] = b, dx = x - bx, dz = z - bz, u = dx * Math.cos(a) + dz * Math.sin(a), w = (-dx * Math.sin(a) + dz * Math.cos(a)) / .7, t = Math.atan2(w, u), ph = bx + bz; return Math.hypot(u, w) / r / (1 + .2 * Math.sin(t * 2 + ph) + .13 * Math.sin(t * 3 + ph * 2)); };
  const surface = (x, z) => { // 공이 닿는 바닥: 높이와 종류
    const b = onBridge(x, z); if (b) return { y: b.y, on: 'bridge', b };
    if (Math.hypot(x - cx, z - cz) < GREEN) return { y: isle ? .95 : .62, on: 'green' };
    if (onIsle(x, z)) return { y: .9, on: 'grass' };
    if (wetK(x, z) < 1) return { y: .5, on: 'water' };
    if (sand.some(s => bunkerAt(s, x, z) < 1.02)) return { y: .55, on: 'sand' };
    return { y: hill(x, z) + .3, on: 'grass' };
  };

  // 누비 잔디
  const warp = (x, z) => [x + 9 * Math.sin(z * .028) + 4 * Math.sin(z * .06 + x * .02), z + 7 * Math.sin(x * .03)], patches = {}, seams = [];
  const patch = (x0, z0, x1, z1, col, sew) => {
    const nx = Math.max(6, Math.round((x1 - x0) / 2.2)), nz = Math.max(6, Math.round((z1 - z0) / 2.2)), P = patches[col] ||= { pos: [], uv: [], idx: [] }, off = P.pos.length / 3, D = 2, g = .18;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const X = lerp(x0 + g, x1 - g, .5 - .5 * Math.cos(Math.PI * i / nx)), Z = lerp(z0 + g, z1 - g, .5 - .5 * Math.cos(Math.PI * j / nz)), [wx, wz] = warp(X, Z), e = (1 - Math.exp(-Math.min(X - x0, x1 - X) / 1.6)) * (1 - Math.exp(-Math.min(Z - z0, z1 - Z) / 1.6));
      P.pos.push(wx, hill(wx, wz) + D * e - D, wz); P.uv.push(wx / 14, wz / 14);
      if (i < nx && j < nz) { const a = off + j * (nx + 1) + i, b = a + nx + 1; P.idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    if (sew) { const k = 1.5, R = [[x0 + k, z0 + k], [x1 - k, z0 + k], [x1 - k, z1 - k], [x0 + k, z1 - k]]; for (let e = 0; e < 4; e++) { const [ax, az] = R[e], [bx, bz] = R[(e + 1) % 4], n = Math.floor(Math.hypot(bx - ax, bz - az) / 2.6); for (let i = 0; i < n; i++) seams.push([.25, .72].map(o => { const t = (i + o) / n, p = warp(lerp(ax, bx, t), lerp(az, bz, t)); return [p[0], hill(...p) - .22, p[1]]; })); } }
  };
  const cut = (x0, z0, x1, z1, min, out) => { const w = x1 - x0, d = z1 - z0; if ((w < min * 2 && d < min * 2) || (w < min * 2.6 && d < min * 2.6 && rand() < .3)) return out.push([x0, z0, x1, z1]); const t = .38 + rand() * .24; if (w > d) { const m = x0 + w * t; cut(x0, z0, m, z1, min, out); cut(m, z0, x1, z1, min, out); } else { const m = z0 + d * t; cut(x0, z0, x1, m, min, out); cut(x0, m, x1, z1, min, out); } };
  { const o = [], cols = ['#2F8048', '#37894D', '#2A7543', '#409355', '#32834A']; cut(-135, -265, 135, 60, 20, o); for (const r of o) patch(...r, cols[Math.floor(rand() * 5)], rand() < .5 ? '#8CC47A' : null); }
  const mesh = (pos, idx, m, uv) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv || pos.flatMap((_, i) => i % 3 ? [] : [pos[i] / 14, pos[i + 2] / 14]), 2)); g.setIndex(idx); g.computeVertexNormals(); const o = new T.Mesh(g, m); o.receiveShadow = true; G.add(o); return o; };
  for (const [col, p] of Object.entries(patches)) mesh(p.pos, p.idx, mat(col, { k: 'ground', bs: 3 }), p.uv);
  const sew = (pts, col, r = .2, fill = .58) => { if (!pts.length) return; const m = new T.InstancedMesh(cap, threadMat(col), pts.length); pts.forEach(([a, b], i) => place(m, i, a, a.map((w, k) => lerp(w, b[k], fill)), r)); G.add(m); };
  sew(seams, '#8CC47A', .24, 1);
  { const g = new T.PlaneGeometry(700, 700, 40, 40); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hill(p.getX(i), p.getZ(i) - 120) - 2.1); g.computeVertexNormals(); const m = new T.Mesh(g, mat('#256B3D')); m.position.z = -120; G.add(m); }

  // 번갈아 깎은 잔디 길
  { const N = route.length - 1, A = [[], []], I = [[], []], W = 8, half = i => 12 + 1.6 * Math.sin(i * .5 + seed);
    const edge = (i, u) => { const a = route[Math.max(0, i - 1)], b = route[Math.min(N, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = half(i) * u, x = route[i][0] - (b[1] - a[1]) / L * w, z = route[i][1] + (b[0] - a[0]) / L * w; return [x, hill(x, z) + .3, z]; };
    for (let i = 0; i < N; i++) { const k = (i >> 1) % 2, p = A[k], o = p.length / 3; for (let j = 0; j <= W; j++) p.push(...edge(i, j / W * 2 - 1), ...edge(i + 1, j / W * 2 - 1)); for (let j = 0; j < W; j++) { const a = o + j * 2; I[k].push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    ['#62B152', '#74BF60'].forEach((c, k) => mesh(A[k], I[k], mat(c, { k: 'ground', bs: 1.2, side: T.DoubleSide })));
    const L = []; for (const u of [-.93, .93]) for (let i = 0; i < N; i++) { const a = edge(i, u), b = edge(i + 1, u); for (let j = 0; j < 2; j++) { const c = a.map((w, k) => lerp(w, b[k], j / 2)); if (wetK(c[0], c[2]) > 1.08) L.push([c, a.map((w, k) => lerp(w, b[k], (j + 1) / 2))]); } } sew(L, C.c, .17); }

  // 물과 오리
  const ducks = [];
  for (const w of water) { const c = Math.cos(w.a), s = Math.sin(w.a), n = 96, rim = k => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 6.28318, r = k * (1 + .07 * Math.sin(a * 3 + w.at[0]) + .05 * Math.sin(a * 5)), u = Math.cos(a) * r * w.r[0], t = Math.sin(a) * r * w.r[1]; return [w.at[0] + u * c - t * s, .5, w.at[1] + u * s + t * c]; });
    const p = [w.at[0], .5, w.at[1]], id = []; rim(1).forEach((e, i) => { p.push(...e); if (i < n) id.push(0, i + 2, i + 1); }); mesh(p, id, new T.MeshStandardMaterial({ color: '#4AA9BE', roughness: .3 }));
    const e = rim(1.04), L = []; for (let i = 0; i < n; i++) L.push([[e[i][0], .6, e[i][2]], [e[i + 1][0], .6, e[i + 1][2]]]); sew(L, C.c, .2);
    const R = []; for (let i = 0; i < 16; i++) { const u = (rand() - .5) * 1.2, t = (rand() - .5) * 1.1, x = w.at[0] + u * w.r[0] * c - t * w.r[1] * s, z = w.at[1] + u * w.r[0] * s + t * w.r[1] * c; if (!onIsle(x, z, 2)) for (let j = 0; j < 2; j++) R.push([[x + j * 2.3, .53, z], [x + j * 2.3 + 1.9, .53, z + .1]]); } sew(R, '#A9DDE2', .1, .9);
    const side = w.at[0] > 10 ? -.35 : -.36, dx = w.at[0] + side * w.r[0], dz = w.at[1] + (isle ? 9 : 2); for (const [o, k] of [[0, 1.25], [4.2, .75]]) { const d = duck(k); d.position.set(dx - o, .5, dz + o * .4); d.rotation.y = 1.3; G.add(d); ducks.push({ d, x: dx - o, z: d.position.z, o }); } }

  // 섬과 그린: 도톰한 천 조각
  const pad = (x, z, r, top, col, thread) => { const m = new T.Mesh(new T.CylinderGeometry(r, r + .8, 2.4, 64), mat(col, { k: 'ground', bs: 2 })); m.position.set(x, top - 1.2, z); m.receiveShadow = true; G.add(m); const g = new T.Group(); g.position.set(x, 0, z); stitch(g, ring(r - .9, Math.round(r * 2.4), top + .05), thread, .19); G.add(g); };
  if (isle) pad(...isle.at, isle.r, .9, '#62B152', C.c);
  const gy = isle ? .95 : .62; pad(cx, cz, GREEN, gy, '#9AD67C', C.y);
  const hole = new T.Mesh(new T.CircleGeometry(1.35, 36), new T.MeshBasicMaterial({ color: '#0B241B' })); hole.rotation.x = -Math.PI / 2; hole.position.set(cx, gy + .04, cz); G.add(hole);
  { const g = new T.Group(); g.position.set(cx, 0, cz); stitch(g, ring(1.7, 12, gy + .08), '#FFFDF6', .14); G.add(g); }
  const pole = new T.Mesh(new T.CylinderGeometry(.2, .2, 17, 10), mat(C.c)); pole.position.set(cx, gy + 8.4, cz); pole.castShadow = true; G.add(pole);
  const fg = new T.PlaneGeometry(8, 5, 12, 4); fg.translate(4, 0, 0); const flag = new T.Mesh(fg, new T.MeshStandardMaterial({ color: C.y, roughness: 1, bumpMap: bump.small, bumpScale: 2, side: T.DoubleSide, emissive: C.y, emissiveIntensity: .38 })); flag.position.set(cx, gy + 14.3, cz); flag.castShadow = true; G.add(flag);

  // 하얀 벙커
  { const edge = [], sm = mat('#FFFBEF', { k: 'ground', bs: 1.1 }), lm = mat('#4C9A48', { k: 'ground', bs: 2 }); for (const [x, z, r, a] of sand) { const n = 48, ph = x + z, at = (t, k) => { const R = 1 + .2 * Math.sin(t * 2 + ph) + .13 * Math.sin(t * 3 + ph * 2), u = Math.cos(t) * R * r * k, w = Math.sin(t) * R * r * k * .7; return [x + u * Math.cos(a) - w * Math.sin(a), z + u * Math.sin(a) + w * Math.cos(a)]; };
    const disc = (ks, ys, m) => { const p = [], id = []; ks.forEach((k, j) => { for (let i = 0; i <= n; i++) { const [X, Z] = at(i / n * 6.28318, k); p.push(X, ys[j], Z); if (j && i < n) { const b = j * (n + 1) + i, c = b - n - 1; id.push(c, c + 1, b, b, c + 1, b + 1); } } }); mesh(p, id, m); };
    disc([.01, .5, .9, 1.01], [.5, .55, .72, 1.05], sm); disc([1, 1.07, 1.16, 1.3], [1, 1.28, 1.05, .1], lm); for (let i = 0; i < 26; i++) { const A = at(i / 26 * 6.283, 1.1), B = at((i + 1) / 26 * 6.283, 1.1); edge.push([[A[0], 1.28, A[1]], [B[0], 1.28, B[1]]]); } } sew(edge, '#CFE6A6', .13); }

  // 돌다리
  if (br) { const g = new T.Group(), n = 22, len = br.half, up = br.up, y = t => up * Math.cos(t * Math.PI / 2), L = [], stone = ['#CFC8B4', '#BDB59F', '#DAD4C2', '#ADA58F']; g.position.set(br.at[0], .2, br.at[1]); g.rotation.y = Math.PI / 2; G.add(g);
    for (let i = 0; i < n; i++) { const t = (i + .5) / n * 2 - 1; L.push([t * len, y(t) - .45, 0, len * 2 / n * 1.04, .8, BW * 2]); for (const s of [-1, 1]) { L.push([t * len, y(t) + .4, s * (BW + .5), len * 2 / n * .97, 1.3, .8]); const top = y(t) - .6, lo = -1.6, arch = Math.abs(t) < .5 ? up * .7 * Math.sqrt(1 - (t / .5) ** 2) - .5 : lo; let h = Math.max(lo, arch); while (top - h > .25) { const k = Math.min(1.05, top - h); L.push([t * len, h + k / 2, s * (BW + .2), len * 2 / n * (.92 + rand() * .06), k * .93, .9]); h += k; } } }
    for (const a of [-1, 1]) for (const s of [-1, 1]) L.push([a * len * .98, .9, s * (BW + .5), 1.5, 2.6, 1.5]);
    const o = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat('#FFFFFF', { bs: 3 }), L.length), c = new T.Color(); L.forEach(([a, b, d, e, f, h], i) => { M.makeScale(e, f, h).setPosition(a, b, d); o.setMatrixAt(i, M); o.setColorAt(i, c.set(stone[Math.floor(rand() * 4)])); }); o.castShadow = o.receiveShadow = true; g.add(o); }

  // 나무와 꽃. 공과 카메라 앞은 비워요
  const free = (x, z, m) => toRoute(x, z)[0] > m && wetK(x, z) > 1.25 && !sand.some(b => Math.hypot(b[0] - x, b[1] - z) < b[2] * 1.7) && !(z > -14 && Math.abs(x) < 34 + z * .3) && !(H.house && Math.hypot(x - H.house[0], z - H.house[1]) < 27);
  const cloud = (L, geo, m) => { if (!L.length) return; const o = new T.InstancedMesh(geo, m, L.length), c = new T.Color(); L.forEach(([x, y, z, r, k, col], i) => { q.setFromEuler(E.set(x, z * 2, x + z)); M.compose(v1.set(x, y, z), q, sc.set(r, r * k, r)); o.setMatrixAt(i, M); o.setColorAt(i, c.set(col)); }); o.castShadow = o.receiveShadow = true; G.add(o); };
  const trunks = [];
  { const tr = [], F = [], cols = ['#1E5B3B', '#28693F', '#184D34', '#31764A'], pine = (x, z, h) => { const y = hill(x, z), lean = (rand() - .5) * 1.4; tr.push([[x, y - 1, z], [x + lean, y + h, z]]); for (let k = 0, n = 9 + Math.floor(rand() * 4); k < n; k++) { const a = rand() * 6.28, f = k / n, d = k ? .8 + f * 2.6 + rand() * 1.3 : 0; F.push([x + lean + Math.cos(a) * d, y + h + 1.4 - f * h * .45, z + Math.sin(a) * d, 1.35 + rand() * .8 + f * .75, .52, cols[Math.floor(rand() * 4)]]); } };
    for (const [x, z, h] of H.pines || []) { pine(x, z, h); trunks.push([x, z, h]); }
    for (let i = 0, t = 0; i < 105 && t < 4000; t++) { const x = (rand() - .5) * 230, z = 20 - rand() * 250; if (!free(x, z, 21)) continue; i++; pine(x, z, 18 + rand() * 12); }
    const o = new T.InstancedMesh(new T.CylinderGeometry(.34, .62, 1, 10), mat('#94633F', { bs: 5 }), tr.length); tr.forEach(([a, b], i) => { v1.set(...a); v2.set(...b); const L = v1.distanceTo(v2); q.setFromUnitVectors(UP, v3.copy(v2).sub(v1).normalize()); M.compose(v1.add(v2).multiplyScalar(.5), q, sc.set(1, L, 1)); o.setMatrixAt(i, M); }); o.castShadow = true; G.add(o); cloud(F, puff(14, 9), mat('#FFFFFF', { k: 'tree', bs: 9 }));
    const B = []; for (let i = 0, t = 0; i < 70 && t < 2500; t++) { const x = (rand() - .5) * 230, z = 20 - rand() * 250, r = 2 + rand() * 3; if (!free(x, z, 19 + r)) continue; i++; B.push([x, hill(x, z) + r * .72, z, r, .94, ['#2A6B45', '#1C5538', '#3B8250', '#4B9159'][Math.floor(rand() * 4)]]); } cloud(B, puff(22, 16), mat('#FFFFFE', { k: 'tree', bs: 9 })); }
  { const P = ['#D93A7C', '#EC6FA3', '#F6A9C6', '#FFF6F4', '#E4527F', '#C92B6C'], L = [], bank = (x, z, n, w, a) => { const main = Math.floor(rand() * 6); for (let i = 0; i < n * 1.9; i++) { const u = (rand() + rand() - 1) * w, t = (rand() - .5) * 4, X = x + u * Math.cos(a) - t * Math.sin(a), Z = z + u * Math.sin(a) + t * Math.cos(a), r = .7 + rand() * .85; if (wetK(X, Z) < 1.1 || sand.some(b => bunkerAt(b, X, Z) < 1.35) || Math.hypot(X - cx, Z - cz) < GREEN + 1.5) continue; L.push([X, hill(X, Z) + r * .55, Z, r, .82, rand() < .6 ? P[main] : rand() < .22 ? '#3E8A4B' : P[Math.floor(rand() * 6)]]); } };
    for (const f of H.flowers || []) bank(...f); for (let i = 0, t = 0; i < 15 && t < 1000; t++) { const x = (rand() - .5) * 110, z = -10 - rand() * 160; if (!free(x, z, 17) || toRoute(x, z)[0] > 40) continue; i++; bank(x, z, 13, 6, rand() * 3); } cloud(L, puff(12, 8), mat('#FFFFFD', { k: 'tree', bs: 10 })); }
  if (H.house) clubhouse(G, ...H.house);

  return { G, surface, toRoute, trunks, cup: [cx, gy, cz], route,
    tick(t) { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, .5 * Math.sin(x * 1.1 - t * 3) * x / 6); } p.needsUpdate = true; for (const o of ducks) { o.d.position.x = o.x + Math.sin(t * .35 + o.o * .1) * 2.4; o.d.position.y = .5 + Math.sin(t * 2 + o.o) * .1; o.d.rotation.z = Math.sin(t * 2 + o.o) * .05; } },
    dispose() { S.remove(G); G.traverse(o => { o.isInstancedMesh && o.dispose(); if (o.geometry && o.geometry !== cap) o.geometry.dispose(); }); } };
}

// ---- 하늘, 빛 ----
export function world(canvas) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = .92;
  const S = new T.Scene(); S.fog = new T.Fog('#DDEEE6', 150, 370); const cam = new T.PerspectiveCamera(40, 1, .5, 1200);
  { const g = new T.SphereGeometry(800, 32, 48), p = g.attributes.position, col = [], lo = new T.Color('#DDEEE6'), hi = new T.Color('#3E9BD6'), c = new T.Color(); for (let i = 0; i < p.count; i++) { c.copy(lo).lerp(hi, clamp(p.getY(i) / 240) ** .75); col.push(c.r, c.g, c.b); } g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); S.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }))); }
  S.add(new T.HemisphereLight('#FFFFFF', '#7FA37A', 1.5)); const sun = new T.DirectionalLight('#FFF1CF', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .35; S.add(sun, sun.target);
  const cm = new T.MeshStandardMaterial({ color: '#FFFDF6', roughness: 1, fog: false }); for (const [x, y, z, s] of [[-105, 46, -300, 1.5], [30, 62, -340, 1.8], [150, 44, -320, 1.4], [-190, 70, -330, 1.6]]) { const g = new T.Group(); for (const [a, b, r] of [[-9, 0, 5], [-2, 2.4, 7], [6, .6, 5.6], [12, -.8, 3.6]]) { const e = new T.Mesh(new T.SphereGeometry(r, 24, 16), cm); e.position.set(a, b, 0); e.scale.z = .5; g.add(e); } g.position.set(x, y, z); g.scale.setScalar(s); S.add(g); }
  return { R, S, cam, shade() { R.shadowMap.needsUpdate = true; }, sunAt(x, z, r) { sun.position.set(x - 55, 95, z + 45); sun.target.position.set(x, 0, z); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 300; c.updateProjectionMatrix(); sun.target.updateMatrixWorld(); R.shadowMap.needsUpdate = true; } };
}
