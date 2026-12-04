/* NOVA · adaptador de mando para los juegos de la consola.
   - NovaPad.right(pad): joystick derecho calibrado (o aprendido solo al moverlo).
   - NovaPad.adapt(perfil): convierte el mando en teclado y ratón para juegos que no tienen mando. */
(function () {
  if (window.NovaPad) return;
  const ownGet = window.__novaRealGet || (navigator.getGamepads ? navigator.getGamepads.bind(navigator) : () => []);
  // Usa el primer mando del juego o, si ese no se mueve, el de la consola (el navegador solo lo da a la parte con el foco)
  const realGet = function () {
    let par = null; try { if (window.parent !== window && window.parent.navigator.getGamepads) par = window.parent.navigator.getGamepads.bind(window.parent.navigator); } catch (e) {}
    return (window.__nvChoose || (window.__nvChoose = function(srcs){ // srcs: [fn juego, fn consola]
    const now = performance.now(), S = window.__nvSel || (window.__nvSel = { ts: [], seen: [] }); let firsts = [], arrs = [];
    srcs.forEach((f, i) => { let a = null; try { a = f && f(); } catch (e) {} arrs[i] = a || []; let p = null; for (const q of arrs[i]) if (q && q.connected !== false) { p = q; break; } firsts[i] = p; if (p && p.timestamp !== S.ts[i]) { S.ts[i] = p.timestamp; S.seen[i] = now; } });
    for (let i = 0; i < srcs.length; i++) if (firsts[i] && now - (S.seen[i] || 0) < 1500) return { p: firsts[i], arr: arrs[i] };
    for (let i = 0; i < srcs.length; i++) if (firsts[i]) return { p: firsts[i], arr: arrs[i] };
    return { p: null, arr: [] };
  }))([ownGet, par]).arr;
  };
  window.__novaRealGet = realGet;
  const LS = 'novaAxes';
  const load = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } };
  const save = d => { try { localStorage.setItem(LS, JSON.stringify(d)); } catch (e) {} };
  const isStd = p => p && p.mapping === 'standard';
  const rest = {}, learned = {}, analog = {};
  function learn(p) {
    if (isStd(p)) return;
    const id = p.id, r = rest[id] || (rest[id] = p.axes.slice());
    const db = load(), L = learned[id] || (learned[id] = (db[id] && db[id].auto) || []);
    let changed = false;
    const mid = analog[id] || (analog[id] = {});
    p.axes.forEach((v, i) => { if (i < 2 || i === 9 || L.includes(i) || Math.abs(r[i]) >= 0.3) return; const dv = Math.abs(v - r[i]);
      if (dv > 0.12 && dv < 0.85) mid[i] = (mid[i] || 0) + 1; // valores intermedios = joystick analógico (no cruceta)
      if (dv > 0.55 && (mid[i] || 0) >= 2) { L.push(i); L.sort((a, b) => a - b); changed = true; } });
    if (changed) { const d = load(); d[id] = Object.assign({}, d[id] || {}, { auto: L.slice(0, 2) }); save(d); }
  }
  function axesFor(p) {
    const c = load()[p.id] || {};
    if (c.x != null && c.y != null) return [c.x, c.y, c.ix || 1, c.iy || 1];
    if (isStd(p)) return [2, 3, 1, 1];
    // Mandos genéricos (Rainbow, DragonRise…): el eje 3 (Z) es ARRIBA/ABAJO y el eje 6 (Rz) es IZQUIERDA/DERECHA
    const L = learned[p.id] || c.auto || [];
    const hi = p.axes.length > 5 ? 5 : 3;
    if (L.length >= 2) return [L[1], L[0], 1, 1];
    if (L.length === 1) return L[0] === 2 || L[0] === hi ? [hi, 2, 1, 1] : [L[0] + 1, L[0], 1, 1];
    return [hi, 2, 1, 1];
  }
  const dz = v => Math.abs(v) < 0.2 ? 0 : (v - Math.sign(v) * 0.2) / 0.8;
  function right(p) {
    if (!p) return { x: 0, y: 0 };
    learn(p);
    const [ix, iy, sx, sy] = axesFor(p), r = rest[p.id] || [];
    const gx = p.axes[ix] || 0, gy = p.axes[iy] || 0;
    // Ejes que reposan en un valor raro (p. ej. gatillos) no sirven como joystick
    const ok = i => Math.abs((r[i] || 0)) < 0.3;
    return { x: ok(ix) ? dz(gx) * sx : 0, y: ok(iy) ? dz(gy) * sy : 0 };
  }
  function getPad() { if (window.__novaMuted) return null; try { for (const p of realGet()) if (p && p.connected !== false) return p; } catch (e) {} return null; }
  // Mando virtual «estándar» para juegos que ya entienden mandos tipo Xbox/PlayStation
  function virtualize(opts) {
    opts = opts || {};
    const hide = opts.hide || [8, 16];
    navigator.getGamepads = function () {
      const p = getPad(); if (!p) return [null, null, null, null];
      const b = i => p.buttons[i] || { pressed: false, value: 0 }, mk = (pr, v) => ({ pressed: !!pr, touched: !!pr, value: v == null ? (pr ? 1 : 0) : v });
      let btns;
      if (isStd(p)) btns = p.buttons.map(x => mk(x.pressed, x.value));
      else { const d = dirs(p); btns = [b(2), b(1), b(3), b(0), b(4), b(5), b(6), b(7), b(8), b(9), b(10), b(11)].map(x => mk(x.pressed, x.value)); btns.push(mk(d.up), mk(d.down), mk(d.left), mk(d.right), mk(false)); }
      for (const i of hide) if (btns[i]) btns[i] = mk(false);
      const rs = right(p);
      return [{ id: p.id, index: 0, connected: true, mapping: 'standard', timestamp: p.timestamp, axes: [p.axes[0] || 0, p.axes[1] || 0, rs.x, rs.y], buttons: btns, vibrationActuator: p.vibrationActuator }, null, null, null];
    };
  }

  // ---------- Botones por nombre ----------
  // Genérico (Rainbow…): 1=△ 2=○ 3=✕ 4=□ · Estándar: 1=✕ 2=○ 3=□ 4=△
  const GEN = { T: 0, O: 1, X: 2, S: 3, L1: 4, R1: 5, L2: 6, R2: 7, SELECT: 8, START: 9, L3: 10, R3: 11 };
  const STD = { X: 0, O: 1, S: 2, T: 3, L1: 4, R1: 5, L2: 6, R2: 7, SELECT: 8, START: 9, L3: 10, R3: 11 };
  function dirs(p) {
    const ax = p.axes, std = isStd(p), b = i => !!(p.buttons[i] && p.buttons[i].pressed), hat = ax[9], on = !std && hat != null && Math.abs(hat) <= 1.01, n = v => on && Math.abs(hat - v) < 0.12;
    return { up: (std && b(12)) || n(-1) || n(-0.7143) || n(1), down: (std && b(13)) || n(0.1429) || n(-0.1429) || n(0.4286), left: (std && b(14)) || n(0.7143) || n(0.4286) || n(1), right: (std && b(15)) || n(-0.4286) || n(-0.1429) || n(-0.7143) };
  }

  // ---------- Teclado y ratón simulados ----------
  const KEY = { Space: [' ', 32], Enter: ['Enter', 13], Escape: ['Escape', 27], Tab: ['Tab', 9], ShiftLeft: ['Shift', 16], ControlLeft: ['Control', 17], ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39] };
  function keyInfo(code) { if (KEY[code]) return KEY[code]; if (/^Key[A-Z]$/.test(code)) return [code[3].toLowerCase(), code.charCodeAt(3)]; if (/^Digit\d$/.test(code)) return [code[5], code.charCodeAt(5)]; return [code, 0]; }
  const down = {};
  function key(code, on) {
    if (!!down[code] === on) return; down[code] = on;
    const [k, kc] = keyInfo(code), t = document.activeElement && document.activeElement !== document.body && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) ? document.activeElement : document.body;
    try { t.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code, keyCode: kc, which: kc, bubbles: true, cancelable: true })); } catch (e) {}
  }
  let CSEL = 'canvas'; const canvas = () => document.querySelector(CSEL) || document.querySelector('canvas');
  function mouse(type, btn) {
    const c = canvas(); if (!c) return; const r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: btn || 0, buttons: type === 'mouseup' ? 0 : (btn === 2 ? 2 : 1) };
    try { if (type !== 'click' && window.PointerEvent) c.dispatchEvent(new PointerEvent(type.replace('mouse', 'pointer'), Object.assign({ pointerType: 'mouse', isPrimary: true, pointerId: 1 }, o))); } catch (e) {}
    c.dispatchEvent(new MouseEvent(type, o));
    if (type === 'mouseup' && btn === 2) c.dispatchEvent(new MouseEvent('contextmenu', o));
  }
  function look(dx, dy) {
    const c = canvas(); if (!c) return;
    const o = { bubbles: true, cancelable: true, movementX: dx, movementY: dy, clientX: innerWidth / 2, clientY: innerHeight / 2, buttons: 0 };
    try { if (window.PointerEvent) c.dispatchEvent(new PointerEvent('pointermove', Object.assign({ pointerType: 'mouse', isPrimary: true, pointerId: 1 }, o))); } catch (e) {}
    c.dispatchEvent(new MouseEvent('mousemove', o));
  }
  // Bloqueo del ratón «de mentira» para que los juegos acepten la cámara con el mando
  let fakeLock = null, padSeen = false;
  function patchLock() {
    const desc = Object.getOwnPropertyDescriptor(Document.prototype, 'pointerLockElement'); if (!desc || !desc.get) return;
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get() { return desc.get.call(document) || fakeLock; } });
    const req = Element.prototype.requestPointerLock;
    Element.prototype.requestPointerLock = function () {
      if (padSeen) { fakeLock = this; setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0); return Promise.resolve(); }
      try { return req.apply(this, arguments); } catch (e) { return Promise.reject(e); }
    };
    const ex = Document.prototype.exitPointerLock;
    Document.prototype.exitPointerLock = function () { if (fakeLock) { fakeLock = null; setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0); return; } try { return ex.apply(this, arguments); } catch (e) {} };
  }
  // ---------- Menús: moverse entre botones con el mando ----------
  const vis = el => { if (!el || el.hidden) return false; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  function menuButtons(prof) {
    let roots = [];
    if (prof.menu) roots = [...document.querySelectorAll(prof.menu)].filter(vis);
    else {
      // Busca capas grandes con botones (pantallas de inicio, pausa, fin…)
      const big = el => { const r = el.getBoundingClientRect(); return r.width * r.height > innerWidth * innerHeight * 0.18; };
      for (const b of document.querySelectorAll('button,[role=button],.btn')) {
        if (!vis(b) || b.disabled) continue;
        let a = b.parentElement, root = null;
        while (a && a !== document.body) { const s = getComputedStyle(a); if ((s.position === 'fixed' || s.position === 'absolute') && big(a)) { root = a; } a = a.parentElement; }
        if (root && !roots.includes(root)) roots.push(root);
      }
    }
    if (prof.hud) roots = roots.filter(r => !r.matches(prof.hud));
    const list = [];
    for (const r of roots) for (const b of r.querySelectorAll('button,[role=button],.btn,[data-act],.opt,input[type=text],input[type=password],input[type=search],input:not([type]),textarea,select,input[type=range],input[type=checkbox],input[type=radio],input[type=color],input[type=number],[role=slider],[role=switch],[role=tab],[tabindex]:not([tabindex="-1"])')) if (vis(b) && !b.disabled && !list.includes(b) && !(prof.skip && b.matches(prof.skip))) list.push(b);
    // Solo botones pequeños (pausa, pantalla completa…) = es el HUD del juego, no un menú
    if (!prof.anySize && !list.some(b => { const r = b.getBoundingClientRect(); return r.width >= 90 && r.height >= 26; })) return [];
    return list;
  }
  let foc = null, navT = 0;
  function mark(el) { document.querySelectorAll('.novaf').forEach(e => e.classList.remove('novaf')); foc = el; if (el) { el.classList.add('novaf'); try { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' }); } catch (e) {} } }
  function navMove(list, dx, dy) {
    if (!foc || !list.includes(foc)) { mark(list[0]); return; }
    const a = foc.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bd = 1e9;
    for (const el of list) { if (el === foc) continue; const b = el.getBoundingClientRect(), vx = b.left + b.width / 2 - ax, vy = b.top + b.height / 2 - ay, al = vx * dx + vy * dy; if (al <= 4) continue; const d = al + Math.abs(vx * dy - vy * dx) * 2.5; if (d < bd) { bd = d; best = el; } }
    if (best) mark(best);
  }

  // ---------- Adaptador ----------
  function adapt(prof) {
    if (prof.canvas) CSEL = prof.canvas;
    patchLock();
    const st = document.createElement('style'); st.textContent = '.novaf{outline:3px solid #fff!important;outline-offset:3px!important;box-shadow:0 0 0 6px rgba(61,139,255,.7)!important;}'; document.head.appendChild(st);
    let prev = {}, lastT = performance.now(), wasMenu = false, dragS = null;
    if (prof.virtual) virtualize(prof.virtual === true ? {} : prof.virtual);
    const held = new Set();
    function release() { for (const c of [...held]) { if (c === 'wheelUp' || c === 'wheelDown') { held.delete(c); continue; } if (c === 'click') mouse('mouseup', 0); else if (c === 'rclick') mouse('mouseup', 2); else key(c, false); held.delete(c); } }
    function setHold(code, on) {
      if (!code) return; const list = Array.isArray(code) ? code : [code];
      for (const c of list) {
        if ((c === 'wheelUp' || c === 'wheelDown') && on && !held.has(c)) { held.add(c); try { (canvas() || document).dispatchEvent(new WheelEvent('wheel', { deltaY: c === 'wheelUp' ? -100 : 100, bubbles: true, cancelable: true })); } catch (e) {} continue; }
        if ((c === 'wheelUp' || c === 'wheelDown')) { if (!on) held.delete(c); continue; }
        if (on && !held.has(c)) { held.add(c); if (c === 'click') mouse('mousedown', 0); else if (c === 'rclick') mouse('mousedown', 2); else key(c, true); }
        else if (!on && held.has(c)) { held.delete(c); if (c === 'click') { mouse('mouseup', 0); mouse('click', 0); } else if (c === 'rclick') mouse('mouseup', 2); else key(c, false); }
      }
    }
    function tick() {
      requestAnimationFrame(tick);
      const t = performance.now(), dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
      const p = getPad(); if (!p) { if (held.size) release(); return; }
      padSeen = true;
      const T = isStd(p) ? STD : GEN, B = n => !!(p.buttons[T[n]] && p.buttons[T[n]].pressed), d = dirs(p), ax = p.axes;
      const now = { X: B('X'), O: B('O'), T: B('T'), S: B('S'), L1: B('L1'), R1: B('R1'), L2: B('L2'), R2: B('R2'), START: B('START'), L3: B('L3'), R3: B('R3'), up: d.up || ax[1] < -0.5, down: d.down || ax[1] > 0.5, left: d.left || ax[0] < -0.5, right: d.right || ax[0] > 0.5 };
      const hit = k => now[k] && !prev[k];
      let okHit = false; try { if (t - (window.__nvT || 0) > 2000) { window.__nvT = t; window.__nvC = JSON.parse(localStorage.getItem('novaConsola') || '{}'); } const c = window.__nvC || {}, m = c.pads && c.pads[p.id]; if (m && m.ok != null && m.ok >= 0) { const v = !!(p.buttons[m.ok] && p.buttons[m.ok].pressed); okHit = v && !prev.__ok; now.__ok = v; } } catch (e) {}
      if (prof.idleWhen && prof.idleWhen()) { if (held.size) release(); if (foc) mark(null); prev = now; return; }
      const menu = (!prof.noMenu && (!prof.menuWhen || prof.menuWhen())) ? menuButtons(prof) : [];
      if (menu.length && !(prof.playWhen && prof.playWhen())) {
        if (!wasMenu) { release(); wasMenu = true; }
        if (!foc || !menu.includes(foc)) { const area = b => { const r = b.getBoundingClientRect(); return r.width * r.height; }; mark(menu.find(b => prof.first && b.matches(prof.first)) || menu.slice().sort((a, b) => area(b) - area(a))[0]); }
        const mx = now.left ? -1 : now.right ? 1 : 0, my = now.up ? -1 : now.down ? 1 : 0;
        // Deslizadores y desplegables: izquierda/derecha cambian el valor
        const adj = foc && (foc.matches('input[type=range],input[type=number]') ? 'range' : foc.tagName === 'SELECT' ? 'select' : null);
        if (adj && mx && (navT <= 0 || hit('left') || hit('right'))) {
          if (adj === 'range') { const st = +foc.step || ((+foc.max || 100) - (+foc.min || 0)) / 20 || 1; foc.value = Math.max(+foc.min || 0, Math.min(foc.max === '' ? 1e9 : +foc.max, (+foc.value || 0) + mx * st)); }
          else { foc.selectedIndex = Math.max(0, Math.min(foc.options.length - 1, foc.selectedIndex + mx)); }
          foc.dispatchEvent(new Event('input', { bubbles: true })); foc.dispatchEvent(new Event('change', { bubbles: true })); navT = 0.12;
        } else { navT -= dt; if ((mx || my) && (navT <= 0 || hit('left') || hit('right') || hit('up') || hit('down'))) { navMove(menu, adj ? 0 : mx, my); navT = 0.22; } }
        if (adj) navT -= dt;
        if ((hit('X') || hit('S') || hit('T') || okHit) && foc) { if (foc.tagName === 'SELECT') { foc.selectedIndex = (foc.selectedIndex + 1) % foc.options.length; foc.dispatchEvent(new Event('change', { bubbles: true })); } else if (foc.matches('input[type=range]')) {} else { foc.focus && foc.focus(); foc.click(); } }
        if (hit('O') && prof.back) { key(prof.back, true); key(prof.back, false); }
        if (hit('START') && prof.btn && prof.btn.START) { const c = [].concat(prof.btn.START)[0]; key(c, true); key(c, false); }
        prev = now; return;
      }
      if (wasMenu) { wasMenu = false; mark(null); }
      if (prof.native === true) { prev = now; return; }
      const want = {}; const W = (c, on) => { if (!c) return; for (const k of [].concat(c)) want[k] = want[k] || !!on; };
      // Movimiento con joystick izquierdo y cruceta
      const mv = prof.move || 'wasd', lx = ax[0] || 0, ly = ax[1] || 0, th = 0.4;
      const U = ly < -th || d.up, Dn = ly > th || d.down, Lf = lx < -th || d.left, Rt = lx > th || d.right;
      if (mv === 'wasd' || mv === 'both') { W('KeyW', U); W('KeyS', Dn); W('KeyA', Lf); W('KeyD', Rt); }
      if (mv === 'arrows' || mv === 'both') { W('ArrowUp', U); W('ArrowDown', Dn); W('ArrowLeft', Lf); W('ArrowRight', Rt); }
      // Joystick derecho: cámara
      const rs = right(p);
      if (prof.look === 'mouse') { if (rs.x || rs.y) look(rs.x * (prof.lookSpeed || 900) * dt, rs.y * (prof.lookSpeed || 900) * (prof.lookY == null ? 0.7 : prof.lookY) * dt); }
      else if (prof.look === 'drag' || prof.look === 'rdrag') {
        const c = canvas(), btn = prof.look === 'rdrag' ? 2 : 0, sp = prof.lookSpeed || 700;
        if (c && (rs.x || rs.y)) {
          const r = c.getBoundingClientRect(), base = { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', isPrimary: true, button: btn, buttons: btn === 2 ? 2 : 1 };
          if (!dragS) { dragS = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; c.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ clientX: dragS.x, clientY: dragS.y }, base))); if (btn === 0) c.dispatchEvent(new MouseEvent('mousedown', Object.assign({ clientX: dragS.x, clientY: dragS.y }, base))); }
          dragS.x += rs.x * sp * dt; dragS.y += rs.y * sp * (prof.lookY == null ? 0.7 : prof.lookY) * dt;
          if (dragS.x < r.left + 20 || dragS.x > r.right - 20 || dragS.y < r.top + 20 || dragS.y > r.bottom - 20) { /* se mantiene el arrastre aunque salga del centro */ }
          c.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: dragS.x, clientY: dragS.y, movementX: rs.x * sp * dt, movementY: rs.y * sp * 0.7 * dt }, base)));
          if (btn === 0) c.dispatchEvent(new MouseEvent('mousemove', Object.assign({ clientX: dragS.x, clientY: dragS.y }, base)));
        } else if (dragS && c) { const o = { bubbles: true, pointerId: 7, pointerType: 'mouse', isPrimary: true, button: btn, buttons: 0, clientX: dragS.x, clientY: dragS.y }; c.dispatchEvent(new PointerEvent('pointerup', o)); if (btn === 0) c.dispatchEvent(new MouseEvent('mouseup', o)); dragS = null; }
      }
      else if (prof.look === 'arrows') { W('ArrowLeft', rs.x < -0.35); W('ArrowRight', rs.x > 0.35); W('ArrowUp', rs.y < -0.35); W('ArrowDown', rs.y > 0.35); }
      // Botones
      for (const n of ['X', 'O', 'T', 'S', 'L1', 'R1', 'L2', 'R2', 'START', 'L3', 'R3']) { const c = prof.btn && prof.btn[n]; if (c) W(c, now[n]); }
      for (const c of [...held]) if (!want[c]) setHold(c, false);
      for (const c in want) if (want[c]) setHold(c, true);
      prev = now;
    }
    requestAnimationFrame(tick);
    addEventListener('blur', release);
  }
  window.NovaPad = { right, adapt, getPad, dirs, isStd, axesFor, virtualize, realGet };
})();
