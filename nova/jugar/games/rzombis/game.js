// ZOMBIS PIXEL · supervivencia por oleadas con tienda entre rondas (NOVA RETRO)
R.init();
const SAVE = 'rzombisSave', S = K.load(SAVE, { best: 0, kills: 0, games: 0 });
const AW = 480, AH = 300;
const heroRots = R.rots(R.spr(['...kkkk.....', '..kssssk....', '.ksbbbbsk...', '.sbbbbbbs.gg', '.sbbbbbbsgggg', '.sbbbbbbs.gg', '.ksbbbbsk...', '..kssssk....', '...kkkk.....'], { k: '#0b0b16', s: '#e8b796', b: '#3b5dc9', g: '#566c86' }), 32);
const ZT = {
  normal: { c: ['#38b764', '#a7f070'], hp: 3, sp: 26, dmg: 10, pts: 10, r: 5 },
  rapido: { c: ['#ef7d57', '#ffcd75'], hp: 2, sp: 48, dmg: 8, pts: 15, r: 4 },
  gordo: { c: ['#5d275d', '#b55df0'], hp: 14, sp: 16, dmg: 25, pts: 40, r: 8 },
  bomba: { c: ['#b13e53', '#ff77a8'], hp: 3, sp: 34, dmg: 30, pts: 25, r: 5 }
};
for (const k in ZT) { const [a, b] = ZT[k].c, r = ZT[k].r; ZT[k].rots = R.rots(R.spr(Array.from({ length: r * 2 + 1 }, (_, y) => Array.from({ length: r * 2 + 3 }, (_, x) => { const dx = x - r, dy = y - r; if (x > r * 2 && Math.abs(dy) > 1 && Math.abs(dy) < r) return 'a'; if (dx * dx + dy * dy <= r * r) return dx > r * 0.3 && Math.abs(dy) === 2 ? 'k' : (dx + dy) % 3 ? 'a' : 'b'; return '.'; }).join('')), { a, b, k: '#0b0b16' }), 16); }
const GUNS = [
  { n: 'PISTOLA', rate: 0.28, dmg: 1, spr: 0.05, pel: 1, cost: 0, snd: 'shot' },
  { n: 'SUBFUSIL', rate: 0.08, dmg: 1, spr: 0.12, pel: 1, cost: 300, snd: 'rifle' },
  { n: 'ESCOPETA', rate: 0.6, dmg: 1, spr: 0.35, pel: 7, cost: 500, snd: 'shotgun' },
  { n: 'LASER', rate: 0.05, dmg: 1.4, spr: 0.02, pel: 1, cost: 1200, snd: 'laser' }
];
let me, zs, bul, drops, wave, toSpawn, spawnT, state, money, kills, cam, owned, gun, ground, crates;

function start() {
  me = { x: AW / 2, y: AH / 2, a: 0, hp: 100, cd: 0, inv: 0 }; zs = []; bul = []; drops = []; wave = 0; money = 0; kills = 0; owned = [true, false, false, false]; gun = 0; state = 'play'; R.clearParts();
  crates = []; for (let i = 0; i < 10; i++) crates.push({ x: 60 + Math.random() * (AW - 120), y: 50 + Math.random() * (AH - 100), w: 14 + (Math.random() * 2 | 0) * 10, h: 12 });
  crates = crates.filter(c => Math.hypot(c.x - AW / 2, c.y - AH / 2) > 40);
  ground = R.buffer(AW, AH, g => {
    for (let y = 0; y < AH; y += 8) for (let x = 0; x < AW; x += 8) { g.fillStyle = ((x + y) / 8) % 2 ? '#333c57' : '#2f374f'; g.fillRect(x, y, 8, 8); }
    g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 300; i++) g.fillRect(Math.random() * AW, Math.random() * AH, 2, 2);
    g.fillStyle = 'rgba(120,20,30,.35)'; for (let i = 0; i < 25; i++) { const x = Math.random() * AW, y = Math.random() * AH; for (let k = 0; k < 6; k++) g.fillRect(x + Math.random() * 10, y + Math.random() * 6, 3, 2); }
    g.fillStyle = '#1a1c2c'; g.fillRect(0, 0, AW, 6); g.fillRect(0, AH - 6, AW, 6); g.fillRect(0, 0, 6, AH); g.fillRect(AW - 6, 0, 6, AH);
    for (const c of crates) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(c.x + 3, c.y + 3, c.w, c.h); g.fillStyle = '#7a4a2a'; g.fillRect(c.x, c.y, c.w, c.h); g.fillStyle = '#c79a6b'; g.fillRect(c.x + 1, c.y + 1, c.w - 2, 2); g.fillRect(c.x + 1, c.y + c.h / 2, c.w - 2, 1); }
  });
  S.games++; K.save(SAVE, S); nextWave();
  R.music([[147, 175, 220], [131, 156, 196], [117, 147, 175], [131, 165, 196]], 112, 'triangle');
}
function nextWave() { wave++; toSpawn = 6 + wave * 4; spawnT = 1.5; K.msg(`RONDA ${wave}`, wave === 1 ? 'Aguanta todo lo que puedas' : '', 1600); K.tone(110, 0.8, 'sawtooth', 0.12, 0, 55); }
function shop() {
  state = 'shop';
  const items = GUNS.map((g, i) => ({ t: owned[i] ? `${g.n}${gun === i ? ' ✓' : ''}` : `${g.n} · $${g.cost}`, fn: () => { if (!owned[i] && money >= g.cost) { money -= g.cost; owned[i] = true; K.sfx('coin'); } if (owned[i]) gun = i; shop(); } }));
  items.push({ t: `Botiquín (+50 vida) · $150`, fn: () => { if (money >= 150 && me.hp < 100) { money -= 150; me.hp = Math.min(100, me.hp + 50); K.sfx('pickup'); } shop(); } });
  items.push({ t: '▶ Siguiente ronda', fn: () => { state = 'play'; nextWave(); } });
  K.menu({ title: 'TIENDA', color: '#a7f070', sub: `Dinero $${money} · Vida ${Math.ceil(me.hp)}`, items });
}
function blocked(x, y, r) { if (x < 6 + r || y < 6 + r || x > AW - 6 - r || y > AH - 6 - r) return true; for (const c of crates) if (x > c.x - r && x < c.x + c.w + r && y > c.y - r && y < c.y + c.h + r) return true; return false; }
function move(o, dx, dy, r) { if (!blocked(o.x + dx, o.y, r)) o.x += dx; if (!blocked(o.x, o.y + dy, r)) o.y += dy; }
function spawnZ() {
  const side = Math.random() * 4 | 0, x = side === 0 ? 10 : side === 1 ? AW - 10 : Math.random() * AW, y = side === 2 ? 10 : side === 3 ? AH - 10 : Math.random() * AH;
  const r = Math.random(), k = wave > 2 && r < 0.12 ? 'gordo' : wave > 1 && r < 0.32 ? 'rapido' : wave > 3 && r < 0.42 ? 'bomba' : 'normal', T = ZT[k];
  zs.push({ k, x, y, hp: T.hp * (1 + wave * 0.08), a: 0, hit: 0, atk: 0 });
}
function hurtMe(d) { if (me.inv > 0) return; me.hp -= d; me.inv = 0.5; R.shake(0.2, 3); K.sfx('hurt'); K.rumble(150, 0.6, 0.3); if (me.hp <= 0) { state = 'over'; S.best = Math.max(S.best, wave); S.kills += kills; K.save(SAVE, S); K.sfx('lose'); setTimeout(() => K.menu({ title: 'TE HAN PILLADO', color: '#ff77a8', sub: `Ronda ${wave} · ${kills} zombis · Récord ronda ${S.best}`, items: [{ t: 'Otra vez', fn: start }, { t: 'Menú', fn: title }] }), 900); } }
function update(dt) {
  if (state !== 'play') return;
  const I = K.input; move(me, I.lx * 80 * dt, I.ly * 80 * dt, 4); me.cd -= dt; me.inv -= dt;
  const am = R.aim(); if (am.on) me.a = Math.atan2(am.y, am.x);
  else { let bd = 150, tg = null; for (const z of zs) { const d = Math.hypot(z.x - me.x, z.y - me.y); if (d < bd) { bd = d; tg = z; } } if (tg) me.a = Math.atan2(tg.y - me.y, tg.x - me.x); else if (Math.hypot(I.lx, I.ly) > 0.2) me.a = Math.atan2(I.ly, I.lx); }
  const G = GUNS[gun];
  if ((K.held('a') || K.held('r2') || am.on) && me.cd <= 0) { me.cd = G.rate; K.sfx(G.snd); for (let p = 0; p < G.pel; p++) { const a = me.a + (Math.random() - 0.5) * G.spr * 2; bul.push({ x: me.x + Math.cos(me.a) * 7, y: me.y + Math.sin(me.a) * 7, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, l: 0.7, d: G.dmg, laser: gun === 3 }); } R.shake(0.04, 1); }
  if (K.hit('y')) { let i = gun; do { i = (i + 1) % GUNS.length; } while (!owned[i]); gun = i; K.sfx('move'); }
  // oleada
  if (toSpawn > 0) { spawnT -= dt; if (spawnT <= 0) { spawnZ(); toSpawn--; spawnT = Math.max(0.25, 1.2 - wave * 0.07); } }
  else if (zs.length === 0) { money += 100 + wave * 20; K.sfx('win'); shop(); return; }
  for (let i = zs.length - 1; i >= 0; i--) {
    const z = zs[i], T = ZT[z.k], d = Math.hypot(me.x - z.x, me.y - z.y); z.a = Math.atan2(me.y - z.y, me.x - z.x); z.hit -= dt;
    move(z, Math.cos(z.a) * T.sp * dt, Math.sin(z.a) * T.sp * dt, T.r);
    for (const o of zs) if (o !== z) { const dx = z.x - o.x, dy = z.y - o.y, dd = Math.hypot(dx, dy); if (dd < T.r + 4 && dd > 0) { z.x += dx / dd * 0.6; z.y += dy / dd * 0.6; } }
    if (d < T.r + 5) { if (z.k === 'bomba') { z.hp = 0; hurtMe(T.dmg); R.puff(z.x, z.y, 25, ['#ef7d57', '#ffcd75', '#b13e53'], 90, 0.6); K.sfx('boom'); } else { z.atk -= dt; if (z.atk <= 0) { z.atk = 0.8; hurtMe(T.dmg); } } }
    if (z.hp <= 0) { zs.splice(i, 1); kills++; money += T.pts; R.puff(z.x, z.y, 10, ['#b13e53', T.c[0]], 50, 0.5); if (Math.random() < 0.06) drops.push({ x: z.x, y: z.y, k: 'hp', l: 12 }); if (Math.random() < 0.08) drops.push({ x: z.x, y: z.y, k: '$', l: 12 }); }
  }
  for (let i = bul.length - 1; i >= 0; i--) { const b = bul[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt; let hit = b.l <= 0 || blocked(b.x, b.y, 0); if (!hit) for (const z of zs) if (Math.abs(z.x - b.x) < ZT[z.k].r + 2 && Math.abs(z.y - b.y) < ZT[z.k].r + 2) { z.hp -= b.d; z.hit = 0.06; move(z, b.vx * 0.012, b.vy * 0.012, ZT[z.k].r); hit = !b.laser; R.puff(b.x, b.y, 2, '#b13e53', 30, 0.2); break; } if (hit) bul.splice(i, 1); }
  for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.l -= dt; if (Math.hypot(d.x - me.x, d.y - me.y) < 10) { if (d.k === 'hp') me.hp = Math.min(100, me.hp + 25); else money += 100; K.sfx('pickup'); drops.splice(i, 1); } else if (d.l <= 0) drops.splice(i, 1); }
}
function draw() {
  const sh = R.shakeOff(), cx = K.clamp(me.x - R.W / 2, 0, AW - R.W) + sh.x, cy = K.clamp(me.y - R.H / 2, 0, AH - R.H) + sh.y;
  R.clear('#000'); R.blitView(ground, cx, cy);
  for (const d of drops) if (d.l > 3 || R.frame % 10 < 6) { if (d.k === 'hp') { R.rect(d.x - 3 - cx, d.y - 3 - cy, 7, 7, '#fff'); R.rect(d.x - cx, d.y - 2 - cy, 1, 5, '#b13e53'); R.rect(d.x - 2 - cx, d.y - cy, 5, 1, '#b13e53'); } else R.text('$', d.x - 1 - cx, d.y - 2 - cy, '#ffcd75', { shadow: true }); }
  for (const z of zs) { R.drawRot(ZT[z.k].rots, z.a, z.x - cx, z.y - cy); if (z.hit > 0) R.disc(z.x - cx, z.y - cy, ZT[z.k].r - 1, 'rgba(255,255,255,.6)'); }
  if (state !== 'over' && !(me.inv > 0 && R.frame % 4 < 2)) R.drawRot(heroRots, me.a, me.x - cx, me.y - cy);
  const g = R.ctx; for (const b of bul) { g.fillStyle = b.laser ? '#73eff7' : '#ffcd75'; g.fillRect(b.x - cx - 1, b.y - cy - 1, 2, 2); }
  R.drawParts(cx, cy);
  // oscuridad alrededor (linterna) — barata: 4 franjas
  g.fillStyle = 'rgba(5,5,15,.35)'; g.beginPath(); g.rect(0, 0, R.W, R.H); g.moveTo(me.x - cx + 90, me.y - cy); g.arc(me.x - cx, me.y - cy, 90, 0, 6.283); g.fill('evenodd');
  R.bar(4, 4, 70, 6, me.hp / 100, me.hp > 30 ? '#38b764' : '#b13e53'); R.text('VIDA', 6, 12, '#fff', { shadow: true });
  R.text(`RONDA ${wave}`, R.W / 2, 4, '#ff77a8', { align: 'center', shadow: true }); R.text(`QUEDAN ${toSpawn + zs.length}`, R.W / 2, 12, '#c2d3e0', { align: 'center', shadow: true });
  R.text(`$${money}`, R.W - 4, 4, '#ffcd75', { align: 'right', shadow: true }); R.text(GUNS[gun].n, R.W - 4, 12, '#fff', { align: 'right', shadow: true });
}
function title() {
  state = 'menu';
  K.menu({ title: 'ZOMBIS PIXEL', color: '#a7f070', sub: 'Oleadas de zombis cada vez más duras. Gana dinero y compra armas entre rondas.', html: `Mejor ronda <b>${S.best}</b> · Zombis eliminados <b>${S.kills}</b>`,
    items: [{ t: 'Jugar', fn: start }, { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS', 'Moverse'], ['RS', 'Apuntar y disparar'], ['✕ R2', 'Disparar (apunta solo al más cercano)'], ['△', 'Cambiar de arma'], ['START', 'Pausa']]), items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#a7f070', start, [{ t: 'Menú', fn: title }]);
me = { x: AW / 2, y: AH / 2, a: 0, hp: 100 }; zs = []; bul = []; drops = []; crates = []; wave = 0; toSpawn = 0; money = 0; gun = 0; state = 'menu';
ground = R.buffer(AW, AH, g => { g.fillStyle = '#333c57'; g.fillRect(0, 0, AW, AH); });
R.loop(update, draw); title();
