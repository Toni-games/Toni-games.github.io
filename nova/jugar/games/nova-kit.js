/* NOVA KIT · base común para los juegos creados para la consola NOVA.
   Mando (genérico tipo Rainbow y estándar) + teclado, menús navegables, sonido, partículas y guardado. */
(function () {
  const K = window.K = {};
  K.$ = id => document.getElementById(id);
  K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.rand = (a, b) => a + Math.random() * (b - a);
  K.wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  K.load = (k, d) => { try { return Object.assign({}, d, JSON.parse(localStorage.getItem(k)) || {}); } catch (e) { return Object.assign({}, d); } };
  K.save = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} };

  // ---------------- Estilos ----------------
  const css = document.createElement('style');
  css.textContent = `
  @import url('https://fonts.googleapis.com/css2?family=Russo+One&family=Inter:wght@400;600;800&display=swap');
  html,body{margin:0;height:100%;overflow:hidden;background:#05070f;color:#eef3ff;font-family:Inter,system-ui,sans-serif;user-select:none}
  canvas{display:block}
  .kh{font-family:'Russo One','Arial Black',sans-serif;letter-spacing:1px}
  #kmenu{position:fixed;inset:0;z-index:50;display:none;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(5,10,25,.55),rgba(2,4,10,.88))}
  #kmenu.on{display:flex}
  #kmenu .box{min-width:420px;max-width:640px;padding:34px 40px;border-radius:24px;background:rgba(12,18,34,.9);border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 80px rgba(0,0,0,.6);text-align:center;backdrop-filter:blur(8px)}
  #kmenu h1{margin:0 0 6px;font:400 54px/1 'Russo One','Arial Black',sans-serif;letter-spacing:2px}
  #kmenu .sub{color:#a9b6d3;margin:0 0 20px;font-size:15px;line-height:1.5}
  #kmenu .html{margin:0 0 18px;color:#d6deef;font-size:14px;line-height:1.6}
  #kmenu .its{display:flex;flex-direction:column;gap:10px;align-items:stretch}
  #kmenu button{font:700 18px Inter,sans-serif;color:#eef3ff;background:rgba(255,255,255,.08);border:2px solid transparent;border-radius:14px;padding:13px 22px;cursor:pointer;transition:.12s}
  #kmenu button.f{background:#fff;color:#08101f;transform:scale(1.04);box-shadow:0 0 30px rgba(127,178,255,.5)}
  #kmenu .keys{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;text-align:left;font-size:13.5px;color:#c9d4ec;margin:4px auto 18px;max-width:440px}
  #kmenu .keys b{display:inline-block;min-width:26px;text-align:center;padding:2px 8px;border-radius:99px;background:rgba(255,255,255,.14);color:#fff;font-size:12px}
  #kmsg{position:fixed;left:0;right:0;top:34%;z-index:40;text-align:center;font:400 46px 'Russo One','Arial Black',sans-serif;color:#fff;text-shadow:0 4px 24px rgba(0,0,0,.7);opacity:0;transform:scale(.9);transition:opacity .25s,transform .25s;pointer-events:none}
  #kmsg.on{opacity:1;transform:none}
  #kmsg small{display:block;font:600 18px Inter,sans-serif;margin-top:8px;color:#dfe8ff}`;
  document.head.appendChild(css);
  const mk = (tag, id, html) => { const e = document.createElement(tag); e.id = id; if (html) e.innerHTML = html; document.body.appendChild(e); return e; };
  const ensure = () => { if (!K.$('kmenu')) mk('div', 'kmenu', '<div class="box"></div>'); if (!K.$('kmsg')) mk('div', 'kmsg'); };
  addEventListener('DOMContentLoaded', ensure);

  // ---------------- Entrada ----------------
  const keys = {};
  addEventListener('keydown', e => { keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); K.audioInit(); });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (K.onBlur) K.onBlur(); });
  addEventListener('mousedown', () => K.audioInit());
  K.mouse = { x: 0, y: 0, down: false, active: false, t: 0 };
  addEventListener('mousemove', e => { K.mouse.x = e.clientX; K.mouse.y = e.clientY; K.mouse.active = true; K.mouse.t = performance.now(); });
  addEventListener('mousedown', e => { if (e.button === 0) K.mouse.down = true; });
  addEventListener('mouseup', e => { if (e.button === 0) K.mouse.down = false; });
  const GEN = { y: 0, b: 1, a: 2, x: 3, l1: 4, r1: 5, l2: 6, r2: 7, select: 8, start: 9, l3: 10, r3: 11 };
  const STD = { a: 0, b: 1, x: 2, y: 3, l1: 4, r1: 5, l2: 6, r2: 7, select: 8, start: 9, l3: 10, r3: 11 };
  const NAMES = ['a', 'b', 'x', 'y', 'l1', 'r1', 'l2', 'r2', 'start', 'l3', 'r3', 'up', 'down', 'left', 'right'];
  const I = K.input = { lx: 0, ly: 0, rx: 0, ry: 0, l2v: 0, r2v: 0, btn: {}, prev: {}, pad: false, usingPad: false };
  const dz = (v, d) => Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d);
  function getPad() {
    if (window.__novaMuted) return null;
    // El navegador solo da el mando a la parte con el foco: usamos el primer mando del juego o, si ese no se mueve, el de la consola
    const own = window.__novaRealGet || (navigator.getGamepads && navigator.getGamepads.bind(navigator));
    let par = null; try { if (window.parent !== window && window.parent.navigator.getGamepads) par = window.parent.navigator.getGamepads.bind(window.parent.navigator); } catch (e) {}
    return (window.__nvChoose || (window.__nvChoose = function(srcs){ // srcs: [fn juego, fn consola]
    const now = performance.now(), S = window.__nvSel || (window.__nvSel = { ts: [], seen: [] }); let firsts = [], arrs = [];
    srcs.forEach((f, i) => { let a = null; try { a = f && f(); } catch (e) {} arrs[i] = a || []; let p = null; for (const q of arrs[i]) if (q && q.connected !== false) { p = q; break; } firsts[i] = p; if (p && p.timestamp !== S.ts[i]) { S.ts[i] = p.timestamp; S.seen[i] = now; } });
    for (let i = 0; i < srcs.length; i++) if (firsts[i] && now - (S.seen[i] || 0) < 1500) return { p: firsts[i], arr: arrs[i] };
    for (let i = 0; i < srcs.length; i++) if (firsts[i]) return { p: firsts[i], arr: arrs[i] };
    return { p: null, arr: [] };
  }))([own, par]).p;
  }
  // Botones elegidos en los Ajustes de NOVA (aceptar / atrás) para este mando
  let novaMap = null, novaMapT = 0;
  function novaBtns(p) {
    const now = performance.now(); if (now - novaMapT > 2000) { novaMapT = now; try { const c = JSON.parse(localStorage.getItem('novaConsola') || '{}'); novaMap = c.pads || null; } catch (e) { novaMap = null; } }
    const m = novaMap && novaMap[p.id]; return m ? { ok: m.ok, back: m.back } : null;
  }
  try { window.focus(); } catch (e) {}
  addEventListener('pointerdown', () => { try { window.focus(); } catch (e) {} }, true);
  let focusT = 0;
  K.pollInput = function () {
    I.prev = I.btn; const b = {};
    if (++focusT % 60 === 0 && !document.hasFocus()) { try { window.focus(); } catch (e) {} }
    // Teclado
    const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    let lx = kx, ly = ky, rx = (keys.KeyL ? 1 : 0) - (keys.KeyJ ? 1 : 0), ry = (keys.KeyK ? 1 : 0) - (keys.KeyI ? 1 : 0);
    b.a = keys.Space || keys.Enter; b.b = keys.Backspace || keys.KeyX; b.x = keys.KeyE; b.y = keys.KeyQ; b.l1 = keys.ShiftLeft || keys.ShiftRight; b.r1 = keys.KeyR || keys.KeyF; b.l2 = keys.KeyC; b.r2 = keys.KeyV; b.start = keys.Escape || keys.KeyP; b.select = keys.KeyM;
    b.up = keys.ArrowUp || keys.KeyW; b.dup = keys.KeyB; b.ddown = keys.KeyH; b.dleft = keys.KeyG; b.dright = keys.KeyT; b.down = keys.ArrowDown || keys.KeyS; b.left = keys.ArrowLeft || keys.KeyA; b.right = keys.ArrowRight || keys.KeyD;
    I.l2v = b.l2 ? 1 : 0; I.r2v = b.r2 ? 1 : 0;
    locPoll();
    const kbR = LOC.devs.some(d => d && d.type === 'kbR'), kbL = LOC.devs.some(d => d && d.type === 'kbL');
    if (!LOC.p1pad && kbR && !kbL && !soloMando()) {   // J1 sin mando: se queda la mitad izquierda del teclado
      lx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0); ly = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0); rx = ry = 0;
      b.up = !!keys.KeyW; b.down = !!keys.KeyS; b.left = !!keys.KeyA; b.right = !!keys.KeyD; b.a = keys.Space || keys.KeyF; b.b = keys.KeyG || keys.KeyX; b.x = keys.KeyE || keys.KeyR; b.y = keys.KeyQ || keys.KeyT; b.r1 = false; b.l2 = b.r2 = false; I.l2v = I.r2v = 0;
    } else if (soloMando() || LOC.devs.some(d => d && d.type !== 'pad')) { lx = ly = rx = ry = 0; for (const k in b) b[k] = false; b.start = keys.Escape; I.l2v = I.r2v = 0; }   // el teclado es de los jugadores 2/3
    // Mando
    const p = getPad(); I.pad = !!p;
    if (p) {
      const std = p.mapping === 'standard', T = std ? STD : GEN, B = n => !!(p.buttons[T[n]] && p.buttons[T[n]].pressed), ax = p.axes;
      const hat = ax[9], hOn = !std && hat != null && Math.abs(hat) <= 1.01, n = v => hOn && Math.abs(hat - v) < 0.12;
      const du = (std && p.buttons[12] && p.buttons[12].pressed) || n(-1) || n(-0.7143) || n(1), dd = (std && p.buttons[13] && p.buttons[13].pressed) || n(0.1429) || n(-0.1429) || n(0.4286);
      const dl = (std && p.buttons[14] && p.buttons[14].pressed) || n(0.7143) || n(0.4286) || n(1), dr = (std && p.buttons[15] && p.buttons[15].pressed) || n(-0.4286) || n(-0.1429) || n(-0.7143);
      const plx = dz(ax[0] || 0, 0.18) + (dr ? 1 : 0) - (dl ? 1 : 0), ply = dz(ax[1] || 0, 0.18) + (dd ? 1 : 0) - (du ? 1 : 0);
      let r = { x: 0, y: 0 };
      if (window.NovaPad) r = NovaPad.right(p); else if (std) r = { x: dz(ax[2] || 0, 0.2), y: dz(ax[3] || 0, 0.2) };
      if (Math.abs(plx) + Math.abs(ply) + Math.abs(r.x) + Math.abs(r.y) > 0.3) I.usingPad = true;
      lx += plx; ly += ply; rx += r.x; ry += r.y;
      for (const k of ['a', 'b', 'x', 'y', 'l1', 'r1', 'l2', 'r2', 'select', 'start', 'l3', 'r3']) { const v = B(k); b[k] = b[k] || v; if (v) I.usingPad = true; }
      const nm = novaBtns(p), pi = i => i != null && i >= 0 && !!(p.buttons[i] && p.buttons[i].pressed);
      if (nm) { if (pi(nm.ok)) { b.a = true; I.usingPad = true; } if (pi(nm.back)) { b.b = true; I.usingPad = true; } }
      // En los menús vale cualquier botón de la cara (menos el de atrás) para aceptar
      I.anyOk = false; for (let i = 0; i < 4; i++) if (pi(i) && i !== (nm && nm.back != null ? nm.back : T.b)) I.anyOk = true;
      b.dup = du; b.ddown = dd; b.dleft = dl; b.dright = dr;
      b.up = b.up || du || (ax[1] || 0) < -0.5; b.down = b.down || dd || (ax[1] || 0) > 0.5; b.left = b.left || dl || (ax[0] || 0) < -0.5; b.right = b.right || dr || (ax[0] || 0) > 0.5;
      const tv = i => p.buttons[i] ? Math.max(p.buttons[i].value || 0, p.buttons[i].pressed ? 1 : 0) : 0;
      I.l2v = Math.max(I.l2v, tv(T.l2)); I.r2v = Math.max(I.r2v, tv(T.r2));
      I.padRef = p;
    }
    const lm = Math.hypot(lx, ly); if (lm > 1) { lx /= lm; ly /= lm; }
    const rm = Math.hypot(rx, ry); if (rm > 1) { rx /= rm; ry /= rm; }
    // Multijugador cooperativo: en los juegos de un solo personaje, el amigo también lo maneja (mando compartido)
    const P = K.p2; if (P && P.merge && P.connected) { lx = Math.max(-1, Math.min(1, lx + P.lx)); ly = Math.max(-1, Math.min(1, ly + P.ly)); for (const k in P.btn) if (P.btn[k]) b[k] = true; }
    if (K.turn) for (const Q of [K.p2, K.p3]) if (Q && Q.local && Q.connected) { lx = Math.max(-1, Math.min(1, lx + Q.lx)); ly = Math.max(-1, Math.min(1, ly + Q.ly)); for (const k in Q.btn) if (Q.btn[k]) b[k] = true; }
    I.lx = lx; I.ly = ly; I.rx = rx; I.ry = ry; I.btn = b;
    if (Object.values(b).some(Boolean)) K.audioInit();
    if (K.menuOpen) menuTick();
    I.prevAnyOk = I.anyOk;
  };
  K.hit = n => !!I.btn[n] && !I.prev[n];
  K.held = n => !!I.btn[n];
  // ---- Jugador 2 por internet (NOVA Multijugador): la consola le pasa aquí lo que pulsa el amigo ----
  const P2 = K.p2 = { on: /[?&]online=1/.test(location.search), lx: 0, ly: 0, btn: {}, prev: {}, seen: 0,
    set(s) { if (!s) return; P2.lx = s.lx || 0; P2.ly = s.ly || 0; P2.btn = s.b || {}; P2.seen = performance.now(); },
    held: n => !!P2.btn[n], hit: n => !!P2.btn[n] && !P2.prev[n], step() { P2.prev = Object.assign({}, P2.btn); },
    get connected() { return performance.now() - P2.seen < 3000; } };
  // ---- Varios jugadores en la MISMA consola (hasta 3): mando 2/3, o el teclado partido en dos zonas ----
  //  Jugador 1: el mando principal.  Se unen pulsando: otro mando → ✕/A · teclado izquierda (WASD) → F · teclado derecha (flechas) → L
  P2.local = false;
  const P3 = K.p3 = { on: false, local: false, lx: 0, ly: 0, btn: {}, prev: {}, seen: 0,
    set(s) { if (!s) return; P3.lx = s.lx || 0; P3.ly = s.ly || 0; P3.btn = s.b || {}; P3.seen = performance.now(); },
    held: n => !!P3.btn[n], hit: n => !!P3.btn[n] && !P3.prev[n], step() { P3.prev = Object.assign({}, P3.btn); },
    get connected() { return performance.now() - P3.seen < 3000; } };
  const LOC = K.local = { devs: [null, null, null], prevJ: {}, get n() { return 1 + LOC.devs.filter(Boolean).length; } };
  function rawPads() { let a = []; try { a = Array.from(Navigator.prototype.getGamepads.call(navigator) || []); } catch (e) {} if (!a.some(Boolean)) { try { a = Array.from(parent.Navigator.prototype.getGamepads.call(parent.navigator) || []); } catch (e) {} } return a.filter(p => p && p.connected !== false); }
  function readRaw(p) {
    const std = p.mapping === 'standard', T = std ? STD : GEN, B = n => !!(p.buttons[T[n]] && p.buttons[T[n]].pressed), ax = p.axes;
    const hat = ax[9], hOn = !std && hat != null && Math.abs(hat) <= 1.01, n = v => hOn && Math.abs(hat - v) < 0.12;
    const du = (std && p.buttons[12] && p.buttons[12].pressed) || n(-1) || n(-0.7143) || n(1), dd = (std && p.buttons[13] && p.buttons[13].pressed) || n(0.1429) || n(-0.1429) || n(0.4286);
    const dl = (std && p.buttons[14] && p.buttons[14].pressed) || n(0.7143) || n(0.4286) || n(1), dr = (std && p.buttons[15] && p.buttons[15].pressed) || n(-0.4286) || n(-0.1429) || n(-0.7143);
    let lx = dz(ax[0] || 0, 0.18) + (dr ? 1 : 0) - (dl ? 1 : 0), ly = dz(ax[1] || 0, 0.18) + (dd ? 1 : 0) - (du ? 1 : 0); const m = Math.hypot(lx, ly); if (m > 1) { lx /= m; ly /= m; }
    const b = {}; for (const k of ['a', 'b', 'x', 'y', 'l1', 'r1', 'l2', 'r2', 'select', 'start']) b[k] = B(k);
    const nm = novaBtns(p); if (nm) { if (nm.ok != null && p.buttons[nm.ok] && p.buttons[nm.ok].pressed) b.a = true; if (nm.back != null && p.buttons[nm.back] && p.buttons[nm.back].pressed) b.b = true; }
    if (!std) for (let i = 0; i < 4; i++) if (p.buttons[i] && p.buttons[i].pressed && i !== (nm && nm.back != null ? nm.back : T.b)) b.a = b.a || i === (nm && nm.ok != null ? nm.ok : T.a);
    b.up = du || ly < -0.5; b.down = dd || ly > 0.5; b.left = dl || lx < -0.5; b.right = dr || lx > 0.5;
    return { lx, ly, b };
  }
  function readZone(z) {
    const L = z === 'kbL', k = L ? { u: 'KeyW', d: 'KeyS', l: 'KeyA', r: 'KeyD', a: 'KeyF', b: 'KeyG', x: 'KeyR', y: 'KeyT' } : { u: 'ArrowUp', d: 'ArrowDown', l: 'ArrowLeft', r: 'ArrowRight', a: 'KeyL', b: 'KeyK', x: 'KeyO', y: 'KeyI' };
    const lx = (keys[k.r] ? 1 : 0) - (keys[k.l] ? 1 : 0), ly = (keys[k.d] ? 1 : 0) - (keys[k.u] ? 1 : 0);
    return { lx, ly, b: { a: !!keys[k.a], b: !!keys[k.b], x: !!keys[k.x], y: !!keys[k.y], r2: !!keys[k.a], up: ly < 0, down: ly > 0, left: lx < 0, right: lx > 0 } };
  }
  // Jugadores en OTRO dispositivo (NOVA Multijugador online): la consola los mete aquí como J2/J3 de verdad
  K.netJoin = function (slot, on) {
    const P = slot === 1 ? P2 : P3; if (on === false) { if (LOC.devs[slot] && LOC.devs[slot].type === 'net') LOC.devs[slot] = null; P.local = false; }
    else if (!LOC.devs[slot]) { LOC.devs[slot] = { key: 'net' + slot, type: 'net' }; P.local = true; P.seen = performance.now(); K.msg('JUGADOR ' + (slot + 1) + ' SE UNE', 'desde otro dispositivo', 1600); try { K.sfx('pickup'); } catch (e) {} }
    setTimeout(() => { try { K.onJoin && K.onJoin(); } catch (e) {} }, 50);
  };
  K.freeSlot = () => { const i = LOC.devs.indexOf(null, 1); return i > 0 ? i : -1; };
  const NOMB = { kbL: 'teclado (WASD + F)', kbR: 'teclado (flechas + L)' };
  let smT = 0, smV = false; function soloMando() { const n = performance.now(); if (n - smT > 1000) { smT = n; try { smV = !!window.__novaInputLock && localStorage.getItem('novaInput') !== 'teclado'; } catch (e) { smV = false; } } return smV; }
  function locPoll() {
    if (window.__novaMuted) return;
    const pads = rawPads(), p1 = pads[0], taken = new Set(LOC.devs.filter(Boolean).map(d => d.key)), cand = [];
    for (const p of pads.slice(1)) { const r = readRaw(p); cand.push({ key: 'pad' + p.index, type: 'pad', index: p.index, j: r.b.a || r.b.start }); }
    LOC.p1pad = !!p1;
    if (p1) cand.push({ key: 'kbL', type: 'kbL', j: !!keys.KeyF });
    cand.push({ key: 'kbR', type: 'kbR', j: !!keys.KeyL });
    for (const c of cand) {
      if (c.j && !LOC.prevJ[c.key] && !taken.has(c.key)) { const slot = LOC.devs.indexOf(null, 1); if (slot > 0) { LOC.devs[slot] = c; taken.add(c.key); setTimeout(() => { try { K.onJoin && K.onJoin(); } catch (e) {} }, 50); K.msg('JUGADOR ' + (slot + 1) + ' SE UNE', c.type === 'pad' ? 'con otro mando' : 'con el ' + NOMB[c.type], 1600); try { K.sfx('pickup'); } catch (e) {} } }
      LOC.prevJ[c.key] = c.j;
    }
    for (let i = 1; i < 3; i++) { const d = LOC.devs[i]; if (!d || d.type === 'net') continue; const P = i === 1 ? P2 : P3;
      let st = null; if (d.type === 'pad') { const p = pads.find(q => q.index === d.index); st = p ? readRaw(p) : { lx: 0, ly: 0, b: {} }; } else st = readZone(d.type);
      P.local = true; P.set(st); }
  }
  // ---- Pantalla partida para los juegos 3D (1 = completa · 2 = arriba/abajo · 3 = arriba + dos abajo) ----
  const SPL = { labs: [] };
  K.players = () => [0, 1, 2].filter(i => i === 0 || K.local.devs[i]);          // jugadores de esta consola (0 = el del mando principal)
  K.pad = i => i === 1 ? K.p2 : i === 2 ? K.p3 : { lx: I.lx, ly: I.ly, rx: I.rx, ry: I.ry, held: K.held, hit: K.hit, l2v: I.l2v, r2v: I.r2v };
  K.joinHint = () => { const n = K.players().length; return `<div style="margin-top:8px;font-size:13px;opacity:.85">${n > 1 ? '👥 <b>' + n + ' jugadores</b> en esta consola' : '👥 Más jugadores'} · se unen con: otro mando ✕ · teclado <b>F</b> (WASD) · teclado <b>L</b> (flechas)</div>`; };
  // ---- Modo POR TURNOS (juegos de puntos de un solo jugador): juega J1, luego J2, luego J3 y se comparan ----
  K.turn = null;
  K.turnItem = (go, back) => K.mpItem(go, back, { turns: true });
  // Botón «👥 MULTIJUGADOR» de cada juego: abre la sala donde se ve quién está y cómo unirse
  K.mpItem = (go, back, o) => (K.__mpOwn = true, [{ t: '👥 MULTIJUGADOR', fn: () => K.lobby(go, back, o) }]);
  K.lobby = function (go, back, o) {
    o = o || {}; const prevJ = K.onJoin, max = o.max || 3, leave = () => { K.onJoin = prevJ; };
    const DEV = d => d.type === 'net' ? '🌐 En otro dispositivo' : d.type === 'pad' ? '🎮 Otro mando' : d.type === 'kbL' ? '⌨️ Teclado · WASD (acción F)' : '⌨️ Teclado · flechas (acción L)';
    const show = () => {
      const n = Math.min(max, K.players().length), hayMando = !!K.input.pad, cols = ['#4aa8ff', '#ff5a8a', '#5ae07a'];
      const slots = [0, 1, 2].slice(0, max).map(i => { const d = K.local.devs[i]; const on = i === 0 || d;
        return `<div style="display:flex;align-items:center;gap:10px;margin:6px auto;max-width:420px;padding:8px 12px;border-radius:10px;background:${on ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.04)'};border-left:5px solid ${cols[i]};opacity:${on ? 1 : 0.6}"><b style="color:${cols[i]}">J${i + 1}</b><span>${i === 0 ? (hayMando ? '🎮 Mando principal' : K.local.devs.some(x => x && x.type === 'kbR') ? '⌨️ Teclado · WASD (acción F)' : '⌨️ Teclado') : d ? DEV(d) : 'Esperando… (pulsa ' + (hayMando ? '✕, F o L' : K.local.devs.some(x => x && x.type === 'kbR') ? '✕ en un mando' : 'L en el teclado o ✕ en un mando') + ')'}</span></div>`; }).join('');
      const como = `<div style="margin-top:10px;font-size:14px;line-height:1.6">Para unirte pulsa:<br><b>✕ / A</b> en otro mando · <b>F</b> en el teclado (te mueves con WASD) · <b>L</b> en el teclado (te mueves con las flechas)${hayMando ? '' : '<br><span style="color:#ffcd75">Sin mando: el J1 juega con WASD (acción F o Espacio) y el J2 pulsa <b>L</b> y juega con las flechas. Para un 3º jugador hace falta un mando.</span>'}</div>`;
      K.menu({ title: '👥 MULTIJUGADOR', color: '#ffd84a', sub: o.turns ? 'Por turnos: juega J1, luego J2' + (max > 2 ? ' y J3' : '') + ', y gana quien haga más ' + (o.unit || 'puntos') + '.' : 'Hasta ' + max + ' jugadores a la vez en esta consola' + (o.split ? ', con la pantalla partida.' : '.'), html: slots + como,
        items: [...(n > 1 ? [{ t: '▶ EMPEZAR · ' + n + ' jugadores', fn: () => { leave(); if (o.turns) { K.turn = { n, cur: 0, sc: [] }; K.msg('TURNO DE J1', 'Luego J2' + (n > 2 ? ' y J3' : ''), 1800); } go(n); } }] : []), { t: 'Volver', fn: () => { leave(); back(); } }],
        back: () => { leave(); back(); } });
    };
    K.onJoin = show; show();
  };
  K.turnLabel = () => K.turn ? 'J' + (K.turn.cur + 1) : '';
  K.turnOver = function (score, again, menu, unit) {   // devuelve true si el modo por turnos se encarga del final
    const T = K.turn; if (!T) return false; T.sc[T.cur] = Math.floor(score || 0); unit = unit || 'puntos';
    if (T.cur < T.n - 1) { T.cur++; setTimeout(() => K.menu({ title: 'TURNO DE J' + (T.cur + 1), color: ['#4aa8ff', '#ff5a8a', '#5ae07a'][T.cur], sub: 'J' + T.cur + ' ha hecho ' + T.sc[T.cur - 1] + ' ' + unit + '.', items: [{ t: '▶ ¡Empezar!', fn: again }] }), 900); return true; }
    const ord = T.sc.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]); K.turn = null;
    setTimeout(() => K.menu({ title: '🏆 ¡GANA J' + (ord[0][1] + 1) + '!', color: '#ffd84a', html: ord.map(([v, i], k) => `${k + 1}º · <b>J${i + 1}</b> · ${v} ${unit}`).join('<br>'),
      items: [{ t: '👥 Otra ronda', fn: () => { K.turn = { n: T.n, cur: 0, sc: [] }; K.msg('TURNO DE J1', '', 1400); again(); } }, { t: 'Menú', fn: menu }] }), 900);
    return true;
  };
  const NETR = {}; let netOdd = false;
  function netRender(slot, renderer, scene, cam) {
    let r = NETR[slot];
    if (!r) { const cv = document.createElement('canvas'); cv.width = 960; cv.height = 540; r = NETR[slot] = new THREE.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: false }); r.setPixelRatio(1); r.setSize(960, 540, false);
      try { r.outputEncoding = renderer.outputEncoding; r.toneMapping = renderer.toneMapping; r.toneMappingExposure = renderer.toneMappingExposure; r.shadowMap.enabled = renderer.shadowMap.enabled; r.shadowMap.type = renderer.shadowMap.type; } catch (e) {}
      (window.__novaNetCanvas = window.__novaNetCanvas || {})[slot] = cv; }
    if (Math.abs(cam.aspect - 16 / 9) > 1e-3) { cam.aspect = 16 / 9; cam.updateProjectionMatrix(); }
    r.render(scene, cam);
  }
  K.splitRender = function (renderer, scene, cams, texts, slots) {
    slots = slots || K.players().slice(0, cams.length);
    if (cams.length > 1 && slots.some(sl => LOC.devs[sl] && LOC.devs[sl].type === 'net')) {   // los de otro dispositivo, a su propia pantalla
      netOdd = !netOdd; const lc = [], lt = [];
      cams.forEach((c, k) => { const sl = slots[k]; if (LOC.devs[sl] && LOC.devs[sl].type === 'net') { if (netOdd || cams.length < 3) netRender(sl, renderer, scene, c); } else { lc.push(c); lt.push(texts && texts[k]); } });
      cams = lc; texts = lt;
    }
    const n = cams.length, W = innerWidth, H = innerHeight;
    const vp = n === 1 ? [[0, 0, W, H]] : n === 2 ? [[0, H / 2, W, H / 2], [0, 0, W, H / 2]] : [[0, H / 2, W, H / 2], [0, 0, W / 2, H / 2], [W / 2, 0, W / 2, H / 2]];
    renderer.setScissorTest(n > 1); document.body.classList.toggle('ksplit', n > 1);
    cams.forEach((c, i) => { const [x, y, w, h] = vp[i]; if (Math.abs(c.aspect - w / h) > 1e-3) { c.aspect = w / h; c.updateProjectionMatrix(); } renderer.setViewport(x, y, w, h); if (n > 1) renderer.setScissor(x, y, w, h); renderer.render(scene, c); });
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
    // etiquetas J1/J2/J3 y líneas que separan las pantallas
    for (let i = 0; i < 3; i++) {
      let d = SPL.labs[i]; if (!d) { d = SPL.labs[i] = document.createElement('div'); d.style.cssText = 'position:fixed;z-index:40;pointer-events:none;font:800 15px Inter,system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.55);padding:4px 10px;border-radius:8px;text-shadow:0 1px 2px #000'; document.body.appendChild(d); }
      if (n < 2 || i >= n) { d.style.display = 'none'; continue; }
      const [x, y, w, h] = vp[i]; d.style.display = ''; d.style.left = (x + 10) + 'px'; d.style.top = (H - y - h + (i === 0 ? 10 : 10)) + 'px';
      d.style.borderLeft = '4px solid ' + ['#4aa8ff', '#ff5a8a', '#5ae07a'][i]; d.textContent = 'J' + (i + 1) + (texts && texts[i] ? ' · ' + texts[i] : '');
    }
    if (!SPL.line) { SPL.line = document.createElement('div'); SPL.line.style.cssText = 'position:fixed;inset:0;z-index:39;pointer-events:none'; document.body.appendChild(SPL.line); }
    SPL.line.innerHTML = n < 2 ? '' : '<div style="position:absolute;left:0;right:0;top:50%;height:3px;margin-top:-1px;background:#000"></div>' + (n === 3 ? '<div style="position:absolute;left:50%;top:50%;bottom:0;width:3px;margin-left:-1px;background:#000"></div>' : '');
  };
  K.snapshot = () => ({ lx: +I.lx.toFixed(2), ly: +I.ly.toFixed(2), b: Object.fromEntries(Object.entries(I.btn).filter(([k, v]) => v && typeof v !== 'object').map(([k]) => [k, 1])) });
  K.audioStream = () => { try { if (!K.ac) return null; const d = K.ac.createMediaStreamDestination(); K.master.connect(d); return d.stream; } catch (e) { return null; } };
  K.rumble = (ms, s, w) => { try { const p = I.padRef; if (p && p.vibrationActuator) p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: s || 0.5, weakMagnitude: w || 0.5 }); } catch (e) {} };

  // ---------------- Menús ----------------
  let mItems = [], mSel = 0, mBack = null, mRep = 0;
  K.menuOpen = false;
  K.menu = function (o) {
    ensure();
    const box = K.$('kmenu').querySelector('.box');
    // Juegos sin multijugador propio: su menú principal lleva igualmente el botón, que abre los turnos de la consola
    if (!K.__mpOwn && !o.noMp && o.items.some(it => /jugar|▶|empezar|comenzar|correr|despegar/i.test(it.t)) && !o.items.some(it => /MULTIJUGADOR|Otra|otra|Reintentar|Continuar/.test(it.t)) && window.parent !== window)
      o.items = [...o.items, { t: '👥 MULTIJUGADOR', fn: () => { try { parent.postMessage({ nova: 'turnos' }, '*'); } catch (e) {} } }];
    box.innerHTML = `<h1 style="color:${o.color || '#fff'}">${o.title || ''}</h1>${o.sub ? `<p class="sub">${o.sub}</p>` : ''}${o.html ? `<div class="html">${o.html}</div>` : ''}<div class="its">${o.items.map((it, i) => `<button data-i="${i}">${it.t}</button>`).join('')}</div>`;
    mItems = o.items; mSel = 0; mBack = o.back || null; K.menuOpen = true; K.$('kmenu').classList.add('on');
    box.querySelectorAll('button').forEach(bt => { bt.onclick = () => { mSel = +bt.dataset.i; pick(); }; bt.onmouseenter = () => { mSel = +bt.dataset.i; mark(); }; });
    mark(); mRep = 0.25;
  };
  K.closeMenu = () => { K.menuOpen = false; K.$('kmenu').classList.remove('on'); };
  function mark() { K.$('kmenu').querySelectorAll('.its button').forEach((b, i) => b.classList.toggle('f', i === mSel)); }
  function pick() { const it = mItems[mSel]; if (!it) return; K.sfx('ok'); K.closeMenu(); I.prev = Object.assign({}, I.btn); K.justPicked = true; setTimeout(() => K.justPicked = false, 150); it.fn(); }
  function menuTick() {
    mRep -= 1 / 60;
    const dy = I.btn.down || I.btn.right ? 1 : I.btn.up || I.btn.left ? -1 : 0, fresh = K.hit('down') || K.hit('up') || K.hit('left') || K.hit('right');
    if (dy && (fresh || mRep <= 0)) { mSel = (mSel + dy + mItems.length) % mItems.length; mark(); K.sfx('move'); mRep = fresh ? 0.35 : 0.15; }
    if (K.hit('a') || (I.anyOk && !I.prevAnyOk)) pick();
    else if ((K.hit('b') || K.hit('start')) && mBack) { K.sfx('back'); K.closeMenu(); mBack(); }
  }
  K.keysHtml = rows => `<div class="keys">${rows.map(([k, t]) => `<span>${k.split(' ').map(x => `<b>${x}</b>`).join(' ')}</span><span>${t}</span>`).join('')}</div>`;
  let msgT = 0;
  K.msg = (t, sub, ms) => { ensure(); const m = K.$('kmsg'); if (!m) return; m.innerHTML = t + (sub ? `<small>${sub}</small>` : ''); m.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove('on'), ms || 1300); };

  // ---------------- Sonido ----------------
  let ac = null, master = null, musG = null, musTimer = null;
  K.audioInit = function () {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ac.destination);
      master = ac.createGain(); master.gain.value = 0.6; master.connect(comp);
      if (!window.NOVA_LITE) { // la reverb gasta mucho procesador: en ordenadores lentos se quita
      const len = ac.sampleRate * 1.8, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.5); }
      const conv = ac.createConvolver(); conv.buffer = ir; const send = ac.createGain(); send.gain.value = 0.22; master.connect(send); send.connect(conv); conv.connect(comp); }
      musG = ac.createGain(); musG.gain.value = 0.2; musG.connect(master); K.ac = ac; K.master = master;
    } catch (e) {}
  };
  K.tone = (f, d, type, v, at, slide, dest) => {
    if (!ac) return; const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v || 0.12, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + d + 0.05);
  };
  let nb = null;
  K.noise = (d, v, freq, type, at, dest) => {
    if (!ac) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const ch = nb.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
    const t = ac.currentTime + (at || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; f.type = type || 'bandpass'; f.frequency.value = freq || 1000;
    g.gain.setValueAtTime(v || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(f); f.connect(g); g.connect(dest || master); s.start(t); s.stop(t + d + 0.05);
  };
  K.sfx = n => {
    if (n === 'move') K.tone(1100, 0.05, 'square', 0.03);
    else if (n === 'ok') { K.tone(660, 0.08, 'square', 0.06); K.tone(990, 0.12, 'square', 0.05, 0.06); }
    else if (n === 'back') K.tone(500, 0.1, 'square', 0.05, 0, 300);
    else if (n === 'coin') { K.tone(1320, 0.08, 'square', 0.05); K.tone(1760, 0.12, 'square', 0.05, 0.06); }
    else if (n === 'boom') { K.noise(1.2, 0.6, 400, 'lowpass'); K.noise(0.25, 0.4, 2500, 'bandpass'); K.tone(70, 0.9, 'sine', 0.5, 0, 28); K.tone(140, 0.3, 'square', 0.12, 0, 50); }
    else if (n === 'shot') { K.noise(0.09, 0.5, 2200, 'bandpass'); K.noise(0.18, 0.35, 600, 'lowpass'); K.tone(160, 0.12, 'sine', 0.35, 0, 60); }
    else if (n === 'rifle') { K.noise(0.07, 0.45, 3000, 'bandpass'); K.noise(0.12, 0.3, 900, 'lowpass'); K.tone(120, 0.08, 'square', 0.12, 0, 60); }
    else if (n === 'shotgun') { K.noise(0.35, 0.7, 700, 'lowpass'); K.noise(0.12, 0.5, 2400, 'bandpass'); K.tone(80, 0.3, 'sine', 0.5, 0, 35); }
    else if (n === 'sniper') { K.noise(0.5, 0.8, 1200, 'lowpass'); K.noise(0.1, 0.6, 4000, 'bandpass'); K.tone(60, 0.6, 'sine', 0.5, 0, 25); }
    else if (n === 'laser') { K.tone(1600, 0.14, 'sawtooth', 0.08, 0, 200); K.tone(800, 0.1, 'square', 0.04, 0, 120); }
    else if (n === 'hit') { K.tone(1800, 0.05, 'square', 0.06); K.tone(2600, 0.04, 'sine', 0.05, 0.02); }
    else if (n === 'hurt') { K.noise(0.2, 0.35, 500, 'lowpass'); K.tone(220, 0.25, 'sawtooth', 0.12, 0, 90); }
    else if (n === 'reload') { K.noise(0.05, 0.3, 3000, 'highpass'); K.noise(0.05, 0.3, 2000, 'highpass', 0.25); K.tone(500, 0.05, 'square', 0.06, 0.3); }
    else if (n === 'pickup') { K.tone(880, 0.1, 'triangle', 0.08); K.tone(1320, 0.14, 'triangle', 0.07, 0.07); K.tone(1760, 0.2, 'sine', 0.05, 0.14); }
    else if (n === 'swing') { K.noise(0.18, 0.3, 1200, 'bandpass'); }
    else if (n === 'clang') { K.tone(900, 0.4, 'square', 0.08); K.tone(1350, 0.5, 'sine', 0.06); K.noise(0.1, 0.3, 4000, 'highpass'); }
    else if (n === 'build') { K.tone(300, 0.08, 'square', 0.1); K.noise(0.08, 0.3, 1500, 'bandpass'); K.tone(450, 0.1, 'triangle', 0.08, 0.05); }
    else if (n === 'win') [523, 659, 784, 1046].forEach((f, k) => K.tone(f, 0.3, 'square', 0.06, k * 0.12));
    else if (n === 'lose') [392, 330, 262, 196].forEach((f, k) => K.tone(f, 0.35, 'triangle', 0.1, k * 0.15));
  };
  K.noGameMusic = () => { try { return window.top !== window && localStorage.getItem('novaNoGameMusic') === '1'; } catch (e) { return false; } };
  // Música: progresión de acordes con bajo, batería y melodía
  K.music = function (o) {
    K.stopMusic(); if (!ac) return;
    const bpm = o.bpm || 120, spb = 60 / bpm / 4, ch = o.chords; let step = 0, next = ac.currentTime + 0.1;
    musTimer = setInterval(() => {
      if (!ac || K.noGameMusic() || K.paused) { next = ac ? ac.currentTime + 0.1 : 0; return; }
      while (next < ac.currentTime + 0.2) {
        const s = step % 16, c = ch[Math.floor(step / 16) % ch.length], t = next - ac.currentTime;
        if (o.drums !== false) { if (s % 4 === 0) K.tone(100, 0.18, 'sine', 0.5, t, 40, musG); if (s === 4 || s === 12) K.noise(0.12, 0.25, 1800, 'bandpass', t, musG); if (s % 2 === 1) K.noise(0.03, 0.08, 9000, 'highpass', t, musG); }
        if (s % 2 === 0) K.tone(c[0] / 2, 0.16, o.bass || 'sawtooth', 0.1, t, null, musG);
        if (o.lead !== false && [0, 3, 6, 8, 10, 14].includes(s)) K.tone(c[(s / 2 | 0) % c.length] * 2, 0.14, o.leadType || 'square', 0.04, t, null, musG);
        if (o.pad && s === 0) for (const f of c) K.tone(f, spb * 15, 'triangle', 0.025, t, null, musG);
        next += spb; step++;
      }
    }, 60);
  };
  K.stopMusic = () => { if (musTimer) clearInterval(musTimer); musTimer = null; };

  // ---------------- 3D ----------------
  K.three = function (o) {
    o = o || {};
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    let q = localStorage.getItem('novaKitQ') || 'media';
    const setQ = v => { q = v; try { localStorage.setItem('novaKitQ', v); } catch (e) {} renderer.setPixelRatio(v === 'baja' ? 0.65 : v === 'media' ? 1 : Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight); };
    setQ(q); document.body.prepend(renderer.domElement);
    if (o.shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(o.fov || 60, innerWidth / innerHeight, 0.1, o.far || 1000);
    addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
    let ft = 0, fn = 0, locked = false;
    const fps = dt => { if (locked) return; ft += dt; fn++; if (ft > 4) { const f = fn / ft; ft = fn = 0; if (f < 30 && q !== 'baja') setQ(q === 'alta' ? 'media' : 'baja'); else locked = true; } };
    return { renderer, scene, camera, setQ, fps };
  };
  K.canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  K.glow = () => K._glow || (K._glow = K.canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
  K.particles = function (scene, n, size) {
    const pos = new Float32Array(n * 3).fill(-9999), col = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: size || 0.6, map: K.glow(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; scene.add(pts);
    const P = []; for (let i = 0; i < n; i++) P.push({ l: 0 }); let idx = 0; const c = new THREE.Color();
    return {
      emit(x, y, z, hex, cnt, spd, life, grav, up) {
        c.set(hex);
        for (let k = 0; k < cnt; k++) { const p = P[idx]; idx = (idx + 1) % n; const a = Math.random() * 6.283, e = Math.random() * 2 - 1, s = spd * (0.3 + Math.random() * 0.7);
          Object.assign(p, { x, y, z, vx: Math.cos(a) * Math.sqrt(1 - e * e) * s, vy: (up == null ? e : Math.abs(e) * up) * s, vz: Math.sin(a) * Math.sqrt(1 - e * e) * s, l: life * (0.6 + Math.random() * 0.4), m: life, r: c.r, g: c.g, b: c.b, gr: grav || 0 }); }
      },
      update(dt) {
        for (let i = 0; i < n; i++) { const p = P[i];
          if (p.l > 0) { p.l -= dt; p.vy -= p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const f = Math.max(0, p.l / p.m); pos[i * 3] = p.x; pos[i * 3 + 1] = p.l > 0 ? p.y : -9999; pos[i * 3 + 2] = p.z; col[i * 3] = p.r * f; col[i * 3 + 1] = p.g * f; col[i * 3 + 2] = p.b * f; }
          else if (pos[i * 3 + 1] !== -9999) pos[i * 3 + 1] = -9999; }
        geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
      }
    };
  };
  K.skyDome = (scene, top, bot, r) => { const t = K.canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.55, bot); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); const m = new THREE.Mesh(new THREE.SphereGeometry(r || 500, 24, 12), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); scene.add(m); return m; };
  // Bucle principal con pausa automática
  K.paused = false;
  K.loop = function (fn) { let last = performance.now(); const f = () => { requestAnimationFrame(f); const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; K.pollInput(); fn(dt, now / 1000); K.p2.step(); K.p3.step(); }; requestAnimationFrame(f); };
})();
