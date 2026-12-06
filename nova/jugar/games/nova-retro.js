// NOVA RETRO · motor 2D ligero para los juegos pixel art de NOVA (pensado para ordenadores muy lentos)
// Usa nova-kit.js (K) para el mando, los menús y el sonido. Dibuja en un lienzo pequeño (320x180)
// que el navegador amplía con píxeles nítidos: muy poco trabajo por fotograma.
(function () {
  const R = window.R = {};
  R.W = 320; R.H = 180;
  R.t = 0; R.frame = 0; R.paused = false;
  R.PAL = { black: '#0b0b16', ink: '#1a1c2c', navy: '#29366f', blue: '#3b5dc9', sky: '#41a6f6', cyan: '#73eff7', white: '#f4f4f4', grey: '#94b0c2', slate: '#566c86', dark: '#333c57',
    purple: '#5d275d', red: '#b13e53', orange: '#ef7d57', yellow: '#ffcd75', lime: '#a7f070', green: '#38b764', teal: '#257179', brown: '#7a4a2a', tan: '#c79a6b', pink: '#ff77a8' };

  // ---------- Lienzo ----------
  R.init = function (o) {
    o = o || {}; R.W = o.w || 320; R.H = o.h || 180;
    const st = document.createElement('style');
    st.textContent = `html,body{background:${o.border || '#05060c'}!important}#rc{position:fixed;image-rendering:pixelated;image-rendering:crisp-edges;background:#000}`;
    document.head.appendChild(st);
    const c = R.canvas = document.createElement('canvas'); c.id = 'rc'; c.width = R.W; c.height = R.H; document.body.appendChild(c);
    R.ctx = c.getContext('2d', { alpha: false }); R.ctx.imageSmoothingEnabled = false;
    const fit = () => { let s = Math.min(innerWidth / R.W, innerHeight / R.H); if (R.opc.escala > 0) s = Math.min(s, +R.opc.escala); const w = Math.floor(R.W * s), h = Math.floor(R.H * s); c.style.width = w + 'px'; c.style.height = h + 'px'; c.style.left = ((innerWidth - w) >> 1) + 'px'; c.style.top = ((innerHeight - h) >> 1) + 'px'; };
    addEventListener('resize', fit); fit();
    R.showFps = /[?&]fps=1/.test(location.search); try { if (localStorage.getItem('novaFps') === '1') R.showFps = true; } catch (e) {}
    return R.ctx;
  };

  // ---------- Bucle a 60 pasos por segundo ----------
  R.fps = 60; R.half = false; R.opc = {};
  // Pruebas de rendimiento desde NOVA Connect (el portátil guarda las opciones en su servidor)
  R.aplicarOpc = function (o) {
    const prev = JSON.stringify(R.opc); R.opc = o || {}; if (JSON.stringify(R.opc) === prev) return;
    const c = R.canvas; if (c) { c.style.imageRendering = R.opc.suave === '1' ? 'auto' : 'pixelated'; dispatchEvent(new Event('resize')); }
  };
  if (location.port === '8080') { const leer = () => fetch('/__nova/opciones', { cache: 'no-store' }).then(r => r.json()).then(R.aplicarOpc).catch(() => {}); leer(); setInterval(leer, 1500); }
  // Si el ordenador no llega a 60, dibuja a 30 fijos (más suave que 40 a trompicones); el juego sigue calculando a 60.
  // SELECT muestra/oculta el contador: FPS · ms de cálculo · ms de dibujo · modo 30/60.
  R.loop = function (update, draw) {
    const STEP = 1 / 60; let acc = 0, last = performance.now(), fc = 0, ft = 0, odd = false, slow = 0, fast = 0, msU = 0, msD = 0, dc = 0;
    function f(now) {
      requestAnimationFrame(f);
      let d = (now - last) / 1000; last = now; if (d > 0.25) d = 0.25; acc += d;
      let n = 0; const t0 = performance.now();
      while (acc >= STEP && n < 4) {
        K.pollInput();
        if (K.hit('select')) { R.showFps = !R.showFps; try { localStorage.setItem('novaFps', R.showFps ? '1' : '0'); } catch (e) {} }
        if (!K.menuOpen && !R.paused) {
          if (K.hit('start') && R.onPause) { K.sfx('back'); R.onPause(); }
          else { update(STEP); R.t += STEP; R.frame++; }
        }
        R.updParts(STEP); acc -= STEP; n++;
      }
      if (n === 4) acc = 0;
      const t1 = performance.now(); msU = msU * 0.9 + (t1 - t0) * 0.1;
      fc++; ft += d; if (ft >= 1) { R.fps = fc / ft; R.drawFps = dc / ft; fc = 0; ft = 0; dc = 0;
        // NOVA Connect: manda los FPS al portátil para verlos desde otro ordenador
        if (location.port === '8080' && navigator.sendBeacon && (R.frame & 1) === 0) try { navigator.sendBeacon('/__nova/fps', JSON.stringify({ juego: document.title, fps: R.drawFps, msU: msU, msD: msD, half: R.half })); } catch (e) {}
        // decide el modo: lento 2 s seguidos -> 30; con mucho margen 4 s -> 60
        if (!R.half) { slow = R.fps < 50 && msU + msD > 11 ? slow + 1 : 0; if (slow >= 2) { R.half = true; slow = 0; } }
        else { fast = (msU + msD) < 6 || R.drawFps < 24 ? fast + 1 : 0; if (fast >= 4) { R.half = false; fast = 0; } } }
      odd = !odd; if ((R.half || R.opc.fps30 === '1') && odd) return;
      R.ctx.setTransform(1, 0, 0, 1, 0, 0);
      draw(); dc++;
      msD = msD * 0.9 + (performance.now() - t1) * 0.1;
      if (R.showFps) { const v = Math.round(R.drawFps || R.fps); R.rect(R.W - 74, 1, 73, 7, 'rgba(0,0,0,.7)'); R.text(v + 'FPS ' + msU.toFixed(1) + '+' + msD.toFixed(1) + 'MS', R.W - 2, 2, v >= 28 ? '#a7f070' : '#ff0', { align: 'right' }); }
    }
    requestAnimationFrame(f);
  };

  // ---------- Fuente de píxeles 3x5 ----------
  const G = {"✕": "...#.#.#.#.#...", "○": "....#.#.#.#....", "□": "...####.####...", "△": "....#.#.####...", "✚": "....#.###.#....", "✓": ".....##.#.#....", "A": ".#.#.#####.##.#", "B": "##.#.###.#.###.", "C": ".###..#..#...##", "D": "##.#.##.##.###.", "E": "####..##.#..###", "F": "####..##.#..#..", "G": ".###..#.##.#.##", "H": "#.##.#####.##.#", "I": "###.#..#..#.###", "J": "..#..#..##.#.#.", "K": "#.##.###.#.##.#", "L": "#..#..#..#..###", "M": "#.########.##.#", "N": "##.#.##.##.##.#", "O": ".#.#.##.##.#.#.", "P": "##.#.###.#..#..", "Q": ".#.#.##.###..##", "R": "##.#.###.#.##.#", "S": ".###...#...###.", "T": "###.#..#..#..#.", "U": "#.##.##.##.####", "V": "#.##.##.##.#.#.", "W": "#.##.########.#", "X": "#.##.#.#.#.##.#", "Y": "#.##.#.#..#..#.", "Z": "###..#.#.#..###", "Ñ": "###...##.#.##.#", "0": "####.##.##.####", "1": ".#.##..#..#.###", "2": "##...#.#.#..###", "3": "##...#.#...###.", "4": "#.##.####..#..#", "5": "####..##...###.", "6": ".###..####.####", "7": "###..#.#..#..#.", "8": "####.#####.####", "9": "####.####..###.", ".": ".............#.", ",": "..........#.#..", "!": ".#..#..#.....#.", "?": "##...#.#.....#.", ":": "....#.....#....", "-": "......###......", "+": "....#.###.#....", "/": "..#..#.#.#..#..", "%": "#.#..#.#.#..#.#", "'": ".#..#..........", "(": ".#.#..#..#...#.", ")": ".#...#..#..#.#.", "#": "#.#####.#####.#", ">": "#...#...#.#.#..", "<": "..#.#.#...#...#", "=": "...###...###...", "*": "#.#.#.#.#......", "♥": "#.#######.#....", "★": ".#.###.#.#.#...", "♦": ".#.###.#.......", "$": ".####..#..####.", "_": "............###", "\"": "#.##.#.........", "[": "##.#..#..#..##.", "]": ".##..#..#..#.##", "·": ".......#.......", "→": ".#...####..#.#.", "←": ".#.#..####...#.", "↑": ".#.###.#..#..#.", "↓": ".#..#..#.###.#."};
  const CH = Object.keys(G), IDX = {}; CH.forEach((c, i) => { IDX[c] = i;  });
  const ACC = { 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ü': 'U', 'À': 'A', 'È': 'E', '¡': '!', '¿': '?' };
  const atlas = {};
  function fontAtlas(col) {
    if (atlas[col]) return atlas[col];
    const c = document.createElement('canvas'); c.width = CH.length * 4; c.height = 5; const g = c.getContext('2d'); g.fillStyle = col;
    CH.forEach((ch, i) => { const s = G[ch]; for (let p = 0; p < 15; p++) if (s[p] === '#') g.fillRect(i * 4 + (p % 3), (p / 3) | 0, 1, 1); });
    return atlas[col] = c;
  }
  R.textW = (s, sc) => String(s).length * 4 * (sc || 1) - (sc || 1);
  R.text = function (s, x, y, col, o) {
    o = o || {}; s = String(s).toUpperCase(); const sc = o.scale || 1, w = R.textW(s, sc);
    if (o.align === 'center') x -= w / 2 | 0; else if (o.align === 'right') x -= w;
    x = Math.round(x); y = Math.round(y);
    if (o.shadow) drawStr(s, x + sc, y + sc, o.shadowCol || '#000', sc);
    drawStr(s, x, y, col || '#fff', sc);
    return w;
  };
  function drawStr(s, x, y, col, sc) {
    const a = fontAtlas(col), g = R.ctx;
    for (let i = 0; i < s.length; i++) { let c = s[i]; c = ACC[c] || c; const k = IDX[c]; if (k != null) g.drawImage(a, k * 4, 0, 3, 5, x + i * 4 * sc, y, 3 * sc, 5 * sc); }
  }
  R.textBox = function (lines, x, y, w, col, bg) {
    const h = lines.length * 7 + 6; R.rect(x, y, w, h, bg || 'rgba(0,0,0,.7)'); lines.forEach((l, i) => R.text(l, x + 4, y + 4 + i * 7, col || '#fff'));
  };

  // ---------- Dibujo básico ----------
  R.rect = (x, y, w, h, c) => { const g = R.ctx; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  R.frameRect = (x, y, w, h, c) => { R.rect(x, y, w, 1, c); R.rect(x, y + h - 1, w, 1, c); R.rect(x, y, 1, h, c); R.rect(x + w - 1, y, 1, h, c); };
  R.clear = c => { R.ctx.fillStyle = c || '#000'; R.ctx.fillRect(0, 0, R.W, R.H); };
  R.bar = (x, y, w, h, f, c, bg) => { R.rect(x, y, w, h, bg || '#000'); R.rect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, f)), h - 2, c); };
  const discs = {};
  R.disc = function (x, y, r, c) { // círculo relleno pixelado (cacheado)
    r = Math.max(1, Math.round(r)); const k = r + c; let d = discs[k];
    if (!d) { d = document.createElement('canvas'); d.width = d.height = r * 2 + 1; const g = d.getContext('2d'); g.fillStyle = c; for (let yy = -r; yy <= r; yy++) { const w = Math.floor(Math.sqrt(r * r - yy * yy + r * 0.8)); g.fillRect(r - w, yy + r, w * 2 + 1, 1); } if (Object.keys(discs).length > 300) for (const z in discs) delete discs[z]; discs[k] = d; }
    R.ctx.drawImage(d, Math.round(x - r), Math.round(y - r));
  };
  R.ring = function (x, y, r, c, step) { const g = R.ctx; g.fillStyle = c; const n = Math.max(24, r * 1.2 | 0); for (let i = 0; i < n; i++) { if (step && i % step) continue; const a = i / n * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 2); } };
  R.line = function (x0, y0, x1, y1, c) { const g = R.ctx; g.fillStyle = c; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; g.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), 1, 1); } };

  // ---------- Sprites ----------
  // R.spr(['..aa..','.abba.'], {a:'#fff', b:'#f00'}) → lienzo listo para dibujar
  R.spr = function (rows, pal, sc) {
    if (typeof rows === 'string') rows = rows.trim().split('\n').map(r => r.trim());
    sc = sc || 1; const h = rows.length, w = Math.max(...rows.map(r => r.length));
    const c = document.createElement('canvas'); c.width = w * sc; c.height = h * sc; const g = c.getContext('2d');
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = pal[r[x]]; if (col) { g.fillStyle = col; g.fillRect(x * sc, y * sc, sc, sc); } } });
    return c;
  };
  R.flip = function (c) { const f = document.createElement('canvas'); f.width = c.width; f.height = c.height; const g = f.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return f; };
  R.tint = function (c, col) { const f = document.createElement('canvas'); f.width = c.width; f.height = c.height; const g = f.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return f; };
  // Rotaciones pregeneradas (para vistas desde arriba): R.rots(spr, 32)[i]
  R.rots = function (c, n) {
    n = n || 32; const out = [], d = Math.ceil(Math.hypot(c.width, c.height)) + 2;
    for (let i = 0; i < n; i++) {
      const f = document.createElement('canvas'); f.width = f.height = d; const g = f.getContext('2d'); g.imageSmoothingEnabled = false;
      g.translate(d / 2, d / 2); g.rotate(i / n * Math.PI * 2); g.drawImage(c, -c.width / 2, -c.height / 2);
      // limpia los píxeles semitransparentes para que quede nítido
      const im = g.getImageData(0, 0, d, d), a = im.data; for (let p = 3; p < a.length; p += 4) a[p] = a[p] > 110 ? 255 : 0; g.putImageData(im, 0, 0);
      out.push(f);
    }
    out.n = n; return out;
  };
  R.rotIdx = (rots, ang) => ((((Math.round(ang / (Math.PI * 2) * rots.n) % rots.n) + rots.n) % rots.n) || 0);
  R.drawRot = (rots, ang, x, y) => { const f = rots[R.rotIdx(rots, ang)]; R.ctx.drawImage(f, Math.round(x - f.width / 2), Math.round(y - f.height / 2)); };
  R.draw = (c, x, y, flip) => R.ctx.drawImage(c, Math.round(x), Math.round(y));
  R.drawC = (c, x, y) => R.ctx.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2));
  // Lienzo fijo (mapas): se dibuja una vez y luego solo se copia la parte visible
  R.buffer = function (w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; fn(g, c); return c; };
  R.blitView = function (buf, cx, cy) { // copia del mapa lo que se ve desde la cámara
    const sx = Math.max(0, Math.round(cx)), sy = Math.max(0, Math.round(cy)), w = Math.min(R.W, buf.width - sx), h = Math.min(R.H, buf.height - sy);
    if (w > 0 && h > 0) R.ctx.drawImage(buf, sx, sy, w, h, sx - Math.round(cx), sy - Math.round(cy), w, h);
  };

  // ---------- Partículas ----------
  const P = R.parts = [];
  R.puff = function (x, y, n, col, spd, life, grav, size) {
    for (let i = 0; i < n; i++) { if (P.length > 400) P.shift(); const a = Math.random() * 6.283, s = (spd || 40) * (0.3 + Math.random() * 0.7); P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: (life || 0.5) * (0.6 + Math.random() * 0.6), c: Array.isArray(col) ? col[i % col.length] : col, g: grav || 0, s: size || 1 }); }
  };
  R.updParts = function (dt) { for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.l -= dt; if (p.l <= 0) { P.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; } };
  R.drawParts = function (cx, cy) { const g = R.ctx; for (const p of P) { g.fillStyle = p.c; g.fillRect(Math.round(p.x - (cx || 0)), Math.round(p.y - (cy || 0)), p.s, p.s); } };
  R.clearParts = () => { P.length = 0; };

  // ---------- Temblor de cámara ----------
  let shakeT = 0, shakeM = 0;
  R.shake = (t, m) => { shakeT = Math.max(shakeT, t); shakeM = Math.max(m || 3, shakeT > 0 ? shakeM : 0); };
  R.shakeOff = () => { if (shakeT <= 0) return { x: 0, y: 0 }; shakeT -= 1 / 60; const m = shakeM * Math.min(1, shakeT * 4); return { x: (Math.random() * 2 - 1) * m | 0, y: (Math.random() * 2 - 1) * m | 0 }; };

  // ---------- Utilidades ----------
  R.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  R.ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  R.hitBox = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  R.pick = a => a[Math.random() * a.length | 0];
  R.stick = () => { const I = K.input; return { x: I.lx, y: I.ly }; };
  R.aim = () => { const I = K.input; return { x: I.rx, y: I.ry, on: Math.hypot(I.rx, I.ry) > 0.35 }; };
  R.flash = 0; R.doFlash = (t) => { R.flash = Math.max(R.flash, t || 0.15); };
  R.drawFlash = (c) => { if (R.flash > 0) { R.ctx.globalAlpha = Math.min(1, R.flash * 4); R.rect(0, 0, R.W, R.H, c || '#fff'); R.ctx.globalAlpha = 1; R.flash -= 1 / 60; } };

  // Música chiptune ligera (sin la batería pesada del kit)
  R.music = function (chords, bpm, lead) { K.music({ chords, bpm: bpm || 132, bass: 'square', leadType: lead || 'square', pad: false }); };
  // Pausa estándar
  R.pauseMenu = function (title, color, onRestart, extra) {
    R.onPause = () => K.menu({ title: title || 'PAUSA', color: color || '#fff', items: [{ t: 'Continuar', fn: () => {} }, ...(extra || []), { t: 'Volver a empezar', fn: onRestart }], back: () => {} });
  };
})();
