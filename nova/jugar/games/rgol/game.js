// GOL PIXEL · fútbol 4 contra 4 visto desde arriba (NOVA RETRO)
R.init();
const SAVE = 'rgolSave', S = K.load(SAVE, { games: 0, wins: 0, goals: 0 });
const FX = 10, FY = 16, FW = 300, FH = 156, GT = FY + FH / 2 - 18, GB = FY + FH / 2 + 18; // campo en pantalla y portería
const COL = [{ c: '#3b5dc9', s: '#f4f4f4', n: 'NOVA' }, { c: '#b13e53', s: '#1a1c2c', n: 'RIVAL' }];
const mkSpr = (shirt, shorts) => [0, 1].map(f => R.spr(['..kkk..', '.kssk..', '.kccck.', 'kccccck', '.kcccck', '.kdddk.', f ? '.kk.kk.' : '..kkk..'], { k: '#0b0b16', s: '#e8b796', c: shirt, d: shorts }));
const SPR = [mkSpr(COL[0].c, COL[0].s), mkSpr(COL[1].c, COL[1].s)], GK = [mkSpr('#ffcd75', '#1a1c2c'), mkSpr('#a7f070', '#1a1c2c')];
const SPRF = SPR.map(t => t.map(R.flip)), GKF = GK.map(t => t.map(R.flip));
let pl, ball, me, me2, score, clock, state, kick, msgT, charges = [-1, -1], diff = 1, two = false;
const P2 = K.p2;
const pitch = R.buffer(R.W, R.H, g => {
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#38b764' : '#32a85a'; g.fillRect(FX + i * FW / 10, FY, FW / 10, FH); }
  g.fillStyle = '#257179'; g.fillRect(0, 0, R.W, FY); g.fillRect(0, FY + FH, R.W, R.H); g.fillRect(0, 0, FX, R.H); g.fillRect(FX + FW, 0, R.W, R.H);
  g.strokeStyle = '#e8f8ea'; g.lineWidth = 1; g.strokeRect(FX + .5, FY + .5, FW - 1, FH - 1);
  g.beginPath(); g.moveTo(FX + FW / 2 + .5, FY); g.lineTo(FX + FW / 2 + .5, FY + FH); g.stroke();
  g.beginPath(); g.arc(FX + FW / 2 + .5, FY + FH / 2 + .5, 20, 0, 7); g.stroke();
  g.strokeRect(FX + .5, FY + FH / 2 - 34 + .5, 34, 68); g.strokeRect(FX + FW - 34 - .5, FY + FH / 2 - 34 + .5, 34, 68);
  g.fillStyle = '#f4f4f4'; g.fillRect(FX - 6, GT, 6, 1); g.fillRect(FX - 6, GB, 6, 1); g.fillRect(FX - 6, GT, 1, GB - GT); g.fillRect(FX + FW, GT, 6, 1); g.fillRect(FX + FW, GB, 6, 1); g.fillRect(FX + FW + 5, GT, 1, GB - GT);
  g.fillStyle = 'rgba(255,255,255,.18)'; for (let y = GT; y < GB; y += 2) { g.fillRect(FX - 5, y, 5, 1); g.fillRect(FX + FW, y, 5, 1); }
});
const HOME = [[0.06, 0.5, 1], [0.25, 0.3], [0.25, 0.7], [0.42, 0.5]]; // portero, defensas, delantero (fracciones del campo)
function setup(kickTeam) {
  pl = [];
  for (let t = 0; t < 2; t++) HOME.forEach((h, i) => {
    const hx = t ? 1 - h[0] : h[0]; pl.push({ t, gk: !!h[2], hx, hy: h[1], x: FX + hx * FW, y: FY + h[1] * FH, vx: 0, vy: 0, dx: t ? -1 : 1, dy: 0, slide: 0, stun: 0, cool: 0, f: 0 });
  });
  ball = { x: FX + FW / 2, y: FY + FH / 2, vx: 0, vy: 0, z: 0, vz: 0, owner: null, last: null };
  const k = pl.find(p => p.t === kickTeam && !p.gk && p.hy === 0.5); k.x = ball.x - (kickTeam ? -6 : 6); k.y = ball.y; ball.owner = k;
  me = pl.find(p => p.t === 0 && p.hy === 0.5 && !p.gk); me2 = pl.find(p => p.t === 1 && p.hy === 0.5 && !p.gk); kick = 0.8; charges = [-1, -1];
}
function start(d, dos) { diff = d == null ? diff : d; if (dos !== undefined) two = !!dos; COL[0].n = two ? 'J1' : 'NOVA'; COL[1].n = two ? 'J2' : 'RIVAL'; score = [0, 0]; clock = 150; state = 'play'; setup(0); R.clearParts(); R.music([[262, 330, 392], [294, 370, 440], [330, 415, 494], [294, 370, 440]], 140, 'square'); K.msg('¡A JUGAR!', '✕ pasar · □ chutar (mantén) · R1 correr', 1800); }
const goalX = t => t === 0 ? FX + FW + 4 : FX - 4;
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
function kickBall(p, tx, ty, sp, lift) {
  const a = Math.atan2(ty - ball.y, tx - ball.x); ball.owner = null; ball.last = p; ball.vx = Math.cos(a) * sp; ball.vy = Math.sin(a) * sp; ball.vz = lift || 0; p.cool = 0.35; K.sfx('hit');
}
function passTarget(p, dx, dy) {
  let best = null, bs = -1e9;
  for (const q of pl) if (q !== p && q.t === p.t && !q.gk) {
    const vx = q.x - p.x, vy = q.y - p.y, d = Math.hypot(vx, vy) || 1, al = (dx || dy) ? (vx * dx + vy * dy) / d : 0;
    let sc = al * 60 - d * 0.25 + (q.t === 0 ? q.x : -q.x) * 0.05;
    for (const o of pl) if (o.t !== p.t) { const t = Math.max(0, Math.min(1, ((o.x - p.x) * vx + (o.y - p.y) * vy) / (d * d))), cx = p.x + vx * t - o.x, cy = p.y + vy * t - o.y; if (cx * cx + cy * cy < 64) sc -= 40; }
    if (sc > bs) { bs = sc; best = q; }
  }
  return best;
}
function shoot(p, power, aimY) { const gy = FY + FH / 2 + (aimY != null ? aimY * 15 : (Math.random() - 0.5) * 30); kickBall(p, goalX(p.t), gy, 170 + power * 150, 30 + power * 50); }
function move(p, tx, ty, sp, dt) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d > 1.5) { p.vx = dx / d * sp; p.vy = dy / d * sp; } else { p.vx = 0; p.vy = 0; }
}
function update(dt) {
  if (state !== 'play') return;
  if (kick > 0) { kick -= dt; }
  else { clock -= dt; if (clock <= 0) return endMatch(); }
  const I = K.input, IN = [{ lx: I.lx, ly: I.ly, hit: K.hit, held: K.held }, { lx: P2.lx, ly: P2.ly, hit: P2.hit, held: P2.held }];
  const CT = two ? [0, 1] : [0];
  for (const t of CT) {   // cada mando controla al jugador de su equipo más cercano al balón
    const c = IN[t], cur = t ? me2 : me; let n = cur;
    if (ball.owner && ball.owner.t === t) n = ball.owner;
    else if (c.hit('l1') || c.hit('y') || (!ball.owner && ball.last && ball.last.t === t && Math.hypot(ball.vx, ball.vy) < 60)) { let bd = 1e9; for (const p of pl) if (p.t === t && !p.gk) { const d = dist2(p, ball); if (d < bd) { bd = d; n = p; } } if (n !== cur && (c.hit('l1') || c.hit('y'))) K.sfx('move'); }
    if (t) me2 = n; else me = n;
  }
  for (const p of pl) {
    p.cool -= dt; p.stun -= dt; p.slide -= dt;
    if (p.stun > 0) { p.vx *= 0.9; p.vy *= 0.9; continue; }
    if (p.slide > 0) continue;
    const sp = (p.gk ? 52 : 50) * (p.t === 1 && !two ? 0.88 + diff * 0.1 : 1);
    const ctl = p === me ? 0 : (two && p === me2) ? 1 : -1;
    if (ctl >= 0 && kick <= 0) {
      const c = IN[ctl], run = c.held('r1') ? 1.4 : 1; p.vx = c.lx * sp * run; p.vy = c.ly * sp * run;
      if (Math.hypot(c.lx, c.ly) > 0.2) { p.dx = c.lx; p.dy = c.ly; }
      if (ball.owner === p) {
        if (c.hit('a')) { const q = passTarget(p, p.dx, p.dy); if (q) kickBall(p, q.x + q.vx * 0.3, q.y + q.vy * 0.3, 190); }
        if (c.held('x')) charges[ctl] = Math.min(1, (charges[ctl] < 0 ? 0 : charges[ctl]) + dt * 1.4);
        else if (charges[ctl] >= 0) { shoot(p, charges[ctl], c.ly); charges[ctl] = -1; }
      } else {
        charges[ctl] = -1;
        if (c.hit('a') || c.hit('x')) { p.slide = 0.35; const m = Math.hypot(p.dx, p.dy) || 1; p.vx = p.dx / m * 120; p.vy = p.dy / m * 120; K.sfx('swing'); }
      }
      continue;
    }
    if (kick > 0 && ball.owner !== p) { move(p, FX + p.hx * FW, FY + p.hy * FH, sp, dt); continue; }
    ai(p, sp, dt);
  }
  // movimiento + choques de tackle
  for (const p of pl) {
    p.x = K.clamp(p.x + p.vx * dt, FX + 2, FX + FW - 2); p.y = K.clamp(p.y + p.vy * dt, FY + 3, FY + FH - 2);
    if (Math.hypot(p.vx, p.vy) > 5) { p.f += dt * 8; if (Math.abs(p.vx) > 4) p.dx = Math.sign(p.vx); }
    if (p.slide > 0 && ball.owner && ball.owner.t !== p.t && dist2(p, ball.owner) < 50) { const o = ball.owner; o.stun = 0.7; ball.owner = null; ball.vx = p.vx * 0.8; ball.vy = p.vy * 0.8; ball.last = p; K.sfx('clang'); R.puff(o.x, o.y, 6, '#c2d3e0', 30, 0.3); }
  }
  // balón
  if (ball.owner) {
    const o = ball.owner, m = Math.hypot(o.vx, o.vy); const ux = m > 3 ? o.vx / m : Math.sign(o.dx || 1), uy = m > 3 ? o.vy / m : 0;
    ball.x = o.x + ux * 4; ball.y = o.y + 2 + uy * 3; ball.vx = o.vx; ball.vy = o.vy; ball.z = 0;
  } else {
    ball.x += ball.vx * dt; ball.y += ball.vy * dt; const fr = ball.z > 0 ? 0.4 : 1.5; ball.vx *= 1 - fr * dt; ball.vy *= 1 - fr * dt;
    ball.vz -= 260 * dt; ball.z = Math.max(0, ball.z + ball.vz * dt); if (ball.z === 0) ball.vz = Math.abs(ball.vz) > 40 ? -ball.vz * 0.4 : 0;
    if (ball.y < FY + 2 || ball.y > FY + FH - 2) { ball.vy *= -0.7; ball.y = K.clamp(ball.y, FY + 2, FY + FH - 2); }
    const sp = Math.hypot(ball.vx, ball.vy);
    for (const p of pl) {
      if (p.cool > 0 || p.stun > 0 || ball.z > 8) continue;
      const reach = p.gk ? 64 : 22;
      if (dist2(p, ball) < reach && (sp < 150 || p.gk || Math.random() < 0.25)) { ball.owner = p; ball.last = p; if (p.gk && sp > 120) { K.sfx('clang'); } break; }
    }
  }
  // gol o fuera por la línea de fondo
  if (!ball.owner && (ball.x < FX || ball.x > FX + FW)) {
    const left = ball.x < FX;
    if (ball.y > GT && ball.y < GB && ball.z < 14) goal(left ? 1 : 0);
    else { const gk = pl.find(p => p.gk && p.t === (left ? 0 : 1)); ball.x = gk.x; ball.y = gk.y; ball.vx = ball.vy = 0; ball.z = 0; ball.owner = gk; gk.cool = 0; }
  }
  // robar el balón al pasar cerca (los rivales; tú usas ✕ para entrar)
  if (ball.owner) for (const p of pl) if (p.t !== ball.owner.t && p !== me && !(two && p === me2) && !p.gk && p.stun <= 0 && dist2(p, ball.owner) < 30 && Math.random() < dt * (0.9 + diff * 0.7)) { ball.owner.stun = 0.4; ball.owner = p; ball.last = p; p.cool = 0.2; K.sfx('swing'); break; }
}
function ai(p, sp, dt) {
  const own = ball.owner, mine = own && own.t === p.t, goalDir = p.t === 0 ? 1 : -1;
  if (p.gk) {
    if (own === p) { p.hold = (p.hold || 0) + dt; move(p, p.x, p.y, 0, dt); if (p.hold > 0.8) { p.hold = 0; const q = passTarget(p, goalDir, 0); if (q) kickBall(p, q.x, q.y, 200, 40); } return; }
    const gx = p.t === 0 ? FX + 8 : FX + FW - 8, gy = K.clamp(ball.y, GT + 2, GB - 2);
    const close = Math.abs(ball.x - gx) < 40 && !mine; move(p, close ? K.clamp(ball.x, FX + 2, FX + FW - 2) * 0.3 + gx * 0.7 : gx, gy, sp, dt); return;
  }
  if (own === p) {
    const gx = goalX(p.t), dg = Math.abs(gx - p.x);
    const press = pl.some(o => o.t !== p.t && dist2(o, p) < 200);
    if (dg < 95 && Math.random() < dt * 2.5) return shoot(p, 0.5 + Math.random() * 0.5);
    if (press && p.cool < -0.4 && Math.random() < dt * 3) { const q = passTarget(p, goalDir, 0); if (q) return kickBall(p, q.x, q.y, 190); }
    let ty = p.y; for (const o of pl) if (o.t !== p.t && Math.abs(o.x - p.x) < 30 && (o.x - p.x) * goalDir > 0) ty += (p.y > o.y ? 1 : -1) * 20;
    move(p, p.x + goalDir * 30, K.clamp(ty, FY + 10, FY + FH - 10), sp * 0.9, dt); return;
  }
  // el más cercano de su equipo va a por el balón
  let near = null, nd = 1e9; for (const q of pl) if (q.t === p.t && !q.gk && q !== me && !(two && q === me2)) { const d = dist2(q, ball); if (d < nd) { nd = d; near = q; } }
  if (!mine && near === p) { move(p, ball.x + ball.vx * 0.15, ball.y + ball.vy * 0.15, sp, dt); return; }
  // posición: se mueve con el balón
  const shift = (ball.x - (FX + FW / 2)) * 0.55 + (mine ? goalDir * 40 : -goalDir * 10);
  move(p, K.clamp(FX + p.hx * FW + shift, FX + 12, FX + FW - 12), FY + (p.hy * 0.7 + ((ball.y - FY) / FH) * 0.3) * FH, sp * 0.85, dt);
}
function goal(team) {
  score[team]++; if (team === 0) { S.goals++; K.save(SAVE, S); }
  K.sfx(team === 0 ? 'win' : 'lose'); R.shake(0.4, 3); R.puff(ball.x, ball.y, 30, team === 0 ? ['#3b5dc9', '#fff', '#ffcd75'] : ['#b13e53', '#fff'], 90, 0.8);
  K.msg(team === 0 ? '¡¡GOOOL!!' : 'Gol del rival', `${score[0]} - ${score[1]}`, 1600);
  state = 'goal'; setTimeout(() => { if (state === 'goal') { setup(team === 0 ? 1 : 0); state = 'play'; } }, 1800);
}
function endMatch() {
  state = 'end'; S.games++; const w = score[0] > score[1]; if (w) S.wins++; K.save(SAVE, S); K.stopMusic(); K.sfx(w ? 'win' : 'lose');
  K.menu({ title: two ? (score[0] === score[1] ? 'EMPATE' : `¡GANA ${score[0] > score[1] ? 'J1' : 'J2'}!`) : w ? '¡VICTORIA!' : score[0] === score[1] ? 'EMPATE' : 'DERROTA', color: w ? '#a7f070' : '#ff77a8', html: `<b style="font-size:28px">${COL[0].n} ${score[0]} - ${score[1]} ${COL[1].n}</b><br>Partidos ganados: ${S.wins}`, items: [{ t: 'Revancha', fn: () => start() }, { t: 'Menú', fn: title }] });
}
function draw() {
  const sh = R.shakeOff(); R.clear('#257179'); R.draw(pitch, sh.x, sh.y);
  const all = pl.slice().sort((a, b) => a.y - b.y);
  for (const p of all) {
    const set = p.gk ? (p.dx < 0 ? GKF : GK) : (p.dx < 0 ? SPRF : SPR); const fr = set[p.t][(p.f | 0) % 2];
    R.rect(p.x - 3 + sh.x, p.y + 3 + sh.y, 7, 2, 'rgba(0,0,0,.25)');
    if (p.slide > 0) R.rect(p.x - 5 + sh.x, p.y + sh.y, 10, 3, COL[p.t].c);
    else R.draw(fr, p.x - 3 + sh.x, p.y - 5 + sh.y - (p.stun > 0 ? 0 : 0));
    if (p.stun > 0) R.text('★', p.x + sh.x, p.y - 12 + sh.y, '#ffcd75', { align: 'center' });
  }
  if (me) { R.text('▼', me.x + sh.x, me.y - 13 + sh.y + Math.sin(R.t * 8), '#9cc0ff', { align: 'center' }); }
  if (two && me2) { R.text('▼', me2.x + sh.x, me2.y - 13 + sh.y + Math.sin(R.t * 8), '#ff9cb0', { align: 'center' }); }
  R.rect(ball.x - 1 + sh.x, ball.y + 1 + sh.y, 3, 2, 'rgba(0,0,0,.35)'); R.disc(ball.x + sh.x, ball.y - ball.z * 0.4 + sh.y, 2, '#fff');
  R.drawParts(-sh.x, -sh.y);
  // marcador
  R.rect(R.W / 2 - 52, 2, 104, 11, 'rgba(0,0,0,.55)');
  R.text(`${COL[0].n} ${score[0]}`, R.W / 2 - 8, 5, '#9cc0ff', { align: 'right' }); R.text(`${score[1]} ${COL[1].n}`, R.W / 2 + 8, 5, '#ff9cb0');
  const c = Math.max(0, Math.ceil(clock)); R.text(`${c / 60 | 0}:${String(c % 60).padStart(2, '0')}`, R.W - 4, 5, c < 20 ? '#ff77a8' : '#fff', { align: 'right', shadow: true });
  [me, me2].forEach((m, k) => { if (m && charges[k] >= 0) R.bar(m.x - 8, m.y - 19, 16, 4, charges[k], charges[k] > 0.8 ? '#ef7d57' : '#ffcd75'); });
}
function title() {
  K.onJoin = () => { if (K.menuOpen && (typeof state === 'undefined' || state === 'menu' || state === 'title')) title(); };
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'GOL PIXEL', color: '#a7f070', sub: 'Fútbol 4 contra 4: pasa, regatea y chuta a puerta.', html: `Ganados <b>${S.wins}</b> · Goles <b>${S.goals}</b>`,
    items: [...(K.local.n > 1 ? [{ t: '👥 2 jugadores en esta consola', fn: () => start(1, true) }] : []), ...(P2.on ? [{ t: '🌐 Partido online (2 jugadores)', fn: () => start(1, true) }] : []), { t: 'Partido fácil', fn: () => start(0, false) }, { t: 'Partido normal', fn: () => start(1, false) }, { t: 'Partido difícil', fn: () => start(2, false) },
      { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS', 'Mover'], ['✕', 'Pasar · sin balón: entrada'], ['□', 'Chutar (mantén para más fuerza)'], ['R1', 'Correr'], ['L1 △', 'Cambiar de jugador'], ['START', 'Pausa']]), items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#a7f070', () => start(), [{ t: 'Menú', fn: title }]);
setup(0); score = [0, 0]; clock = 150; state = 'menu'; kick = 0;
R.loop(update, draw); title();
