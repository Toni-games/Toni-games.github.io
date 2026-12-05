// ISLA PIXEL · battle royale 2D visto desde arriba (NOVA RETRO)
R.init();
const C = R.PAL, TS = 16, MW = 90, MH = 90, WW = MW * TS, WH = MH * TS;
const SAVE = 'rislaSave', S = K.load(SAVE, { games: 0, wins: 0, kills: 0, best: 99 });

// ---------- Sprites ----------
const SKINS = [['#3b5dc9', '#73eff7'], ['#b13e53', '#ff9a9a'], ['#38b764', '#a7f070'], ['#ef7d57', '#ffcd75'], ['#5d275d', '#ff77a8'], ['#566c86', '#c2d3e0'], ['#257179', '#73eff7']];
const bodyRots = SKINS.map(([a, b]) => R.rots(R.spr([
  '....hhhh......', '...hssssh.....', '..hsaaaash....', '..saaaaaas....', '.saabbbbaas...', '.sabbbbbbas.gg', '.sabbbbbbaggggg', '.sabbbbbbas.gg', '.saabbbbaas...', '..saaaaaas....', '..hsaaaash....', '...hssssh.....', '....hhhh......'
], { h: '#0b0b16', s: '#e8b796', a, b, g: '#333c57' }), 32));
const treeS = R.spr([
  '.....gggggg.....', '...gggllggggg...', '..gglllggggggg..', '.ggllgggggggdgg.', '.gllggggggggdgg.', 'gglggggggggggddg', 'ggggggggggggddgg', 'gggggggggggdddgg', 'gggggggggdddddgg', '.ggggggdddddddg.', '.gggggddddddddg.', '..gggddddddddg..', '...gdddddddgg...', '.....gggggg.....'
], { g: '#1f8a55', l: '#5fcf6a', d: '#145c3f' });
const rockS = R.spr(['....ssss....', '..sslllsss..', '.slllssssss.', 'slllsssssdds', 'sllssssssdds', 'ssssssssddds', '.ssssssdddd.', '..ssdddddd..'], { s: '#94b0c2', l: '#c2d3e0', d: '#566c86' });
const chestS = R.spr(['.yyyyyyyyyy.', 'yooooooooooy', 'yoyyyyyyyyoy', 'yyyywwyyyyyy', 'yoooowooooooy'.slice(0, 12), 'yooooooooooy', '.yyyyyyyyyy.'], { y: '#ffcd75', o: '#ef7d57', w: '#f4f4f4' });
const wallS = R.spr(['bbbbbbbbbbbbbbbb', 'bttttttbttttttbb', 'btttttbttttttbtb', 'bbbbbbbbbbbbbbbb', 'bttbttttttbtttbb', 'bttbtttttbttttbb', 'bbbbbbbbbbbbbbbb', 'btttttbttttttbtb', 'bttttbttttttbttb', 'bbbbbbbbbbbbbbbb', 'bttbttttttbtttbb', 'bttbtttttbttttbb', 'bbbbbbbbbbbbbbbb', 'btttttbttttttbtb', 'bttttbttttttbttb', 'bbbbbbbbbbbbbbbb'], { b: '#7a4a2a', t: '#c79a6b' });
const busS = R.spr(['..kkkkkkkkkkkkkkkkkkkk..', '.kbbbbbbbbbbbbbbbbbbbbbk.', 'kbbwwbbwwbbwwbbwwbbwwbbk', 'kbbwwbbwwbbwwbbwwbbwwbbk', 'kbbbbbbbbbbbbbbbbbbbbbbk', 'kyyyyyyyyyyyyyyyyyyyyyyk', 'kbbbbbbbbbbbbbbbbbbbbbbk', '.kbbbbbbbbbbbbbbbbbbbbk.', '..kkkkkkkkkkkkkkkkkkkk..'], { k: '#0b0b16', b: '#3b5dc9', w: '#73eff7', y: '#ffcd75' });
const RAR = [['COMUN', '#94b0c2', 1], ['POCO COMUN', '#38b764', 1.1], ['RARO', '#41a6f6', 1.2], ['EPICO', '#b55df0', 1.32], ['LEGENDARIO', '#ffcd75', 1.45]];
const WEAP = {
  pistola: { n: 'PISTOLA', dmg: 20, rate: 0.32, spd: 330, spr: 0.05, mag: 12, rl: 1.1, rng: 170, snd: 'shot' },
  subfusil: { n: 'SUBFUSIL', dmg: 12, rate: 0.085, spd: 340, spr: 0.12, mag: 30, rl: 1.6, rng: 150, snd: 'rifle' },
  escopeta: { n: 'ESCOPETA', dmg: 10, rate: 0.85, spd: 300, spr: 0.3, pel: 7, mag: 5, rl: 2.2, rng: 85, snd: 'shotgun' },
  rifle: { n: 'RIFLE', dmg: 24, rate: 0.15, spd: 380, spr: 0.06, mag: 30, rl: 2, rng: 210, snd: 'rifle' },
  franco: { n: 'FRANCOTIRADOR', dmg: 95, rate: 1.3, spd: 520, spr: 0.01, mag: 1, rl: 2.4, rng: 320, snd: 'sniper' }
};
const WKEYS = Object.keys(WEAP);

// ---------- Mapa ----------
let grid, ground, mini, trees, rocks, chests, walls, items, ents, bullets, me, storm, phase, bus, state, msgT, place, alive, spectate;
function rnd(a, b) { return a + Math.random() * (b - a); }
function solid(tx, ty) { if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return 1; return grid[ty * MW + tx]; }
function solidAt(x, y) { return solid(x / TS | 0, y / TS | 0); }
function buildMap() {
  grid = new Uint8Array(MW * MH); trees = []; rocks = []; chests = []; walls = new Map(); items = [];
  const land = new Uint8Array(MW * MH), cx = MW / 2, cy = MH / 2;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const a = Math.atan2(y - cy, x - cx), r = 40 + Math.sin(a * 3) * 3 + Math.sin(a * 7 + 1) * 2;
    land[y * MW + x] = Math.hypot(x - cx, y - cy) < r ? 1 : 0;
  }
  // pueblos (casas = bloques sólidos con tejado)
  const houses = [];
  for (const [tx, ty] of [[30, 30], [56, 28], [24, 55], [58, 58], [44, 44], [40, 22], [64, 42]]) {
    for (let k = 0; k < 4; k++) { const hx = tx + (k % 2) * 7 + (Math.random() * 2 | 0), hy = ty + (k >> 1) * 6 + (Math.random() * 2 | 0); houses.push([hx, hy, 4 + (Math.random() * 2 | 0), 3]); }
  }
  for (const [hx, hy, w, h] of houses) for (let y = hy; y < hy + h; y++) for (let x = hx; x < hx + w; x++) if (land[y * MW + x]) grid[y * MW + x] = 2;
  ground = R.buffer(WW, WH, g => {
    g.fillStyle = '#29366f'; g.fillRect(0, 0, WW, WH);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const i = y * MW + x, X = x * TS, Y = y * TS;
      if (!land[i]) { if ((x * 7 + y * 13) % 11 === 0) { g.fillStyle = '#3b5dc9'; g.fillRect(X + 3, Y + 6, 6, 1); } continue; }
      const coast = !land[i - 1] || !land[i + 1] || !land[i - MW] || !land[i + MW];
      g.fillStyle = coast ? '#c79a6b' : ((x + y) % 2 ? '#38b764' : '#36ad5f'); g.fillRect(X, Y, TS, TS);
      if (!coast && (x * 31 + y * 17) % 7 === 0) { g.fillStyle = '#a7f070'; g.fillRect(X + (x * 5) % 12, Y + (y * 3) % 12, 2, 1); }
      if (coast) { g.fillStyle = '#ffcd75'; g.fillRect(X + (x * 3) % 13, Y + (y * 7) % 13, 1, 1); }
    }
    // caminos entre pueblos
    g.fillStyle = '#a07a50';
    for (const [x0, y0, x1, y1] of [[33, 33, 59, 31], [33, 33, 27, 58], [27, 58, 61, 61], [59, 31, 61, 61], [33, 33, 47, 47], [47, 47, 67, 45], [43, 25, 59, 31]]) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2; for (let t = 0; t <= n; t++) g.fillRect((x0 + (x1 - x0) * t / n) * TS, (y0 + (y1 - y0) * t / n) * TS, 20, 20);
    }
    for (const [hx, hy, w, h] of houses) {
      const X = hx * TS, Y = hy * TS, W = w * TS, H = h * TS, roof = R.pick(['#b13e53', '#7a4a2a', '#3b5dc9', '#566c86']);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X + 4, Y + 4, W, H);
      g.fillStyle = roof; g.fillRect(X, Y, W, H); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(X, Y, W, H / 2 | 0);
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let yy = Y + 3; yy < Y + H; yy += 4) g.fillRect(X, yy, W, 1);
      g.fillStyle = '#0b0b16'; g.fillRect(X, Y + H / 2 | 0, W, 1);
    }
  });
  // árboles, rocas y cofres
  for (let n = 0; n < 900 && trees.length < 230; n++) { const x = 6 + Math.random() * (MW - 12) | 0, y = 6 + Math.random() * (MH - 12) | 0; if (land[y * MW + x] && !grid[y * MW + x] && !grid[y * MW + x + 1] && !grid[(y + 1) * MW + x]) { grid[y * MW + x] = 3; trees.push({ x: x * TS + 8, y: y * TS + 8, tx: x, ty: y, hp: 120 }); } }
  for (let n = 0; n < 400 && rocks.length < 60; n++) { const x = 6 + Math.random() * (MW - 12) | 0, y = 6 + Math.random() * (MH - 12) | 0; if (land[y * MW + x] && !grid[y * MW + x]) { grid[y * MW + x] = 4; rocks.push({ x: x * TS + 8, y: y * TS + 8, tx: x, ty: y, hp: 200 }); } }
  for (const [hx, hy, w, h] of houses) { const sides = [[hx - 1, hy + 1], [hx + w, hy + 1], [hx + 1, hy - 1], [hx + 1, hy + h]]; const [x, y] = R.pick(sides); if (land[y * MW + x] && !grid[y * MW + x]) chests.push({ x: x * TS + 8, y: y * TS + 8, open: false }); }
  for (let n = 0; n < 300 && chests.length < 55; n++) { const x = 6 + Math.random() * (MW - 12) | 0, y = 6 + Math.random() * (MH - 12) | 0; if (land[y * MW + x] && !grid[y * MW + x]) chests.push({ x: x * TS + 8, y: y * TS + 8, open: false }); }
  for (let i = 0; i < MW * MH; i++) if (!land[i]) grid[i] = 9; // agua
  mini = R.buffer(MW / 2, MH / 2, g => { for (let y = 0; y < MH; y += 2) for (let x = 0; x < MW; x += 2) { const v = grid[y * MW + x]; g.fillStyle = v === 9 ? '#29366f' : v === 2 ? '#b13e53' : v === 3 ? '#257179' : '#38b764'; g.fillRect(x / 2, y / 2, 1, 1); } });
}

// ---------- Personajes ----------
function newEnt(isMe, skin) {
  return { me: isMe, x: 0, y: 0, vx: 0, vy: 0, a: 0, hp: 100, sh: 0, alive: true, skin, slots: [null, null], cur: 0, wood: isMe ? 30 : 20, cd: 0, rl: 0, kills: 0, heals: 0, air: 0, inBus: true,
    ai: { t: 0, tx: 0, ty: 0, tgt: null, jumpAt: rnd(1, 9), strafe: Math.random() < 0.5 ? 1 : -1, aimErr: rnd(0.08, 0.22) }, swing: 0, hurt: 0, name: isMe ? 'TU' : R.pick(['ZAPI', 'RONI', 'KIRA', 'PEPE', 'LUNA', 'MAX', 'NEO', 'TITO', 'ZOE', 'DANI', 'BRUNO', 'IVY', 'JAX', 'LEO', 'MIA', 'SAM', 'TEO', 'UMA', 'VIC']) };
}
function weapon(e) { return e.slots[e.cur]; }
function giveWeapon(e, w) {
  const free = e.slots[0] ? (e.slots[1] ? e.cur : 1) : 0;
  if (e.slots[free] && e.me) dropWeapon(e.slots[free], e.x, e.y);
  e.slots[free] = w; e.cur = free;
}
function makeWeapon(kind, rar) { const d = WEAP[kind]; return { k: kind, r: rar, ammo: d.mag }; }
function randomWeapon() { const r = Math.random(), rar = r < 0.38 ? 0 : r < 0.66 ? 1 : r < 0.85 ? 2 : r < 0.96 ? 3 : 4; return makeWeapon(R.pick(WKEYS), rar); }
function dropWeapon(w, x, y) { items.push({ t: 'w', w, x: x + rnd(-8, 8), y: y + rnd(-8, 8) }); }

// ---------- Partida ----------
function start() {
  buildMap(); bullets = []; R.clearParts();
  ents = [me = newEnt(true, 0)]; for (let i = 0; i < 19; i++) ents.push(newEnt(false, 1 + i % (SKINS.length - 1)));
  const ang = Math.random() * 6.283; bus = { x: WW / 2 - Math.cos(ang) * 900, y: WH / 2 - Math.sin(ang) * 900, vx: Math.cos(ang) * 75, vy: Math.sin(ang) * 75, t: 0 };
  storm = { x: WW / 2, y: WH / 2, r: 900, tx: WW / 2, ty: WH / 2, tr: 900, t: 50, shrinking: false, dmg: 1 }; phase = 0;
  state = 'bus'; place = 0; spectate = null; msgT = 0;
  S.games++; K.save(SAVE, S);
  K.msg('¡AL AUTOBÚS!', 'Pulsa ✕ para saltar sobre la isla', 2200);
  R.music([[220, 277, 330], [196, 247, 294], [175, 220, 262], [196, 247, 294]], 128);
}
const STORM_PH = [[60, 0.62, 1], [45, 0.45, 2], [40, 0.3, 4], [35, 0.16, 6], [30, 0.06, 8], [30, 0, 10]];
function nextStorm() {
  const p = STORM_PH[Math.min(phase, STORM_PH.length - 1)], nr = 560 * p[1] + 10;
  const off = Math.max(0, storm.r - nr) * Math.random() * 0.8, a = Math.random() * 6.283;
  storm.tx = storm.x + Math.cos(a) * off; storm.ty = storm.y + Math.sin(a) * off; storm.tr = nr; storm.dmg = p[2]; storm.t = p[0]; storm.shrinking = false; phase++;
}

function moveEnt(e, dx, dy) {
  const r = 5;
  const nx = e.x + dx; if (!solidAt(nx + Math.sign(dx) * r, e.y - 3) && !solidAt(nx + Math.sign(dx) * r, e.y + 3) && !wallAt(nx + Math.sign(dx) * r, e.y)) e.x = nx;
  const ny = e.y + dy; if (!solidAt(e.x - 3, ny + Math.sign(dy) * r) && !solidAt(e.x + 3, ny + Math.sign(dy) * r) && !wallAt(e.x, ny + Math.sign(dy) * r)) e.y = ny;
}
function wallAt(x, y) { return walls.get(((y / TS) | 0) * MW + ((x / TS) | 0)); }
function shoot(e, ang) {
  const w = weapon(e); if (!w || e.cd > 0 || e.rl > 0) return;
  if (w.ammo <= 0) { reload(e); return; }
  const d = WEAP[w.k], mul = RAR[w.r][2]; w.ammo--; e.cd = d.rate;
  for (let i = 0; i < (d.pel || 1); i++) { const a = ang + (Math.random() - 0.5) * d.spr * 2; bullets.push({ x: e.x + Math.cos(ang) * 9, y: e.y + Math.sin(ang) * 9, vx: Math.cos(a) * d.spd, vy: Math.sin(a) * d.spd, dmg: d.dmg * mul, life: d.rng / d.spd, own: e, col: RAR[w.r][1] }); }
  if (near(e)) K.sfx(d.snd);
  if (e.me) R.shake(0.06, d.k === 'franco' ? 3 : 1);
  if (w.ammo <= 0) reload(e);
}
function reload(e) { const w = weapon(e); if (!w || e.rl > 0 || w.ammo >= WEAP[w.k].mag) return; e.rl = WEAP[w.k].rl; if (e.me) K.sfx('reload'); }
function near(e) { return Math.abs(e.x - camX - R.W / 2) < R.W && Math.abs(e.y - camY - R.H / 2) < R.H; }
function damage(e, dmg, by) {
  if (!e.alive) return;
  const s = Math.min(e.sh, dmg); e.sh -= s; e.hp -= dmg - s; e.hurt = 0.15;
  if (e.me) { R.shake(0.15, 3); K.sfx('hurt'); K.rumble(120, 0.5, 0.3); } else if (by && by.me) K.sfx('hit');
  if (e.hp <= 0) kill(e, by);
}
function kill(e, by) {
  e.alive = false; e.hp = 0; R.puff(e.x, e.y, 18, SKINS[e.skin], 60, 0.7);
  for (const w of e.slots) if (w) dropWeapon(w, e.x, e.y);
  items.push({ t: 'heal', x: e.x + 4, y: e.y - 4 });
  if (by) { by.kills++; if (by.me) { S.kills++; K.save(SAVE, S); feed(`ELIMINASTE A ${e.name}`); K.sfx('coin'); } else if (e.me) feed(`${by.name} TE HA ELIMINADO`); else feed(`${by.name} ELIMINO A ${e.name}`); }
  else feed(`${e.name} CAYO EN LA TORMENTA`);
  alive = ents.filter(x => x.alive).length;
  if (e.me) { place = alive + 1; endGame(false); }
  else if (alive === 1 && me.alive) { place = 1; endGame(true); }
}
const FEED = []; function feed(t) { FEED.unshift({ t, l: 4 }); if (FEED.length > 4) FEED.pop(); }
function endGame(win) {
  state = 'end'; S.best = Math.min(S.best, place); if (win) S.wins++; K.save(SAVE, S);
  setTimeout(() => { K.sfx(win ? 'win' : 'lose'); K.menu({ title: win ? '¡VICTORIA MAGISTRAL!' : `PUESTO #${place}`, color: win ? '#ffcd75' : '#fff', sub: `Eliminaciones: ${me.kills} · Victorias totales: ${S.wins}`, items: [{ t: 'Otra partida', fn: start }, { t: win ? 'Ver la isla' : 'Mirar la partida', fn: () => { spectate = win ? me : ents.find(x => x.alive && !x.me); } }] }); }, win ? 600 : 1200);
}
function interact(e) {
  // cofres
  for (const c of chests) if (!c.open && Math.hypot(c.x - e.x, c.y - e.y) < 18) { c.open = true; if (e.me) { K.sfx('pickup'); R.puff(c.x, c.y, 14, ['#ffcd75', '#fff'], 50, 0.6); } const w = randomWeapon(); if (e.me) dropWeapon(w, c.x, c.y + 8); else giveWeapon(e, w); items.push({ t: Math.random() < 0.5 ? 'heal' : 'shield', x: c.x + 8, y: c.y + 6 }); return true; }
  // objetos del suelo
  let best = null, bd = 16; for (const it of items) { const d = Math.hypot(it.x - e.x, it.y - e.y); if (d < bd) { bd = d; best = it; } }
  if (best) { pickItem(e, best); return true; }
  return false;
}
function pickItem(e, it) {
  if (it.t === 'w') { if (!e.me && e.slots[0] && e.slots[1] && it.w.r <= weapon(e).r) return; giveWeapon(e, it.w); if (e.me) { K.sfx('pickup'); feed(`${WEAP[it.w.k].n} ${RAR[it.w.r][0]}`); } }
  else if (it.t === 'heal') { if (e.hp >= 100 && !e.me) return; e.hp = Math.min(100, e.hp + 35); if (e.me) { K.sfx('pickup'); feed('+35 VIDA'); } }
  else if (it.t === 'shield') { e.sh = Math.min(100, e.sh + 50); if (e.me) { K.sfx('pickup'); feed('+50 ESCUDO'); } }
  else if (it.t === 'wood') { e.wood += it.n; if (e.me) K.sfx('coin'); }
  items.splice(items.indexOf(it), 1);
}
function build(e, ang) {
  if (e.wood < 10) { if (e.me) feed('NECESITAS MADERA (PICO: R1)'); return; }
  const bx = e.x + Math.cos(ang) * 16, by = e.y + Math.sin(ang) * 16, tx = bx / TS | 0, ty = by / TS | 0, k = ty * MW + tx;
  if (solid(tx, ty) || walls.has(k)) return;
  for (const o of ents) if (o.alive && Math.abs(o.x - (tx * TS + 8)) < 11 && Math.abs(o.y - (ty * TS + 8)) < 11) return;
  walls.set(k, { hp: 150, tx, ty }); e.wood -= 10; if (near(e)) K.sfx('build');
}
function swing(e) {
  if (e.swing > 0) return; e.swing = 0.35; if (e.me) K.sfx('swing');
  const hx = e.x + Math.cos(e.a) * 12, hy = e.y + Math.sin(e.a) * 12, tx = hx / TS | 0, ty = hy / TS | 0;
  const v = solid(tx, ty);
  if (v === 3 || v === 4) { const arr = v === 3 ? trees : rocks, o = arr.find(q => q.tx === tx && q.ty === ty); if (o) { o.hp -= 40; e.wood += v === 3 ? 12 : 8; if (e.me) { K.sfx('build'); R.puff(o.x, o.y, 6, v === 3 ? '#a7f070' : '#c2d3e0', 40, 0.4); } if (o.hp <= 0) { grid[ty * MW + tx] = 0; arr.splice(arr.indexOf(o), 1); } } return; }
  const wl = walls.get(ty * MW + tx); if (wl) { wl.hp -= 50; if (wl.hp <= 0) walls.delete(ty * MW + tx); if (e.me) K.sfx('clang'); return; }
  for (const o of ents) if (o !== e && o.alive && !o.air && Math.hypot(o.x - hx, o.y - hy) < 10) damage(o, 20, e);
}

// ---------- IA ----------
function think(e, dt) {
  const ai = e.ai; ai.t -= dt;
  if (!ai.tgt || !ai.tgt.alive || ai.t <= 0) {
    ai.t = rnd(0.5, 1.2); ai.tgt = null; let bd = 150;
    for (const o of ents) if (o !== e && o.alive && !o.air) { const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; ai.tgt = o; } }
    // destino: cofre cercano si no tiene arma buena, si no, el centro de la tormenta
    const outside = Math.hypot(e.x - storm.tx, e.y - storm.ty) > storm.tr * 0.8;
    if (!weapon(e) || (Math.random() < 0.3 && !outside)) { let c = null, cd = 400; for (const ch of chests) if (!ch.open) { const d = Math.hypot(ch.x - e.x, ch.y - e.y); if (d < cd) { cd = d; c = ch; } } if (c) { ai.tx = c.x; ai.ty = c.y; } }
    else if (outside || Math.random() < 0.3) { ai.tx = storm.tx + rnd(-storm.tr, storm.tr) * 0.5; ai.ty = storm.ty + rnd(-storm.tr, storm.tr) * 0.5; }
  }
  let mx = 0, my = 0;
  if (ai.tgt && weapon(e)) {
    const d = Math.hypot(ai.tgt.x - e.x, ai.tgt.y - e.y), a = Math.atan2(ai.tgt.y - e.y, ai.tgt.x - e.x);
    e.a = a; const w = WEAP[weapon(e).k];
    if (d < w.rng * 0.9) shoot(e, a + (Math.random() - 0.5) * ai.aimErr * 2);
    const want = w.k === 'escopeta' ? 40 : 90; const f = d > want ? 1 : -0.6;
    mx = Math.cos(a) * f + Math.cos(a + 1.57) * ai.strafe * 0.7; my = Math.sin(a) * f + Math.sin(a + 1.57) * ai.strafe * 0.7;
    if (Math.random() < 0.01) ai.strafe *= -1;
    if (e.hp < 40 && e.wood >= 10 && Math.random() < 0.02) build(e, a);
  } else {
    const a = Math.atan2(ai.ty - e.y, ai.tx - e.x); mx = Math.cos(a); my = Math.sin(a); e.a = a;
    if (Math.hypot(ai.tx - e.x, ai.ty - e.y) < 20) interact(e);
  }
  if (weapon(e) && weapon(e).ammo <= 0) reload(e);
  if (Math.random() < 0.02) interact(e);
  // si choca con un árbol, tala
  const fx = e.x + mx * 10, fy = e.y + my * 10, v = solidAt(fx, fy); if (v === 3 || v === 4 || wallAt(fx, fy)) { e.a = Math.atan2(my, mx); swing(e); }
  return [mx, my];
}

// ---------- Actualización ----------
let camX = 0, camY = 0;
function update(dt) {
  if (state === 'bus' || state === 'play' || state === 'end') {
    if (bus && state !== 'end') {
      bus.x += bus.vx * dt; bus.y += bus.vy * dt; bus.t += dt;
      for (const e of ents) if (e.inBus) {
        e.x = bus.x; e.y = bus.y;
        const over = grid[((bus.y / TS) | 0) * MW + ((bus.x / TS) | 0)] !== 9 && bus.x > 0 && bus.y > 0 && bus.x < WW && bus.y < WH;
        if ((e.me && K.hit('a') && over) || (!e.me && bus.t > e.ai.jumpAt * 2 + 3 && over) || bus.t > 26) { e.inBus = false; e.air = 2.2; e.vx = bus.vx * 0.4; e.vy = bus.vy * 0.4; if (e.me) { state = 'play'; K.sfx('swing'); } }
      }
      if (bus.t > 30) bus = null;
    }
    // tormenta
    storm.t -= dt;
    if (storm.t <= 0) { if (!storm.shrinking && phase > 0) { storm.shrinking = true; storm.t = 25; feed('¡LA TORMENTA SE CIERRA!'); K.sfx('boom'); } else nextStorm(); }
    if (storm.shrinking) { const k = Math.min(1, dt / Math.max(0.1, storm.t)); storm.x += (storm.tx - storm.x) * k; storm.y += (storm.ty - storm.y) * k; storm.r += (storm.tr - storm.r) * k; }
    if (phase === 0 && storm.t < 1) { nextStorm(); }
    // personajes
    for (const e of ents) {
      if (!e.alive || e.inBus) continue;
      e.cd -= dt; e.swing -= dt; e.hurt -= dt;
      if (e.rl > 0) { e.rl -= dt; if (e.rl <= 0) { const w = weapon(e); if (w) w.ammo = WEAP[w.k].mag; } }
      if (e.air > 0) { e.air -= dt; let mx = 0, my = 0; if (e.me) { mx = K.input.lx; my = K.input.ly; } else { mx = Math.cos(e.ai.jumpAt); my = Math.sin(e.ai.jumpAt); } e.x += (e.vx * 0.5 + mx * 70) * dt; e.y += (e.vy * 0.5 + my * 70) * dt; e.x = K.clamp(e.x, 20, WW - 20); e.y = K.clamp(e.y, 20, WH - 20); if (e.air <= 0) { let tries = 0; while (solidAt(e.x, e.y) && tries++ < 40) { e.x += rnd(-16, 16); e.y += rnd(-16, 16); } if (e.me) K.sfx('build'); } continue; }
      let mx = 0, my = 0;
      if (e.me && state !== 'end') {
        mx = K.input.lx; my = K.input.ly;
        const am = R.aim(); let aimA = null;
        if (am.on) aimA = Math.atan2(am.y, am.x);
        else { // apuntado automático al enemigo más cercano a la vista
          let bd = 140, tg = null; for (const o of ents) if (o !== e && o.alive && !o.air && !o.inBus) { const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; tg = o; } }
          if (tg) aimA = Math.atan2(tg.y - e.y, tg.x - e.x); else if (Math.hypot(mx, my) > 0.2) aimA = Math.atan2(my, mx);
        }
        if (aimA != null) e.a = aimA;
        if (K.held('r2') || K.held('a')) shoot(e, e.a);
        if (K.hit('y')) { e.cur = 1 - e.cur; e.rl = 0; K.sfx('move'); }
        if (K.hit('b')) interact(e);
        if (K.hit('x')) build(e, e.a);
        if (K.hit('r1') || K.hit('l2')) swing(e);
        if (K.hit('l1')) reload(e);
        if (K.hit('dup')) { K.sfx('win'); feed('¡A BAILAR!'); }
      } else if (!e.me) [mx, my] = think(e, dt);
      const sp = 62; moveEnt(e, mx * sp * dt, my * sp * dt);
      // tormenta
      if (Math.hypot(e.x - storm.x, e.y - storm.y) > storm.r) { e.stormT = (e.stormT || 0) + dt; if (e.stormT > 1) { e.stormT = 0; damage(e, storm.dmg, null); } }
      // recoger automáticamente curas y madera
      for (const it of items) if ((it.t === 'heal' || it.t === 'shield' || it.t === 'wood') && Math.hypot(it.x - e.x, it.y - e.y) < 9 && (it.t !== 'heal' || e.hp < 100)) { pickItem(e, it); break; }
    }
    // balas
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]; b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
      let hit = b.life <= 0;
      const v = solidAt(b.x, b.y);
      if (!hit && (v === 2 || v === 3 || v === 4)) { hit = true; if (near(b)) R.puff(b.x, b.y, 3, '#c2d3e0', 30, 0.2); }
      const wl = !hit && wallAt(b.x, b.y); if (wl) { hit = true; wl.hp -= b.dmg; R.puff(b.x, b.y, 3, '#c79a6b', 30, 0.2); if (wl.hp <= 0) { walls.delete(wl.ty * MW + wl.tx); K.sfx('clang'); } }
      if (!hit) for (const e of ents) if (e !== b.own && e.alive && !e.air && !e.inBus && Math.abs(e.x - b.x) < 6 && Math.abs(e.y - b.y) < 6) { damage(e, b.dmg, b.own); hit = true; R.puff(b.x, b.y, 4, '#ff6060', 40, 0.25); break; }
      if (hit) bullets.splice(i, 1);
    }
    for (const f of FEED) f.l -= dt; while (FEED.length && FEED[FEED.length - 1].l <= 0) FEED.pop();
  }
  // cámara
  const tg = spectate && spectate.alive ? spectate : (me.inBus && bus ? bus : me);
  camX = K.clamp(tg.x - R.W / 2, 0, WW - R.W); camY = K.clamp(tg.y - R.H / 2, 0, WH - R.H);
  if (state === 'end' && spectate && !spectate.alive) spectate = ents.find(x => x.alive);
}

// ---------- Dibujo ----------
function draw() {
  const sh = R.shakeOff(), cx = camX + sh.x, cy = camY + sh.y, g = R.ctx;
  R.clear('#29366f'); R.blitView(ground, cx, cy);
  const vis = (x, y, m) => x > cx - m && x < cx + R.W + m && y > cy - m && y < cy + R.H + m;
  for (const c of chests) if (vis(c.x, c.y, 10)) { if (c.open) { R.rect(c.x - 6 - cx, c.y - 2 - cy, 12, 5, '#7a4a2a'); } else { R.drawC(chestS, c.x - cx, c.y - cy + (R.frame % 40 < 20 ? 0 : -1)); if (R.frame % 30 < 4) R.rect(c.x - cx + 4, c.y - cy - 5, 1, 1, '#fff'); } }
  for (const it of items) if (vis(it.x, it.y, 8)) {
    if (it.t === 'w') { const col = RAR[it.w.r][1]; R.rect(it.x - 5 - cx, it.y - 2 - cy, 10, 4, '#0b0b16'); R.rect(it.x - 4 - cx, it.y - 1 - cy, 8, 2, col); if (R.frame % 40 < 20) R.rect(it.x - 1 - cx, it.y - 5 - cy, 2, 2, col); }
    else if (it.t === 'heal') { R.rect(it.x - 3 - cx, it.y - 3 - cy, 7, 7, '#f4f4f4'); R.rect(it.x - cx, it.y - 2 - cy, 1, 5, '#b13e53'); R.rect(it.x - 2 - cx, it.y - cy, 5, 1, '#b13e53'); }
    else if (it.t === 'shield') { R.rect(it.x - 2 - cx, it.y - 4 - cy, 5, 8, '#41a6f6'); R.rect(it.x - 1 - cx, it.y - 3 - cy, 2, 3, '#73eff7'); }
  }
  walls.forEach(w => { const x = w.tx * TS - cx, y = w.ty * TS - cy; if (x > -16 && x < R.W && y > -16 && y < R.H) { R.draw(wallS, x, y); if (w.hp < 150) R.rect(x + 2, y + 13, 12 * w.hp / 150, 1, '#ff6060'); } });
  for (const r of rocks) if (vis(r.x, r.y, 12)) R.drawC(rockS, r.x - cx, r.y - cy);
  for (const e of ents) if (e.alive && !e.inBus && !e.air && vis(e.x, e.y, 10)) {
    R.rect(e.x - 5 - cx, e.y + 5 - cy, 10, 2, 'rgba(0,0,0,.35)');
    R.drawRot(bodyRots[e.skin], e.a, e.x - cx, e.y - cy);
    if (e.swing > 0.2) { const a = e.a + (0.35 - e.swing) * 8 - 1; R.rect(e.x + Math.cos(a) * 9 - cx, e.y + Math.sin(a) * 9 - cy, 3, 3, '#c2d3e0'); }
    if (e.hurt > 0) R.rect(e.x - 4 - cx, e.y - 4 - cy, 8, 8, 'rgba(255,80,80,.5)');
    if (!e.me) { R.bar(e.x - 7 - cx, e.y - 11 - cy, 14, 3, e.hp / 100, '#38b764'); if (e.sh > 0) R.rect(e.x - 6 - cx, e.y - 12 - cy, 12 * e.sh / 100, 1, '#41a6f6'); }
  }
  g.fillStyle = '#ffcd75'; for (const b of bullets) { const x = b.x - cx, y = b.y - cy; if (x > -4 && x < R.W + 4 && y > -4 && y < R.H + 4) { g.fillStyle = b.col; g.fillRect(x - 1, y - 1, 2, 2); } }
  for (const t of trees) if (vis(t.x, t.y, 12)) { R.disc(t.x - cx + 3, t.y - cy + 3, 7, 'rgba(0,0,0,.28)'); const under = ents.some(e => e.alive && Math.abs(e.x - t.x) < 11 && Math.abs(e.y - t.y) < 11); if (under) R.ctx.globalAlpha = 0.45; R.drawC(treeS, t.x - cx, t.y - cy - 2); R.ctx.globalAlpha = 1; }
  R.drawParts(cx, cy);
  // gente en el aire (planeando)
  for (const e of ents) if (e.alive && e.air > 0 && vis(e.x, e.y, 20)) { const s = 1 + e.air * 0.3; R.rect(e.x - 9 * s - cx, e.y - 12 * s - cy, 18 * s, 4, SKINS[e.skin][1]); R.line(e.x - 8 * s - cx, e.y - 9 * s - cy, e.x - cx, e.y - cy, '#fff'); R.line(e.x + 8 * s - cx, e.y - 9 * s - cy, e.x - cx, e.y - cy, '#fff'); R.drawRot(bodyRots[e.skin], e.a, e.x - cx, e.y - cy); }
  if (bus) { R.drawC(busS, bus.x - cx, bus.y - cy - 10); R.rect(bus.x - 6 - cx, bus.y - 22 - cy, 12, 2, '#fff'); }
  // tormenta: todo lo de fuera del círculo, morado
  g.fillStyle = 'rgba(120,40,200,.35)'; g.beginPath(); g.rect(0, 0, R.W, R.H); g.moveTo(storm.x - cx + Math.max(1, storm.r), storm.y - cy); g.arc(storm.x - cx, storm.y - cy, Math.max(1, storm.r), 0, 6.283); g.fill('evenodd');
  R.ring(storm.x - cx, storm.y - cy, storm.r, '#c9a0ff', 2);
  hud();
}
function hud() {
  const w = weapon(me);
  // vida y escudo
  R.rect(4, R.H - 22, 84, 18, 'rgba(0,0,0,.55)');
  R.bar(6, R.H - 20, 80, 6, me.sh / 100, '#41a6f6', '#1a1c2c'); R.text(Math.ceil(me.sh), 8, R.H - 19, '#fff');
  R.bar(6, R.H - 12, 80, 6, me.hp / 100, '#38b764', '#1a1c2c'); R.text(Math.ceil(me.hp), 8, R.H - 11, '#fff');
  // armas
  for (let i = 0; i < 2; i++) { const s = me.slots[i], x = R.W - 96 + i * 46, y = R.H - 22; R.rect(x, y, 44, 18, i === me.cur ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.55)'); if (s) { R.rect(x, y + 16, 44, 2, RAR[s.r][1]); R.text(WEAP[s.k].n.slice(0, 10), x + 2, y + 2, '#fff'); R.text(me.rl > 0 && i === me.cur ? 'RECARGA' : s.ammo + '/' + WEAP[s.k].mag, x + 2, y + 9, RAR[s.r][1]); } else R.text('VACIO', x + 2, y + 6, '#566c86'); }
  R.text('MADERA ' + me.wood, R.W - 96, R.H - 30, '#c79a6b', { shadow: true });
  // vivos, eliminaciones
  R.rect(R.W - 52, 2, 50, 50, 'rgba(0,0,0,.5)'); R.draw(mini, R.W - 50, 4);
  const ms = 45 / WW; R.ring(R.W - 50 + storm.x * ms, 4 + storm.y * ms, storm.r * ms, '#c9a0ff', 3);
  if (R.frame % 30 < 20) R.rect(R.W - 51 + me.x * ms, 3 + me.y * ms, 3, 3, '#fff');
  R.text('VIVOS ' + (alive || ents.filter(e => e.alive).length), R.W - 52, 56, '#fff', { shadow: true });
  R.text('ELIM ' + me.kills, R.W - 52, 63, '#ffcd75', { shadow: true });
  const tt = Math.max(0, Math.ceil(storm.t)); R.text((storm.shrinking ? 'CIERRE ' : 'TORMENTA ') + Math.floor(tt / 60) + ':' + String(tt % 60).padStart(2, '0'), 4, 4, storm.shrinking ? '#ff77a8' : '#c9a0ff', { shadow: true });
  FEED.forEach((f, i) => R.text(f.t, 4, 14 + i * 7, i ? '#c2d3e0' : '#fff', { shadow: true }));
  if (state === 'bus' && me.inBus) R.text('PULSA ✕ PARA SALTAR', R.W / 2, R.H - 58, R.frame % 40 < 28 ? '#ffcd75' : '#fff', { align: 'center', scale: 2, shadow: true });
  // ayuda contextual
  if (me.alive && !me.air && !me.inBus && state === 'play') {
    for (const c of chests) if (!c.open && Math.hypot(c.x - me.x, c.y - me.y) < 18) { R.text('○ ABRIR COFRE', R.W / 2, R.H / 2 + 14, '#ffcd75', { align: 'center', shadow: true }); break; }
    for (const it of items) if (it.t === 'w' && Math.hypot(it.x - me.x, it.y - me.y) < 16) { R.text('○ COGER ' + WEAP[it.w.k].n + ' ' + RAR[it.w.r][0], R.W / 2, R.H / 2 + 14, RAR[it.w.r][1], { align: 'center', shadow: true }); break; }
    if (Math.hypot(me.x - storm.x, me.y - storm.y) > storm.r && R.frame % 40 < 25) R.text('¡ESTAS EN LA TORMENTA!', R.W / 2, 30, '#ff77a8', { align: 'center', scale: 2, shadow: true });
  }
  if (me.air > 0) R.text('PLANEANDO... ELIGE DONDE CAER', R.W / 2, R.H - 50, '#fff', { align: 'center', shadow: true });
}

// ---------- Menú principal ----------
R.pauseMenu('PAUSA', '#ffcd75', () => start(), [{ t: 'Controles', fn: () => showHelp(() => {}) }]);
function showHelp(back) {
  K.menu({ title: 'CONTROLES', color: '#ffcd75', html: K.keysHtml([['LS', 'Moverse'], ['RS', 'Apuntar (si no, apunta solo)'], ['✕ R2', 'Disparar · saltar del autobús'], ['○', 'Abrir cofre · coger arma'], ['□', 'Construir muro (10 madera)'], ['R1', 'Pico: talar árboles y romper muros'], ['△', 'Cambiar de arma'], ['L1', 'Recargar'], ['START', 'Pausa']]), items: [{ t: 'Volver', fn: back }], back });
}
function title() {
  K.menu({ title: 'ISLA PIXEL', color: '#ffcd75', sub: '20 jugadores, una isla y una tormenta que se cierra. ¡Sé el último en pie!',
    html: `Victorias <b>${S.wins}</b> · Eliminaciones <b>${S.kills}</b> · Mejor puesto <b>${S.best > 20 ? '—' : '#' + S.best}</b>`,
    items: [{ t: 'Jugar', fn: start }, { t: 'Controles', fn: () => showHelp(title) }] });
}
buildMap(); ents = [me = newEnt(true, 0)]; me.x = WW / 2; me.y = WH / 2; me.inBus = false; storm = { x: WW / 2, y: WH / 2, r: 900, t: 99, shrinking: false }; bullets = []; state = 'menu';
R.loop(update, draw);
title();
