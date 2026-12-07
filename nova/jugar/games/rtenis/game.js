// TENIS PIXEL · ping-pong de pista contra la máquina, con efecto y golpe potente (NOVA RETRO)
R.init();
const SAVE = 'rtenisSave', S = K.load(SAVE, { wins: 0, games: 0, best: 0 });
const TOP = 18, BOT = 172, PH = 26;
let me, cpu, ball, score, state, serve, diff, rally, trail, two = false;
const P2 = K.p2;
function start(d, dos) { diff = d == null ? diff : d; two = !!dos; me = { y: 95, vy: 0, smash: 0 }; cpu = { y: 95, vy: 0 }; score = [0, 0]; state = 'play'; serve = 0; rally = 0; trail = []; newPoint(); R.clearParts(); R.music([[196, 247, 294], [220, 277, 330], [247, 311, 370], [220, 277, 330]], 128, 'square'); }
function newPoint() { ball = { x: serve === 0 ? 30 : R.W - 30, y: 95, vx: 0, vy: 0, spin: 0, wait: 1 }; rally = 0; }
function hitBy(p, side) {
  const off = (ball.y - p.y) / (PH / 2), sp = Math.min(330, Math.hypot(ball.vx, ball.vy) * 1.06 + 6);
  const power = p.smash > 0 ? 1.35 : 1;
  const a = off * 0.85; ball.vx = Math.cos(a) * sp * power * (side === 0 ? 1 : -1); ball.vy = Math.sin(a) * sp * power;
  ball.spin = p.vy * 0.004; rally++; if (power > 1) { K.sfx('boom'); R.shake(0.15, 2); R.doFlash(0.06); } else K.sfx('hit');
  R.puff(ball.x, ball.y, 5, '#fff', 40, 0.25);
}
function update(dt) {
  if (state !== 'play') return;
  const I = K.input;
  const ty = me.y + I.ly * 190 * dt; me.vy = (ty - me.y) / dt; me.y = K.clamp(ty, TOP + PH / 2, BOT - PH / 2);
  me.smash -= dt; if (K.hit('a') || K.hit('x')) me.smash = 0.25;
  // máquina
  if (two) { const ty2 = cpu.y + P2.ly * 190 * dt; cpu.vy = (ty2 - cpu.y) / dt; cpu.y = K.clamp(ty2, TOP + PH / 2, BOT - PH / 2); cpu.smash = (cpu.smash || 0) - dt; if (P2.hit('a') || P2.hit('x')) cpu.smash = 0.25; }
  else {
  const react = [0.55, 0.75, 0.95][diff], maxv = [110, 150, 200][diff];
  const target = ball.vx > 0 ? ball.y + (Math.random() - 0.5) * (1 - react) * 40 : 95;
  const dv = K.clamp((target - cpu.y) * 6 * react, -maxv, maxv); cpu.vy = dv; cpu.y = K.clamp(cpu.y + dv * dt, TOP + PH / 2, BOT - PH / 2); }
  if (ball.wait > 0) {
    ball.wait -= dt; ball.y = (serve === 0 ? me : cpu).y; ball.x = serve === 0 ? 24 : R.W - 24;
    if (serve === 1 && two) { if (P2.hit('a') || P2.hit('x')) { ball.wait = 0; ball.vx = -150; ball.vy = (Math.random() - 0.5) * 120; K.sfx('swing'); } else ball.wait = Math.max(ball.wait, 0.001); return; }
    if (ball.wait <= 0 && serve === 1) { ball.vx = -150; ball.vy = (Math.random() - 0.5) * 120; }
    if (serve === 0 && (K.hit('a') || K.hit('x') || ball.wait < -2)) { ball.wait = 0; ball.vx = 150; ball.vy = (Math.random() - 0.5) * 120; K.sfx('swing'); }
    else if (serve === 0) ball.wait = Math.max(ball.wait, 0.001);
    return;
  }
  ball.vy += ball.spin * 900 * dt; ball.spin *= 1 - 1.5 * dt;
  ball.x += ball.vx * dt; ball.y += ball.vy * dt;
  if (ball.y < TOP + 2) { ball.y = TOP + 2; ball.vy = Math.abs(ball.vy); K.tone(500, 0.04, 'square', 0.03); }
  if (ball.y > BOT - 2) { ball.y = BOT - 2; ball.vy = -Math.abs(ball.vy); K.tone(500, 0.04, 'square', 0.03); }
  if (ball.vx < 0 && ball.x < 22 && ball.x > 14 && Math.abs(ball.y - me.y) < PH / 2 + 3) { ball.x = 22; hitBy(me, 0); }
  if (ball.vx > 0 && ball.x > R.W - 22 && ball.x < R.W - 14 && Math.abs(ball.y - cpu.y) < PH / 2 + 3) { ball.x = R.W - 22; hitBy(cpu, 1); }
  trail.push({ x: ball.x, y: ball.y }); if (trail.length > 6) trail.shift();
  if (ball.x < -6 || ball.x > R.W + 6) point(ball.x < 0 ? 1 : 0);
}
function point(w) {
  score[w]++; serve = w; if (rally > S.best) S.best = rally; K.sfx(w === 0 ? 'coin' : 'hurt'); K.msg(two ? `PUNTO PARA J${w + 1}` : w === 0 ? '¡PUNTO!' : 'Punto para la máquina', `${score[0]} - ${score[1]}`, 900);
  if (score[w] >= 7 && Math.abs(score[0] - score[1]) >= 2) { state = 'end'; S.games++; if (w === 0) S.wins++; K.save(SAVE, S); K.stopMusic(); K.sfx(w === 0 ? 'win' : 'lose');
    setTimeout(() => K.menu({ title: two ? `¡GANA EL JUGADOR ${w + 1}!` : w === 0 ? '¡HAS GANADO!' : 'HA GANADO LA MÁQUINA', color: w === 0 ? '#a7f070' : '#ff77a8', html: `${score[0]} - ${score[1]}<br>Peloteo más largo: <b>${S.best}</b>`, items: [{ t: 'Revancha', fn: () => start(null, two) }, { t: 'Menú', fn: title }] }), 900); return; }
  newPoint();
}
function draw() {
  const sh = R.shakeOff(); R.clear('#1f6f4a');
  R.rect(8 + sh.x, TOP + sh.y, R.W - 16, BOT - TOP, '#2a8a5c'); R.frameRect(8 + sh.x, TOP + sh.y, R.W - 16, BOT - TOP, '#f4f4f4');
  for (let y = TOP; y < BOT; y += 6) R.rect(R.W / 2 - 1 + sh.x, y + sh.y, 2, 3, '#f4f4f4');
  R.rect(8 + sh.x, 95 + sh.y, R.W - 16, 1, 'rgba(255,255,255,.3)');
  trail.forEach((t, i) => R.rect(t.x - 1 + sh.x, t.y - 1 + sh.y, 2, 2, `rgba(255,255,160,${i / 10})`));
  R.rect(12 + sh.x, me.y - PH / 2 + sh.y, 5, PH, me.smash > 0 ? '#ffcd75' : '#41a6f6'); R.rect(12 + sh.x, me.y - PH / 2 + sh.y, 5, 2, '#9cc0ff');
  R.rect(R.W - 17 + sh.x, cpu.y - PH / 2 + sh.y, 5, PH, cpu.smash > 0 ? '#ffcd75' : '#e83a3a'); R.rect(R.W - 17 + sh.x, cpu.y - PH / 2 + sh.y, 5, 2, '#ff9c9c');
  R.disc(ball.x + 2 + sh.x, ball.y + 3 + sh.y, 2, 'rgba(0,0,0,.3)'); R.disc(ball.x + sh.x, ball.y + sh.y, 2, '#f4ff8a');
  R.drawParts(-sh.x, -sh.y);
  R.text(String(score[0]), R.W / 2 - 20, 4, '#9cc0ff', { align: 'right', scale: 2 }); R.text(String(score[1]), R.W / 2 + 20, 4, '#ff9c9c', { scale: 2 });
  if (rally > 2) R.text('PELOTEO ' + rally, R.W / 2, 176 - 2, '#fff', { align: 'center' });
  if (ball.wait > 0 && serve === 0) R.text('✕ SACAR', 60, 90, '#fff', { shadow: true });
  if (ball.wait > 0 && serve === 1 && two) R.text('J2: ✕ SACAR', R.W - 60, 90, '#fff', { align: 'center', shadow: true });
  if (two) { R.text('J1', 30, 4, '#9cc0ff'); R.text('J2 ' + (P2.connected ? '' : '(SIN CONEXIÓN)'), R.W - 30, 4, '#ff9c9c', { align: 'right' }); }
}
function title() {
  K.onJoin = () => { if (K.menuOpen && (typeof state === 'undefined' || state === 'menu' || state === 'title')) title(); };
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'TENIS PIXEL', color: '#a7f070', sub: 'Gana 7 puntos a la máquina. Golpea con el borde de la pala para cambiar el ángulo y pulsa ✕ justo al golpear para un remate potente.', html: `Victorias <b>${S.wins}</b> · Peloteo récord <b>${S.best}</b>`,
    items: [...(K.local.n > 1 ? [{ t: '👥 2 jugadores en esta consola', fn: () => start(1, true) }] : []), ...(P2.on ? [{ t: '🌐 Partida online (2 jugadores)', fn: () => start(1, true) }] : []), { t: 'Fácil', fn: () => start(0) }, { t: 'Normal', fn: () => start(1) }, { t: 'Difícil', fn: () => start(2) },
      { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS ✚', 'Subir y bajar'], ['✕ □', 'Sacar · remate potente'], ['START', 'Pausa']]) + '<br>Si te mueves al golpear, la bola sale con efecto.', items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#a7f070', () => start(null, two), [{ t: 'Menú', fn: title }]);
diff = 1; start(1); state = 'menu'; R.loop(update, draw); title();
