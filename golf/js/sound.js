// 소리는 모두 그 자리에서 만들어요. 파일도, 인터넷도 필요 없어요.
let A = null, out = null, mus = null, brook = null, noise = null, level = 0, pull = null, wet = false; // level 0 모두, 1 음악만 끔, 2 모두 끔
export function wake() {
  try {
    if (!A) {
      if (navigator.audioSession) navigator.audioSession.type = 'playback'; // 무음 모드에서도 들리게
      A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.connect(A.destination); mus = A.createGain(); mus.connect(out);
      noise = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      { const b = A.createBufferSource(), q = A.createBiquadFilter(); brook = A.createGain(); brook.gain.value = 0; b.buffer = noise; b.loop = true; q.type = 'bandpass'; q.frequency.value = 620; q.Q.value = .8; b.connect(q).connect(brook).connect(out); b.start(); } // 물소리
      apply(); next = A.currentTime + .3; setInterval(band, 120);
    }
    if (A.state !== 'running') A.resume().catch(() => {});
  } catch { A = null; }
}
const apply = () => { if (!A) return; const t = A.currentTime; out.gain.setTargetAtTime(level === 2 ? 0 : .7, t, .03); mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(level ? 0 : 1, t, .1); brook.gain.setTargetAtTime(wet ? .035 : 0, t, .4); };
export const setLevel = v => { level = v; apply(); };
export const setWater = v => { wet = v; apply(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); A?.suspend().catch(() => {}); } else A?.resume().catch(() => {}); }); // 게임을 나가면 조용히

// ---- 배경음악: 오르골 열여섯 마디. 직접 지은 가락이에요 ----
const TUNE = [[67, 0, 72, 0, 76, 0, 74, 72], [69, 0, 72, 0, 69, 0, 67, 0], [69, 0, 72, 0, 77, 0, 76, 74], [74, 0, 0, 71, 67, 0, 0, 0], [67, 0, 72, 0, 76, 0, 74, 72], [76, 0, 79, 0, 76, 0, 72, 0], [74, 76, 74, 0, 71, 0, 74, 0], [72, 0, 0, 0, 72, 0, 0, 0],
  [81, 0, 77, 0, 81, 0, 77, 0], [79, 0, 76, 0, 72, 0, 0, 0], [77, 0, 74, 0, 77, 0, 74, 0], [76, 74, 71, 0, 67, 0, 0, 0], [69, 72, 77, 0, 76, 0, 74, 0], [76, 0, 72, 0, 67, 0, 0, 0], [71, 72, 74, 0, 71, 0, 67, 0], [72, 0, 76, 0, 72, 0, 0, 0]].flat();
const CH = { C: [48, 64, 67], A: [45, 60, 64], F: [41, 60, 65], D: [50, 62, 65], G: [43, 59, 62] }, BARS = [...'CAFGCAGCFCDGFCGC'], hz = m => 440 * 2 ** ((m - 69) / 12), EIGHTH = .29;
let next = 0, beat = 0;
function note(m, at, len, vol, type) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = hz(m); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .01); g.gain.exponentialRampToValueAtTime(.0005, at + len); o.connect(g).connect(mus); o.start(at); o.stop(at + len + .02); }
function band() {
  if (!A || A.state !== 'running' || level) { next = 0; return; } if (next < A.currentTime) next = A.currentTime + .08;
  while (next < A.currentTime + .4) { const i = beat % TUNE.length, m = TUNE[i], c = CH[BARS[i >> 3]], k = i % 8; if (m) { note(m, next, .9, .075, 'sine'); note(m + 24, next, .18, .016, 'sine'); } if (k === 0) note(c[0], next, .8, .085, 'triangle'); if (k === 4) note(c[0] + 7, next, .5, .05, 'triangle'); if (k === 2 || k === 6) { note(c[1], next, .28, .03, 'triangle'); note(c[2], next, .28, .03, 'triangle'); } next += EIGHTH; beat++; }
}
const duck = s => { if (!A || level) return; const t = A.currentTime; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(.22, t, .06); mus.gain.setTargetAtTime(1, t + s, .3); }; // 효과음과 목소리가 잘 들리게

// ---- 인형 소리: 말 대신 "우와!", "어어?" 같은 짧은 흥얼거림 ----
const VOW = { a: [880, 1450, 2900], o: [520, 920, 2800], u: [390, 950, 2700], i: [340, 2500, 3300], e: [640, 1150, 2850] };
// 한 마디: [시작(초), 길이, 처음 음, 끝 음, 처음 모음, 끝 모음]
const SAY = { wow: [[0, .2, 300, 400, 'u', 'u'], [.17, .55, 430, 330, 'a', 'a']], yay: [[0, .24, 390, 480, 'i', 'a'], [.27, .55, 590, 540, 'o', 'o']], oops: [[0, .22, 400, 370, 'e', 'e'], [.28, .45, 370, 240, 'e', 'o']], huh: [[0, .32, 300, 460, 'e', 'e']], hum: [[0, .16, 330, 330, 'u', 'u'], [.2, .16, 392, 392, 'u', 'u'], [.4, .34, 494, 480, 'u', 'o']] };
let timer = 0;
export const hush = () => clearTimeout(timer);
export function say(name, wait = 0) {
  clearTimeout(timer); timer = setTimeout(() => { if (!A || A.state !== 'running') return; const w = Array.isArray(name) ? name[Math.floor(Math.random() * name.length)] : name; duck(.9);
    for (const [at, len, f0, f1, v0, v1] of SAY[w]) { const t = A.currentTime + .02 + at, o = A.createOscillator(), g = A.createGain(), lfo = A.createOscillator(), dep = A.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); lfo.frequency.value = 6; dep.gain.value = 6; lfo.connect(dep).connect(o.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.62, t + .05); g.gain.setValueAtTime(.62, t + len * .55); g.gain.linearRampToValueAtTime(0, t + len);
      VOW[v0].forEach((f, k) => { const q = A.createBiquadFilter(), l = A.createGain(); q.type = 'bandpass'; q.Q.value = [5, 8, 10][k]; q.frequency.setValueAtTime(f, t); q.frequency.linearRampToValueAtTime(VOW[v1][k], t + len * .7); l.gain.value = [1, .42, .12][k]; o.connect(q).connect(l).connect(g); });
      g.connect(out); o.start(t); lfo.start(t); o.stop(t + len + .02); lfo.stop(t + len + .02); } }, wait);
}
function tone(f, t = 0, len = .3, vol = .3, type = 'sine', to = f) { if (!A) return; const o = A.createOscillator(), g = A.createGain(), s = A.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + len); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .008); g.gain.exponentialRampToValueAtTime(.001, s + len); o.connect(g).connect(out); o.start(s); o.stop(s + len + .02); }
function hiss(f, t, len, vol, to = f, type = 'bandpass') { if (!A) return; const b = A.createBufferSource(), g = A.createGain(), q = A.createBiquadFilter(), s = A.currentTime + t; b.buffer = noise; q.type = type; q.frequency.setValueAtTime(f, s); q.frequency.exponentialRampToValueAtTime(to, s + len); g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.001, s + len); b.connect(q).connect(g).connect(out); b.start(s); b.stop(s + len); }
const bell = (f, t, v = .25) => { tone(f, t, .7, v); tone(f * 4, t, .16, v * .3); }; // 실로폰
export const play = {
  tap() { bell(784, 0, .16); },
  stretch(k) { // 당길수록 높아지는 고무줄 소리
    const s = Math.round(k * 7); if (s !== pull) { if (pull !== null && s > 0) tone(220 * 2 ** (s / 7), 0, .1, .13, 'triangle'); pull = s; } },
  relax() { pull = null; },
  near() { bell(1175, 0, .12); },
  putt() { tone(760, 0, .06, .3, 'triangle', 420); },
  hit(k, wood) { if (wood) { hiss(3400, 0, .035, .9); tone(1250, 0, .16, .22, 'triangle', 980); } hiss(1800, 0, .06, .7); tone(520, 0, .1, .4, 'triangle', 170); hiss(500, .03, .45, .1 + k * .16, 1900); },
  sew() { tone(420, 0, .12, .35, 'sine', 880); bell(1047, .06, .16); },
  stone() { tone(980, 0, .05, .25, 'square', 700); tone(1300, .03, .08, .14, 'triangle', 900); }, // 돌다리 또각
  quack() { for (const t of [0, .2]) { tone(330, t, .13, .07, 'sawtooth', 230); hiss(1100, t, .12, .08, 800); } },
  bump() { tone(180, 0, .09, .16, 'sine', 110); },
  boing() { for (let i = 0; i < 4; i++) tone(170 + i * 24, i * .075, .1, .26 - i * .05, 'triangle', 330 + i * 24); },
  sand() { hiss(2600, 0, .32, .4, 700); },
  splash() { hiss(900, 0, .5, .6, 260, 'lowpass'); for (let i = 0; i < 4; i++) tone(330 + i * 130, .12 + i * .08, .1, .16, 'sine', 640 + i * 150); for (const t of [.62, .84]) { tone(330, t, .13, .1, 'sawtooth', 230); hiss(1100, t, .12, .12, 800); } },
  hop() { tone(300, 0, .32, .22, 'sine', 760); },
  cup() { duck(1.6); tone(700, 0, .14, .3, 'sine', 180); tone(230, .13, .1, .25, 'triangle', 140); [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => bell(f, .35 + i * .13, .26)); },
  clap(n = 16) { for (let i = 0; i < n; i++) { const t = i * .085 + Math.random() * .05; hiss(1100 + Math.random() * 900, t, .07, .6 * Math.min(1, (n - i) / 5)); } }, // 짝짝짝
  party() { duck(2.4); [523, 523, 659, 784, 784, 659, 784, 1047, 988, 1047, 1319, 1568].forEach((f, i) => { bell(f, i * .17, .24); if (i % 2 === 0) tone(f / 4, i * .17, .28, .16, 'triangle'); }); },
  bird() { for (let i = 0; i < 3; i++) tone(2300 + Math.random() * 500, i * .13, .09, .03, 'sine', 3000); },
};
