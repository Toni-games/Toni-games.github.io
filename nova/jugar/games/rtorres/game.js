// TORRES PIXEL · defiende el castillo poniendo torres junto al camino (NOVA RETRO)
R.init();
const SAVE = 'rtorresSave', S = K.load(SAVE, { best: 0, games: 0, wins: 0 });
const T = 12, GW = 26, GH = 13, OX = 4, OY = 20;
const MAPS = [
  [[0, 2], [6, 2], [6, 9], [13, 9], [13, 3], [20, 3], [20, 10], [25, 10]],
  [[0, 6], [4, 6], [4, 1], [10, 1], [10, 11], [16, 11], [16, 1], [22, 1], [22, 6], [25, 6]],
];
const TW = [
  { n: 'FLECHAS', c: '#c79a6b', cost: 40, r: 34, rate: 0.5, dmg: 4, col: '#ffcd75' },
  { n: 'CAÑÓN', c: '#566c86', cost: 70, r: 30, rate: 1.4, dmg: 12, splash: 16, col: '#ef7d57' },
  { n: 'HIELO', c: '#73eff7', cost: 60, r: 30, rate: 0.9, dmg: 2, slow: 1.5, col: '#73eff7' },
];
let path, road, towers, foes, shots, cur, money, lives, wave, toSpawn, spawnT, state, sel, map, betweenT;
function buildPath(pts) {
  path = []; road = new Set();
  for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); for (let k = 0; k <= n; k++) { const x = ax + Math.sign(bx - ax) * k, y = ay + Math.sign(by - ay) * k; road.add(x + ',' + y); if (!path.length || path[path.length - 1].x !== x || path[path.length - 1].y !== y) path.push({ x, y }); } }
}
function start(m) { map = m == null ? map : m; buildPath(MAPS[map]); towers = []; foes = []; shots = []; cur = { x: 3, y: 5 }; money = 120; lives = 20; wave = 0; toSpawn = 0; state = 'play'; sel = 0; betweenT = 4; R.clearParts(); R.music([[220, 262, 330], [196, 247, 294], [175, 220, 262], [196, 247, 294]], 120, 'triangle'); K.msg('¡A DEFENDER!', 'Pon torres junto al camino', 1500); }
function nextWave() { wave++; toSpawn = 6 + wave * 2; spawnT = 0; K.msg('OLEADA ' + wave, wave % 5 === 0 ? '¡VIENE UN GIGANTE!' : '', 1000); }
function spawn() {
  const big = wave % 5 === 0 && toSpawn === 1, fast = !big && wave > 2 && Math.random() < 0.3;
  const hp = (8 + wave * 5) * (big ? 12 : fast ? 0.6 : 1);
  foes.push({ i: 0, t: 0, hp, max: hp, sp: big ? 0.9 : fast ? 3 : 1.8, slow: 0, big, fast, gold: big ? 60 : fast ? 6 : 5, x: path[0].x, y: path[0].y });
}
function update(dt) {
  if (state !== 'play') return;
  const I = K.input; let mx = 0, my = 0;
  const h = Math.abs(I.lx) > 0.6 || Math.abs(I.ly) > 0.6; if (h && !update.h) { mx = Math.abs(I.lx) > 0.6 ? Math.sign(I.lx) : 0; my = Math.abs(I.ly) > 0.6 ? Math.sign(I.ly) : 0; } update.h = h;
  if (h) { update.rep = (update.rep || 0) + dt; if (update.rep > 0.35) { mx = Math.abs(I.lx) > 0.6 ? Math.sign(I.lx) : 0; my = Math.abs(I.ly) > 0.6 ? Math.sign(I.ly) : 0; update.rep = 0.27; } } else update.rep = 0;
  if (mx || my) { cur.x = K.clamp(cur.x + mx, 0, GW - 1); cur.y = K.clamp(cur.y + my, 0, GH - 1); }
  if (K.hit('l1')) sel = (sel + 2) % 3; if (K.hit('r1') || K.hit('y')) sel = (sel + 1) % 3;
  const here = towers.find(t => t.x === cur.x && t.y === cur.y);
  if (K.hit('a')) {
    if (here) { const c = 30 + here.lv * 40; if (here.lv < 3 && money >= c) { money -= c; here.lv++; K.sfx('build'); } else K.sfx('back'); }
    else if (!road.has(cur.x + ',' + cur.y) && money >= TW[sel].cost) { money -= TW[sel].cost; towers.push({ x: cur.x, y: cur.y, k: sel, cd: 0, lv: 1, a: 0 }); K.sfx('build'); R.puff(OX + cur.x * T + 6, OY + cur.y * T + 6, 8, '#c2d3e0', 30, 0.3); }
    else K.sfx('back');
  }
  if (K.hit('x') && here) { money += Math.floor(TW[here.k].cost * 0.6); towers.splice(towers.indexOf(here), 1); K.sfx('coin'); }
  // oleadas
  if (!toSpawn && !foes.length) { betweenT -= dt; if (betweenT <= 0 || K.hit('b')) { nextWave(); betweenT = 6; } }
  if (toSpawn > 0) { spawnT -= dt; if (spawnT <= 0) { spawn(); toSpawn--; spawnT = Math.max(0.35, 0.9 - wave * 0.03); } }
  for (const f of foes) {
    f.slow -= dt; f.t += f.sp * (f.slow > 0 ? 0.45 : 1) * dt;
    while (f.t >= 1 && f.i < path.length - 1) { f.t -= 1; f.i++; }
    if (f.i >= path.length - 1) { f.done = true; lives -= f.big ? 5 : 1; K.sfx('hurt'); R.shake(0.2, 2); continue; }
    const a = path[f.i], b = path[f.i + 1]; f.x = a.x + (b.x - a.x) * f.t; f.y = a.y + (b.y - a.y) * f.t;
  }
  foes = foes.filter(f => !f.done && f.hp > 0);
  if (lives <= 0) return gameOver(false);
  for (const t of towers) {
    const d = TW[t.k]; t.cd -= dt; if (t.cd > 0) continue;
    const r = (d.r + (t.lv - 1) * 6) / T; let best = null, bp = -1;
    for (const f of foes) { const dd = Math.hypot(f.x - t.x, f.y - t.y); const prog = f.i + f.t; if (dd < r && prog > bp) { bp = prog; best = f; } }
    if (best) { t.cd = d.rate / (1 + (t.lv - 1) * 0.3); t.a = Math.atan2(best.y - t.y, best.x - t.x); shots.push({ x: t.x, y: t.y, tg: best, k: t.k, dmg: d.dmg * (1 + (t.lv - 1) * 0.6) }); if (t.k === 1) K.tone(110, 0.08, 'square', 0.04); else K.tone(900, 0.03, 'square', 0.02); }
  }
  for (const s of shots) {
    const dx = s.tg.x - s.x, dy = s.tg.y - s.y, d = Math.hypot(dx, dy), v = (s.k === 1 ? 9 : 16) * dt;
    if (d < v || s.tg.hp <= 0) { s.dead = true; if (s.tg.hp <= 0) continue;
      if (s.k === 1) { for (const f of foes) if (Math.hypot(f.x - s.tg.x, f.y - s.tg.y) < TW[1].splash / T) hurt(f, s.dmg); R.puff(OX + s.tg.x * T + 6, OY + s.tg.y * T + 6, 10, ['#ef7d57', '#ffcd75'], 40, 0.3); }
      else { hurt(s.tg, s.dmg); if (s.k === 2) s.tg.slow = TW[2].slow; } }
    else { s.x += dx / d * v; s.y += dy / d * v; }
  }
  shots = shots.filter(s => !s.dead);
  if (wave >= 20 && !toSpawn && !foes.length) gameOver(true);
}
function hurt(f, d) { if (f.hp <= 0) return; f.hp -= d; if (f.hp <= 0) { money += f.gold; K.sfx('coin'); R.puff(OX + f.x * T + 6, OY + f.y * T + 6, 6, '#c79a6b', 30, 0.3); } }
function gameOver(win) { state = 'end'; S.games++; if (win) S.wins++; if (wave > S.best) S.best = wave; K.save(SAVE, S); K.stopMusic(); K.sfx(win ? 'win' : 'lose'); K.menu({ title: win ? '¡CASTILLO SALVADO!' : 'EL CASTILLO HA CAÍDO', color: win ? '#a7f070' : '#ff77a8', html: `Oleada <b>${wave}</b> · Récord <b>${S.best}</b>`, items: [{ t: 'Otra vez', fn: () => start() }, { t: 'Menú', fn: title }] }); }
function draw() {
  const sh = R.shakeOff(), ox = OX + sh.x, oy = OY + sh.y; R.clear('#1f6f4a');
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const r = road.has(x + ',' + y); R.rect(ox + x * T, oy + y * T, T, T, r ? '#c79a6b' : (x + y) % 2 ? '#38b764' : '#33a95c'); if (!r && (x * 7 + y * 3) % 11 === 0) R.rect(ox + x * T + 4, oy + y * T + 5, 2, 2, '#257179'); }
  const end = path[path.length - 1]; R.rect(ox + end.x * T - 2, oy + end.y * T - 8, 14, 18, '#94b0c2'); R.rect(ox + end.x * T - 2, oy + end.y * T - 10, 3, 3, '#94b0c2'); R.rect(ox + end.x * T + 9, oy + end.y * T - 10, 3, 3, '#94b0c2'); R.rect(ox + end.x * T + 3, oy + end.y * T + 2, 4, 8, '#333c57');
  for (const t of towers) {
    const d = TW[t.k], x = ox + t.x * T, y = oy + t.y * T; R.rect(x + 1, y + 1, T - 2, T - 2, '#333c57'); R.rect(x + 2, y + 2, T - 4, T - 4, d.c);
    R.line(x + 6, y + 6, x + 6 + Math.cos(t.a) * 6, y + 6 + Math.sin(t.a) * 6, '#1a1c2c'); for (let i = 0; i < t.lv; i++) R.rect(x + 2 + i * 3, y + T - 3, 2, 2, '#ffcd75');
  }
  for (const f of foes) { const x = ox + f.x * T + 6, y = oy + f.y * T + 6, r = f.big ? 6 : f.fast ? 3 : 4; R.disc(x, y, r, f.slow > 0 ? '#73eff7' : f.big ? '#5d275d' : f.fast ? '#ef7d57' : '#b13e53'); R.rect(x - 2, y - 1, 1, 1, '#fff'); R.rect(x + 1, y - 1, 1, 1, '#fff'); R.bar(x - 5, y - r - 5, 10, 3, f.hp / f.max, '#a7f070'); }
  for (const s of shots) R.rect(ox + s.x * T + 5, oy + s.y * T + 5, s.k === 1 ? 3 : 2, s.k === 1 ? 3 : 2, TW[s.k].col);
  R.drawParts(-sh.x, -sh.y);
  // cursor y alcance
  const here = towers.find(t => t.x === cur.x && t.y === cur.y), cx = ox + cur.x * T, cy = oy + cur.y * T;
  R.ring(cx + 6, cy + 6, here ? TW[here.k].r + (here.lv - 1) * 6 : TW[sel].r, 'rgba(255,255,255,.35)', 2);
  R.frameRect(cx, cy, T, T, R.frame % 20 < 12 ? '#fff' : '#ffcd75');
  // HUD
  R.rect(0, 0, R.W, 18, '#1a1c2c');
  R.text('$' + money, 4, 3, '#ffcd75'); R.text('♥' + lives, 4, 10, '#ff77a8'); R.text('OLEADA ' + wave + '/20', 40, 3, '#fff');
  TW.forEach((d, i) => { const x = 120 + i * 66; R.rect(x - 2, 1, 64, 15, i === sel ? '#29366f' : '#1a1c2c'); R.rect(x, 4, 8, 8, d.c); R.text(d.n, x + 11, 3, i === sel ? '#fff' : '#94b0c2'); R.text('$' + d.cost, x + 11, 10, money >= d.cost ? '#ffcd75' : '#566c86'); });
  if (here) R.text(here.lv < 3 ? `✕ MEJORAR $${30 + here.lv * 40} · □ VENDER` : '□ VENDER', R.W / 2, R.H - 8, '#fff', { align: 'center', shadow: true });
  else if (!toSpawn && !foes.length) R.text('○ SIGUIENTE OLEADA YA', R.W / 2, R.H - 8, '#a7f070', { align: 'center', shadow: true });
}
function title() {
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'TORRES PIXEL', color: '#ffcd75', sub: 'Los monstruos siguen el camino hasta tu castillo. Pon torres, mejóralas y aguanta 20 oleadas.', html: `Mejor oleada <b>${S.best}</b> · Castillos salvados <b>${S.wins}</b>`,
    items: [{ t: 'Pradera', fn: () => start(0) }, { t: 'Serpentina', fn: () => start(1) },
      { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS ✚', 'Mover el cursor'], ['L1 R1 △', 'Elegir torre'], ['✕', 'Poner / mejorar torre'], ['□', 'Vender torre'], ['○', 'Llamar la oleada ya'], ['START', 'Pausa']]) + '<br>Flechas: rápidas · Cañón: daño en área · Hielo: frena', items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#ffcd75', () => start(), [{ t: 'Menú', fn: title }]);
map = 0; start(0); state = 'menu'; R.loop(update, draw); title();
