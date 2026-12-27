// 소리는 모두 그 자리에서 만들어요. 파일도, 인터넷도 필요 없어요.
let A = null, out = null, noise = null, on = true, pull = null;
export function wake() {
  try {
    if (!A) {
      if (navigator.audioSession) navigator.audioSession.type = 'playback'; // 무음 모드에서도 들리게
      A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = on ? .7 : 0; out.connect(A.destination);
      noise = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (A.state !== 'running') A.resume().catch(() => {});
  } catch { A = null; }
}
export const setOn = v => { on = v; if (out) out.gain.value = v ? .7 : 0; };
function tone(f, t = 0, len = .3, vol = .3, type = 'sine', to = f) { if (!A) return; const o = A.createOscillator(), g = A.createGain(), s = A.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + len); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .008); g.gain.exponentialRampToValueAtTime(.001, s + len); o.connect(g).connect(out); o.start(s); o.stop(s + len + .02); }
function hiss(f, t, len, vol, to = f, type = 'bandpass') { if (!A) return; const b = A.createBufferSource(), g = A.createGain(), q = A.createBiquadFilter(), s = A.currentTime + t; b.buffer = noise; q.type = type; q.frequency.setValueAtTime(f, s); q.frequency.exponentialRampToValueAtTime(to, s + len); g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.001, s + len); b.connect(q).connect(g).connect(out); b.start(s); b.stop(s + len); }
const bell = (f, t, v = .25) => { tone(f, t, .7, v); tone(f * 4, t, .16, v * .3); }; // 실로폰
export const play = {
  tap() { bell(784, 0, .16); },
  stretch(k) { // 당길수록 높아지는 고무줄 소리
    const s = Math.round(k * 7); if (s !== pull) { if (pull !== null && s > 0) tone(220 * 2 ** (s / 7), 0, .1, .13, 'triangle'); pull = s; } },
  relax() { pull = null; },
  near() { bell(1175, 0, .12); },
  hit(k) { hiss(1800, 0, .06, .7); tone(520, 0, .1, .4, 'triangle', 170); hiss(500, .03, .45, .1 + k * .16, 1900); },
  sew() { tone(420, 0, .12, .35, 'sine', 880); bell(1047, .06, .16); },
  bump() { tone(180, 0, .09, .16, 'sine', 110); },
  boing() { for (let i = 0; i < 4; i++) tone(170 + i * 24, i * .075, .1, .26 - i * .05, 'triangle', 330 + i * 24); },
  sand() { hiss(2600, 0, .32, .4, 700); },
  splash() { hiss(900, 0, .5, .6, 260, 'lowpass'); for (let i = 0; i < 4; i++) tone(330 + i * 130, .12 + i * .08, .1, .16, 'sine', 640 + i * 150); for (const t of [.62, .84]) { tone(330, t, .13, .1, 'sawtooth', 230); hiss(1100, t, .12, .12, 800); } },
  hop() { tone(300, 0, .32, .22, 'sine', 760); },
  cup() { tone(700, 0, .14, .3, 'sine', 180); tone(230, .13, .1, .25, 'triangle', 140); [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => bell(f, .35 + i * .13, .26)); },
  party() { [523, 523, 659, 784, 784, 659, 784, 1047, 988, 1047, 1319, 1568].forEach((f, i) => { bell(f, i * .17, .24); if (i % 2 === 0) tone(f / 4, i * .17, .28, .16, 'triangle'); }); },
  bird() { for (let i = 0; i < 3; i++) tone(2300 + Math.random() * 500, i * .13, .09, .03, 'sine', 3000); },
};
