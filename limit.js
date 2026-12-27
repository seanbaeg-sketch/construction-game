/* 게임마다 10분 놀고 2시간 쉬기. 세 게임이 같이 쓰는 파일이라 게임 코드보다 먼저 불러야 해요.
   <script src="limit.js" data-game="builder"></script>
   - 화면에 떠 있는 시간만 세고, 껐다 켜도 이어서 세요. 2시간 넘게 쉬었다 오면 처음부터 다시 10분이에요. */
(() => {
  const PLAY = 10 * 60e3, REST = 2 * 60 * 60e3, WARN = 60e3;
  const KEY = 'limit-' + document.currentScript.dataset.game;
  let mem = {}, locked = false, box = null, bar = null, prev = performance.now();
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && typeof v === 'object') mem = v; } catch {} return mem; };
  const write = v => { mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };

  /* 쉬는 동안 게임의 소리, 그림, 손가락 입력을 모두 멈춰요 */
  const ctxs = [], Native = window.AudioContext || window.webkitAudioContext;
  if (Native) window.AudioContext = window.webkitAudioContext = class extends Native {
    constructor(...a) { super(...a); ctxs.push(this); }
    resume() { return locked ? Promise.resolve() : super.resume(); }
  };
  const syn = window.speechSynthesis;
  if (syn) { const speak = syn.speak.bind(syn); try { syn.speak = u => { if (!locked) speak(u); }; } catch {} }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = f => raf(n => { if (!locked) f(n); });
  for (const e of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'click', 'keydown', 'keyup'])
    window.addEventListener(e, ev => { if (locked) { ev.stopImmediatePropagation(); if (ev.cancelable) ev.preventDefault(); } }, { capture: true, passive: false });

  const css = `
#limit-bar{position:fixed;left:0;right:0;top:env(safe-area-inset-top);height:8px;z-index:2147483000;pointer-events:none;background:#0b1e3f55}
#limit-bar i{display:block;height:100%;background:#ffd84d;border-radius:0 8px 8px 0;position:relative;transition:width 1s linear}
#limit-bar svg{position:absolute;right:-16px;top:-6px;width:32px;height:32px}
#limit-box{position:fixed;inset:0;z-index:2147483001;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:min(5vh,40px);background:linear-gradient(#0b1e3f,#27477f);touch-action:none;-webkit-user-select:none;user-select:none}
#limit-box .moon{width:min(52vw,46vh);height:auto;animation:limit-bob 5s ease-in-out infinite}
#limit-box .stars{display:flex;gap:min(2vw,16px)}
#limit-box .stars svg{width:min(9vw,60px);height:min(9vw,60px);fill:#ffffff24}
#limit-box .stars svg.on{fill:#ffd84d}
#limit-box p{margin:0;color:#ffffffb0;font:18px/1.3 "Apple SD Gothic Neo",sans-serif}
@keyframes limit-bob{50%{transform:translateY(-10px) rotate(-3deg)}}
@media (prefers-reduced-motion:reduce){#limit-box .moon{animation:none}}`;
  const STAR = '<svg viewBox="0 0 40 40"><path d="m20 3 5 11 12 1.500-9 8.300 2.500 12L20 30 9.500 35.800l2.500-12-9-8.300L15 14z"/></svg>';
  const MOON = `<svg class="moon" viewBox="0 0 240 220" aria-hidden="true"><circle cx="110" cy="122" r="82" fill="#ffe38a"/><circle cx="66" cy="150" r="13" fill="#ffb88a"/><circle cx="154" cy="150" r="13" fill="#ffb88a"/>
<path d="M66 124q13 13 26 0M128 124q13 13 26 0M100 154q10 9 20 0" fill="none" stroke="#5b4320" stroke-width="6" stroke-linecap="round"/>
<path d="M36 88Q58 10 128 14Q184 18 203 80Q188 64 172 60Q182 76 186 100Q110 62 36 88z" fill="#4f9be8"/><path d="M34 92q76-30 150 8" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round"/><circle cx="203" cy="80" r="14" fill="#fff"/>
<path d="M204 128h18l-18 20h18M196 168h12l-12 14h12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const el = (id, html) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; document.body.append(d); return d; };

  function lock(until) {
    if (!locked) {
      locked = true;
      try { syn?.cancel(); } catch {}
      if (bar) { bar.remove(); bar = null; }
      box = el('limit-box', MOON + '<div class="stars" aria-hidden="true">' + STAR.repeat(8) + '</div><p></p>');
      box.querySelector('p').textContent = new Date(until).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }) + '에 다시 할 수 있어요';
    }
    for (const c of ctxs) if (c.state === 'running') c.suspend().catch(() => {});
    /* 별 하나가 15분. 여덟 개가 다 켜지면 다시 놀 수 있어요 */
    const lit = Math.floor((1 - (until - Date.now()) / REST) * 8);
    box.querySelectorAll('.stars svg').forEach((s, i) => s.classList.toggle('on', i < lit));
  }

  function tick() {
    const p = performance.now(), dt = Math.min(p - prev, 2000), now = Date.now(); prev = p;
    let { used = 0, last = now, until = 0 } = read();
    if (until) {
      if (until > now + REST) write({ until: until = now + REST }); /* 기기 시계가 뒤로 바뀐 경우 */
      if (now < until) return lock(until);
      write({});
      if (locked) location.reload();
      return;
    }
    if (document.hidden) return;
    if (now - last >= REST) used = 0;
    used += dt;
    if (used >= PLAY) { write({ until: now + REST }); return lock(now + REST); }
    write({ used, last: now });
    const left = PLAY - used;
    if (left <= WARN) {
      bar ||= el('limit-bar', '<i><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#ffe38a" stroke="#0b1e3f" stroke-width="2"/><path d="M8 16q3 3 6 0M18 16q3 3 6 0M13 22q3 2 6 0" fill="none" stroke="#5b4320" stroke-width="2" stroke-linecap="round"/></svg></i>');
      bar.firstChild.style.width = left / WARN * 100 + '%';
    }
  }
  const start = () => { document.head.append(Object.assign(document.createElement('style'), { textContent: css })); tick(); setInterval(tick, 1000); };
  document.addEventListener('visibilitychange', () => { prev = performance.now(); if (document.body) tick(); });
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
