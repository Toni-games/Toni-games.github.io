// JOYAS PIXEL · junta 3 o más joyas iguales (NOVA RETRO)
R.init();
const SAVE = 'rjoyasSave', S = K.load(SAVE, { best: 0, games: 0, combo: 0 });
const N = 8, C = 19, OX = 98, OY = 14, KINDS = 6;
const COLS = [['#e83a3a', '#ff9c9c'], ['#3b5dc9', '#9cc0ff'], ['#38b764', '#a7f070'], ['#ffcd75', '#fff2c4'], ['#b13ed8', '#e6a3ff'], ['#ef7d57', '#ffd0b8']];
const GEM = COLS.map(([c, l], k) => {
  const shapes = [['..kkkk..', '.kccccк.', 'kclccсck', 'kcllcсck', 'kccccсck', 'kccccсck', '.kccccк.', '..kkkk..'],
    ['...kk...', '..kcck..', '.kclcck.', 'kclcccck', 'kccccсck', '.kccccк.', '..kcck..', '...kk...'],
    ['.kkkkkk.', 'kclllcck', 'kclcccck', 'kccccсck', 'kccccсck', 'kccccсck', 'kccccсck', '.kkkkkk.'],
    ['...kk...', '..kclk..', '..kclk..', '.kcllck.', '.kccccк.', 'kccccсck', 'kccccсck', 'kkkkkkkk'],
    ['kk....kk', 'kck..kck', '.kclcck.', '..kcck..', '..kcck..', '.kccccк.', 'kck..kck', 'kk....kk'],
    ['..kkkk..', '.kcllck.', 'kclcccck', 'kcccccck', '.kccccк.', '..kcck..', '...kk...', '........']][k];
  return R.spr(shapes.map(r => r.replace(/к/g, 'k').replace(/с/g, 'c')), { k: '#0b0b16', c, l }, 2);
});
let B, cur, sel, score, moves, state, combo, busy, anim, level, target, timeLeft, mode;
const rnd = () => Math.random() * KINDS | 0;
function fill() { B = []; for (let y = 0; y < N; y++) { B.push([]); for (let x = 0; x < N; x++) { let k; do k = rnd(); while ((x > 1 && B[y][x - 1].k === k && B[y][x - 2].k === k) || (y > 1 && B[y - 1][x].k === k && B[y - 2][x].k === k)); B[y].push({ k, oy: -(N - y) * C - 20, sp: 0 }); } } }
function start(m) { mode = m == null ? mode : m; fill(); cur = { x: 3, y: 3 }; sel = null; score = 0; moves = 25; timeLeft = 90; combo = 0; busy = false; level = 1; target = 1500; state = 'play'; R.clearParts(); R.music([[262, 330, 392, 494], [220, 277, 330, 415], [247, 311, 370, 466], [196, 247, 294, 370]], 110, 'triangle'); }
function matches() {
  const m = new Set();
  for (let y = 0; y < N; y++) for (let x = 0; x < N - 2; x++) { const k = B[y][x].k; if (k >= 0 && B[y][x + 1].k === k && B[y][x + 2].k === k) { let e = x; while (e < N && B[y][e].k === k) { m.add(y * N + e); e++; } } }
  for (let x = 0; x < N; x++) for (let y = 0; y < N - 2; y++) { const k = B[y][x].k; if (k >= 0 && B[y + 1][x].k === k && B[y + 2][x].k === k) { let e = y; while (e < N && B[e][x].k === k) { m.add(e * N + x); e++; } } }
  return m;
}
function swap(a, b) { const t = B[a.y][a.x]; B[a.y][a.x] = B[b.y][b.x]; B[b.y][b.x] = t; }
function hasMove() {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const nx = x + dx, ny = y + dy; if (nx >= N || ny >= N) continue; swap({ x, y }, { x: nx, y: ny }); const ok = matches().size > 0; swap({ x, y }, { x: nx, y: ny }); if (ok) return true; }
  return false;
}
function trySwap(a, b) {
  swap(a, b); B[a.y][a.x].ox = (b.x - a.x) * C; B[a.y][a.x].oyy = (b.y - a.y) * C; B[b.y][b.x].ox = (a.x - b.x) * C; B[b.y][b.x].oyy = (a.y - b.y) * C;
  if (!matches().size) { K.sfx('back'); setTimeout(() => { swap(a, b); B[a.y][a.x].ox = (b.x - a.x) * C; B[a.y][a.x].oyy = (b.y - a.y) * C; B[b.y][b.x].ox = (a.x - b.x) * C; B[b.y][b.x].oyy = (a.y - b.y) * C; }, 160); return; }
  if (mode === 0) moves--; combo = 0; busy = true; K.sfx('move');
  setTimeout(resolve, 180);
}
function resolve() {
  const m = matches();
  if (!m.size) { busy = false; if (combo > S.combo) S.combo = combo; if (!hasMove()) { K.msg('SIN JUGADAS', 'Tablero nuevo', 1200); fill(); } checkEnd(); return; }
  combo++; const pts = m.size * 10 * combo; score += pts; K.tone(400 + combo * 120, 0.12, 'square', 0.05); if (combo > 1) K.msg('COMBO x' + combo, '+' + pts, 700);
  for (const i of m) { const x = i % N, y = i / N | 0; R.puff(OX + x * C + 9, OY + y * C + 9, 6, COLS[B[y][x].k][1], 50, 0.4); B[y][x].k = -1; }
  for (let x = 0; x < N; x++) { // caen
    let w = N - 1; for (let y = N - 1; y >= 0; y--) if (B[y][x].k >= 0) { const g = B[y][x]; if (w !== y) { g.oy = (y - w) * C; B[w][x] = g; } w--; }
    for (let y = w; y >= 0; y--) B[y][x] = { k: rnd(), oy: -(w + 1) * C - 10 };
  }
  setTimeout(resolve, 320);
}
function checkEnd() {
  if (score >= target) { level++; target += 1500 + level * 500; if (mode === 0) moves += 12; else timeLeft += 30; K.msg('¡NIVEL ' + level + '!', mode === 0 ? '+12 movimientos' : '+30 segundos', 1400); K.sfx('win'); }
  if ((mode === 0 && moves <= 0) || (mode === 1 && timeLeft <= 0)) end();
}
function end() { state = 'end'; S.games++; if (score > S.best) S.best = score; K.save(SAVE, S); K.stopMusic(); K.sfx('lose'); K.menu({ title: 'FIN', color: '#e6a3ff', html: `Puntos <b>${score}</b> · Nivel <b>${level}</b><br>Récord <b>${S.best}</b>`, items: [{ t: 'Otra vez', fn: () => start() }, { t: 'Menú', fn: title }] }); }
function update(dt) {
  if (state !== 'play') return;
  if (mode === 1 && !busy) { timeLeft -= dt; if (timeLeft <= 0) return end(); }
  for (const r of B) for (const g of r) { if (g.oy) { g.sp = (g.sp || 0) + 900 * dt; g.oy = Math.min(0, g.oy + g.sp * dt); if (g.oy === 0) g.sp = 0; if (g.oy > 0) g.oy = Math.max(0, g.oy - g.sp * dt); } if (g.ox) g.ox -= Math.sign(g.ox) * Math.min(Math.abs(g.ox), 160 * dt); if (g.oyy) g.oyy -= Math.sign(g.oyy) * Math.min(Math.abs(g.oyy), 160 * dt); }
  const I = K.input; let mx = 0, my = 0;
  if (K.hit('dleft') || (I.lx < -0.6 && !update.h)) mx = -1; if (K.hit('dright') || (I.lx > 0.6 && !update.h)) mx = 1; if (K.hit('dup') || (I.ly < -0.6 && !update.h)) my = -1; if (K.hit('ddown') || (I.ly > 0.6 && !update.h)) my = 1;
  update.h = Math.abs(I.lx) > 0.6 || Math.abs(I.ly) > 0.6;
  if (mx || my) {
    if (sel && !busy) { const t = { x: sel.x + mx, y: sel.y + my }; if (t.x >= 0 && t.y >= 0 && t.x < N && t.y < N) { trySwap(sel, t); cur = t; } sel = null; }
    else { cur.x = K.clamp(cur.x + mx, 0, N - 1); cur.y = K.clamp(cur.y + my, 0, N - 1); K.sfx('move'); }
  }
  if (K.hit('a') && !busy) { sel = sel ? null : { x: cur.x, y: cur.y }; K.sfx('ok'); }
  if (K.hit('b')) sel = null;
}
function draw() {
  R.clear('#140c24');
  for (let i = 0; i < 40; i++) R.rect((i * 53 + R.t * 6) % R.W, (i * 37) % R.H, 1, 1, '#3a2a5a');
  R.rect(OX - 3, OY - 3, N * C + 6, N * C + 6, '#5d275d'); R.rect(OX, OY, N * C, N * C, '#1a1030');
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if ((x + y) & 1) R.rect(OX + x * C, OY + y * C, C, C, '#22163c'); const g = B[y][x]; if (g.k < 0) continue; R.draw(GEM[g.k], OX + x * C + 1 + (g.ox || 0), OY + y * C + 1 + g.oy + (g.oyy || 0)); }
  const blink = R.frame % 30 < 20; R.frameRect(OX + cur.x * C, OY + cur.y * C, C, C, sel ? '#fff' : blink ? '#ffcd75' : '#ef7d57');
  if (sel) { R.frameRect(OX + sel.x * C - 1, OY + sel.y * C - 1, C + 2, C + 2, '#fff'); R.text('ELIGE DIRECCIÓN', OX + N * C / 2, OY + N * C + 2, '#fff', { align: 'center' }); }
  R.drawParts(0, 0);
  R.text('PUNTOS', 8, 16, '#c2d3e0'); R.text(String(score), 8, 24, '#fff', { scale: 2 });
  R.text('NIVEL ' + level, 8, 44, '#e6a3ff'); R.bar(8, 52, 80, 5, Math.min(1, score / target), '#e6a3ff');
  R.text(mode === 0 ? 'MOVIMIENTOS' : 'TIEMPO', 8, 66, '#c2d3e0'); R.text(mode === 0 ? String(moves) : String(Math.ceil(timeLeft)), 8, 74, moves < 5 || timeLeft < 10 ? '#ff77a8' : '#fff', { scale: 2 });
  R.text('RÉCORD ' + S.best, 8, 96, '#ffcd75');
  R.text('✕ ELEGIR', R.W - 8, 150, '#c2d3e0', { align: 'right' }); R.text('Y LUEGO ✚', R.W - 8, 158, '#c2d3e0', { align: 'right' });
}
function title() {
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'JOYAS PIXEL', color: '#e6a3ff', sub: 'Cambia dos joyas de sitio para juntar 3 o más iguales. ¡Encadena combos!', html: `Récord <b>${S.best}</b> · Mejor combo <b>x${S.combo}</b>`,
    items: [{ t: 'Por movimientos', fn: () => start(0) }, { t: 'Contrarreloj', fn: () => start(1) },
      { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['✚ LS', 'Mover el cursor'], ['✕', 'Elegir joya'], ['✚', 'Dirección del cambio'], ['○', 'Cancelar'], ['START', 'Pausa']]), items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#e6a3ff', () => start(), [{ t: 'Menú', fn: title }]);
mode = 0; start(0); state = 'menu'; R.loop(update, draw); title();
