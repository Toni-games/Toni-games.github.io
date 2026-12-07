// SERPIENTE PIXEL · la serpiente de siempre, con frutas especiales, portales y muros; 1 o 2 jugadores (NOVA RETRO)
R.init();
const SAVE = 'rserpienteSave', S = K.load(SAVE, { best: 0, games: 0, fruits: 0 });
const C = 8, GW = 38, GH = 20, OX = (R.W - GW * C) >> 1, OY = 16;
const P2 = K.p2, P3 = K.p3;
let snakes, food, bonus, walls, portals, state, mode, two = false, np = 1, speed;
const FR = [['#e83a3a', 1], ['#ffcd75', 3], ['#a7f070', 5]];
const SKIN = [['#a7f070', '#38b764', '#2fa058'], ['#ff9cb0', '#e83a3a', '#b13e53'], ['#73eff7', '#41a6f6', '#3b5dc9']];
const occupied = (x, y) => snakes.some(s => s.body.some(b => b.x === x && b.y === y));
function freeCell() { for (;;) { const x = Math.random() * GW | 0, y = Math.random() * GH | 0; if (!occupied(x, y) && !walls.has(x + ',' + y) && !(portals && portals.some(p => p.x === x && p.y === y))) return { x, y }; } }
function mkSnake(i) { const y = [10, 4, 16][i], x = i === 1 ? GW - 9 : 8, d = i === 1 ? -1 : 1; return { i, body: [{ x, y }, { x: x - d, y }, { x: x - 2 * d, y }], dir: { x: d, y: 0 }, next: [], grow: 0, ghost: 0, acc: 0, score: 0, dead: false }; }
function start(m, dos) {
  mode = m == null ? mode : m; if (dos !== undefined) { np = dos === true ? 2 : dos ? dos : 1; two = np > 1; } walls = new Set(); portals = null;
  if (mode === 1) { for (let x = 12; x < 26; x++) { walls.add(x + ',6'); walls.add(x + ',14'); } }
  if (mode === 2) { portals = [{ x: 3, y: 3 }, { x: GW - 4, y: GH - 4 }]; for (let y = 2; y < 18; y++) if (y < 8 || y > 12) walls.add('19,' + y); }
  snakes = [0, 1, 2].slice(0, np).map(mkSnake);
  speed = 8; bonus = null; food = Object.assign(freeCell(), { k: 0 }); state = 'play';
  R.clearParts(); R.music([[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]], 132, 'triangle');
}
function steer(s, c) {
  const want = Math.abs(c.lx) > 0.5 ? { x: Math.sign(c.lx), y: 0 } : Math.abs(c.ly) > 0.5 ? { x: 0, y: Math.sign(c.ly) } : null;
  const last = s.next.length ? s.next[s.next.length - 1] : s.dir;
  if (want && !(want.x === -last.x && want.y === -last.y) && !(want.x === last.x && want.y === last.y) && s.next.length < 3) s.next.push(want);
}
function update(dt) {
  if (state !== 'play') return;
  const I = K.input, IN = [{ lx: I.lx, ly: I.ly, held: K.held }, { lx: P2.lx, ly: P2.ly, held: P2.held }, { lx: P3.lx, ly: P3.ly, held: P3.held }];
  if (bonus) { bonus.t -= dt; if (bonus.t <= 0) bonus = null; }
  for (const s of snakes) {
    if (s.dead) continue; const c = IN[s.i]; steer(s, c);
    s.ghost -= dt; s.acc += dt * speed * (c.held('a') || c.held('r2') ? 1.7 : 1);
    while (s.acc >= 1 && !s.dead) { s.acc -= 1; move(s); }
  }
}
function move(s) {
  if (s.next.length) s.dir = s.next.shift();
  let h = { x: (s.body[0].x + s.dir.x + GW) % GW, y: (s.body[0].y + s.dir.y + GH) % GH };   // los bordes dan la vuelta
  if (portals) for (let i = 0; i < 2; i++) if (portals[i].x === h.x && portals[i].y === h.y) { const o = portals[1 - i]; h = { x: (o.x + s.dir.x + GW) % GW, y: (o.y + s.dir.y + GH) % GH }; K.sfx('laser'); break; }
  const hitSelf = s.body.slice(0, -1).some(b => b.x === h.x && b.y === h.y), hitOther = snakes.some(o => o !== s && !o.dead && o.body.some(b => b.x === h.x && b.y === h.y));
  if (s.ghost <= 0 && (walls.has(h.x + ',' + h.y) || hitSelf || hitOther)) return die(s);
  s.body.unshift(h); if (s.grow > 0) s.grow--; else s.body.pop();
  if (h.x === food.x && h.y === food.y) {
    const f = FR[food.k]; s.score += f[1] * 10; s.grow += f[1]; S.fruits++; K.sfx('coin'); R.puff(OX + h.x * C + 4, OY + h.y * C + 4, 8, f[0], 40, 0.4);
    speed = Math.min(20, speed + 0.25); food = Object.assign(freeCell(), { k: Math.random() < 0.15 ? 1 : 0 });
    if (!bonus && Math.random() < 0.3) bonus = Object.assign(freeCell(), { t: 6, k: R.pick(['ghost', 'slow', 'big']) });
  }
  if (bonus && h.x === bonus.x && h.y === bonus.y) {
    K.sfx('pickup'); if (bonus.k === 'ghost') { s.ghost = 5; K.msg('¡FANTASMA!', 'Atraviesas todo 5 s', 900); } if (bonus.k === 'slow') { speed = Math.max(7, speed - 4); K.msg('MÁS DESPACIO', '', 800); } if (bonus.k === 'big') { s.score += 100; K.msg('+100', '', 700); } bonus = null;
  }
}
function die(s) {
  s.dead = true; K.sfx('lose'); R.shake(0.4, 4); for (const b of s.body) R.puff(OX + b.x * C + 4, OY + b.y * C + 4, 3, SKIN[s.i][1], 50, 0.6);
  if (snakes.some(o => !o.dead)) { K.msg(`J${s.i + 1} ELIMINADO`, '', 900); return; }
  state = 'dead'; S.games++; const best = Math.max(...snakes.map(o => o.score)); if (best > S.best) S.best = best; K.save(SAVE, S); K.stopMusic();
  const top = Math.max(...snakes.map(o => o.score)), gan = snakes.filter(o => o.score === top);
  const html = two ? snakes.map(o => `J${o.i + 1} <b>${o.score}</b>`).join(' · ') + `<br>${gan.length > 1 ? 'Empate' : '¡Gana J' + (gan[0].i + 1) + '!'}` : `Puntos <b>${snakes[0].score}</b> · Longitud <b>${snakes[0].body.length}</b><br>Récord <b>${S.best}</b>`;
  setTimeout(() => K.menu({ title: 'FIN', color: '#a7f070', html, items: [{ t: 'Otra vez', fn: () => start() }, { t: 'Menú', fn: title }] }), 700);
}
function draw() {
  const sh = R.shakeOff(); R.clear('#0b0b16');
  R.rect(OX - 2 + sh.x, OY - 2 + sh.y, GW * C + 4, GH * C + 4, '#29366f'); R.rect(OX + sh.x, OY + sh.y, GW * C, GH * C, '#1a1c2c');
  for (let y = 0; y < GH; y++) for (let x = (y & 1); x < GW; x += 2) R.rect(OX + x * C + sh.x, OY + y * C + sh.y, C, C, '#1e2134');
  for (const w of walls) { const [x, y] = w.split(',').map(Number); R.rect(OX + x * C + sh.x, OY + y * C + sh.y, C, C, '#566c86'); R.rect(OX + x * C + sh.x, OY + y * C + sh.y, C, 2, '#94b0c2'); }
  if (portals) portals.forEach((p, i) => R.ring(OX + p.x * C + 4 + sh.x, OY + p.y * C + 4 + sh.y, 4 + Math.sin(R.t * 6 + i), i ? '#ff77a8' : '#73eff7'));
  const f = FR[food.k]; R.disc(OX + food.x * C + 4 + sh.x, OY + food.y * C + 4 + sh.y, 3, f[0]); R.rect(OX + food.x * C + 4 + sh.x, OY + food.y * C + sh.y, 1, 2, '#38b764');
  if (bonus && (bonus.t > 2 || R.frame % 10 < 5)) R.text(bonus.k === 'ghost' ? 'F' : bonus.k === 'slow' ? 'L' : '★', OX + bonus.x * C + 4 + sh.x, OY + bonus.y * C + 1 + sh.y, '#ffcd75', { align: 'center' });
  for (const s of snakes) {
    if (s.dead) continue; const sk = SKIN[s.i];
    s.body.forEach((b, i) => { const c = s.ghost > 0 ? (R.frame % 8 < 4 ? '#c2d3e0' : '#73eff7') : i === 0 ? sk[0] : i % 2 ? sk[1] : sk[2]; R.rect(OX + b.x * C + 1 + sh.x, OY + b.y * C + 1 + sh.y, C - 2, C - 2, c);
      if (i === 0) R.rect(OX + b.x * C + 2 + sh.x + (s.dir.x > 0 ? 3 : 0), OY + b.y * C + 2 + sh.y + (s.dir.y > 0 ? 3 : 0), 2, 2, '#0b0b16'); });
  }
  R.drawParts(-sh.x, -sh.y);
  if (two) { R.text('J1 ' + snakes[0].score, 4, 4, SKIN[0][0], { shadow: true }); R.text('J2 ' + snakes[1].score + (P2.connected ? '' : ' (SIN CONEXIÓN)'), R.W - 4, 4, SKIN[1][0], { align: 'right', shadow: true }); if (snakes[2]) R.text('J3 ' + snakes[2].score, R.W / 2, 4, SKIN[2][0], { align: 'center', shadow: true }); }
  else { R.text('PUNTOS ' + snakes[0].score, 4, 4, '#fff', { shadow: true }); R.text('RÉCORD ' + Math.max(S.best, snakes[0].score), R.W - 4, 4, '#ffcd75', { align: 'right', shadow: true }); if (snakes[0].ghost > 0) R.text('FANTASMA ' + Math.ceil(snakes[0].ghost), R.W / 2, 4, '#73eff7', { align: 'center', shadow: true }); }
}
function title() {
  K.onJoin = () => { if (K.menuOpen && (typeof state === 'undefined' || state === 'menu' || state === 'title')) title(); };
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'SERPIENTE PIXEL', color: '#a7f070', sub: 'Come frutas, crece y no te muerdas la cola. Los bordes dan la vuelta.', html: `Récord <b>${S.best}</b> · Frutas <b>${S.fruits}</b>`,
    items: [...(K.local.n > 1 ? [{ t: '👥 ' + K.local.n + ' jugadores en esta consola', fn: () => start(0, K.local.n) }] : []), ...(P2.on ? [{ t: '🌐 Partida online (2 jugadores)', fn: () => start(1, true) }] : []), { t: 'Campo abierto', fn: () => start(0, false) }, { t: 'Con muros', fn: () => start(1, false) }, { t: 'Con portales', fn: () => start(2, false) },
      { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS ✚', 'Girar'], ['✕ R2', 'Acelerar (mantén)'], ['START', 'Pausa']]) + '<br>Fruta dorada: +3 · Verde: +5 · F fantasma: atraviesas todo · L: más lenta · ★ +100', items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#a7f070', () => start(), [{ t: 'Menú', fn: title }]);
mode = 0; start(0, false); state = 'menu'; R.loop(update, draw); title();
