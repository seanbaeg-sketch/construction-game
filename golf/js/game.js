// 놀이: 당겼다 놓기 → 날아가기 → 단추 달기 → 구멍에 쏙
import { T, C, world, buildHole, golfer, button, place, cap, threadMat, lerp, clamp, BW } from './fabric.js';
import { HOLES } from './holes.js';
import { wake, setLevel, setWater, say, hush, play } from './sound.js';

const $ = id => document.getElementById(id), body = document.body, cv = $('cv'), G = 40, BR = .7; // G 중력, BR 공 반지름
const COLS = [C.y2, C.clay, '#FFFDF6', C.pink, C.blue], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mem = { get() { try { return JSON.parse(localStorage.getItem('stitch-golf') || '{}'); } catch { return {}; } }, put(v) { try { localStorage.setItem('stitch-golf', JSON.stringify(v)); } catch { /* 저장이 안 돼도 놀 수 있어요 */ } } };
const save = Object.assign({ done: [] }, mem.get()); save.snd ??= save.mute ? 2 : 0; delete save.mute; // snd 0 모두, 1 음악 끔, 2 소리 끔

// ---- 그림 단추 ----
const BTN = c => `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="${c}" stroke="#12352A" stroke-width="3"/><g fill="#12352A"><circle cx="15" cy="15" r="3"/><circle cx="25" cy="15" r="3"/><circle cx="15" cy="25" r="3"/><circle cx="25" cy="25" r="3"/></g></svg>`;
const flagAt = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse rx="13" ry="4.5" fill="#12352A"/><path d="M0 0V-42" stroke="#F4EFE4" stroke-width="4" stroke-linecap="round"/><path d="M2-42C12-46 16-36 28-40V-22C16-18 12-28 2-24Z" fill="#F2E19B"/></g>`;
const flw = (x, y, r = 7) => [['#D93A7C', 0, 0], ['#F6A9C6', r * 1.3, 2], ['#EC6FA3', r * .6, -r]].map(([c, a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="${r}" fill="${c}"/>`).join('');
const tree = (x, y) => `<path d="M${x} ${y}V${y - 34}" stroke="#94633F" stroke-width="5"/><ellipse cx="${x}" cy="${y - 38}" rx="13" ry="8" fill="#184D34"/><ellipse cx="${x - 6}" cy="${y - 27}" rx="11" ry="7" fill="#28693F"/><ellipse cx="${x + 7}" cy="${y - 24}" rx="11" ry="7" fill="#1E5B3B"/>`;
const sand = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r + 4}" ry="${r * .62 + 4}" fill="#3B8A49"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .62}" fill="#FFFBEF"/>`;
const arch = y => `<path d="M0 ${y - 6}H100V${y + 26}H0Z" fill="#4AA9BE"/><path d="M10 ${y + 14}Q50 ${y - 32} 90 ${y + 14}L78 ${y + 16}Q50 ${y - 10} 22 ${y + 16}Z" fill="#DAD4C2" stroke="#8F876F" stroke-width="2.5"/>`;
const PIC = { flag: flagAt(50, 72, 1.2), flower: flw(24, 72, 9) + flw(68, 78, 8) + flagAt(48, 62, 1), sand: sand(38, 70, 24) + flagAt(68, 50, .8), bridge: arch(60) + flagAt(50, 36, .5), pine: tree(28, 80) + tree(74, 78) + flagAt(50, 66, .8), island: '<rect width="100" height="100" fill="#4AA9BE"/><ellipse cx="50" cy="68" rx="32" ry="15" fill="#74BF60"/>' + flagAt(48, 66, 1), sands: sand(30, 76, 17) + sand(70, 62, 15) + sand(30, 46, 12) + flagAt(64, 40, .6), stream: arch(66) + tree(20, 48) + sand(72, 40, 13), house: flw(14, 82, 7) + flw(76, 84, 7) + '<path d="M22 48H78V80H22Z" fill="#FFFDF7"/><path d="M14 50 32 26H68L86 50Z" fill="#12352A"/><path d="M44 62h12v18H44zM28 56h8v10h-8zM64 56h8v10h-8z" fill="#12352A"/><circle cx="50" cy="38" r="6" fill="#F2E19B"/>' };
const quilt = $('quilt'), SQ = ['#62B152', '#74BF60', '#4F9F4A'];
quilt.innerHTML = HOLES.map((h, i) => `<button class="sq" id="h${i + 1}" aria-label="${i + 1}번 홀"><svg viewBox="0 0 100 100"><rect width="100" height="100" fill="${SQ[i % 3]}"/>${PIC[h.id]}</svg><b>${BTN(COLS[i % 5])}</b></button>`).join('');
const nextHole = () => { const i = HOLES.findIndex(h => !save.done.includes(h.id)); return i < 0 ? 0 : i; };
const paintMenu = () => [...quilt.children].forEach((b, i) => { b.classList.toggle('done', save.done.includes(HOLES[i].id)); b.classList.toggle('next', i === nextHole()); });

// ---- 장면 ----
let W3; try { W3 = world(cv); } catch (e) { $('fail').hidden = false; quilt.hidden = true; throw e; }
const { R, S, cam } = W3, inst = (n, col, glow = .15) => { const m = new T.InstancedMesh(cap, threadMat(col, glow), n); m.frustumCulled = false; m.count = 0; S.add(m); return m; };
const ball = new T.Mesh(new T.SphereGeometry(BR, 32, 24), new T.MeshStandardMaterial({ color: '#FFFDF4', roughness: .4 })); S.add(ball);
{ const n = 26, m = new T.InstancedMesh(cap, threadMat(C.clay), n); for (let i = 0; i < n; i++) { const P = t => { const a = t * 6.2832, w = .42 * Math.sin(a * 2); return [Math.cos(a) * Math.cos(w), Math.sin(w), Math.sin(a) * Math.cos(w)].map(v => v * BR); }; place(m, i, P(i / n), P((i + .55) / n), .05); } ball.add(m); }
const blob = new T.Mesh(new T.CircleGeometry(1, 24), new T.MeshBasicMaterial({ color: '#06281A', transparent: true, opacity: .4, depthWrite: false })); blob.rotation.x = -Math.PI / 2; S.add(blob);
const trail = inst(900, C.y, .25), aimLine = inst(40, '#FFFDF6', .45), bits = new T.InstancedMesh(new T.SphereGeometry(.42, 8, 6), new T.MeshStandardMaterial({ roughness: .8 }), 90); bits.frustumCulled = false; bits.count = 0; S.add(bits);
const ghost = button('#FFFDF6'); ghost.visible = false; S.add(ghost); const halo = new T.Mesh(new T.TorusGeometry(2.4, .22, 8, 36), threadMat(C.y2, .6)); halo.rotation.x = Math.PI / 2; ghost.add(halo);
const tee = new T.Mesh(new T.CylinderGeometry(.34, .1, .75, 14), new T.MeshStandardMaterial({ color: C.clay })); S.add(tee);
const man = golfer(); man.scale.setScalar(.85); S.add(man); const arm = man.userData.arm;

let hole = null, idx = 0, mode = 'home', from = new T.Vector3(), pos = ball.position, vel = new T.Vector3(), st = null, sewn = [], trailN = 0, shotTrail = 0, lastPt = null, landed = false, wetHop = null, parts = [], shots = 0, armA = 0, armTo = 0, cheer = 0, time = 0, idle = 0, restT = 0, moveT = 0, endT = 0;
const camPos = new T.Vector3(), camLook = new T.Vector3(), wantP = new T.Vector3(), wantL = new T.Vector3(); let snap = true;
const surf = (x, z) => hole.surface(x, z), v = new T.Vector3();

function clearHole() { for (const b of sewn) { S.remove(b.m); b.m.traverse(o => { if (o.isMesh && o.geometry !== cap) o.geometry.dispose(); o.isInstancedMesh && o.dispose(); }); } sewn = []; trail.count = trailN = 0; aimLine.count = 0; bits.count = 0; parts = []; shots = 0; ghost.visible = false; wetHop = null; $('shots').innerHTML = ''; body.classList.remove('won'); }
function load(i) {
  clearHole(); hole?.dispose(); idx = i; hole = buildHole(S, HOLES[i], i + 1); const [cx, , cz] = hole.cup; W3.sunAt(cx / 2, mode === 'home' ? cz : cz / 2 - 4, mode === 'home' ? 56 : Math.hypot(cx, cz) / 2 + 34);
  pos.set(0, surf(0, 0).y + BR + .6, 0); tee.position.set(0, surf(0, 0).y + .3, 0); vel.set(0, 0, 0); ball.visible = true; ball.scale.setScalar(1); from.copy(pos); snap = true; setWater(mode !== 'home' && !!HOLES[i].water); told = false; if (mode === 'aim') say('hum', 700); idle = mode === 'aim' && !save.done.length ? 4 : 0; standBy();
}
// 인형을 공 옆에 세워요
function dirToCup() { v.set(hole.cup[0] - pos.x, 0, hole.cup[2] - pos.z); if (v.lengthSq() < 1) v.set(0, 0, -1); return v.normalize(); }
const lie = () => surf(pos.x, pos.z).on, far = () => Math.hypot(hole.cup[0] - pos.x, hole.cup[2] - pos.z), putting = () => lie() === 'green';
function standBy() {
  man.userData.club(putting() ? 'putter' : lie() !== 'sand' && far() > 58 ? 'driver' : 'iron');
  const d = dirToCup().clone(), sx = -d.z, sz = d.x; // 오른쪽
  let x = pos.x - sx * 3.9 - d.x * .3, z = pos.z - sz * 3.9 - d.z * .3, s = surf(x, z); if (s.on === 'water') { const a = surf(pos.x - d.x * 5, pos.z - d.z * 5); x = pos.x - d.x * 3.4 - sx * 2.8; z = pos.z - d.z * 3.4 - sz * 2.8; s = surf(x, z); if (s.on === 'water') s = a; }
  if (mode === 'home') { x = hole.cup[0] + 9; z = hole.cup[2] - 7; man.position.set(x, .7, z); man.rotation.y = .1; } else { man.position.set(x, s.y - .1, z); man.rotation.y = Math.atan2(pos.x - x, pos.z - z); }
  W3.shade();
}

// ---- 카메라 ----
function aimCam() {
  const d = dirToCup().clone(), D = Math.hypot(hole.cup[0] - pos.x, hole.cup[2] - pos.z), tall = cam.aspect < 1;
  const back = (D < 12 ? 13 : 17 + D * .155) + (tall ? 5 : 0), up = (D < 12 ? 9 : 10.5 + D * .095) + (tall ? 4 : 0), a = D < 12 ? 4 : 22 + D * .11;
  wantP.set(pos.x - d.x * back, pos.y + up, pos.z - d.z * back); wantL.set(pos.x + d.x * a, 1, pos.z + d.z * a);
}
function moveCam(dt) {
  if (mode === 'home') { const [x, , z] = hole.cup, s = Math.sin(time * .16) * 5, tall = cam.aspect < 1; wantP.set(x + 15 + s, 21, z + (tall ? 60 : 42)); wantL.set(x + 1, tall ? -4 : 6, z - 20); }
  else if (mode === 'aim') aimCam();
  else if (mode === 'fly' && !st.putt) { const [dx, dz] = st.dir, n = st.L.d < 25 ? 0 : clamp((moveT - .35) / .5); if (n) { wantP.set(pos.x - dx * 21, 10 + pos.y * .62, pos.z - dz * 21); wantL.set(pos.x + dx * 9, pos.y * .55 + 1, pos.z + dz * 9); } else wantL.lerp(v.set(pos.x, Math.min(pos.y, 16), pos.z), 1 - Math.exp(-dt * 2)); } // 공을 따라 날아가요
  else if (mode === 'won') { if (endT > 1.1) { const [cx, , cz] = hole.cup, L = Math.hypot(cx, cz), tall = cam.aspect < 1, h = tall ? L * 1.02 + 14 : L * .78 + 16, a = time * .07; wantP.set(cx * .5 + Math.sin(a) * 6, h + 6, cz * .5 + L * .55 + 12); wantL.set(cx * .5, 0, cz * .5 - (tall ? 0 : L * .06)); } else { const d = v.set(hole.cup[0] - from.x, 0, hole.cup[2] - from.z).normalize(); wantP.set(hole.cup[0] - d.x * 17, 12, hole.cup[2] - d.z * 17); wantL.set(hole.cup[0], 2, hole.cup[2]); } }
  const k = snap || (calm && mode !== 'fly') ? 1 : 1 - Math.exp(-dt * (mode === 'fly' ? 2.6 : 3.2)); snap = false; camPos.lerp(wantP, k); camLook.lerp(wantL, k); cam.position.copy(camPos); cam.lookAt(camLook);
}

// ---- 당기기 ----
let grab = null; const pullMax = () => Math.min(innerWidth, innerHeight) * .27;
function target(dx, dy) { // 손가락 움직임 → 떨어질 자리
  if (dy < 0) { dx = -dx; dy = -dy; } // 앞으로 밀어도 앞으로 가요
  const len = Math.hypot(dx, dy), k = clamp((len - 14) / (pullMax() - 14)), d = dirToCup(), yaw = clamp(Math.atan2(dx, Math.max(dy, .001)), -1.3, 1.3), c = Math.cos(yaw), s = Math.sin(yaw);
  const dir = [d.x * c + d.z * s, d.z * c - d.x * s], max = HOLES[idx].max, D = far();
  if (putting()) { // 그린에서는 굴려요. 방향이 대충 맞으면 들어가요
    const dist = 1.5 + k * 15, near = Math.abs(yaw) < .34 && dist > D * .8, x = near ? hole.cup[0] : pos.x + dir[0] * dist, z = near ? hole.cup[2] : pos.z + dir[1] * dist; return { x, z, k, near, len, putt: true, y: pos.y };
  }
  const bunker = lie() === 'sand'; let dist = bunker ? 14 + (max * .85 - 14) * k : 4 + (max - 4) * k; if (bunker) while (dist < 60 && surf(pos.x + dir[0] * dist, pos.z + dir[1] * dist).on === 'sand') dist += 1; // 모래에서는 살살 쳐도 꼭 나와요
  let x = pos.x + dir[0] * dist, z = pos.z + dir[1] * dist;
  const near = Math.hypot(x - hole.cup[0], z - hole.cup[2]) < 2; if (near) { x = hole.cup[0]; z = hole.cup[2]; } // 구멍 근처면 살짝 도와줘요
const is = HOLES[idx].isle; if (!near && is) { const ox = x - is.at[0], oz = z - is.at[1], o = Math.hypot(ox, oz); if (o > 9 && o < is.r + 9) { x = is.at[0] + ox / o * 9; z = is.at[1] + oz / o * 9; } } // 섬 가까이면 섬 위로
  const br = HOLES[idx].bridge; if (!near && br && Math.abs(z - br.at[1]) < br.half) { const o = x - br.at[0]; if (Math.abs(o) < BW + 3.5) x = br.at[0] + clamp(o, -2, 2); } // 다리 옆이면 다리 위로
  return { x, z, k, near, len, bunker, y: surf(x, z).y + BR };
}
function launch(t) { const d = Math.hypot(t.x - pos.x, t.z - pos.z) || .01; if (t.putt) { const s = (t.near ? 2.1 * d + 6 : 2.1 * d + 1) / d; return { d, f: 1, v: [(t.x - pos.x) * s, 0, (t.z - pos.z) * s] }; } const f = Math.sqrt((t.bunker ? .11 : .074) * d + .12); /* 높이 떠서 부드럽게 떨어져요 */ return { d, f, v: [(t.x - pos.x) / f, (t.y - pos.y) / f + G * f / 2, (t.z - pos.z) / f] }; }
let wasNear = false, told = false;
function showAim(t) {
  const L = launch(t), n = 5 + Math.round(t.k * 15), P = t.putt ? u => [lerp(pos.x, t.x, u), pos.y - BR + .25, lerp(pos.z, t.z, u)] : u => { const s = u * L.f; return [pos.x + L.v[0] * s, pos.y + L.v[1] * s - G * s * s / 2, pos.z + L.v[2] * s]; }; aimLine.count = n; for (let i = 0; i < n; i++) place(aimLine, i, P((i + .2) / n), P((i + .75) / n), t.putt ? .16 : .26 + t.k * .12); aimLine.instanceMatrix.needsUpdate = true;
  ghost.visible = true; ghost.position.set(t.x, t.y - BR + .3, t.z); ghost.scale.setScalar(t.putt ? .6 : 1 + L.d * .012); const good = t.near || !t.putt && surf(t.x, t.z).on === 'green'; halo.visible = good; if (good && !wasNear) play.near(); wasNear = good;
}
function hideAim() { aimLine.count = 0; ghost.visible = false; wasNear = false; $('pull').classList.remove('on'); play.relax(); }
cv.addEventListener('pointerdown', e => { wake(); if (mode !== 'aim' || (grab && Math.hypot(grab.dx, grab.dy) > 18)) return; grab = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { cv.setPointerCapture(e.pointerId); } catch { /* 괜찮아요 */ } idle = 0; hand(false); });
cv.addEventListener('pointermove', e => {
  if (!grab || e.pointerId !== grab.id || mode !== 'aim') return; grab.dx = e.clientX - grab.x; grab.dy = e.clientY - grab.y; idle = 0; const len = Math.hypot(grab.dx, grab.dy); if (len < 18) { hideAim(); armTo = 0; return; }
  const t = target(grab.dx, grab.dy), c = Math.min(1, pullMax() / len), gx = grab.x + grab.dx * c, gy = grab.y + grab.dy * c; showAim(t); armTo = .5 + t.k * 1.7; play.stretch(t.k);
  $('pull').classList.add('on'); $('yarn').setAttribute('d', `M${grab.x} ${grab.y}L${gx} ${gy}`); $('grip').setAttribute('transform', `translate(${gx} ${gy})`);
});
cv.addEventListener('pointerup', e => { if (!grab || e.pointerId !== grab.id) return; const { dx, dy } = grab; grab = null; if (mode === 'aim' && Math.hypot(dx, dy) >= 18) shoot(target(dx, dy)); hideAim(); });
cv.addEventListener('pointercancel', e => { if (grab?.id === e.pointerId) { grab = null; armTo = 0; hideAim(); } });
for (const n of ['touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), { passive: false });

// ---- 공 ----
function shoot(t) { from.copy(pos); const L = launch(t); mode = 'swing'; armTo = t.putt ? -.5 : -1.2 - t.k; hand(false); st = { t: .1, L, k: t.k, putt: t.putt, bunker: t.bunker, dir: [(t.x - pos.x) / L.d, (t.z - pos.z) / L.d] }; }
function count() { const c = COLS[shots++ % 5]; if (shots <= 12) $('shots').insertAdjacentHTML('beforeend', `<i style="background:none">${BTN(c).replace('<svg', '<svg style="width:40px"')}</i>`); return c; }
function sewButton(x, y, z) { const c = count(), m = button(c); m.position.set(x, y + .22, z); m.scale.setScalar(.01); S.add(m); sewn.push({ m, t: 0 }); play.sew(); }
function drawTrail() { if (!lastPt) { lastPt = pos.clone(); return; } const L = lastPt.distanceTo(pos); if (L < 1.7 || trailN >= 900) return; const a = lastPt.toArray(), b = pos.toArray(); place(trail, trailN++, a, a.map((w, i) => lerp(w, b[i], .6)), .24); trail.count = trailN; trail.instanceMatrix.needsUpdate = true; lastPt.copy(pos); }
function burst(x, y, z, cols, n, up = 9, wide = 6) { for (let i = 0; i < n && parts.length < 90; i++) { const a = Math.random() * 6.28, r = Math.random() * wide; parts.push({ p: [x, y, z], v: [Math.cos(a) * r, up * (.5 + Math.random() * .7), Math.sin(a) * r], t: 1 + Math.random() * .8, s: .5 + Math.random(), c: cols[i % cols.length] }); } }
const col = new T.Color(), mm = new T.Matrix4();
function runParts(dt) { parts = parts.filter(p => (p.t -= dt) > 0); parts.forEach((p, i) => { p.v[1] -= 16 * dt; p.p = p.p.map((w, k) => w + p.v[k] * dt); const s = p.s * Math.min(1, p.t * 2); mm.makeScale(s, s, s).setPosition(...p.p); bits.setMatrixAt(i, mm); bits.setColorAt(i, col.set(p.c)); }); bits.count = parts.length; if (parts.length) { bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true; } }
function hopTo(p, wait) { wetHop = { a: pos.clone(), b: p.clone(), t: -wait, d: .75 }; mode = 'hop'; }
function settle() { // 멈췄어요
  const [d, at] = hole.toRoute(pos.x, pos.z); vel.set(0, 0, 0);
  if (d > 19 && surf(pos.x, pos.z).on !== 'green') { const k = (d - 8) / d, x = lerp(pos.x, at[0], k), z = lerp(pos.z, at[1], k); let p = v.set(x, surf(x, z).y + BR, z); if (surf(x, z).on === 'water') p = from; hopTo(p, .15); return; } // 숲에 들어가면 잔디로 폴짝
  mode = 'aim'; idle = 0; armTo = 0; standBy();
}
function win() {
  mode = 'won'; endT = 0; cheer = 1; play.cup(); say(shots === 1 ? 'yay' : ['wow', 'yay'], 1350); setTimeout(() => mode === 'won' && play.clap(), 1500); const [x, y, z] = hole.cup; burst(x, y + 1, z, ['#D93A7C', '#F6A9C6', '#FFFDF6', C.y, C.y2], 60, 17, 9); man.position.set(x - 6, y, z + 1); man.rotation.y = .3; W3.shade();
  const id = HOLES[idx].id; if (!save.done.includes(id)) { save.done.push(id); mem.put(save); } if (id === 'house' || save.done.length === HOLES.length) setTimeout(() => mode === 'won' && (play.party(), play.clap(30), say('wow', 2200)), 1900);
}
const dr = () => far() > 58;
function step(dt) {
  const [cx, cy, cz] = hole.cup;
  if (mode === 'swing') { if ((st.t -= dt) <= 0) { vel.set(...st.L.v); mode = 'fly'; landed = !!st.putt; restT = moveT = 0; shotTrail = trailN; lastPt = null; if (st.putt) { count(); play.putt(); } else play.hit(st.k, dr()); aimCam(); if (st.bunker) { play.sand(); burst(pos.x, 1, pos.z, ['#FFFBEF', '#EADFC4'], 40, 13, 6); } else if (st.k > .4 && !st.putt) burst(pos.x, pos.y - .8, pos.z, ['#74BF60', '#409355'], 8, 6, 4); } return; }
  if (mode === 'hop') { const h = wetHop; if (h.t < 0) { h.t += dt; if (h.t >= 0) { play.hop(); ball.visible = true; h.t = 0; } return; } h.t = Math.min(1, h.t + dt / h.d); pos.lerpVectors(h.a, h.b, h.t); pos.y += Math.sin(h.t * Math.PI) * 9; if (h.t >= 1) { wetHop = null; play.bump(); mode = 'aim'; idle = 0; armTo = 0; standBy(); } return; }
  if (mode === 'won') { if (pos.y > cy - 2) pos.y -= dt * 9; else ball.visible = false; return; }
  if (mode !== 'fly') return;
  moveT += dt; let s = surf(pos.x, pos.z), air = pos.y > s.y + BR + .02 || vel.y > 0, dc = Math.hypot(pos.x - cx, pos.z - cz);
  if (landed && dc < 1.6 && pos.y < cy + BR + 1.2 && Math.hypot(vel.x, vel.z) < 17) { pos.x = cx; pos.z = cz; drawTrail(); win(); return; }
  if (air) vel.y -= G * dt; else { const f = Math.exp(-dt * (s.on === 'bridge' ? 2.8 : s.on === 'green' && !st.putt ? 3.2 : 2.1)); vel.x *= f; vel.z *= f; if (dc < (st.putt ? 9 : 2.6) && dc > .1) { const p = 20 * dt; vel.x += (cx - pos.x) / dc * p; vel.z += (cz - pos.z) / dc * p; const sp = Math.hypot(vel.x, vel.z), m = 6 + dc; if (sp > m) { vel.x *= m / sp; vel.z *= m / sp; } } }
  pos.addScaledVector(vel, dt); ball.rotation.x += vel.z * dt * .8; ball.rotation.z -= vel.x * dt * .8;
  for (const [x, z, h] of hole.trunks) { const dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz); if (d < 1.9 && pos.y < h) { const nx = dx / d || 1, nz = dz / d, vn = vel.x * nx + vel.z * nz; pos.x = x + nx * 1.9; pos.z = z + nz * 1.9; if (vn < 0) { vel.x -= 1.55 * vn * nx; vel.z -= 1.55 * vn * nz; if (vn < -4) { play.boing(); burst(x, pos.y, z, ['#28693F', '#31764A'], 10, 4, 5); } } } }
  s = surf(pos.x, pos.z); const g = s.y + BR;
  if (s.b && !air) { const lim = BW - BR; if (Math.abs(s.b.v) > lim) { pos.x -= s.b.v - Math.sign(s.b.v) * lim; vel.x *= -.4; } }
  if (pos.y <= g) {
    if (s.on === 'water') { play.splash(); say('oops', 350); burst(pos.x, .6, pos.z, ['#A9DDE2', '#FFFFFF', '#4AA9BE'], 34, 13, 5); ball.visible = false; trailN = trail.count = shotTrail; lastPt = null; pos.y = .5; hopTo(from, .8); return; } // 실을 풀고 바로 다시
    const hit = -vel.y; pos.y = g;
    if (!landed) { landed = true; drawTrail(); sewButton(pos.x, s.y, pos.z); if (Math.hypot(pos.x - cx, pos.z - cz) < 2.1 && s.on === 'green') { const f = .42; vel.set((cx - pos.x) / f, G * f / 2, (cz - pos.z) / f); return; } }
    if (s.on === 'sand') { play.sand(); say('oops', 300); burst(pos.x, 1, pos.z, ['#FFFBEF', '#EADFC4'], 22, 8, 5); pos.y -= .2; settle(); return; }
    if (hit > 3.2) { const stop = s.on === 'green' || HOLES[idx].isle && pos.z < -40, soft = stop ? .2 : .42; vel.y = hit * (stop ? .22 : .33); vel.x *= soft; vel.z *= soft; // 그린에서는 딱 서요
      s.on === 'bridge' ? play.stone() : play.bump(); } else vel.y = 0;
  } else if (!air) pos.y = Math.max(g, pos.y - dt * 20);
  drawTrail(); const sp = Math.hypot(vel.x, vel.z); if (vel.y === 0 && sp < 1.1 && (dc > 9 || !st.putt || sp < .3)) restT += dt; else restT = 0; if (restT > .12 || moveT > 9) settle();
}

// ---- 도움 손: 가만히 있으면 당기는 법을 보여 줘요 ----
function hand(on) { const h = $('hand'); if (on === h.classList.contains('on')) return; if (on) { v.copy(pos).project(cam); h.style.left = (v.x + 1) / 2 * innerWidth - 20 + 'px'; h.style.top = Math.min((1 - v.y) / 2 * innerHeight, innerHeight - 250) + 'px'; } h.classList.toggle('on', on); }

// ---- 화면 넘기기 ----
let busy = false;
function go(m, i) { if (busy) return; busy = true; grab = null; hideAim(); hand(false); $('veil').classList.add('on'); setTimeout(() => { mode = m; body.classList.toggle('home', m === 'home'); hush(); cheer = 0; armTo = armA = 0; try { load(i); } finally { paintMenu(); frameOnce(); setTimeout(() => { $('veil').classList.remove('on'); busy = false; }, 60); } }, 400); }
quilt.addEventListener('click', e => { const b = e.target.closest('.sq'); if (b) { wake(); play.tap(); go('aim', [...quilt.children].indexOf(b)); } });
const tap = (id, f) => $(id).addEventListener('click', () => { wake(); play.tap(); f(); });
tap('bHome', () => go('home', 8)); tap('bAgain', () => go('aim', idx)); tap('bNext', () => idx === HOLES.length - 1 ? go('home', 8) : go('aim', idx + 1));
const sound = () => { setLevel(save.snd); $('bSound').dataset.s = save.snd; }; $('bSound').addEventListener('click', () => { wake(); save.snd = (save.snd + 1) % 3; mem.put(save); sound(); play.tap(); }); sound();
addEventListener('pointerup', wake); // 아이패드는 손을 뗄 때 소리가 열려요

// ---- 그리기 ----
let vw = 0, vh = 0, last = 0, acc = 0, slow = 0, ratio = Math.min(devicePixelRatio || 1, 1.6);
function size() { if (vw === innerWidth && vh === innerHeight) return; vw = innerWidth; vh = innerHeight; R.setPixelRatio(ratio); R.setSize(vw, vh, false); cam.aspect = vw / vh; cam.fov = cam.aspect < 1 ? 52 : 40; cam.updateProjectionMatrix(); snap = true; }
function tick(dt) {
  time += dt; acc = Math.min(acc + dt, .1); while (acc > 1 / 120) { step(1 / 120); acc -= 1 / 120; }
  if (mode === 'won') { endT += dt; if (endT > 1.5) body.classList.add('won'); }
  if (mode === 'aim' && !grab) { idle += dt; if (idle > 5) { hand(true); if (!told) { told = true; say('huh'); } } }
  armA += (armTo - armA) * (1 - Math.exp(-dt * (armTo < 0 ? 26 : 12))); arm.rotation.set(armA * .25, 0, armA * -1.25);
  if (cheer) { man.position.y = hole.cup[1] + Math.abs(Math.sin(time * 6)) * 1.8; arm.rotation.set(-1.9, 0, Math.sin(time * 12) * .3); }
  for (const b of sewn) if (b.t < 1) { b.t = Math.min(1, b.t + dt * 3.4); b.m.scale.setScalar(Math.max(.01, 1.15 * (b.t < .6 ? b.t / .6 * 1.3 : lerp(1.3, 1, (b.t - .6) / .4)))); }
  if (ghost.visible) ghost.rotation.y += dt * 1.5; const g = surf(pos.x, pos.z).y, hgt = Math.max(0, pos.y - g - BR); blob.visible = ball.visible && mode !== 'won'; blob.position.set(pos.x + hgt * .5, g + .08, pos.z - hgt * .4); blob.scale.setScalar(1.05 + hgt * .05);
  runParts(dt); hole.tick(time); if (Math.random() < dt * .07 && !document.hidden) mode !== 'home' && HOLES[idx].water && Math.random() < .3 ? play.quack() : play.bird(); size(); moveCam(dt);
}
function frameOnce() { snap = true; tick(.0001); R.render(S, cam); }
function frame(now) { requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (document.hidden || busy && $('veil').classList.contains('on') || self.golfHold) return; tick(Math.min(.05, raw || .016)); R.render(S, cam); if (raw > .03 && raw < .5) { if (++slow > 90 && ratio > 1) { ratio = Math.max(1, ratio - .3); vw = 0; slow = 0; } } else slow = Math.max(0, slow - 1); } // 느린 기기에서는 조금 덜 또렷하게
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 300); });

function start(d = {}) { mode = d.play ? 'aim' : 'home'; body.classList.toggle('home', !d.play); load(d.play ? d.i | 0 : 8); paintMenu(); frameOnce(); requestAnimationFrame(frame); }
const hot = self.claude?.hot; hot?.snapshot?.(() => ({ play: mode !== 'home', i: idx })); if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
self.golf = { info: () => ({ mode, lie: lie(), idx, pos: pos.toArray(), shots, cup: hole?.cup, done: save.done }), step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) tick(dt); }, draw() { R.render(S, cam); }, aim: (dx, dy) => target(dx, dy), go, load(m, i) { mode = m; body.classList.toggle('home', m === 'home'); cheer = 0; load(i); }, shoot, shootAt(x, z) { shoot({ x, z, y: surf(x, z).y + BR, k: .7 }); } };
