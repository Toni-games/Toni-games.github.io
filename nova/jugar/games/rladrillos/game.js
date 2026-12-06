// LADRILLOS PIXEL · rompe todos los ladrillos con la bola (NOVA RETRO)
R.init();
const SAVE = 'rladrillosSave', S = K.load(SAVE, { best: 0, level: 1, games: 0 });
const BW = 20, BH = 8, COLS = 14, TOPY = 22, LX = (R.W - COLS * BW) / 2;
const PAL = ['#e83a3a', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#41a6f6', '#3b5dc9', '#b13ed8'];
let pad, balls, bricks, caps, lasers, level, lives, score, state, effT;
const LAYOUTS = [
  l => [...Array(5)].flatMap((_, y) => [...Array(COLS)].map((_, x) => ({ x, y: y + 1, hp: 1 }))),
  l => [...Array(7)].flatMap((_, y) => [...Array(COLS)].map((_, x) => (Math.abs(x - 6.5) < 7 - y ? { x, y: y + 1, hp: y === 0 ? 2 : 1 } : null))).filter(Boolean),
  l => [...Array(7)].flatMap((_, y) => [...Array(COLS)].map((_, x) => ((x + y) % 2 ? { x, y: y + 1, hp: y < 2 ? 2 : 1 } : null))).filter(Boolean),
  l => [...Array(8)].flatMap((_, y) => [...Array(COLS)].map((_, x) => (x === 0 || x === COLS - 1 || y === 0 ? { x, y: y + 1, hp: 3, steel: y === 0 && x % 3 === 1 } : (y % 3 ? { x, y: y + 1, hp: 1 } : null)))).filter(Boolean),
  l => [...Array(8)].flatMap((_, y) => [...Array(COLS)].map((_, x) => (Math.hypot(x - 6.5, y - 3.5) < 4.2 ? { x, y: y + 1, hp: Math.hypot(x - 6.5, y - 3.5) < 2 ? 3 : 1 } : null))).filter(Boolean),
];
function loadLevel() {
  bricks = LAYOUTS[(level - 1) % LAYOUTS.length](level).map(b => Object.assign(b, { hp: b.hp + Math.floor((level - 1) / LAYOUTS.length), c: PAL[b.y % PAL.length] }));
  caps = []; lasers = []; pad = { x: R.W / 2, w: 36, laser: 0, sticky: 0 }; balls = [{ x: R.W / 2, y: 160, vx: 0, vy: 0, stuck: true }];
  K.msg('NIVEL ' + level, '', 1100);
}
function start(l) { level = l || 1; lives = 3; score = 0; state = 'play'; R.clearParts(); loadLevel(); R.music([[330, 392, 494], [294, 370, 440], [262, 330, 392], [294, 370, 440]], 138, 'square'); }
const speed = () => 120 + level * 8;
function launch(b) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.6; b.vx = Math.cos(a) * speed(); b.vy = Math.sin(a) * speed(); b.stuck = false; K.sfx('swing'); }
function hitBrick(br) {
  if (br.steel) { K.sfx('clang'); return; }
  br.hp--; score += 10; K.tone(300 + br.y * 60, 0.06, 'square', 0.05);
  if (br.hp <= 0) { br.dead = true; score += 40; R.puff(LX + br.x * BW + BW / 2, TOPY + br.y * BH, 8, br.c, 50, 0.4); if (Math.random() < 0.16) caps.push({ x: LX + br.x * BW + BW / 2, y: TOPY + br.y * BH, k: R.pick(['L', 'M', 'A', 'P', 'V']) }); }
}
function update(dt) {
  if (state !== 'play') return;
  const I = K.input; pad.x = K.clamp(pad.x + I.lx * 230 * dt, LX + pad.w / 2, LX + COLS * BW - pad.w / 2);
  pad.laser -= dt; pad.sticky -= dt; effT -= dt;
  if (K.hit('a')) { for (const b of balls) if (b.stuck) launch(b); if (pad.laser > 0) { lasers.push({ x: pad.x - pad.w / 2 + 3, y: 164 }, { x: pad.x + pad.w / 2 - 3, y: 164 }); K.sfx('laser'); } }
  for (const l of lasers) { l.y -= 260 * dt; for (const br of bricks) if (!br.dead && !l.dead && l.x > LX + br.x * BW && l.x < LX + br.x * BW + BW && l.y < TOPY + br.y * BH + BH && l.y > TOPY + br.y * BH) { l.dead = true; hitBrick(br); } }
  lasers = lasers.filter(l => !l.dead && l.y > 0);
  for (const b of balls) {
    if (b.stuck) { b.x = pad.x + (b.off || 0); b.y = 163; continue; }
    const steps = 3; for (let s = 0; s < steps; s++) {
      b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
      if (b.x < LX + 2) { b.x = LX + 2; b.vx = Math.abs(b.vx); } if (b.x > LX + COLS * BW - 2) { b.x = LX + COLS * BW - 2; b.vx = -Math.abs(b.vx); } if (b.y < TOPY - 6) { b.y = TOPY - 6; b.vy = Math.abs(b.vy); }
      if (b.vy > 0 && b.y > 164 && b.y < 170 && Math.abs(b.x - pad.x) < pad.w / 2 + 2) {
        const f = (b.x - pad.x) / (pad.w / 2), a = -Math.PI / 2 + f * 1.05, sp = Math.hypot(b.vx, b.vy) * 1.01;
        b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; K.sfx('hit');
        if (pad.sticky > 0) { b.stuck = true; b.off = b.x - pad.x; }
      }
      for (const br of bricks) {
        if (br.dead) continue; const bx = LX + br.x * BW, by = TOPY + br.y * BH;
        if (b.x > bx - 2 && b.x < bx + BW + 2 && b.y > by - 2 && b.y < by + BH + 2) {
          const ox = Math.min(b.x - bx + 2, bx + BW + 2 - b.x), oy = Math.min(b.y - by + 2, by + BH + 2 - b.y);
          if (ox < oy) b.vx = -b.vx; else b.vy = -b.vy; hitBrick(br); break;
        }
      }
    }
    if (b.y > R.H + 4) b.dead = true;
  }
  balls = balls.filter(b => !b.dead);
  if (!balls.length) { lives--; K.sfx('hurt'); R.shake(0.3, 3); if (lives < 0) return gameOver(); pad.w = 36; balls = [{ x: pad.x, y: 163, stuck: true }]; }
  for (const c of caps) { c.y += 55 * dt; if (c.y > 162 && c.y < 172 && Math.abs(c.x - pad.x) < pad.w / 2 + 4) { c.got = true; K.sfx('pickup'); power(c.k); } }
  caps = caps.filter(c => !c.got && c.y < R.H);
  bricks = bricks.filter(b => !b.dead);
  if (!bricks.some(b => !b.steel)) { score += 500; level++; if (level > S.level) S.level = level; K.save(SAVE, S); K.sfx('win'); loadLevel(); }
}
function power(k) {
  if (k === 'L') { pad.laser = 10; K.msg('LÁSER', '✕ para disparar', 800); }
  if (k === 'M') { const b0 = balls[0]; for (let i = 0; i < 2; i++) balls.push({ x: b0.x, y: b0.y, vx: (i ? 1 : -1) * speed() * 0.6, vy: -speed() * 0.8 }); K.msg('MULTIBOLA', '', 700); }
  if (k === 'A') { pad.w = Math.min(64, pad.w + 12); K.msg('PALA GRANDE', '', 700); }
  if (k === 'P') { pad.sticky = 12; K.msg('PEGAMENTO', '✕ para soltar', 800); }
  if (k === 'V') { lives++; K.msg('+1 VIDA', '', 700); }
}
function gameOver() { state = 'end'; S.games++; if (score > S.best) S.best = score; K.save(SAVE, S); K.stopMusic(); K.sfx('lose'); K.menu({ title: 'FIN', color: '#41a6f6', html: `Puntos <b>${score}</b> · Nivel <b>${level}</b><br>Récord <b>${S.best}</b>`, items: [{ t: 'Otra vez', fn: () => start(1) }, { t: 'Menú', fn: title }] }); }
function draw() {
  const sh = R.shakeOff(); R.clear('#0f1430');
  for (let i = 0; i < 30; i++) R.rect((i * 71) % R.W, (i * 43 + R.t * 8) % R.H, 1, 1, '#29366f');
  R.rect(LX - 3 + sh.x, TOPY - 10 + sh.y, 3, R.H, '#566c86'); R.rect(LX + COLS * BW + sh.x, TOPY - 10 + sh.y, 3, R.H, '#566c86'); R.rect(LX - 3 + sh.x, TOPY - 13 + sh.y, COLS * BW + 6, 3, '#566c86');
  for (const br of bricks) { const x = LX + br.x * BW + sh.x, y = TOPY + br.y * BH + sh.y; R.rect(x, y, BW - 1, BH - 1, br.steel ? '#94b0c2' : br.c); R.rect(x, y, BW - 1, 2, 'rgba(255,255,255,.35)'); if (br.hp > 1 && !br.steel) R.text(String(br.hp), x + BW / 2, y + 1, '#0b0b16', { align: 'center' }); }
  for (const c of caps) { R.rect(c.x - 6 + sh.x, c.y - 3 + sh.y, 12, 7, { L: '#e83a3a', M: '#41a6f6', A: '#38b764', P: '#ffcd75', V: '#ff77a8' }[c.k]); R.text(c.k, c.x + sh.x, c.y - 2 + sh.y, '#0b0b16', { align: 'center' }); }
  for (const l of lasers) R.rect(l.x + sh.x, l.y + sh.y, 1, 4, '#ff77a8');
  R.rect(pad.x - pad.w / 2 + sh.x, 166 + sh.y, pad.w, 5, pad.sticky > 0 ? '#ffcd75' : '#c2d3e0'); R.rect(pad.x - pad.w / 2 + sh.x, 166 + sh.y, pad.w, 1, '#fff');
  if (pad.laser > 0) { R.rect(pad.x - pad.w / 2 + 2 + sh.x, 163 + sh.y, 2, 3, '#e83a3a'); R.rect(pad.x + pad.w / 2 - 4 + sh.x, 163 + sh.y, 2, 3, '#e83a3a'); }
  for (const b of balls) R.disc(b.x + sh.x, b.y + sh.y, 2, '#fff');
  R.drawParts(-sh.x, -sh.y);
  R.text('PUNTOS ' + score, 4, 3, '#fff'); R.text('NIVEL ' + level, R.W / 2, 3, '#41a6f6', { align: 'center' }); R.text('♥' + Math.max(0, lives), R.W - 4, 3, '#ff77a8', { align: 'right' });
  if (balls.some(b => b.stuck)) R.text('✕ LANZAR', R.W / 2, 140, '#fff', { align: 'center', shadow: true });
}
function title() {
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'LADRILLOS PIXEL', color: '#41a6f6', sub: 'Mueve la pala, rompe todos los ladrillos y coge las cápsulas de poder.', html: `Récord <b>${S.best}</b> · Nivel máximo <b>${S.level}</b>`,
    items: [{ t: 'Jugar', fn: () => start(1) }, ...(S.level > 1 ? [{ t: 'Seguir desde el nivel ' + S.level, fn: () => start(S.level) }] : []),
      { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS ✚', 'Mover la pala'], ['✕', 'Lanzar / disparar láser'], ['START', 'Pausa']]) + '<br>Cápsulas: <b>L</b> láser · <b>M</b> multibola · <b>A</b> pala grande · <b>P</b> pegamento · <b>V</b> vida', items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#41a6f6', () => start(1), [{ t: 'Menú', fn: title }]);
effT = 0; start(1); state = 'menu'; R.loop(update, draw); title();
