// NINJA PIXEL · plataformas de precisión con salto en pared (NOVA RETRO)
R.init();
const SAVE = 'rninjaSave', S = K.load(SAVE, { level: 0, best: {}, deaths: 0, stars: {} });
const T = 16, W = 20, H = 11, OY = 4;
const LV = [["####################", "#..................#", "#..................#", "#..................#", "#.............*....#", "#............###...#", "#..................#", "#.......###........#", "#S.................#", "#...^^.....^^^....E#", "####################"], ["####################", "#..................#", "#..#########.......#", "#..#....*......E...#", "#..#...##.....###..#", "#..#...............#", "#..#...............#", "#..#...............#", "#S.#...............#", "#..#^^^^^^^^^^^^^^^#", "####################"], ["####################", "#..................#", "#..................#", "#..................#", "#........*.........#", "#S...............E.#", "######.......#######", "#..................#", "#..................#", "#^^^^^^^^^^^^^^^^^^#", "####################"], ["####################", "#..................#", "#..##########......#", "#..#........#...E..#", "#*.#........#..###.#", "#..#........#......#", "#..#........#......#", "#..#........#......#", "#S.#........#......#", "#..#^^^^^^^^#^^^^^^#", "####################"], ["####################", "#..................#", "#..................#", "#..................#", "#.........*........#", "#..................#", "#.....##.....##....#", "#..##.....##......E#", "#S.................#", "#..^^^^^^^^^^^^^^^.#", "####################"]];
let lv, map, me, state, t0, deaths, got, parts;
function load(n) {
  lv = n; map = LV[n].map(r => r.split('')); got = false; me = null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (map[y][x] === 'S') { me = { x: x * T + 3, y: y * T + 2, vx: 0, vy: 0, face: 1, air: 0, coyote: 0, jb: 0, wall: 0, dash: 0, canDash: true }; map[y][x] = '.'; }
  t0 = 0; state = 'play'; K.msg('NIVEL ' + (n + 1), '', 900);
}
function start(n) { deaths = 0; load(n || 0); R.clearParts(); R.music([[220, 262, 330], [175, 220, 262], [196, 247, 294], [165, 196, 247]], 150, 'square'); }
const tile = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); return (tx < 0 || ty < 0 || tx >= W || ty >= H) ? '#' : map[ty][tx]; };
const solid = (x, y) => tile(x, y) === '#';
const PW = 10, PH = 12;
function update(dt) {
  if (state !== 'play') return;
  t0 += dt; const I = K.input;
  if (K.hit('a') || K.hit('y')) me.jb = 0.12; me.jb -= dt;
  me.coyote -= dt;
  const onG = solid(me.x + 1, me.y + PH + 1) || solid(me.x + PW - 1, me.y + PH + 1);
  const wl = solid(me.x - 1, me.y + 2) || solid(me.x - 1, me.y + PH - 2), wr = solid(me.x + PW + 1, me.y + 2) || solid(me.x + PW + 1, me.y + PH - 2);
  if (onG) { me.coyote = 0.08; me.canDash = true; }
  me.wall = !onG && ((wl && I.lx < -0.3) || (wr && I.lx > 0.3)) ? (wl ? -1 : 1) : 0;
  if (me.dash > 0) { me.dash -= dt; me.vy = 0; }
  else {
    const acc = onG ? 900 : 650, tgt = I.lx * 100; me.vx += K.clamp(tgt - me.vx, -acc * dt, acc * dt);
    me.vy += 620 * dt; if (me.wall && me.vy > 40) me.vy = 40; if (!K.held('a') && !K.held('y') && me.vy < -80) me.vy += 900 * dt; me.vy = Math.min(me.vy, 260);
  }
  if (Math.abs(I.lx) > 0.2) me.face = Math.sign(I.lx);
  if (me.jb > 0) {
    if (me.coyote > 0) { me.vy = -265; me.jb = 0; me.coyote = 0; K.sfx('swing'); R.puff(me.x + 5, me.y + PH, 4, '#c2d3e0', 30, 0.3); }
    else if (wl || wr) { const d = wl ? 1 : -1; me.vy = -245; me.vx = d * 130; me.face = d; me.jb = 0; K.sfx('swing'); R.puff(me.x + (wl ? 0 : PW), me.y + 6, 4, '#c2d3e0', 30, 0.3); }
  }
  if ((K.hit('x') || K.hit('r1')) && me.canDash && me.dash <= 0) { me.dash = 0.15; me.canDash = false; me.vx = me.face * 230; K.sfx('laser'); R.puff(me.x + 5, me.y + 6, 6, '#ff77a8', 40, 0.3); }
  // movimiento con colisiones
  let nx = me.x + me.vx * dt;
  if (me.vx > 0 && (solid(nx + PW, me.y + 1) || solid(nx + PW, me.y + PH - 1))) { nx = Math.floor((nx + PW) / T) * T - PW - 0.01; me.vx = 0; }
  if (me.vx < 0 && (solid(nx, me.y + 1) || solid(nx, me.y + PH - 1))) { nx = Math.floor(nx / T + 1) * T + 0.01; me.vx = 0; }
  me.x = nx;
  let ny = me.y + me.vy * dt;
  if (me.vy > 0 && (solid(me.x + 1, ny + PH) || solid(me.x + PW - 1, ny + PH))) { ny = Math.floor((ny + PH) / T) * T - PH - 0.01; me.vy = 0; }
  if (me.vy < 0 && (solid(me.x + 1, ny) || solid(me.x + PW - 1, ny))) { ny = Math.floor(ny / T + 1) * T + 0.01; me.vy = 0; }
  me.y = ny;
  // pinchos, estrella y salida
  const pts = [[me.x + 2, me.y + PH - 1], [me.x + PW - 2, me.y + PH - 1], [me.x + 5, me.y + 4]];
  if (pts.some(([x, y]) => tile(x, y) === '^' && (y % T) > 8)) return die();
  if (pts.some(([x, y]) => tile(x, y) === '*')) { got = true; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (map[y][x] === '*') map[y][x] = '.'; K.sfx('coin'); R.puff(me.x + 5, me.y + 5, 10, '#ffcd75', 50, 0.4); }
  if (pts.some(([x, y]) => tile(x, y) === 'E')) win();
}
function die() { deaths++; S.deaths++; K.save(SAVE, S); K.sfx('hurt'); R.shake(0.25, 3); R.puff(me.x + 5, me.y + 6, 16, ['#1a1c2c', '#e83a3a'], 70, 0.5); state = 'dead'; setTimeout(() => load(lv), 600); }
function win() {
  state = 'won'; K.sfx('win'); const b = S.best[lv]; if (!b || t0 < b) S.best[lv] = Math.round(t0 * 100) / 100; if (got) S.stars[lv] = 1; if (lv + 1 > S.level) S.level = Math.min(LV.length - 1, lv + 1); K.save(SAVE, S);
  if (lv + 1 >= LV.length) { K.stopMusic(); K.menu({ title: '¡MAESTRO NINJA!', color: '#ff77a8', html: `Has superado los ${LV.length} niveles · Caídas: <b>${deaths}</b><br>Estrellas: <b>${Object.keys(S.stars).length}/${LV.length}</b>`, items: [{ t: 'Menú', fn: title }] }); return; }
  K.msg('¡NIVEL SUPERADO!', t0.toFixed(2) + ' s' + (got ? ' · ★' : ''), 1100); setTimeout(() => load(lv + 1), 1200);
}
function draw() {
  const sh = R.shakeOff(); R.clear('#1a1030');
  for (let i = 0; i < 4; i++) R.disc((60 + i * 90) % R.W, 40 + (i % 2) * 20, 20 + i * 4, '#22163c');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = map[y][x], X = x * T + sh.x, Y = y * T + OY + sh.y;
    if (c === '#') { R.rect(X, Y, T, T, '#333c57'); R.rect(X, Y, T, 2, (y > 0 && map[y - 1][x] !== '#') ? '#94b0c2' : '#29366f'); R.rect(X + 2, Y + 6, 5, 1, '#29366f'); }
    if (c === '^') { for (let k = 0; k < 4; k++) { R.rect(X + k * 4 + 1, Y + 12, 2, 4, '#c2d3e0'); R.rect(X + k * 4 + 1.5, Y + 10, 1, 2, '#fff'); } }
    if (c === '*') R.text('★', X + 8, Y + 4 + Math.sin(R.t * 4) * 2, '#ffcd75', { align: 'center', scale: 2 });
    if (c === 'E') { R.rect(X + 3, Y + 1, 10, 15, '#7a4a2a'); R.rect(X + 4, Y + 2, 8, 14, '#c79a6b'); R.rect(X + 9, Y + 9, 2, 2, '#ffcd75'); }
  }
  if (state !== 'dead') {
    const x = Math.round(me.x) + sh.x, y = Math.round(me.y) + OY + sh.y;
    if (me.dash > 0) for (let i = 1; i < 4; i++) R.rect(x - me.face * i * 5, y + 2, PW, PH - 3, `rgba(255,119,168,${0.4 - i * 0.1})`);
    R.rect(x, y, PW, PH, '#1a1c2c'); R.rect(x + 1, y + 3, PW - 2, 3, '#e8b796'); R.rect(x + (me.face > 0 ? 5 : 2), y + 4, 2, 1, '#0b0b16');
    R.rect(x - me.face * 3 + (me.face > 0 ? 0 : PW), y + 3, 3, 1, '#e83a3a'); R.rect(x, y + 2, PW, 1, '#e83a3a');
    if (!me.canDash) R.rect(x + 3, y - 3, 4, 1, '#566c86'); else R.rect(x + 3, y - 3, 4, 1, '#ff77a8');
  }
  R.drawParts(-sh.x, -sh.y - OY);
  R.text(`NIVEL ${lv + 1}/${LV.length}`, 4, R.H - 7, '#c2d3e0'); R.text(t0.toFixed(1) + ' S', R.W / 2, R.H - 7, '#fff', { align: 'center' }); R.text('CAÍDAS ' + deaths, R.W - 4, R.H - 7, '#ff77a8', { align: 'right' });
}
function title() {
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'NINJA PIXEL', color: '#ff77a8', sub: 'Salta entre paredes, esquiva los pinchos, usa el impulso y llega a la puerta. Coge la ★ de cada nivel.', html: `Nivel máximo <b>${S.level + 1}</b> · Estrellas <b>${Object.keys(S.stars).length}/${LV.length}</b>`,
    items: [{ t: S.level ? 'Seguir (nivel ' + (S.level + 1) + ')' : 'Jugar', fn: () => start(S.level) }, ...(S.level ? [{ t: 'Desde el principio', fn: () => start(0) }] : []),
      { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS ✚', 'Moverse · agarrarse a la pared'], ['✕ △', 'Saltar · salto de pared'], ['□ R1', 'Impulso en el aire'], ['START', 'Pausa']]), items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#ff77a8', () => load(lv), [{ t: 'Menú', fn: title }]);
start(0); state = 'menu'; R.loop(update, draw); title();
