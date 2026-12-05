// TURBO PIXEL · carreras desde arriba con derrapes y miniturbos (NOVA RETRO)
R.init();
const SAVE = 'rturboSave', S = K.load(SAVE, { races: 0, wins: 0, best: {}, drifts: 0 });
const TRACKS = [
  { n: 'BAHIA SOLEADA', grass: ['#38b764', '#36ad5f'], road: '#566c86', pts: [[200, 200], [700, 140], [1200, 220], [1300, 520], [1050, 760], [700, 620], [420, 800], [150, 620]] },
  { n: 'DESIERTO ROJO', grass: ['#c79a6b', '#bd9061'], road: '#7a4a2a', pts: [[160, 160], [520, 120], [640, 420], [900, 160], [1320, 260], [1260, 760], [820, 820], [560, 600], [300, 820], [120, 560]] },
  { n: 'CIUDAD NEON', grass: ['#1a1c2c', '#20223a'], road: '#333c57', pts: [[160, 140], [1300, 140], [1300, 440], [760, 440], [760, 800], [160, 800], [160, 480], [460, 480], [460, 300], [160, 300]] }
];
const HALF = 28, LAPS = 3;
const COLS = [['#3b5dc9', '#73eff7'], ['#b13e53', '#ffcd75'], ['#38b764', '#a7f070'], ['#ffcd75', '#ef7d57'], ['#5d275d', '#ff77a8'], ['#f4f4f4', '#94b0c2']];
const carRots = COLS.map(([a, b]) => R.rots(R.spr(['.kk....kk..', 'kaaaaaaaaak', 'kabbaaawwak', 'kaaaaaaawwak'.slice(0, 11), 'kabbaaawwak', 'kaaaaaaaaak', '.kk....kk..'], { k: '#0b0b16', a, b, w: '#c2d3e0' }), 32));
const NAMES = ['TU', 'RAYO', 'NITRO', 'BALA', 'TURBINA', 'CHISPA'];
let T, buf, mini, samples, N, cars, me, state, timer, count, padsB, finished, trackI = 0;

function buildTrack(i) {
  T = TRACKS[i]; const P = T.pts; samples = [];
  for (let k = 0; k < P.length; k++) { // spline Catmull-Rom cerrada
    const p0 = P[(k - 1 + P.length) % P.length], p1 = P[k], p2 = P[(k + 1) % P.length], p3 = P[(k + 2) % P.length];
    for (let s = 0; s < 40; s++) { const t = s / 40, t2 = t * t, t3 = t2 * t; const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); samples.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) }); }
  }
  N = samples.length;
  samples.forEach((s, j) => { const n = samples[(j + 1) % N]; s.a = Math.atan2(n.y - s.y, n.x - s.x); });
  padsB = [N * 0.18 | 0, N * 0.47 | 0, N * 0.76 | 0];
  buf = R.buffer(1460, 960, g => {
    for (let y = 0; y < 960; y += 16) for (let x = 0; x < 1460; x += 16) { g.fillStyle = T.grass[((x + y) / 16) % 2]; g.fillRect(x, y, 16, 16); }
    g.fillStyle = 'rgba(255,255,255,.08)'; for (let k = 0; k < 900; k++) g.fillRect(Math.random() * 1460, Math.random() * 960, 2, 1);
    const path = w => { g.lineWidth = w; g.beginPath(); samples.forEach((s, j) => j ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y)); g.closePath(); g.stroke(); };
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = '#f4f4f4'; path(HALF * 2 + 8); g.setLineDash([10, 10]); g.strokeStyle = '#b13e53'; path(HALF * 2 + 8); g.setLineDash([]);
    g.strokeStyle = T.road; path(HALF * 2);
    g.setLineDash([12, 14]); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); samples.forEach((s, j) => j ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y)); g.closePath(); g.stroke(); g.setLineDash([]);
    // línea de salida
    const s0 = samples[0], nx = -Math.sin(s0.a), ny = Math.cos(s0.a);
    for (let k = -HALF; k < HALF; k += 4) for (let r = 0; r < 2; r++) { g.fillStyle = ((k / 4 | 0) + r) % 2 ? '#fff' : '#000'; g.fillRect(s0.x + nx * k + Math.cos(s0.a) * r * 4 - 2, s0.y + ny * k + Math.sin(s0.a) * r * 4 - 2, 4, 4); }
    // placas de turbo
    for (const pi of padsB) { const s = samples[pi]; g.save(); g.translate(s.x, s.y); g.rotate(s.a); g.fillStyle = '#ffcd75'; g.fillRect(-10, -12, 20, 24); g.fillStyle = '#ef7d57'; for (let k = -8; k < 10; k += 7) { g.fillRect(k, -8, 3, 16); } g.restore(); }
    // decoración
    for (let k = 0; k < 120; k++) { const x = Math.random() * 1460, y = Math.random() * 960; let d = 1e9; for (let j = 0; j < N; j += 4) d = Math.min(d, Math.hypot(samples[j].x - x, samples[j].y - y)); if (d > HALF + 26) { if (i === 2) { g.fillStyle = R.pick(['#29366f', '#333c57', '#5d275d']); g.fillRect(x - 12, y - 12, 24, 24); g.fillStyle = R.pick(['#73eff7', '#ff77a8', '#ffcd75']); g.fillRect(x - 10, y - 10, 3, 3); g.fillRect(x + 4, y + 2, 3, 3); } else if (i === 1) { g.fillStyle = '#257179'; g.fillRect(x, y - 6, 3, 12); g.fillRect(x - 4, y - 2, 4, 2); g.fillRect(x + 3, y - 4, 4, 2); } else { g.fillStyle = '#145c3f'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = '#5fcf6a'; g.fillRect(x - 3, y - 4, 3, 2); } } }
  });
  mini = R.buffer(73, 48, g => { g.strokeStyle = '#c2d3e0'; g.lineWidth = 2; g.beginPath(); samples.forEach((s, j) => j ? g.lineTo(s.x / 20, s.y / 20) : g.moveTo(s.x / 20, s.y / 20)); g.closePath(); g.stroke(); });
}

function newCar(i) {
  const s = samples[(N - 6 - (i >> 1) * 8) % N], nx = -Math.sin(s.a), ny = Math.cos(s.a), side = i % 2 ? 1 : -1;
  return { i, me: i === 0, x: s.x + nx * side * 12, y: s.y + ny * side * 12, a: s.a, v: 0, idx: (N - 6 - (i >> 1) * 8) % N, lap: 0, prog: 0, drift: 0, charge: 0, boost: 0, done: false, time: 0, skill: 0.84 + Math.random() * 0.1 + i * 0.012, lapT: 0, best: 0 };
}
function start(i) {
  trackI = i; buildTrack(i); cars = []; for (let k = 0; k < 6; k++) cars.push(newCar(k)); me = cars[0];
  state = 'count'; count = 3.5; timer = 0; finished = 0; R.clearParts();
  R.music([[262, 330, 392], [220, 277, 330], [247, 311, 370], [196, 247, 294]], 150, 'square');
}
function nearest(c) { // sigue el punto de la pista más cercano (busca cerca del anterior)
  let bi = c.idx, bd = 1e9;
  for (let k = -12; k <= 20; k++) { const j = (c.idx + k + N) % N, s = samples[j], d = (s.x - c.x) ** 2 + (s.y - c.y) ** 2; if (d < bd) { bd = d; bi = j; } }
  const old = c.idx; c.idx = bi;
  if (old > N * 0.85 && bi < N * 0.15) { c.lap++; if (c.me && c.lap > 1 && c.lap <= LAPS) { K.msg(c.lap === LAPS ? '¡ÚLTIMA VUELTA!' : `VUELTA ${c.lap}/${LAPS}`, '', 1300); K.sfx('coin'); } if (c.lap > LAPS && !c.done) finish(c); }
  if (old < N * 0.15 && bi > N * 0.85) c.lap--;
  c.prog = c.lap * N + c.idx;
  return Math.sqrt(bd);
}
function finish(c) {
  c.done = true; c.time = timer; finished++; c.place = finished;
  if (c.me) {
    S.races++; if (c.place === 1) S.wins++; const k = 't' + trackI; if (!S.best[k] || timer < S.best[k]) S.best[k] = timer; K.save(SAVE, S);
    K.sfx(c.place === 1 ? 'win' : 'lose'); state = 'end';
    setTimeout(() => K.menu({ title: c.place === 1 ? '¡HAS GANADO!' : `PUESTO ${c.place}º`, color: c.place === 1 ? '#ffcd75' : '#fff', sub: `${T.n} · Tiempo ${fmt(timer)} · Récord ${fmt(S.best['t' + trackI])}`, items: [{ t: 'Repetir circuito', fn: () => start(trackI) }, { t: 'Otro circuito', fn: pickTrack }] }), 900);
  }
}
const fmt = t => t ? `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}` : '--';

function update(dt) {
  if (state === 'count') { const old = Math.ceil(count); count -= dt; if (Math.ceil(count) !== old && count > 0) K.tone(440, 0.15, 'square', 0.1); if (count <= 0) { state = 'race'; K.tone(880, 0.35, 'square', 0.12); } }
  if (state === 'race' || state === 'end') timer += dt;
  for (const c of cars) {
    const off = nearest(c) > HALF + 2;
    let thr = 0, steer = 0, drifting = false;
    if (state !== 'count' && !(c.me && c.done)) {
      if (c.me && !c.done) {
        thr = Math.max(K.input.r2v, K.held('a') ? 1 : 0) - Math.max(K.input.l2v, K.held('b') ? 1 : 0); steer = K.input.lx;
        drifting = (K.held('r1') || K.held('x')) && Math.abs(steer) > 0.3 && c.v > 70;
      } else {
        const t = samples[(c.idx + 9 + (c.v > 150 ? 4 : 0)) % N]; let da = K.wrapA(Math.atan2(t.y - c.y, t.x - c.x) - c.a); steer = K.clamp(da * 2.6, -1, 1);
        const lead = me.prog - c.prog; thr = (c.done ? 0.5 : 1); c.rubber = K.clamp(1 + lead / N * 0.6, 0.9, 1.12);
        drifting = Math.abs(da) > 0.5 && c.v > 120 && Math.random() < 0.9;
      }
    }
    const maxV = (off ? 80 : 172) * (c.me ? 1 : c.skill * (c.rubber || 1)) + (c.boost > 0 ? 75 : 0);
    if (thr > 0) c.v += thr * 150 * dt; else if (thr < 0) c.v += thr * (c.v > 0 ? 260 : 90) * dt; else c.v *= 1 - 0.8 * dt;
    c.v = K.clamp(c.v, -60, maxV); if (c.v > maxV) c.v -= 200 * dt;
    const grip = drifting ? 2.9 : 2.1; c.a += steer * grip * dt * K.clamp(c.v / 90, -1, 1);
    // derrape → miniturbo
    if (drifting) { c.drift += dt; c.charge = Math.min(1.6, c.charge + dt); if (R.frame % 3 === 0) R.puff(c.x - Math.cos(c.a) * 6, c.y - Math.sin(c.a) * 6, 1, c.charge > 1.1 ? '#ef7d57' : c.charge > 0.6 ? '#41a6f6' : '#c2d3e0', 10, 0.4); }
    else { if (c.charge > 0.6) { c.boost = c.charge > 1.1 ? 1.4 : 0.8; if (c.me) { K.sfx('pickup'); S.drifts++; } } c.charge = 0; c.drift = 0; }
    if (c.boost > 0) { c.boost -= dt; if (R.frame % 2 === 0) R.puff(c.x - Math.cos(c.a) * 7, c.y - Math.sin(c.a) * 7, 1, ['#ffcd75', '#ef7d57'], 25, 0.3); }
    for (const pi of padsB) { const s = samples[pi]; if (Math.abs(s.x - c.x) < 14 && Math.abs(s.y - c.y) < 14 && c.boost < 0.6) { c.boost = 1; if (c.me) K.sfx('laser'); } }
    const slip = drifting ? 0.25 : 0; const va = c.a - steer * slip;
    c.x += Math.cos(va) * c.v * dt; c.y += Math.sin(va) * c.v * dt;
    c.x = K.clamp(c.x, 8, 1452); c.y = K.clamp(c.y, 8, 952);
    if (off && c.v > 60 && R.frame % 4 === 0) R.puff(c.x, c.y, 1, trackI === 1 ? '#e8c090' : '#7a4a2a', 20, 0.4);
  }
  // choques entre coches
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) { const a = cars[i], b = cars[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d < 10 && d > 0) { const p = (10 - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p; a.v *= 0.97; b.v *= 0.97; if ((a.me || b.me) && R.frame % 10 === 0) { K.tone(120, 0.08, 'square', 0.08); R.shake(0.1, 2); } } }
  // posiciones
  const order = [...cars].sort((a, b) => (b.done ? 1e9 - b.place : b.prog) - (a.done ? 1e9 - a.place : a.prog)); order.forEach((c, k) => c.pos = k + 1);
  if (me.v > 0 && R.frame % 6 === 0 && state === 'race') K.tone(60 + me.v * 0.6, 0.12, 'sawtooth', 0.018);
}
function draw() {
  const sh = R.shakeOff(), ax = Math.cos(me.a) * me.v * 0.25, ay = Math.sin(me.a) * me.v * 0.25;
  const cx = K.clamp(me.x + ax - R.W / 2, 0, 1460 - R.W) + sh.x, cy = K.clamp(me.y + ay - R.H / 2, 0, 960 - R.H) + sh.y;
  R.clear('#000'); R.blitView(buf, cx, cy); R.drawParts(cx, cy);
  for (const c of cars) { R.rect(c.x - 5 - cx + 2, c.y - 3 - cy + 3, 10, 6, 'rgba(0,0,0,.3)'); R.drawRot(carRots[c.i], c.a, c.x - cx, c.y - cy); if (!c.me) R.text(c.pos, c.x - cx - 1, c.y - cy - 12, '#fff', { shadow: true }); }
  if (R.frame % 20 < 14) R.rect(me.x - cx - 1, me.y - cy - 11, 3, 3, '#ffcd75');
  // HUD
  R.text(`${me.pos}º`, 6, 6, '#ffcd75', { scale: 3, shadow: true });
  R.text(`VUELTA ${K.clamp(me.lap, 1, LAPS)}/${LAPS}`, 6, 24, '#fff', { shadow: true });
  R.text(fmt(timer), 6, 32, '#c2d3e0', { shadow: true });
  R.rect(R.W - 77, 3, 75, 50, 'rgba(0,0,0,.45)'); R.draw(mini, R.W - 76, 4);
  for (const c of cars) R.rect(R.W - 76 + c.x / 20 - 1, 4 + c.y / 20 - 1, c.me ? 3 : 2, c.me ? 3 : 2, c.me ? '#ffcd75' : COLS[c.i][0]);
  R.text(Math.round(Math.abs(me.v) * 0.9) + ' KM/H', R.W - 4, R.H - 10, '#fff', { align: 'right', shadow: true });
  if (me.charge > 0.2) R.bar(R.W - 64, R.H - 18, 60, 5, me.charge / 1.6, me.charge > 1.1 ? '#ef7d57' : me.charge > 0.6 ? '#41a6f6' : '#c2d3e0');
  if (state === 'count') R.text(count > 0.5 ? Math.ceil(count - 0.5) : '¡YA!', R.W / 2, R.H / 2 - 16, count > 0.5 ? '#fff' : '#a7f070', { align: 'center', scale: 5, shadow: true });
  if (state === 'race' && timer < 4) R.text('DERRAPA CON R1 O □ PARA MINITURBO', R.W / 2, R.H - 20, '#ffcd75', { align: 'center', shadow: true });
}
function pickTrack() {
  K.menu({ title: 'CIRCUITOS', color: '#ffcd75', items: TRACKS.map((t, i) => ({ t: `${t.n} · récord ${fmt(S.best['t' + i])}`, fn: () => start(i) })), back: title });
}
function title() {
  K.menu({ title: 'TURBO PIXEL', color: '#ffcd75', sub: 'Carreras de 3 vueltas contra 5 rivales. Derrapa para cargar el miniturbo.', html: `Victorias <b>${S.wins}</b> · Carreras <b>${S.races}</b>`,
    items: [{ t: 'Correr', fn: pickTrack }, { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['✕ R2', 'Acelerar'], ['○ L2', 'Frenar / atrás'], ['LS ✚', 'Girar'], ['R1 □', 'Derrapar (suelta para turbo)'], ['START', 'Pausa']]), items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#ffcd75', () => start(trackI), [{ t: 'Cambiar circuito', fn: pickTrack }]);
buildTrack(0); cars = [me = newCar(0)]; state = 'menu'; timer = 0; count = 0;
R.loop(update, draw); title();
