// BOMBAS PIXEL · laberinto con bombas contra 3 robots (NOVA RETRO)
R.init();
const SAVE = 'rbombasSave', S = K.load(SAVE, { games: 0, rounds: 0, wins: 0 });
const GW = 15, GH = 11, T = 14, OX = (R.W - GW * T) >> 1, OY = 20;
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const COLS = ['#3b5dc9', '#b13e53', '#38b764', '#ffcd75'], NAMES = ['TÚ', 'ROJO', 'VERDE', 'AMARILLO'];
const guy = c => R.spr(['..kkkk..', '.kwwwwk.', 'kwkwwkwk', 'kwwwwwwk', '.kcccck.', 'kcccccck', '.kcwwck.', '.kk..kk.'], { k: '#0b0b16', w: '#f4f4f4', c });
const GUY = COLS.map(guy);
const BOMB = [0, 1].map(f => R.spr(['....y...', '...k....', '..kkkk..', '.kkwkkk.', '.kwkkkk.', '.kkkkkk.', '..kkkk..', '........'], { k: '#1a1c2c', w: '#94b0c2', y: f ? '#ffcd75' : '#ef7d57' }));
const PW = { b: ['💣', '#ef7d57'], r: ['🔥', '#ffcd75'], s: ['👟', '#73eff7'] };
let map, bombs, fires, pups, ents, state, wins, round, endT, two = false, np = 1;
const P2 = K.p2, P3 = K.p3;
const at = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH) ? 1 : map[y * GW + x];
const bombAt = (x, y) => bombs.find(b => b.x === x && b.y === y);
const solid = (x, y) => at(x, y) !== 0 || !!bombAt(x, y);
function newRound() {
  map = new Uint8Array(GW * GH);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    if (x === 0 || y === 0 || x === GW - 1 || y === GH - 1 || (x % 2 === 0 && y % 2 === 0)) map[y * GW + x] = 1;
    else if (Math.random() < 0.62) map[y * GW + x] = 2;
  }
  const corners = [[1, 1], [GW - 2, GH - 2], [GW - 2, 1], [1, GH - 2]];
  for (const [cx, cy] of corners) for (const [ox, oy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = cx + ox, y = cy + oy; if (at(x, y) === 2) map[y * GW + x] = 0; }
  bombs = []; fires = []; pups = [];
  ents = corners.map(([x, y], i) => ({ i, x, y, px: x, py: y, tx: x, ty: y, alive: true, bombs: 1, range: 2, speed: 3.6, ai: i >= np, wander: 0, think: 0, dir: 1 }));
  state = 'play'; endT = 0; R.clearParts();
  K.msg('RONDA ' + round, 'Gana quien quede en pie', 1400);
}
function start(dos) { if (dos !== undefined) { np = dos === true ? 2 : dos ? dos : 1; two = np > 1; } NAMES[0] = two ? 'J1' : 'TÚ'; NAMES[1] = np > 1 ? 'J2' : 'ROJO'; NAMES[2] = np > 2 ? 'J3' : 'VERDE'; wins = [0, 0, 0, 0]; round = 1; newRound(); R.music([[196, 247, 294], [220, 277, 330], [175, 220, 262], [196, 247, 294]], 150, 'square'); }
// ---- bombas y fuego ----
function placeBomb(e) {
  if (bombs.filter(b => b.o === e).length >= e.bombs || bombAt(e.tx, e.ty)) return false;
  bombs.push({ x: e.tx, y: e.ty, t: 2.3, o: e, r: e.range }); K.sfx('move'); return true;
}
function blastTiles(b) {
  const out = [[b.x, b.y]];
  for (let d = 0; d < 4; d++) for (let k = 1; k <= b.r; k++) { const x = b.x + DX[d] * k, y = b.y + DY[d] * k, t = at(x, y); if (t === 1) break; out.push([x, y]); if (t === 2) break; }
  return out;
}
function explode(b) {
  bombs.splice(bombs.indexOf(b), 1); K.sfx('boom'); R.shake(0.15, 2);
  for (const [x, y] of blastTiles(b)) {
    fires.push({ x, y, t: 0.5 });
    if (at(x, y) === 2) { map[y * GW + x] = 0; R.puff(OX + x * T + 7, OY + y * T + 7, 6, ['#7a4a2a', '#c79a6b'], 40, 0.4); if (Math.random() < 0.32) pups.push({ x, y, k: R.pick(['b', 'r', 's']), safe: 0.5 }); }
    const ob = bombAt(x, y); if (ob) ob.t = Math.min(ob.t, 0.05);
    pups = pups.filter(p => !(p.x === x && p.y === y && p.safe <= 0));
  }
}
// mapa de peligro: segundos hasta que explote cada casilla (Infinity = segura)
function danger(extra) {
  const d = new Float32Array(GW * GH).fill(Infinity), list = extra ? [...bombs, extra] : bombs;
  for (const f of fires) d[f.y * GW + f.x] = 0;
  for (const b of list) for (const [x, y] of blastTiles(b)) d[y * GW + x] = Math.min(d[y * GW + x], b.t);
  return d;
}
// ---- IA: búsqueda en anchura por el laberinto ----
function bfs(e, goal, dz, maxD) {
  const seen = new Int16Array(GW * GH).fill(-1), q = [[e.tx, e.ty, 0, -1]]; seen[e.ty * GW + e.tx] = 9;
  while (q.length) {
    const [x, y, n, first] = q.shift(); if (n > 0 && goal(x, y, n)) return { first, n, x, y };
    if (n >= (maxD || 20)) continue;
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d], k = ny * GW + nx; if (seen[k] >= 0 || solid(nx, ny)) continue;
      if (dz && dz[k] <= (n + 1) / e.speed + 0.15) continue; seen[k] = d; q.push([nx, ny, n + 1, first < 0 ? d : first]);
    }
  }
  return null;
}
function aiThink(e) {
  const dz = danger(), here = dz[e.ty * GW + e.tx];
  if (here < Infinity) { const r = bfs(e, (x, y) => dz[y * GW + x] === Infinity, dz, 12) || bfs(e, (x, y) => dz[y * GW + x] === Infinity, null, 12); return r ? r.first : -1; }
  // ¿poner bomba? si hay ladrillo al lado o un rival en línea, y se puede escapar
  let worth = false;
  for (let d = 0; d < 4; d++) if (at(e.tx + DX[d], e.ty + DY[d]) === 2) worth = true;
  const fake = { x: e.tx, y: e.ty, t: 2.3, r: e.range };
  for (const o of ents) if (o !== e && o.alive && blastTiles(fake).some(([x, y]) => x === o.tx && y === o.ty)) worth = true;
  if (worth && Math.random() < 0.85) {
    const dz2 = danger(fake);
    if (bfs(e, (x, y) => dz2[y * GW + x] === Infinity, dz2, 8)) { placeBomb(e); const dz3 = danger(); const r = bfs(e, (x, y) => dz3[y * GW + x] === Infinity, dz3, 8); return r ? r.first : -1; }
  }
  // objetivo: mejora > rival cercano > ladrillo
  let r = bfs(e, (x, y) => pups.some(p => p.x === x && p.y === y), dz, 10);
  if (!r && Math.random() < 0.5) r = bfs(e, (x, y) => ents.some(o => o !== e && o.alive && Math.abs(o.tx - x) + Math.abs(o.ty - y) <= 1), dz, 16);
  if (!r) r = bfs(e, (x, y) => { for (let d = 0; d < 4; d++) if (at(x + DX[d], y + DY[d]) === 2) return true; return false; }, dz, 20);
  if (r) return r.first;
  const opts = [0, 1, 2, 3].filter(d => !solid(e.tx + DX[d], e.ty + DY[d]) && dz[(e.ty + DY[d]) * GW + e.tx + DX[d]] === Infinity); return opts.length ? R.pick(opts) : -1;
}
// ---- movimiento por casillas ----
function stepEnt(e, want, dt) {
  const atTile = e.px === e.tx && e.py === e.ty;
  if (atTile && want >= 0) { const nx = e.tx + DX[want], ny = e.ty + DY[want]; if (!solid(nx, ny)) { e.tx = nx; e.ty = ny; e.dir = want; } }
  const mv = e.speed * dt;
  if (e.px !== e.tx) e.px += Math.sign(e.tx - e.px) * Math.min(mv, Math.abs(e.tx - e.px));
  if (e.py !== e.ty) e.py += Math.sign(e.ty - e.py) * Math.min(mv, Math.abs(e.ty - e.py));
}
function update(dt) {
  if (state === 'over') { endT -= dt; return; }
  if (state !== 'play') return;
  const I = K.input;
  for (const e of ents) {
    if (!e.alive) continue;
    let want = -1;
    if (!e.ai) {
      const C = e.i === 1 ? P2 : e.i === 2 ? P3 : { lx: I.lx, ly: I.ly, hit: K.hit };
      if (Math.abs(C.lx) > 0.4 || Math.abs(C.ly) > 0.4) want = Math.abs(C.lx) > Math.abs(C.ly) ? (C.lx > 0 ? 0 : 2) : (C.ly > 0 ? 1 : 3);
      if (C.hit('a') || C.hit('x')) placeBomb(e);
    } else {
      e.think -= dt; if (e.px === e.tx && e.py === e.ty && e.think <= 0) { e.next = aiThink(e); e.think = 0.05; }
      want = e.next != null ? e.next : -1; if (e.px === e.tx && e.py === e.ty) e.next = -1, want = want;
    }
    stepEnt(e, want, dt);
    for (const p of pups) if (p.x === e.tx && p.y === e.ty && Math.abs(e.px - e.tx) < 0.5 && Math.abs(e.py - e.ty) < 0.5) { p.got = true; if (p.k === 'b') e.bombs = Math.min(6, e.bombs + 1); if (p.k === 'r') e.range = Math.min(8, e.range + 1); if (p.k === 's') e.speed = Math.min(6, e.speed + 0.6); if (!e.ai) K.sfx('pickup'); }
  }
  pups = pups.filter(p => !p.got); for (const p of pups) p.safe -= dt;
  for (const b of bombs.slice()) { b.t -= dt; if (b.t <= 0 && bombs.includes(b)) explode(b); }
  for (const f of fires) f.t -= dt; fires = fires.filter(f => f.t > 0);
  for (const e of ents) if (e.alive && fires.some(f => f.x === Math.round(e.px) && f.y === Math.round(e.py))) { e.alive = false; R.puff(OX + e.px * T + 7, OY + e.py * T + 7, 20, [COLS[e.i], '#fff'], 70, 0.6); K.sfx(e.ai ? 'hit' : 'lose'); }
  const alive = ents.filter(e => e.alive);
  if (!ents[0].alive && alive.length > 1) { endT += dt; if (endT < 8) return; }   // te han eliminado: los robots siguen un rato
  if (alive.length <= 1 || endT >= 8) {
    const w = alive.length === 1 ? alive[0] : alive.length ? R.pick(alive) : null; if (w) wins[w.i]++;
    S.rounds++; K.save(SAVE, S);
    if (w && wins[w.i] >= 2) { state = 'over'; S.games++; if (w.i === 0) S.wins++; K.save(SAVE, S); K.stopMusic(); K.sfx(w.i === 0 ? 'win' : 'lose');
      setTimeout(() => K.menu({ title: w.i === 0 ? '¡HAS GANADO!' : `GANA ${NAMES[w.i]}`, color: w.i === 0 ? '#a7f070' : COLS[w.i], html: `Victorias: ${wins.map((v, i) => NAMES[i] + ' ' + v).join(' · ')}<br>Partidas ganadas en total: <b>${S.wins}</b>`, items: [{ t: 'Otra partida', fn: () => start() }, { t: 'Menú', fn: title }] }), 900); return; }
    state = 'pause'; K.msg(w ? (w.i === 0 ? '¡RONDA PARA TI!' : `Ronda para ${NAMES[w.i]}`) : 'EMPATE', wins.map((v, i) => NAMES[i] + ' ' + v).join(' · '), 1600);
    setTimeout(() => { round++; newRound(); }, 1800);
  }
}
function draw() {
  const sh = R.shakeOff(), ox = OX + sh.x, oy = OY + sh.y;
  R.clear('#1a1c2c');
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const t = map[y * GW + x], X = ox + x * T, Y = oy + y * T;
    if (t === 1) { R.rect(X, Y, T, T, '#566c86'); R.rect(X, Y, T, 2, '#94b0c2'); R.rect(X, Y + T - 2, T, 2, '#333c57'); }
    else if (t === 2) { R.rect(X, Y, T, T, '#7a4a2a'); R.rect(X + 1, Y + 1, T - 2, 5, '#c79a6b'); R.rect(X + 1, Y + 7, 5, 6, '#c79a6b'); R.rect(X + 7, Y + 7, 6, 6, '#a5713f'); }
    else R.rect(X, Y, T, T, (x + y) % 2 ? '#257179' : '#23696f');
  }
  for (const p of pups) { R.rect(ox + p.x * T + 1, oy + p.y * T + 1, T - 2, T - 2, PW[p.k][1]); R.text(p.k === 'b' ? 'B' : p.k === 'r' ? '+' : 'S', ox + p.x * T + 7, oy + p.y * T + 4, '#1a1c2c', { align: 'center' }); }
  for (const b of bombs) { const s = BOMB[(R.frame >> (b.t < 0.8 ? 2 : 4)) % 2]; R.draw(s, ox + b.x * T + 3, oy + b.y * T + 3); }
  for (const f of fires) { R.rect(ox + f.x * T, oy + f.y * T, T, T, f.t > 0.25 ? '#ffcd75' : '#ef7d57'); R.rect(ox + f.x * T + 4, oy + f.y * T + 4, T - 8, T - 8, '#fff'); }
  for (const e of ents) if (e.alive) { R.rect(ox + e.px * T + 3, oy + e.py * T + 11, 8, 2, 'rgba(0,0,0,.3)'); R.draw(GUY[e.i], ox + e.px * T + 3, oy + e.py * T + 3 - ((R.frame >> 3) % 2 && (e.px !== e.tx || e.py !== e.ty) ? 1 : 0)); }
  R.drawParts(-sh.x, -sh.y);
  // marcador
  ents.forEach((e, i) => { const x = 8 + i * 78; R.rect(x, 4, 6, 6, COLS[i]); R.text(`${NAMES[i]} ${'★'.repeat(wins[i] || 0)}`, x + 9, 5, e.alive ? '#fff' : '#566c86'); });
  const me = ents[0]; R.text(`BOMBAS ${me.bombs} · ALCANCE ${me.range} · VELOCIDAD ${me.speed.toFixed(1)}`, R.W / 2, R.H - 8, '#c2d3e0', { align: 'center' });
}
function title() {
  K.onJoin = () => { if (K.menuOpen && (typeof state === 'undefined' || state === 'menu' || state === 'title')) title(); };
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'BOMBAS PIXEL', color: '#ef7d57', sub: 'Pon bombas, rompe ladrillos, coge mejoras y sé el último en pie contra 3 robots.', html: `Partidas ganadas <b>${S.wins}</b>`,
    items: [...(K.local.n > 1 ? [{ t: '👥 ' + K.local.n + ' jugadores en esta consola', fn: () => start(K.local.n) }] : []), ...(P2.on ? [{ t: '🌐 Partida online (2 jugadores)', fn: () => start(true) }] : []), { t: 'Jugar', fn: () => start(false) }, { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS ✚', 'Moverse'], ['✕ □', 'Poner bomba'], ['START', 'Pausa']]) + '<br>Mejoras: <b>B</b> más bombas · <b>+</b> más alcance · <b>S</b> más velocidad', items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#ef7d57', () => start(), [{ t: 'Menú', fn: title }]);
wins = [0, 0, 0, 0]; round = 1; newRound(); state = 'menu';
R.loop(update, draw); title();
