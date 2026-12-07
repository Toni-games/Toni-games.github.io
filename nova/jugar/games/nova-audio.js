/* NOVA · control del volumen de los juegos (para poner tu propia música encima). */
(function () {
  if (window.__novaAudio) return; window.__novaAudio = true;
  const vol = () => { try { const v = parseFloat(localStorage.getItem('novaGameVol')); return isNaN(v) ? 1 : v; } catch (e) { return 1; } };
  const gains = [];
  const Base = window.AudioContext || window.webkitAudioContext; if (!Base) return;
  let liteA = /[?&]lite=1/.test(location.search);
  try { if (!liteA && window.top !== window) liteA = /[?&]lite=1/.test(window.top.location.search); } catch (e) {}
  try { if (!liteA) liteA = localStorage.getItem('novaLite') === '1'; } catch (e) {}
  class NovaCtx extends Base {
    // En ordenadores lentos: búfer de sonido más grande para que la música no se corte
    constructor(o) { super(liteA ? Object.assign({ latencyHint: 'playback' }, o || {}) : o); }
    get destination() {
      if (!this.__ng) { const real = super.destination; this.__ng = this.createGain(); this.__ng.gain.value = vol(); this.__ng.connect(real); gains.push(this.__ng); }
      return this.__ng;
    }
  }
  window.AudioContext = NovaCtx; if (window.webkitAudioContext) window.webkitAudioContext = NovaCtx;
  const media = () => document.querySelectorAll('audio,video');
  // Multijugador: copia del sonido del juego para mandarlo al amigo
  window.__novaAudioStream = () => { for (const g of gains) { try { const d = g.context.createMediaStreamDestination(); g.connect(d); return d.stream; } catch (e) {} } return null; };
  window.__novaSetVol = v => { for (const g of gains) try { g.gain.setTargetAtTime(v, g.context.currentTime, 0.1); } catch (e) {} for (const m of media()) { if (m.__nb == null) m.__nb = m.volume; m.volume = Math.max(0, Math.min(1, m.__nb * v)); } };
  setInterval(() => { const v = vol(); for (const m of media()) { if (m.__nb == null) { m.__nb = m.volume; } if (Math.abs(m.volume - m.__nb * v) > 0.02) m.volume = Math.max(0, Math.min(1, m.__nb * v)); } }, 1000);
})();
/* NOVA · modo «solo mando»: bloquea el teclado y el ratón de verdad (el mando sigue funcionando). */
(function () {
  if (window.__novaInputLock) return; window.__novaInputLock = true;
  const mando = () => { try { return localStorage.getItem('novaInput') !== 'teclado'; } catch (e) { return false; } };
  const css = document.createElement('style'); css.textContent = 'html.novaMando, html.novaMando * { cursor: none !important; }';
  (document.head || document.documentElement).appendChild(css);
  const cur = () => document.documentElement.classList.toggle('novaMando', mando()); cur(); setInterval(cur, 1000);
  const ZONA = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyR', 'KeyT', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyL', 'KeyK', 'KeyO', 'KeyI']);
  const EV = ['keydown', 'keyup', 'keypress', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel', 'mousemove', 'pointerdown', 'pointerup', 'pointermove', 'touchstart'];
  for (const t of EV) window.addEventListener(t, e => {
    if (!e.isTrusted || !mando()) return;
    if ((t === 'keydown' || t === 'keyup') && ZONA.has(e.code)) return;   // teclas de los jugadores 2 y 3 en la misma consola
    const tg = e.target; if (tg && tg.closest && tg.closest('input:not([type=range]):not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable=true]')) return; // escribir con el teclado sí se puede
    if (t === 'keydown' && (e.code === 'Tab' || e.code === 'Home')) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    e.stopImmediatePropagation(); if (t !== 'mousemove' && t !== 'pointermove' && e.cancelable) e.preventDefault();
  }, { capture: true, passive: false });
})();
/* NOVA · los juegos no pueden ponerse en pantalla completa (la consola manda). */
(function () {
  const no = function () { return Promise.resolve(); };
  for (const k of ['requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen', 'mozRequestFullScreen', 'msRequestFullscreen']) { try { if (Element.prototype[k]) Element.prototype[k] = no; } catch (e) {} }
  try { Object.defineProperty(document, 'fullscreenEnabled', { get: () => false }); } catch (e) {}
})();
/* NOVA · puente con la consola por mensajes (funciona aunque el navegador trate la consola y el juego como sitios distintos,
   como pasa al abrir NOVA desde archivos del disco en la app de Windows). */
(function () {
  if (window.__novaBridge || window === window.top) return; window.__novaBridge = true;
  const real = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : () => [];
  window.__novaRealPads = real;   // el mando de verdad del juego (la consola lo usa sin pasar por la copia)
  // El juego usa la copia del mando que le manda la consola (si es reciente); si no, su mando de verdad
  navigator.getGamepads = function () {
    if (window.__novaMuted) return [null, null, null, null];
    const s = window.__novaPadSnap; if (s && Date.now() - s.__t < 400) return [s, null, null, null];
    try { return real(); } catch (e) { return []; }
  };
  let base = '../'; try { const cs = document.currentScript; if (cs && cs.src) base = cs.src.replace(/nova-audio\.js[^/]*$/, ''); } catch (e) {}
  const revive = o => { if (o && typeof o === 'object') { if (o.__fn) { try { return new Function('return (' + o.__fn + ')')(); } catch (e) { return undefined; } } for (const k in o) o[k] = revive(o[k]); } return o; };
  function adapt(prof) {
    const go = () => { try { if (window.NovaPad && !window.NovaPad.__adapted) { window.NovaPad.__adapted = true; if (prof) window.NovaPad.adapt(prof); } } catch (e) { console.warn(e); } };
    if (window.NovaPad) return go();
    if (window.__novaPadQ) { window.__novaPadQ.push(go); return; } window.__novaPadQ = [go];
    const sc = document.createElement('script'); sc.src = base + 'nova-pad.js'; sc.onload = () => { for (const f of window.__novaPadQ) f(); };
    (document.head || document.documentElement).appendChild(sc);
  }
  addEventListener('message', e => {
    const d = e.data; if (!d || typeof d !== 'object' || !d.nova) return;
    if (d.nova === 'pad') { const s = d.snap, old = window.__novaPadSnap; if (s) { s.__t = Date.now(); if (old && old.id === s.id && old.vibrationActuator) s.vibrationActuator = old.vibrationActuator; } window.__novaPadSnap = s; }
    else if (d.nova === 'mute') window.__novaMuted = !!d.on;
    else if (d.nova === 'adapt') adapt(revive(d.prof));
  });
  // El mando de verdad del juego también se le pasa a la consola (por si es el juego quien tiene el foco)
  let lastK = '', lastSent = 0;
  (function up() {
    requestAnimationFrame(up);
    let p = null; try { for (const q of real()) if (q && q.connected !== false) { p = q; break; } } catch (e) {}
    if (!p) return;
    let k = ''; for (const b of p.buttons) k += b.pressed ? '1' : '0'; for (const a of p.axes) k += ',' + Math.round(a * 50);
    const now = Date.now(); if (k === lastK && now - lastSent < 250) return; lastK = k; lastSent = now;
    try { parent.postMessage({ nova: 'padUp', snap: { id: p.id, mapping: p.mapping, connected: true, index: 0, timestamp: p.timestamp, axes: Array.from(p.axes), buttons: Array.from(p.buttons, b => ({ pressed: b.pressed, touched: b.touched, value: b.value })) } }, '*'); } catch (e) {}
  })();
  // Tab / Inicio abren el menú rápido de la consola
  addEventListener('keydown', e => { if (e.code === 'Tab' || e.code === 'Home') { e.preventDefault(); try { parent.postMessage({ nova: 'key', code: e.code }, '*'); } catch (e2) {} } }, true);
})();
/* NOVA · modo básico (versión para Windows XP / ordenadores viejos): todo a muy poca resolución, sin suavizado ni sombras. */
(function () {
  let lite = /[?&]lite=1/.test(location.search);
  try { if (!lite && window.top !== window) lite = /[?&]lite=1/.test(window.top.location.search); } catch (e) {}
  try { if (!lite) lite = localStorage.getItem('novaLite') === '1'; } catch (e) {}
  window.NOVA_LITE = lite; if (!lite) return;
  // CSS: desenfoques y sombras de la interfaz son muy lentos sin tarjeta gráfica
  const css = () => { try { const st = document.createElement('style'); st.textContent = '*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;filter:none!important;box-shadow:none!important;text-shadow:none!important}canvas{image-rendering:pixelated!important}'; (document.head || document.documentElement).appendChild(st); } catch (e) {} };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', css); else css();
  // 2D: los juegos que usan devicePixelRatio dibujan a la mitad de resolución (4 veces menos píxeles)
  try { Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get() { return 0.5; } }); } catch (e) {}
  // 2D: las sombras difuminadas y los filtros son lentísimos sin tarjeta gráfica → se desactivan
  try {
    const C = CanvasRenderingContext2D.prototype;
    const d = Object.getOwnPropertyDescriptor(C, 'shadowBlur');
    if (d && d.set) Object.defineProperty(C, 'shadowBlur', { configurable: true, get() { return 0; }, set() { d.set.call(this, 0); } });
    const f = Object.getOwnPropertyDescriptor(C, 'filter');
    if (f && f.set) Object.defineProperty(C, 'filter', { configurable: true, get() { return 'none'; }, set() {} });
  } catch (e) {}
  const pr = () => Math.max(0.2, Math.min(0.5, 320 / Math.max(1, innerWidth)));   // ~320 píxeles de ancho
  const wrap = Orig => {
    if (!Orig || Orig.__lite) return Orig;
    function LiteRenderer(p) {
      p = Object.assign({}, p || {}, { antialias: false, powerPreference: 'low-power', precision: 'mediump' });
      const r = new Orig(p), sp = r.setPixelRatio.bind(r); r.setPixelRatio = () => sp(pr()); sp(pr());
      try { Object.defineProperty(r.shadowMap, 'enabled', { get: () => false, set() {} }); } catch (e) {}
      try { r.domElement.style.imageRendering = 'auto'; } catch (e) {}
      return r;
    }
    LiteRenderer.prototype = Orig.prototype; LiteRenderer.__lite = true; return LiteRenderer;
  };
  const hook = obj => {
    if (!obj || typeof obj !== 'object' || obj.__liteHooked) return; obj.__liteHooked = true;
    let R0 = obj.WebGLRenderer;
    if (R0) obj.WebGLRenderer = wrap(R0);
    else try { Object.defineProperty(obj, 'WebGLRenderer', { configurable: true, enumerable: true, get() { return R0; }, set(v) { R0 = wrap(v); } }); } catch (e) {}
  };
  if (window.THREE) hook(window.THREE);
  else { let T; try { Object.defineProperty(window, 'THREE', { configurable: true, enumerable: true, get() { return T; }, set(v) { T = v; hook(v); } }); } catch (e) {} }
})();
