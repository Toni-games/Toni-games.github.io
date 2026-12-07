// COMETAS PIXEL · nave que gira en el espacio y rompe rocas en trozos cada vez más pequeños (NOVA RETRO)
R.init();
const SAVE = 'rcometasSave', S = K.load(SAVE, { best: 0, wave: 0, games: 0 });
let ship, ships, rocks, shots, ufo, ushots, score, lives, wave, state, inv, stars, ext, two = false, np = 1;
const P2 = K.p2, P3 = K.p3, SCOL = ['#73eff7', '#ff9cb0', '#a7f070'];
const wrap = o => { o.x = (o.x + R.W) % R.W; o.y = (o.y + R.H) % R.H; };
function rockShape(r) { const n = 9, pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = r * (0.7 + Math.random() * 0.4); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); } return pts; }
function addRock(x, y, size) { const a = Math.random() * 6.283, sp = (18 + Math.random() * 22) * (4 - size) * 0.6 + wave * 2; rocks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size, r: [0, 5, 9, 15][size], pts: rockShape([0, 5, 9, 15][size]), rot: 0, vr: (Math.random() - 0.5) * 2, col: R.pick(['#94b0c2', '#c79a6b', '#566c86']) }); }
function newWave() { wave++; for (let i = 0; i < 3 + wave; i++) { let x, y; do { x = Math.random() * R.W; y = Math.random() * R.H; } while (Math.hypot(x - ship.x, y - ship.y) < 60); addRock(x, y, 3); } K.msg('OLEADA ' + wave, '', 900); }
function start(dos) { if (dos !== undefined) { np = dos === true ? 2 : dos ? dos : 1; two = np > 1; } ships = [0, 1, 2].slice(0, np).map(i => ({ i, x: R.W / 2 + (np === 1 ? 0 : np === 2 ? (i ? 30 : -30) : (i - 1) * 40), y: R.H / 2 + (i === 2 ? 20 : 0), vx: 0, vy: 0, a: -Math.PI / 2, cd: 0, inv: 2 })); ship = ships[0]; rocks = []; shots = []; ushots = []; ufo = null; score = 0; lives = 3; wave = 0; inv = 2; ext = 10000; state = 'play'; stars = Array.from({ length: 50 }, () => ({ x: Math.random() * R.W, y: Math.random() * R.H, c: R.pick(['#29366f', '#566c86', '#94b0c2']) })); R.clearParts(); newWave(); R.music([[147, 175, 220], [131, 165, 196], [117, 147, 175], [131, 165, 196]], 116, 'sawtooth'); }
function boom(x, y, n, c) { R.puff(x, y, n, c || ['#ffcd75', '#ef7d57', '#94b0c2'], 60, 0.6); K.sfx('boom'); }
function update(dt) {
  if (state !== 'play') return;
  const I = K.input, IN = [{ lx: I.lx, ly: I.ly, held: K.held, hit: K.hit }, { lx: P2.lx, ly: P2.ly, held: P2.held, hit: P2.hit }, { lx: P3.lx, ly: P3.ly, held: P3.held, hit: P3.hit }];
  for (const sp of ships) {
    if (sp.dead) continue; const c = IN[sp.i]; sp.inv -= dt; sp.cd -= dt;
    const st = Math.hypot(c.lx, c.ly);
    if (st > 0.3) { const ta = Math.atan2(c.ly, c.lx); sp.a += K.wrapA(ta - sp.a) * Math.min(1, dt * 10); }
    const thrust = c.held('r2') || c.held('b') || st > 0.85 || c.held('l1');
    if (thrust) { sp.vx += Math.cos(sp.a) * 140 * dt; sp.vy += Math.sin(sp.a) * 140 * dt; if (R.frame % 2 === 0) R.puff(sp.x - Math.cos(sp.a) * 5, sp.y - Math.sin(sp.a) * 5, 1, ['#ffcd75', '#ef7d57'], 30, 0.25); }
    sp.vx *= 1 - 0.6 * dt; sp.vy *= 1 - 0.6 * dt; const m = Math.hypot(sp.vx, sp.vy); if (m > 150) { sp.vx *= 150 / m; sp.vy *= 150 / m; }
    sp.x += sp.vx * dt; sp.y += sp.vy * dt; wrap(sp);
    if ((c.held('a') || c.held('x') || c.held('r1')) && sp.cd <= 0) { sp.cd = 0.18; shots.push({ x: sp.x + Math.cos(sp.a) * 6, y: sp.y + Math.sin(sp.a) * 6, vx: Math.cos(sp.a) * 240 + sp.vx, vy: Math.sin(sp.a) * 240 + sp.vy, t: 0.9, o: sp.i }); K.tone(880, 0.05, 'square', 0.03); }
    if (c.hit('y') && sp.inv <= 0) { sp.x = Math.random() * R.W; sp.y = Math.random() * R.H; sp.vx = sp.vy = 0; sp.inv = 0.6; K.sfx('laser'); R.puff(sp.x, sp.y, 12, '#73eff7', 40, 0.4); }
  }
  for (const s of shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; wrap(s); }
  for (const s of ushots) { s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; wrap(s); for (const sp of ships) if (!sp.dead && sp.inv <= 0 && Math.hypot(s.x - sp.x, s.y - sp.y) < 5) { s.t = 0; hit(sp); } }
  for (const r of rocks) {
    r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt; wrap(r);
    for (const s of shots) if (s.t > 0 && Math.hypot(s.x - r.x, s.y - r.y) < r.r) { s.t = 0; r.dead = true; score += [0, 100, 50, 20][r.size]; boom(r.x, r.y, 4 + r.size * 4); if (r.size > 1) { addRock(r.x, r.y, r.size - 1); addRock(r.x, r.y, r.size - 1); } break; }
    if (!r.dead) for (const sp of ships) if (!sp.dead && sp.inv <= 0 && Math.hypot(r.x - sp.x, r.y - sp.y) < r.r + 3) hit(sp);
  }
  rocks = rocks.filter(r => !r.dead); shots = shots.filter(s => s.t > 0); ushots = ushots.filter(s => s.t > 0);
  // platillo
  if (!ufo && wave > 1 && Math.random() < dt * 0.06) { const l = Math.random() < 0.5; ufo = { x: l ? -10 : R.W + 10, y: 20 + Math.random() * 140, vx: l ? 40 : -40, cd: 1, hp: 3 }; }
  if (ufo) {
    ufo.x += ufo.vx * dt; ufo.y += Math.sin(R.t * 2) * 20 * dt; ufo.cd -= dt;
    if (ufo.cd <= 0) { ufo.cd = 1.3; const tg = ships.find(q => !q.dead) || ships[0], a = Math.atan2(tg.y - ufo.y, tg.x - ufo.x) + (Math.random() - 0.5) * 0.4; ushots.push({ x: ufo.x, y: ufo.y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, t: 2 }); K.tone(300, 0.08, 'square', 0.03); }
    for (const s of shots) if (s.t > 0 && Math.abs(s.x - ufo.x) < 8 && Math.abs(s.y - ufo.y) < 4) { s.t = 0; ufo.hp--; if (ufo.hp <= 0) { score += 500; boom(ufo.x, ufo.y, 20, ['#a7f070', '#fff']); ufo = null; break; } }
    if (ufo && (ufo.x < -20 || ufo.x > R.W + 20)) ufo = null;
  }
  if (score >= ext) { ext += 10000; lives++; K.msg('+1 VIDA', '', 900); K.sfx('pickup'); }
  if (!rocks.length) { score += wave * 100; newWave(); }
}
function hit(sp) {
  lives--; boom(sp.x, sp.y, 24, [SCOL[sp.i], '#fff', '#ef7d57']); R.shake(0.4, 4); R.doFlash(0.1);
  if (lives < 0) { state = 'end'; S.games++; if (score > S.best) S.best = score; if (wave > S.wave) S.wave = wave; K.save(SAVE, S); K.stopMusic(); K.sfx('lose');
    setTimeout(() => K.menu({ title: 'NAVES DESTRUIDAS', color: '#73eff7', html: `Puntos <b>${score}</b> · Oleada <b>${wave}</b><br>Récord <b>${S.best}</b>`, items: [{ t: 'Otra vez', fn: () => start() }, { t: 'Menú', fn: title }] }), 800); return; }
  sp.x = R.W / 2; sp.y = R.H / 2; sp.vx = sp.vy = 0; sp.inv = 2.5;
}
function draw() {
  const sh = R.shakeOff(); R.clear('#05060c');
  for (const s of stars) R.rect(s.x, s.y, 1, 1, s.c);
  const g = R.ctx;
  for (const r of rocks) { g.fillStyle = '#1a1c2c'; g.strokeStyle = r.col; g.lineWidth = 1; g.beginPath(); r.pts.forEach(([px, py], i) => { const c = Math.cos(r.rot), s = Math.sin(r.rot), X = Math.round(r.x + px * c - py * s + sh.x) + 0.5, Y = Math.round(r.y + px * s + py * c + sh.y) + 0.5; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.fill(); g.stroke(); }
  for (const s of shots) R.rect(s.x - 1 + sh.x, s.y - 1 + sh.y, 2, 2, '#ffcd75');
  for (const s of ushots) R.rect(s.x - 1 + sh.x, s.y - 1 + sh.y, 3, 3, '#a7f070');
  if (ufo) { R.rect(ufo.x - 8 + sh.x, ufo.y - 1 + sh.y, 16, 4, '#38b764'); R.rect(ufo.x - 4 + sh.x, ufo.y - 4 + sh.y, 8, 3, '#73eff7'); R.rect(ufo.x - 6 + sh.x, ufo.y + 1 + sh.y, 2, 1, '#ffcd75'); R.rect(ufo.x + 4 + sh.x, ufo.y + 1 + sh.y, 2, 1, '#ffcd75'); }
  if (state === 'play') for (const sp of ships) {
    if (sp.dead || !(sp.inv <= 0 || R.frame % 6 < 3)) continue;
    const c = Math.cos(sp.a), s = Math.sin(sp.a), P = (fx, fy) => [sp.x + fx * c - fy * s + sh.x, sp.y + fx * s + fy * c + sh.y];
    const [ax, ay] = P(7, 0), [bx, by] = P(-5, -4), [cx, cy] = P(-3, 0), [dx, dy] = P(-5, 4);
    g.fillStyle = SCOL[sp.i]; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.lineTo(dx, dy); g.closePath(); g.fill(); R.rect(Math.round(ax) - 1, Math.round(ay) - 1, 2, 2, '#fff');
  }
  R.drawParts(-sh.x, -sh.y);
  R.text(String(score).padStart(6, '0'), 4, 3, '#fff'); R.text('OLEADA ' + wave, R.W / 2, 3, '#94b0c2', { align: 'center' }); R.text('△'.repeat(Math.max(0, lives)), R.W - 4, 3, '#73eff7', { align: 'right' });
}
function title() {
  K.onJoin = () => { if (K.menuOpen && (typeof state === 'undefined' || state === 'menu' || state === 'title')) title(); };
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'COMETAS PIXEL', color: '#73eff7', sub: 'Rompe los cometas: los grandes se parten en dos medianos y los medianos en pequeños. Cuidado con el platillo.', html: `Récord <b>${S.best}</b> · Mejor oleada <b>${S.wave}</b>`,
    items: [...(K.local.n > 1 ? [{ t: '👥 ' + K.local.n + ' jugadores en esta consola', fn: () => start(K.local.n) }] : []), ...(P2.on ? [{ t: '🌐 Partida online (2 jugadores, en equipo)', fn: () => start(true) }] : []), { t: 'Jugar', fn: () => start(false) }, { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS', 'Girar la nave (empujando del todo acelera)'], ['R2 ○ L1', 'Propulsor'], ['✕ □ R1', 'Disparar'], ['△', 'Hiperespacio (salto al azar)'], ['START', 'Pausa']]), items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#73eff7', () => start(), [{ t: 'Menú', fn: title }]);
start(); state = 'menu'; R.loop(update, draw); title();
