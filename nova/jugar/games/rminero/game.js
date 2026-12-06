// MINERO PIXEL · excava hacia abajo, coge minerales, véndelos y mejora tu taladro (NOVA RETRO)
R.init();
const SAVE = 'rmineroSave', S = K.load(SAVE, { money: 0, depth: 0, drill: 1, tank: 1, bag: 1, best: 0 });
const T = 10, MW = 32, MH = 220, SURF = 6;
// 0 aire · 1 tierra · 2 roca · 3 carbón · 4 hierro · 5 oro · 6 diamante · 7 rubí · 8 piedra dura · 9 lava
const ORE = { 3: ['CARBÓN', 5, '#333c57'], 4: ['HIERRO', 15, '#c79a6b'], 5: ['ORO', 40, '#ffcd75'], 6: ['DIAMANTE', 120, '#73eff7'], 7: ['RUBÍ', 300, '#e83a3a'] };
let map, me, cam, bag, fuel, state, buf, dirty, shopOpen;
function gen() {
  map = new Uint8Array(MW * MH);
  for (let y = SURF; y < MH; y++) for (let x = 0; x < MW; x++) {
    const d = y - SURF, r = Math.random(); let t = d < 3 ? 1 : r < 0.12 + d * 0.0012 ? 2 : 1;
    if (d > 2 && r > 0.88) t = 3; if (d > 15 && r > 0.93) t = 4; if (d > 45 && r > 0.955) t = 5; if (d > 90 && r > 0.975) t = 6; if (d > 150 && r > 0.988) t = 7;
    if (d > 60 && Math.random() < 0.03 + d * 0.0002) t = 8; if (d > 80 && Math.random() < 0.012) t = 9;
    map[y * MW + x] = t;
  }
}
const at = (x, y) => (x < 0 || x >= MW || y >= MH) ? 8 : y < 0 ? 0 : map[y * MW + x];
const COL = { 1: ['#7a4a2a', '#8f5a34'], 2: ['#566c86', '#4b5d78'], 8: ['#333c57', '#29366f'], 9: ['#ef7d57', '#e83a3a'] };
function redraw() {
  buf = R.buffer(MW * T, MH * T, g => {
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const t = map[y * MW + x], X = x * T, Y = y * T; if (!t) { g.fillStyle = y < SURF ? 'rgba(0,0,0,0)' : '#1a1210'; if (y >= SURF) g.fillRect(X, Y, T, T); continue; }
      const base = ORE[t] ? COL[1] : COL[t]; g.fillStyle = base[0]; g.fillRect(X, Y, T, T); g.fillStyle = base[1]; g.fillRect(X + ((x * 7 + y) % 6), Y + ((x + y * 3) % 6), 3, 2);
      if (ORE[t]) { g.fillStyle = ORE[t][2]; g.fillRect(X + 2, Y + 2, 3, 3); g.fillRect(X + 5, Y + 5, 3, 3); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(X + 2, Y + 2, 1, 1); }
      if (t === 9) { g.fillStyle = '#ffcd75'; g.fillRect(X + 3, Y + 3, 3, 2); }
    }
  }); dirty = false;
}
const cap = () => 8 + S.bag * 6, tankMax = () => 60 + S.tank * 40, drillPow = () => S.drill;
function start() { gen(); me = { x: 4 * T, y: (SURF - 1) * T, vx: 0, vy: 0, dig: null, face: 1, hp: 100 }; cam = 0; bag = []; fuel = tankMax(); state = 'play'; shopOpen = false; redraw(); R.clearParts(); R.music([[196, 247, 294], [175, 220, 262], [165, 196, 247], [175, 220, 262]], 100, 'triangle'); }
function update(dt) {
  if (state !== 'play') return;
  const I = K.input, tx = Math.floor((me.x + 4) / T), ty = Math.floor((me.y + 4) / T);
  const onSurface = ty < SURF;
  if (onSurface && me.x < 3 * T && !shopOpen && Math.abs(I.lx) < 0.3) { openShop(); return; }
  fuel -= dt * (me.dig ? 1.6 : Math.abs(I.lx) + Math.abs(I.ly) > 0.2 ? 0.6 : 0.15) * (onSurface ? 0 : 1);
  if (fuel <= 0) return lost('¡Sin combustible!');
  if (me.dig) {
    me.dig.t -= dt * (1 + drillPow() * 0.6) ; me.x += (me.dig.x * T - me.x) * Math.min(1, dt * 10); me.y += (me.dig.y * T - me.y) * Math.min(1, dt * 10);
    if (R.frame % 4 === 0) R.puff(me.dig.x * T + 5, me.dig.y * T + 5, 1, COL[1][0], 30, 0.3);
    if (me.dig.t <= 0) { const t = at(me.dig.x, me.dig.y); if (ORE[t]) { if (bag.length < cap()) { bag.push(t); K.sfx('coin'); } else K.msg('MOCHILA LLENA', 'Sube a vender', 900); } if (t === 9) { me.hp -= 40; K.sfx('hurt'); R.shake(0.3, 3); if (me.hp <= 0) return lost('¡Te has quemado con la lava!'); } map[me.dig.y * MW + me.dig.x] = 0; { const g = buf.getContext('2d'); g.fillStyle = '#1a1210'; g.fillRect(me.dig.x * T, me.dig.y * T, T, T); } me.x = me.dig.x * T; me.y = me.dig.y * T; me.dig = null; }
    return;
  }
  // moverse / volar
  const fly = (I.ly < -0.4 || K.held('a')) && fuel > 0;
  me.vx = I.lx * 50; if (Math.abs(I.lx) > 0.2) me.face = Math.sign(I.lx);
  me.vy = fly ? Math.max(me.vy - 220 * dt, -55) : Math.min(me.vy + 260 * dt, 120);
  if (fly) { fuel -= dt * 0.8; if (R.frame % 3 === 0) R.puff(me.x + 4, me.y + 9, 1, '#ffcd75', 20, 0.3, 40); }
  const solid = (x, y) => at(Math.floor(x / T), Math.floor(y / T)) !== 0;
  let nx = me.x + me.vx * dt; if (!solid(nx + 1, me.y + 1) && !solid(nx + 8, me.y + 1) && !solid(nx + 1, me.y + 8) && !solid(nx + 8, me.y + 8)) me.x = nx;
  else if (Math.abs(I.lx) > 0.5 && solid(me.x + 4 + me.face * 6, me.y + 5) && !onSurfaceRow(ty)) startDig(tx + me.face, Math.floor((me.y + 5) / T));
  let ny = me.y + me.vy * dt; if (!solid(me.x + 1, ny + 1) && !solid(me.x + 8, ny + 1) && !solid(me.x + 1, ny + 9) && !solid(me.x + 8, ny + 9)) me.y = ny;
  else { if (me.vy > 110) { me.hp -= 10; K.sfx('hurt'); } me.vy = 0; me.y = Math.round(me.y / T) * T; if (I.ly > 0.5) startDig(Math.floor((me.x + 5) / T), Math.floor((me.y + 5) / T) + 1); }
  me.x = K.clamp(me.x, 0, (MW - 1) * T);
  const depth = Math.max(0, Math.floor(me.y / T) - SURF + 1); if (depth > S.depth) S.depth = depth;
  cam += (me.y - 80 - cam) * Math.min(1, dt * 5); cam = K.clamp(cam, -60, MH * T - R.H);
}
function onSurfaceRow(ty) { return ty < SURF - 1; }
function startDig(x, y) { const t = at(x, y); if (!t || y < SURF) return; if (t === 8 && drillPow() < 3) { K.msg('PIEDRA DURA', 'Necesitas taladro nivel 3', 800); return; } me.dig = { x, y, t: t === 2 ? 0.7 : t === 8 ? 1.2 : 0.35 + (ORE[t] ? 0.2 : 0) }; K.tone(90, 0.1, 'sawtooth', 0.03); }
function lost(why) { state = 'end'; bag = []; S.money = Math.floor(S.money * 0.8); K.save(SAVE, S); K.sfx('lose'); K.stopMusic(); K.menu({ title: 'ACCIDENTE', color: '#ff77a8', html: `${why}<br>Pierdes lo que llevabas y el 20 % del dinero.`, items: [{ t: 'Volver a la superficie', fn: start }, { t: 'Menú', fn: title }] }); }
function openShop() {
  shopOpen = true; let earned = 0; for (const t of bag) earned += ORE[t][1]; if (earned) { S.money += earned; K.sfx('win'); } bag = []; fuel = tankMax(); me.hp = 100; if (S.money > S.best) S.best = S.money; K.save(SAVE, S);
  const price = lv => 100 * lv * lv;
  const item = (k, n, desc) => ({ t: `${n} nivel ${S[k] + 1} · $${price(S[k])}`, fn: () => { if (S.money >= price(S[k]) && S[k] < 6) { S.money -= price(S[k]); S[k]++; K.save(SAVE, S); fuel = tankMax(); K.sfx('build'); } else K.sfx('back'); openShop(); } });
  K.menu({ title: 'TIENDA DEL MINERO', color: '#ffcd75', html: `${earned ? `Has vendido por <b>$${earned}</b><br>` : ''}Dinero: <b>$${S.money}</b> · Profundidad récord: <b>${S.depth} m</b>`,
    items: [item('drill', 'Taladro'), item('tank', 'Depósito'), item('bag', 'Mochila'), { t: 'Volver a la mina', fn: () => { me.x = 4 * T; shopOpen = false; } }], back: () => { me.x = 4 * T; shopOpen = false; } });
}
function draw() {
  const sh = R.shakeOff(), cy = Math.round(cam) - sh.y;
  const sky = Math.max(0, Math.min(1, 1 - cam / 400)); R.clear(sky > 0.3 ? '#41a6f6' : '#0b0b16');
  if (cy < SURF * T) { R.rect(0, SURF * T - cy - 30, R.W, 30, '#73eff7'); R.rect(0, SURF * T - cy - 4, R.W, 4, '#38b764'); }
  R.blitView(buf, -sh.x, cy);
  // tienda
  const sy = (SURF - 1) * T - cy - 12; R.rect(2 + sh.x, sy, 24, 22, '#b13e53'); R.rect(2 + sh.x, sy - 4, 24, 5, '#ffcd75'); R.text('$', 14 + sh.x, sy + 6, '#fff', { align: 'center', scale: 2 });
  // minero
  const mx = me.x + sh.x, my = me.y - cy; R.rect(mx, my + 2, 10, 7, '#ffcd75'); R.rect(mx + 1, my + 3, 8, 3, '#3b5dc9'); R.rect(mx + (me.face > 0 ? 6 : 1), my + 3, 3, 2, '#73eff7'); R.rect(mx + 1, my + 9, 3, 1, '#1a1c2c'); R.rect(mx + 6, my + 9, 3, 1, '#1a1c2c');
  if (me.dig) { const dx = me.dig.x * T - me.x, dy = me.dig.y * T - me.y; R.rect(mx + 4 + Math.sign(dx) * 6, my + 4 + Math.sign(dy) * 6, 3, 3, R.frame % 4 < 2 ? '#c2d3e0' : '#94b0c2'); }
  R.drawParts(0, cy);
  // oscuridad en lo profundo
  const dark = K.clamp((me.y / T - 30) / 120, 0, 0.6); if (dark > 0) { R.ctx.fillStyle = `rgba(0,0,0,${dark})`; R.ctx.fillRect(0, 0, R.W, R.H); R.disc(mx + 5, my + 5, 26, 'rgba(255,240,200,.06)'); }
  // HUD
  R.rect(0, 0, R.W, 12, 'rgba(0,0,0,.6)');
  R.text('$' + S.money, 4, 3, '#ffcd75'); R.text(Math.max(0, Math.floor(me.y / T) - SURF + 1) + ' M', 60, 3, '#fff');
  R.text('GASOLINA', 100, 3, '#c2d3e0'); R.bar(140, 3, 50, 6, fuel / tankMax(), fuel < tankMax() * 0.25 ? '#e83a3a' : '#ffcd75');
  R.text('VIDA', 196, 3, '#c2d3e0'); R.bar(216, 3, 30, 6, me.hp / 100, '#a7f070');
  R.text(`${bag.length}/${cap()}`, R.W - 4, 3, bag.length >= cap() ? '#ff77a8' : '#fff', { align: 'right' });
  if (fuel < tankMax() * 0.25 && R.frame % 30 < 18) R.text('¡POCA GASOLINA! SUBE', R.W / 2, 20, '#ff77a8', { align: 'center', shadow: true });
}
function title() {
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'MINERO PIXEL', color: '#ffcd75', sub: 'Excava, coge minerales cada vez más valiosos, vuelve a la tienda a venderlos y mejora tu máquina. ¡Vigila la gasolina!', html: `Dinero <b>$${S.money}</b> · Más hondo <b>${S.depth} m</b>`,
    items: [{ t: 'Jugar', fn: start }, { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS ✚', 'Moverse · excavar hacia un lado o hacia abajo'], ['↑ ✕', 'Volar con el propulsor'], ['START', 'Pausa']]) + '<br>Ve a la tienda ($) de la izquierda para vender y mejorar.', items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#ffcd75', start, [{ t: 'Menú', fn: title }]);
start(); state = 'menu'; R.loop(update, draw); title();
