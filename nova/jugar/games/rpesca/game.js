// PESCA PIXEL · baja el anzuelo, engancha peces y recógelos sin que se rompa el sedal (NOVA RETRO)
R.init();
const SAVE = 'rpescaSave', S = K.load(SAVE, { best: 0, total: 0, kinds: {} });
const SURF = 46, FLOOR = 170;
const FISH = [
  { n: 'Sardina', c: '#94b0c2', w: 8, pts: 10, d: [50, 90], sp: 30, pull: 0.6 },
  { n: 'Trucha', c: '#ef7d57', w: 11, pts: 25, d: [60, 120], sp: 26, pull: 0.9 },
  { n: 'Pez globo', c: '#ffcd75', w: 9, pts: 40, d: [90, 140], sp: 16, pull: 0.8 },
  { n: 'Lubina', c: '#41a6f6', w: 14, pts: 60, d: [100, 150], sp: 34, pull: 1.3 },
  { n: 'Pez luna', c: '#b13ed8', w: 16, pts: 120, d: [130, 165], sp: 20, pull: 1.6 },
  { n: 'Pez dorado', c: '#fff2c4', w: 10, pts: 300, d: [140, 165], sp: 45, pull: 2.0 },
];
const fishSpr = FISH.map(f => { const L = Math.round(f.w); const rows = []; for (let y = 0; y < 6; y++) { let r = ''; for (let x = 0; x < L + 3; x++) { const inBody = x < L && Math.abs(y - 2.5) < 3 * Math.sin(Math.PI * (x + 0.5) / L) + 0.3, tail = x >= L && Math.abs(y - 2.5) <= (x - L + 1); r += inBody ? (x === 2 && y === 2 ? 'e' : y === 5 ? 'd' : 'c') : tail ? 'c' : '.'; } rows.push(r); } const c = R.spr(rows, { c: f.c, d: '#1a1c2c', e: '#0b0b16' }); return [c, R.flip(c)]; });
let boat, hook, fishes, caught, score, timeLeft, state, tension, bubbles, msgT;
function spawnFish() { const k = Math.random() < 0.02 ? 5 : Math.random() < 0.08 ? 4 : Math.random() < 0.2 ? 3 : Math.random() < 0.35 ? 2 : Math.random() < 0.6 ? 1 : 0, f = FISH[k], dir = Math.random() < 0.5 ? 1 : -1; fishes.push({ k, x: dir > 0 ? -20 : R.W + 20, y: f.d[0] + Math.random() * (f.d[1] - f.d[0]), dir, sp: f.sp * (0.7 + Math.random() * 0.6), wob: Math.random() * 6 }); }
function start() { boat = { x: R.W / 2 }; hook = { y: SURF + 4, state: 'down', fish: null }; fishes = []; for (let i = 0; i < 9; i++) { spawnFish(); fishes[i].x = Math.random() * R.W; } caught = []; score = 0; timeLeft = 120; tension = 0; bubbles = []; state = 'play'; R.clearParts(); R.music([[262, 330, 392], [294, 349, 440], [262, 330, 392], [247, 294, 392]], 92, 'triangle'); }
function update(dt) {
  if (state !== 'play') return;
  const I = K.input; timeLeft -= dt; if (timeLeft <= 0) return end();
  if (!hook.fish) { boat.x = K.clamp(boat.x + I.lx * 60 * dt, 20, R.W - 20); hook.y = K.clamp(hook.y + I.ly * 70 * dt, SURF + 4, FLOOR - 2); }
  for (const f of fishes) { if (f === hook.fish) continue; f.x += f.dir * f.sp * dt; f.wob += dt; f.y += Math.sin(f.wob * 2) * 4 * dt; if (f.x < -30 || f.x > R.W + 30) f.gone = true; }
  fishes = fishes.filter(f => !f.gone); while (fishes.length < 9) spawnFish();
  if (Math.random() < dt * 3) bubbles.push({ x: Math.random() * R.W, y: FLOOR, v: 10 + Math.random() * 15 }); for (const b of bubbles) b.y -= b.v * dt; bubbles = bubbles.filter(b => b.y > SURF);
  if (!hook.fish) {
    for (const f of fishes) { const F = FISH[f.k]; if (Math.abs(f.x + (f.dir > 0 ? F.w : 0) - boat.x) < 4 && Math.abs(f.y + 3 - hook.y) < 5) { hook.fish = f; tension = 0.3; K.sfx('pickup'); K.msg('¡PICA!', F.n + ' · mantén ✕ para recoger', 1100); break; } }
  } else {
    const f = hook.fish, F = FISH[f.k];
    const reel = K.held('a') || K.held('r2');
    f.wob += dt * 4; const pull = F.pull * (0.6 + 0.6 * Math.abs(Math.sin(f.wob)));
    tension += (reel ? 0.4 + pull * 0.3 : -0.45) * dt; hook.slack = tension <= 0.02 && !reel ? (hook.slack || 0) + dt : 0;
    if (reel) hook.y -= (36 - F.pull * 6) * dt; else hook.y += pull * 8 * dt;
    hook.y = Math.min(hook.y, FLOOR - 2); f.x = boat.x - (f.dir > 0 ? F.w : 0) + Math.sin(f.wob * 3) * 3; f.y = hook.y - 3;
    if (tension >= 1) { K.sfx('clang'); K.msg('¡SE HA ROTO EL SEDAL!', '', 1000); f.gone = true; hook.fish = null; hook.y = SURF + 4; tension = 0; R.shake(0.2, 2); }
    else if (hook.slack > 1.6) { K.msg('SE HA ESCAPADO', '', 800); hook.fish = null; f.dir = -f.dir; tension = 0; }
    else if (hook.y <= SURF + 2) { caught.push(f.k); score += F.pts; S.total++; S.kinds[f.k] = 1; K.save(SAVE, S); K.sfx('coin'); R.puff(boat.x, SURF, 12, ['#fff', F.c], 50, 0.5); K.msg('+' + F.pts, F.n, 900); f.gone = true; hook.fish = null; hook.y = SURF + 4; tension = 0; }
    tension = Math.max(0, tension);
  }
}
function end() { state = 'end'; if (score > S.best) S.best = score; K.save(SAVE, S); K.stopMusic(); K.sfx('win'); K.menu({ title: 'SE ACABÓ EL TIEMPO', color: '#41a6f6', html: `Peces: <b>${caught.length}</b> · Puntos <b>${score}</b><br>Récord <b>${S.best}</b> · Especies vistas <b>${Object.keys(S.kinds).length}/${FISH.length}</b>`, items: [{ t: 'Otra vez', fn: start }, { t: 'Menú', fn: title }] }); }
function draw() {
  const sh = R.shakeOff(); R.clear('#73eff7');
  R.disc(270, 18, 10, '#fff2c4'); for (let i = 0; i < 3; i++) R.rect((i * 120 + R.t * 5) % 360 - 30, 12 + i * 8, 34, 5, '#f4f4f4');
  R.rect(0, 30, R.W, 16, '#38b764'); R.rect(0, 40, R.W, 6, '#257179');
  for (let y = SURF; y < R.H; y += 4) { const k = (y - SURF) / (R.H - SURF); R.rect(0, y, R.W, 4, `rgb(${30 - k * 20 | 0},${110 - k * 70 | 0},${170 - k * 90 | 0})`); }
  for (let x = 0; x < R.W; x += 8) R.rect(x + (R.frame >> 2) % 8, SURF, 4, 1, '#a6e8ff');
  R.rect(0, FLOOR, R.W, R.H - FLOOR, '#c79a6b'); for (let x = 6; x < R.W; x += 23) { R.rect(x, FLOOR - 8, 1, 8, '#38b764'); R.rect(x + 2, FLOOR - 5, 1, 5, '#257179'); }
  for (const b of bubbles) R.rect(b.x, b.y, 2, 2, 'rgba(255,255,255,.45)');
  for (const f of fishes) R.draw(fishSpr[f.k][f.dir > 0 ? 1 : 0], f.x + sh.x, f.y + sh.y);
  // barca y caña
  const bx = boat.x + sh.x; R.rect(bx - 16, SURF - 6, 32, 6, '#7a4a2a'); R.rect(bx - 18, SURF - 8, 36, 3, '#c79a6b'); R.rect(bx - 6, SURF - 18, 7, 10, '#3b5dc9'); R.rect(bx - 5, SURF - 23, 5, 5, '#e8b796'); R.rect(bx - 6, SURF - 25, 7, 3, '#e83a3a');
  R.line(bx, SURF - 16, bx + 1, SURF - 28, '#7a4a2a'); R.line(bx + 1, SURF - 28, boat.x + sh.x, hook.y + sh.y, '#f4f4f4');
  R.rect(boat.x - 1 + sh.x, hook.y + sh.y, 3, 3, '#c2d3e0'); if (!hook.fish) R.rect(boat.x + sh.x, hook.y + 3 + sh.y, 2, 2, '#e83a3a');
  R.drawParts(-sh.x, -sh.y);
  R.text('PUNTOS ' + score, 4, 3, '#1a1c2c'); R.text(Math.ceil(timeLeft) + ' S', R.W / 2, 3, timeLeft < 15 ? '#e83a3a' : '#1a1c2c', { align: 'center' }); R.text('PECES ' + caught.length, R.W - 4, 3, '#1a1c2c', { align: 'right' });
  if (hook.fish) { R.rect(R.W / 2 - 41, 15, 82, 8, '#1a1c2c'); R.rect(R.W / 2 - 40, 16, 80 * 0.75, 6, '#38b764'); R.rect(R.W / 2 - 40 + 60, 16, 20, 6, '#e83a3a'); R.rect(R.W / 2 - 40 + 80 * Math.min(1, tension) - 1, 14, 2, 10, '#fff'); R.text('TENSIÓN', R.W / 2, 25, '#1a1c2c', { align: 'center' }); }
}
function title() {
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'PESCA PIXEL', color: '#41a6f6', sub: 'Tienes 2 minutos. Baja el anzuelo hasta un pez y, cuando pique, mantén ✕ para recogerlo sin pasarte de tensión. Los más hondos valen más.', html: `Récord <b>${S.best}</b> · Peces pescados <b>${S.total}</b> · Especies <b>${Object.keys(S.kinds).length}/${FISH.length}</b>`,
    items: [{ t: 'Pescar', fn: start }, { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS ←→', 'Mover la barca'], ['LS ↑↓', 'Subir y bajar el anzuelo'], ['✕ R2', 'Recoger (mantén y suelta para no romper el sedal)'], ['START', 'Pausa']]), items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#41a6f6', start, [{ t: 'Menú', fn: title }]);
start(); state = 'menu'; R.loop(update, draw); title();
