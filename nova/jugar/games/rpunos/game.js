// PUÑOS PIXEL · beat 'em up de calle contra robots de chatarra (NOVA RETRO)
R.init();
const SAVE = 'rpunosSave', S = K.load(SAVE, { games: 0, best: 0, wins: 0, kos: 0 });
const TOP = 112, FLOOR = 172, ZONE = 320; // franja de suelo por la que se camina y ancho de cada zona
// ---- sprites ----
const heroRows = (pose) => ({
  idle: ['...kkk...', '..khhhk..', '..kssek..', '..kssk...', '.krrrrk..', 'kerrrrsk.', '.krrrrk..', '..kbbk...', '..kbkbk..', '..kk.kk..'],
  walk: ['...kkk...', '..khhhk..', '..kssek..', '..kssk...', '.krrrrk..', 'kerrrrsk.', '.krrrrk..', '..kbbk...', '.kbk.kbk.', '.kk...kk.'],
  punch: ['...kkk....', '..khhhk...', '..kssek...', '..kssk....', '.krrrrkkk.', '.krrrrssss', '.krrrrkkk.', '..kbbk....', '..kbkbk...', '..kk.kk...'],
  kick: ['...kkk....', '..khhhk...', '..kssek...', '..kssk....', '.krrrrk...', 'kerrrrk...', '.krrrrkkkk', '..kbbbbbbk', '..kbk.....', '..kk......'],
  hurt: ['.........', '....kkk..', '...khhhk.', '...kssek.', '..krrrrk.', '.krrrrrk.', '..krrrk..', '..kbbk...', '.kbk.kbk.', '.kk...kk.'],
})[pose];
const HP = { k: '#0b0b16', h: '#7a4a2a', s: '#e8b796', e: '#1a1c2c', r: '#3b5dc9', b: '#333c57' };
const POSES = ['idle', 'walk', 'punch', 'kick', 'hurt'];
const HERO = {}; POSES.forEach(p => { const c = R.spr(heroRows(p), HP, 2); HERO[p] = [c, R.flip(c)]; });
const botRows = ['..kkkk..', '.kmmmmk.', '.kmyymk.', '.kmmmmk.', 'kmmmmmmk', 'mkmmmmkm', '.kmmmmk.', '.kmkkmk.', '.km..mk.', 'kk....kk'];
const BOTC = [['#94b0c2', '#ff4040'], ['#ef7d57', '#ffcd75'], ['#5d275d', '#73eff7'], ['#38b764', '#ff77a8']];
const BOT = BOTC.map(([m, y]) => { const c = R.spr(botRows, { k: '#0b0b16', m, y }, 2); return [c, R.flip(c)]; });
const BIG = (() => { const c = R.spr(botRows, { k: '#0b0b16', m: '#b13e53', y: '#ffcd75' }, 3); return [c, R.flip(c)]; })();
const FOOD = [R.spr(['.kk.', 'kyyk', 'kyyk', '.kk.'], { k: '#7a4a2a', y: '#ffcd75' }, 2), R.spr(['..g.', '.krk', 'krrk', '.kk.'], { k: '#5d275d', r: '#e83a3a', g: '#38b764' }, 2)];
// ---- fondo de ciudad (una tira larga) ----
const LEN = ZONE * 7;
const city = R.buffer(LEN, R.H, g => {
  const sky = g.createLinearGradient(0, 0, 0, TOP); sky.addColorStop(0, '#29366f'); sky.addColorStop(1, '#ef7d57'); g.fillStyle = sky; g.fillRect(0, 0, LEN, TOP);
  for (let x = 0; x < LEN; x += 18 + (x * 7 % 23)) { const h = 30 + (x * 13 % 50); g.fillStyle = '#1a1c2c'; g.fillRect(x, TOP - h - 20, 22, h + 20); g.fillStyle = '#ffcd75'; for (let y = TOP - h - 14; y < TOP - 22; y += 7) for (let wx = x + 3; wx < x + 19; wx += 6) if ((wx * y) % 5) g.fillRect(wx, y, 2, 3); }
  for (let x = 0; x < LEN; x += 64) { const c = ['#566c86', '#7a4a2a', '#257179', '#5d275d'][(x / 64) % 4]; g.fillStyle = c; g.fillRect(x, TOP - 46, 64, 46); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, TOP - 46, 64, 4); g.fillStyle = '#c2d3e0'; g.fillRect(x + 8, TOP - 34, 14, 12); g.fillRect(x + 40, TOP - 34, 14, 12); g.fillStyle = '#333c57'; g.fillRect(x + 26, TOP - 26, 10, 26); }
  g.fillStyle = '#94b0c2'; g.fillRect(0, TOP, LEN, 6); g.fillStyle = '#566c86'; g.fillRect(0, TOP + 6, LEN, R.H);
  g.fillStyle = '#4b5d78'; for (let x = 0; x < LEN; x += 32) g.fillRect(x, TOP + 6, 1, R.H);
  g.fillStyle = '#ffcd75'; for (let x = 0; x < LEN; x += 40) g.fillRect(x + 10, 150, 18, 2);
});
let me, foes, items, camX, zone, state, waveLeft, go, combo, comboT, score, stage;
function start() { me = { x: 40, y: 140, z: 0, vz: 0, f: 0, hp: 100, face: 1, atk: 0, pose: 'idle', inv: 0, hitT: 0, lives: 3 }; foes = []; items = []; camX = 0; zone = 0; stage = 1; score = 0; combo = 0; state = 'play'; go = 0; R.clearParts(); spawnZone(); R.music([[220, 262, 330], [196, 247, 294], [175, 220, 262], [196, 247, 294]], 150, 'square'); K.msg('ZONA 1', '✕ puñetazo · □ patada · △ saltar', 1500); }
function spawnZone() {
  const n = zone === 6 ? 0 : 3 + zone + (stage - 1) * 2; waveLeft = n; const boss = zone === 6;
  for (let i = 0; i < (boss ? 1 : Math.min(4, n)); i++) addFoe(boss);
}
function addFoe(boss) {
  waveLeft -= boss ? 0 : 1; const side = Math.random() < 0.7 ? 1 : -1;
  const t = Math.min(3, Math.random() * (1 + zone * 0.6) | 0);
  foes.push({ x: camX + (side > 0 ? R.W + 10 : -10), y: TOP + 12 + Math.random() * (FLOOR - TOP - 14), t, boss, hp: boss ? 40 + stage * 15 : 3 + t * 2 + stage, max: boss ? 40 + stage * 15 : 3 + t * 2 + stage, face: -side, cd: 1 + Math.random(), hurt: 0, f: 0, kb: 0, sp: boss ? 26 : 30 + t * 6 });
}
function hitFoes(range, dmg, kb) {
  let any = false;
  for (const e of foes) {
    const w = e.boss ? 20 : 12; if (e.hurt > 0.15) continue;
    if (Math.abs(e.y - me.y) < 10 && (e.x - me.x) * me.face > -4 && Math.abs(e.x - me.x) < range + w) {
      e.hp -= dmg; e.hurt = 0.3; e.kb = me.face * kb * (e.boss ? 0.3 : 1); any = true; combo++; comboT = 1.2; score += 10 * combo;
      R.puff(e.x - me.face * 4, e.y - 14, 5, ['#ffcd75', '#fff'], 50, 0.25); R.shake(0.08, 2);
      if (e.hp <= 0) { e.dead = true; S.kos++; score += e.boss ? 1000 : 100; R.puff(e.x, e.y - 8, e.boss ? 40 : 14, ['#94b0c2', '#566c86', '#ffcd75'], 80, 0.6); K.sfx('boom'); if (Math.random() < 0.25) items.push({ x: e.x, y: e.y, t: Math.random() * 2 | 0 }); }
    }
  }
  K.sfx(any ? 'hit' : 'swing');
}
function update(dt) {
  if (state !== 'play') return;
  const I = K.input; comboT -= dt; if (comboT <= 0) combo = 0;
  me.inv -= dt; me.hitT -= dt; me.atk -= dt;
  if (me.hitT > 0) me.pose = 'hurt';
  else {
    if (me.atk <= 0) {
      const sp = 58; me.x += I.lx * sp * dt; me.y += I.ly * sp * 0.6 * dt; if (Math.abs(I.lx) > 0.2) me.face = Math.sign(I.lx);
      me.pose = Math.hypot(I.lx, I.ly) > 0.2 ? 'walk' : 'idle'; me.f += dt * 8;
      if (K.hit('a')) { me.atk = 0.22; me.pose = 'punch'; hitFoes(18, 1, 12); }
      else if (K.hit('x')) { me.atk = 0.38; me.pose = 'kick'; hitFoes(24, 2, 45); }
      if (K.hit('y') && me.z === 0) { me.vz = 150; K.sfx('swing'); }
    }
  }
  me.vz -= 420 * dt; me.z = Math.max(0, me.z + me.vz * dt); if (me.z === 0) me.vz = 0;
  const minX = camX + 8, maxX = foes.length || waveLeft > 0 ? camX + R.W - 8 : camX + R.W + 400;
  me.x = K.clamp(me.x, minX, Math.min(maxX, LEN - 10)); me.y = K.clamp(me.y, TOP + 10, FLOOR);
  // enemigos
  for (const e of foes) {
    e.hurt -= dt; e.cd -= dt; e.x += e.kb * dt; e.kb *= 1 - 6 * dt; e.f += dt * 6;
    if (e.hurt > 0) continue;
    const dx = me.x - e.x, dy = me.y - e.y; e.face = Math.sign(dx) || 1;
    const want = e.boss ? 28 : 17;
    if (Math.abs(dx) > want || Math.abs(dy) > 4) { e.x += Math.sign(dx) * Math.min(Math.abs(dx) - want + 2, e.sp * dt) * (Math.abs(dx) > want ? 1 : 0); e.y += Math.sign(dy) * Math.min(Math.abs(dy), e.sp * 0.6 * dt); }
    else if (e.cd <= 0) {
      e.cd = (e.boss ? 1.1 : 1.6) - Math.min(0.8, zone * 0.08 + stage * 0.1) + Math.random() * 0.5; e.swing = 0.25;
      if (me.inv <= 0 && me.z < 10) { const dmg = e.boss ? 14 : 6 + e.t * 2; me.hp -= dmg; me.inv = 0.8; me.hitT = 0.3; me.x -= Math.sign(dx) * -10; K.sfx('hurt'); R.shake(0.2, 3); R.doFlash(0.08); combo = 0; }
    }
    if (e.swing) e.swing -= dt;
  }
  foes = foes.filter(e => !e.dead);
  if (foes.length < Math.min(4, 2 + zone) && waveLeft > 0) addFoe(false);
  for (const it of items) if (!it.got && Math.abs(it.x - me.x) < 8 && Math.abs(it.y - me.y) < 8) { it.got = true; me.hp = Math.min(100, me.hp + (it.t ? 35 : 15)); K.sfx('pickup'); }
  items = items.filter(i => !i.got);
  if (me.hp <= 0) {
    me.lives--; R.puff(me.x, me.y - 8, 20, '#e8b796', 60, 0.5);
    if (me.lives < 0) return gameOver(false);
    me.hp = 100; me.inv = 2; K.msg('¡ARRIBA!', `Vidas: ${me.lives}`, 1200);
  }
  // zona despejada: avanza
  if (!foes.length && waveLeft <= 0) {
    if (zone === 6) return gameOver(true);
    go += dt; const target = (zone + 1) * ZONE;
    if (me.x > camX + R.W * 0.6) camX = Math.min(target, camX + 90 * dt);
    if (camX >= target) { zone++; go = 0; spawnZone(); K.msg(zone === 6 ? '¡JEFE: MEGA CHATARRA!' : 'ZONA ' + (zone + 1), '', 1300); if (zone === 6) K.sfx('boom'); }
  }
  if (score > S.best) S.best = score;
}
function gameOver(win) {
  state = 'end'; S.games++; if (win) S.wins++; K.save(SAVE, S); K.stopMusic(); K.sfx(win ? 'win' : 'lose');
  K.menu({ title: win ? '¡CIUDAD SALVADA!' : 'FIN DE LA PARTIDA', color: win ? '#a7f070' : '#ff77a8', html: `Puntos <b>${score}</b> · Récord <b>${S.best}</b>`, items: [{ t: win ? 'Jugar más difícil' : 'Otra vez', fn: () => { const st = win ? stage + 1 : 1; start(); stage = st; } }, { t: 'Menú', fn: title }] });
}
function draw() {
  const sh = R.shakeOff(), cx = Math.round(camX) - sh.x;
  R.clear('#1a1c2c'); R.blitView(city, cx, -sh.y);
  for (const it of items) R.draw(FOOD[it.t], it.x - cx - 4, it.y - 8);
  const ents = [...foes.map(e => ({ e, y: e.y })), { me: 1, y: me.y }].sort((a, b) => a.y - b.y);
  for (const o of ents) {
    if (o.me) {
      if (me.inv > 0 && R.frame % 6 < 3 && me.hitT <= 0) continue;
      const pose = me.pose === 'walk' && (me.f | 0) % 2 ? 'walk' : me.pose === 'walk' ? 'idle' : me.pose;
      R.rect(me.x - cx - 7, me.y - 1, 14, 3, 'rgba(0,0,0,.35)'); const sp = HERO[pose][me.face < 0 ? 1 : 0]; R.draw(sp, me.x - cx - (me.face < 0 ? sp.width - 9 : 9), me.y - sp.height - me.z);
    } else {
      const e = o.e, sp = e.boss ? BIG : BOT[e.t], s = sp[e.face < 0 ? 1 : 0];
      R.rect(e.x - cx - s.width / 2, e.y, s.width, 2, 'rgba(0,0,0,.35)');
      const bob = (e.f | 0) % 2 && !e.hurt ? 1 : 0; R.draw(e.hurt > 0 ? R.tint(s, '#fff') : s, e.x - cx - s.width / 2 + (e.swing > 0 ? e.face * 3 : 0), e.y - s.height + bob);
      if (e.boss) R.bar(e.x - cx - 16, e.y - s.height - 6, 32, 4, e.hp / e.max, '#ff77a8');
    }
  }
  R.drawParts(cx, 0);
  // HUD
  R.text('TONI', 4, 4, '#fff', { shadow: true }); R.bar(24, 4, 60, 6, me.hp / 100, me.hp > 30 ? '#a7f070' : '#e83a3a'); R.text('♥' + Math.max(0, me.lives), 88, 4, '#ff77a8', { shadow: true });
  R.text(String(score).padStart(6, '0'), R.W - 4, 4, '#ffcd75', { align: 'right', shadow: true });
  R.text(`ZONA ${zone + 1}/7`, R.W / 2, 4, '#c2d3e0', { align: 'center', shadow: true });
  if (combo > 1) R.text(combo + ' GOLPES', 4, 14, '#ffcd75', { shadow: true, scale: 1 });
  if (!foes.length && waveLeft <= 0 && zone < 6 && R.frame % 40 < 26) R.text('¡ADELANTE! →', R.W - 8, 70, '#fff', { align: 'right', scale: 2, shadow: true });
}
function title() {
  state = 'menu'; K.stopMusic();
  K.menu({ title: 'PUÑOS PIXEL', color: '#ef7d57', sub: 'Unos robots de chatarra han invadido la ciudad. ¡Recorre las 7 zonas y derrota al jefe!', html: `Récord <b>${S.best}</b> · Robots derrotados <b>${S.kos}</b>`,
    items: [{ t: 'Jugar', fn: start }, { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS', 'Moverse'], ['✕', 'Puñetazo (combo)'], ['□', 'Patada fuerte'], ['△', 'Saltar'], ['START', 'Pausa']]), items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#ef7d57', start, [{ t: 'Menú', fn: title }]);
me = { x: 40, y: 140, z: 0, f: 0, hp: 100, face: 1, pose: 'idle', inv: 0, hitT: 0, lives: 3 }; foes = []; items = []; camX = 0; zone = 0; score = 0; combo = 0; comboT = 0; state = 'menu'; waveLeft = 0;
R.loop(update, draw); title();
