// ALAS PIXEL · aletea entre las columnas sin chocar (NOVA RETRO)
R.init();
const SAVE = 'ralasSave', S = K.load(SAVE, { best: 0, games: 0, medals: 0 });
const GROUND = 160;
const birdF = [0, 1, 2].map(f => R.spr(['...kkkk...', '..kyyywk..', '.kyyywbwk.', 'kyyyywwwk.', f === 0 ? 'kwwwyyrrrk' : f === 1 ? 'kyyyyyrrrk' : 'kyyyyyrrrk', f === 0 ? 'kwwwyyykk.' : f === 1 ? 'kwwwyyyk..' : '.kyyyyyk..', f === 2 ? 'kwwwyyk...' : '.kyyyyk...', '..kkkk....'], { k: '#0b0b16', y: '#41a6f6', w: '#f4f4f4', b: '#0b0b16', r: '#ffcd75' }, 2));
let bird, pipes, coins, score, state, spd, gap, dist, hills;
function start() { bird = { y: 80, vy: 0, a: 0 }; pipes = []; coins = []; score = 0; spd = 70; gap = 62; dist = 0; state = 'ready'; R.clearParts(); hills = Array.from({ length: 8 }, (_, i) => ({ x: i * 50, h: 20 + Math.random() * 20 })); K.msg('¡PREPARADO!', '✕ para aletear', 1000); }
function flap() { bird.vy = -150; K.tone(660, 0.06, 'square', 0.04); K.tone(880, 0.06, 'square', 0.03, 0.04); }
function update(dt) {
  if (state === 'ready') { bird.y = 80 + Math.sin(R.t * 4) * 4; if (K.hit('a') || K.hit('x') || K.hit('y')) { state = 'play'; flap(); R.music([[262, 330, 392], [294, 349, 440], [330, 392, 494], [294, 349, 440]], 150, 'square'); } return; }
  if (state !== 'play') { if (state === 'fall') { bird.vy += 600 * dt; bird.y = Math.min(GROUND - 4, bird.y + bird.vy * dt); bird.a = Math.min(1.5, bird.a + dt * 6); } return; }
  if (K.hit('a') || K.hit('x') || K.hit('y')) flap();
  bird.vy = Math.min(bird.vy + 520 * dt, 260); bird.y += bird.vy * dt; bird.a = K.clamp(bird.vy / 260, -0.5, 1.3);
  dist += spd * dt; spd = Math.min(115, 70 + score * 1.2); gap = Math.max(46, 62 - score * 0.4);
  for (const h of hills) { h.x -= spd * 0.3 * dt; if (h.x < -50) { h.x += 400; h.h = 20 + Math.random() * 20; } }
  if (!pipes.length || pipes[pipes.length - 1].x < R.W - 95) { const gy = 30 + Math.random() * (GROUND - 60 - gap); const moving = score > 10 && Math.random() < 0.35; pipes.push({ x: R.W + 10, gy, base: gy, moving, ph: Math.random() * 6, scored: false }); if (Math.random() < 0.5) coins.push({ x: R.W + 10 + 48, y: gy + gap / 2 }); }
  for (const p of pipes) { p.x -= spd * dt; if (p.moving) p.gy = K.clamp(p.base + Math.sin(R.t * 2 + p.ph) * 18, 20, GROUND - 20 - gap);
    if (!p.scored && p.x + 18 < 60) { p.scored = true; score++; K.sfx('coin'); }
    if (60 + 7 > p.x && 60 - 7 < p.x + 18 && (bird.y - 5 < p.gy || bird.y + 5 > p.gy + gap)) return die(); }
  for (const c of coins) { c.x -= spd * dt; if (!c.got && Math.abs(c.x - 60) < 6 && Math.abs(c.y - bird.y) < 7) { c.got = true; score += 2; K.sfx('pickup'); R.puff(c.x, c.y, 8, '#ffcd75', 40, 0.3); } }
  pipes = pipes.filter(p => p.x > -30); coins = coins.filter(c => c.x > -10 && !c.got);
  if (bird.y > GROUND - 6 || bird.y < -10) return die();
}
function die() {
  state = 'fall'; K.sfx('hurt'); R.shake(0.3, 3); R.doFlash(0.1); K.stopMusic(); S.games++;
  const medal = score >= 40 ? 'ORO' : score >= 20 ? 'PLATA' : score >= 10 ? 'BRONCE' : ''; if (medal) S.medals++;
  if (score > S.best) S.best = score; K.save(SAVE, S);
  setTimeout(() => { state = 'end'; K.menu({ title: 'FIN', color: '#ffcd75', html: `Puntos <b>${score}</b> · Récord <b>${S.best}</b>${medal ? `<br>Medalla de <b>${medal}</b>` : ''}`, items: [{ t: 'Otra vez', fn: start }, { t: 'Menú', fn: title }] }); }, 900);
}
function draw() {
  const sh = R.shakeOff(); R.clear('#ef9a6b');
  R.disc(250, 50, 18, '#ffcd75');
  for (const h of hills) { R.disc(h.x + 25, GROUND, h.h + 18, '#b5577a'); }
  for (let i = 0; i < 5; i++) { const x = ((i * 80 - dist * 0.15) % 400 + 400) % 400 - 40; R.rect(x, 18 + (i % 3) * 14, 30, 6, '#fff'); R.rect(x + 6, 14 + (i % 3) * 14, 16, 5, '#fff'); }
  for (const p of pipes) {
    const x = p.x + sh.x; R.rect(x, -2, 18, p.gy + 2, '#94b0c2'); R.rect(x - 2, p.gy - 7, 22, 7, '#566c86'); R.rect(x + 2, -2, 3, p.gy - 5, '#c2d3e0'); for (let yy = p.gy - 20; yy > 0; yy -= 14) R.rect(x, yy, 18, 1, '#566c86');
    R.rect(x, p.gy + gap, 18, GROUND - p.gy - gap, '#94b0c2'); R.rect(x - 2, p.gy + gap, 22, 7, '#566c86'); R.rect(x + 2, p.gy + gap + 7, 3, GROUND - p.gy - gap - 7, '#c2d3e0'); for (let yy = p.gy + gap + 20; yy < GROUND; yy += 14) R.rect(x, yy, 18, 1, '#566c86');
  }
  for (const c of coins) { R.disc(c.x + sh.x, c.y + sh.y + Math.sin(R.t * 5 + c.x) * 1, 3, '#ffcd75'); R.rect(c.x - 1 + sh.x, c.y - 2 + sh.y, 1, 3, '#fff2c4'); }
  R.rect(0, GROUND, R.W, R.H - GROUND, '#c79a6b'); R.rect(0, GROUND, R.W, 4, '#38b764'); for (let x = -((dist | 0) % 12); x < R.W; x += 12) R.rect(x, GROUND + 6, 6, 2, '#a5713f');
  const fr = state === 'play' ? (R.frame >> 2) % 3 : 1, b = birdF[fr];
  R.ctx.save(); R.ctx.translate(60 + sh.x, Math.round(bird.y) + sh.y); R.ctx.rotate(bird.a); R.ctx.drawImage(b, -10, -8); R.ctx.restore();
  R.drawParts(-sh.x, -sh.y);
  R.text(String(score), R.W / 2, 10, '#fff', { align: 'center', scale: 3, shadow: true });
  if (state === 'ready') R.text('✕ ALETEAR', R.W / 2, 120, '#fff', { align: 'center', shadow: true, scale: 2 });
}
function title() {
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'ALAS PIXEL', color: '#ffcd75', sub: 'Aletea para pasar entre las columnas de piedra. Cada vez va más rápido y el hueco es más pequeño. Las monedas dan +2.', html: `Récord <b>${S.best}</b> · Medallas <b>${S.medals}</b>`,
    items: [{ t: 'Jugar', fn: start }, { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['✕ □ △', 'Aletear'], ['START', 'Pausa']]) + '<br>Medallas: bronce 10 · plata 20 · oro 40', items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#ffcd75', start, [{ t: 'Menú', fn: title }]);
start(); state = 'menu'; R.loop(update, draw); title();
