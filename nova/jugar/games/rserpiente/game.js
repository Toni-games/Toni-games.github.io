// SERPIENTE PIXEL · la serpiente de siempre, con frutas especiales, portales y muros (NOVA RETRO)
R.init();
const SAVE = 'rserpienteSave', S = K.load(SAVE, { best: 0, games: 0, fruits: 0 });
const C = 8, GW = 38, GH = 20, OX = (R.W - GW * C) >> 1, OY = 16;
let sn, dir, next, food, bonus, walls, portals, score, speed, acc, state, grow, mode, ghost;
const FR = [['#e83a3a', 1], ['#ffcd75', 3], ['#a7f070', 5]];
function freeCell() { for (;;) { const x = Math.random() * GW | 0, y = Math.random() * GH | 0; if (!sn.some(s => s.x === x && s.y === y) && !walls.has(x + ',' + y) && !(portals && portals.some(p => p.x === x && p.y === y))) return { x, y }; } }
function start(m) {
  mode = m == null ? mode : m; sn = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }]; dir = { x: 1, y: 0 }; next = []; walls = new Set(); portals = null;
  if (mode === 1) { for (let x = 12; x < 26; x++) { walls.add(x + ',5'); walls.add(x + ',14'); } }
  if (mode === 2) { portals = [{ x: 3, y: 3 }, { x: GW - 4, y: GH - 4 }]; for (let y = 2; y < 18; y++) if (y < 8 || y > 12) walls.add('19,' + y); }
  score = 0; speed = 8; acc = 0; grow = 0; ghost = 0; bonus = null; food = Object.assign(freeCell(), { k: 0 }); state = 'play';
  R.clearParts(); R.music([[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]], 132, 'triangle');
}
function update(dt) {
  if (state !== 'play') return;
  const I = K.input;
  const want = Math.abs(I.lx) > 0.5 ? { x: Math.sign(I.lx), y: 0 } : Math.abs(I.ly) > 0.5 ? { x: 0, y: Math.sign(I.ly) } : null;
  const last = next.length ? next[next.length - 1] : dir;
  if (want && !(want.x === -last.x && want.y === -last.y) && !(want.x === last.x && want.y === last.y) && next.length < 3) next.push(want);
  const turbo = K.held('a') || K.held('r2') ? 1.7 : 1;
  ghost -= dt; if (bonus) { bonus.t -= dt; if (bonus.t <= 0) bonus = null; }
  acc += dt * speed * turbo; if (acc < 1) return; acc -= 1;
  if (next.length) dir = next.shift();
  let h = { x: sn[0].x + dir.x, y: sn[0].y + dir.y };
  h.x = (h.x + GW) % GW; h.y = (h.y + GH) % GH;   // los bordes dan la vuelta
  if (portals) for (let i = 0; i < 2; i++) if (portals[i].x === h.x && portals[i].y === h.y) { const o = portals[1 - i]; h = { x: (o.x + dir.x + GW) % GW, y: (o.y + dir.y + GH) % GH }; K.sfx('laser'); break; }
  if (ghost <= 0 && (walls.has(h.x + ',' + h.y) || sn.slice(0, -1).some(s => s.x === h.x && s.y === h.y))) return die();
  sn.unshift(h); if (grow > 0) grow--; else sn.pop();
  if (h.x === food.x && h.y === food.y) {
    const f = FR[food.k]; score += f[1] * 10; grow += f[1]; S.fruits++; K.sfx('coin'); R.puff(OX + h.x * C + 4, OY + h.y * C + 4, 8, f[0], 40, 0.4);
    speed = Math.min(20, speed + 0.25); food = Object.assign(freeCell(), { k: Math.random() < 0.15 ? 1 : 0 });
    if (!bonus && Math.random() < 0.3) bonus = Object.assign(freeCell(), { t: 6, k: R.pick(['ghost', 'slow', 'big']) });
  }
  if (bonus && h.x === bonus.x && h.y === bonus.y) {
    K.sfx('pickup'); if (bonus.k === 'ghost') { ghost = 5; K.msg('¡FANTASMA!', 'Atraviesas todo 5 s', 900); } if (bonus.k === 'slow') { speed = Math.max(7, speed - 4); K.msg('MÁS DESPACIO', '', 800); } if (bonus.k === 'big') { score += 100; K.msg('+100', '', 700); } bonus = null;
  }
}
function die() {
  state = 'dead'; K.sfx('lose'); R.shake(0.4, 4); for (const s of sn) R.puff(OX + s.x * C + 4, OY + s.y * C + 4, 3, '#38b764', 50, 0.6);
  S.games++; if (score > S.best) S.best = score; K.save(SAVE, S); K.stopMusic();
  setTimeout(() => K.menu({ title: 'FIN', color: '#a7f070', html: `Puntos <b>${score}</b> · Longitud <b>${sn.length}</b><br>Récord <b>${S.best}</b>`, items: [{ t: 'Otra vez', fn: () => start() }, { t: 'Menú', fn: title }] }), 700);
}
function draw() {
  const sh = R.shakeOff(); R.clear('#0b0b16');
  R.rect(OX - 2 + sh.x, OY - 2 + sh.y, GW * C + 4, GH * C + 4, '#29366f'); R.rect(OX + sh.x, OY + sh.y, GW * C, GH * C, '#1a1c2c');
  for (let y = 0; y < GH; y++) for (let x = (y & 1); x < GW; x += 2) R.rect(OX + x * C + sh.x, OY + y * C + sh.y, C, C, '#1e2134');
  for (const w of walls) { const [x, y] = w.split(',').map(Number); R.rect(OX + x * C + sh.x, OY + y * C + sh.y, C, C, '#566c86'); R.rect(OX + x * C + sh.x, OY + y * C + sh.y, C, 2, '#94b0c2'); }
  if (portals) portals.forEach((p, i) => R.ring(OX + p.x * C + 4 + sh.x, OY + p.y * C + 4 + sh.y, 4 + Math.sin(R.t * 6 + i) , i ? '#ff77a8' : '#73eff7'));
  const f = FR[food.k]; R.disc(OX + food.x * C + 4 + sh.x, OY + food.y * C + 4 + sh.y, 3, f[0]); R.rect(OX + food.x * C + 4 + sh.x, OY + food.y * C + sh.y, 1, 2, '#38b764');
  if (bonus && (bonus.t > 2 || R.frame % 10 < 5)) R.text(bonus.k === 'ghost' ? 'F' : bonus.k === 'slow' ? 'L' : '★', OX + bonus.x * C + 4 + sh.x, OY + bonus.y * C + 1 + sh.y, '#ffcd75', { align: 'center' });
  sn.forEach((s, i) => {
    const c = ghost > 0 ? (R.frame % 8 < 4 ? '#c2d3e0' : '#73eff7') : i === 0 ? '#a7f070' : i % 2 ? '#38b764' : '#2fa058';
    R.rect(OX + s.x * C + 1 + sh.x, OY + s.y * C + 1 + sh.y, C - 2, C - 2, c);
    if (i === 0) { R.rect(OX + s.x * C + 2 + sh.x + (dir.x > 0 ? 3 : 0), OY + s.y * C + 2 + sh.y + (dir.y > 0 ? 3 : 0), 2, 2, '#0b0b16'); }
  });
  R.drawParts(-sh.x, -sh.y);
  R.text('PUNTOS ' + score, 4, 4, '#fff', { shadow: true }); R.text('RÉCORD ' + Math.max(S.best, score), R.W - 4, 4, '#ffcd75', { align: 'right', shadow: true });
  if (ghost > 0) R.text('FANTASMA ' + Math.ceil(ghost), R.W / 2, 4, '#73eff7', { align: 'center', shadow: true });
}
function title() {
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'SERPIENTE PIXEL', color: '#a7f070', sub: 'Come frutas, crece y no te muerdas la cola. Los bordes dan la vuelta.', html: `Récord <b>${S.best}</b> · Frutas <b>${S.fruits}</b>`,
    items: [{ t: 'Campo abierto', fn: () => start(0) }, { t: 'Con muros', fn: () => start(1) }, { t: 'Con portales', fn: () => start(2) },
      { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS ✚', 'Girar'], ['✕ R2', 'Acelerar (mantén)'], ['START', 'Pausa']]) + '<br>Fruta dorada: +3 · Verde: +5 · F fantasma: atraviesas todo · L: más lenta · ★ +100', items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#a7f070', () => start(), [{ t: 'Menú', fn: title }]);
mode = 0; start(0); state = 'menu'; R.loop(update, draw); title();
