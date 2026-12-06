// TONY CITY PIXEL · ciudad abierta vista desde arriba: coches, misiones y policía (NOVA RETRO)
R.init();
const TS = 16, MW = 96, MH = 96, WW = MW * TS, WH = MH * TS, BLK = 8;
const SAVE = 'rciudadSave', S = K.load(SAVE, { money: 0, missions: 0, best: 0 });
// tipos de casilla: 0 carretera · 1 acera · 2 edificio · 3 césped · 4 árbol
let map, buf, mini;
const isRoad = (x, y) => (x % BLK >= 6) || (y % BLK >= 6);
function T(x, y) { if (x < 0 || y < 0 || x >= MW || y >= MH) return 2; return map[y * MW + x]; }
const solidT = t => t === 2 || t === 4;
const solidAt = (x, y) => solidT(T(x / TS | 0, y / TS | 0));
function buildCity() {
  map = new Uint8Array(MW * MH); const parks = new Set(); for (let i = 0; i < 18; i++) parks.add((Math.random() * 12 | 0) + ',' + (Math.random() * 12 | 0));
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (isRoad(x, y)) { map[y * MW + x] = 0; continue; }
    const bx = x % BLK, by = y % BLK, park = parks.has((x / BLK | 0) + ',' + (y / BLK | 0));
    const ring = bx === 0 || by === 0 || bx === 5 || by === 5;
    map[y * MW + x] = ring ? 1 : park ? ((bx * 7 + by * 3 + x) % 5 === 0 ? 4 : 3) : 2;
  }
  const roofs = ['#566c86', '#7a4a2a', '#b13e53', '#29366f', '#257179', '#5d275d', '#94b0c2', '#c79a6b'];
  buf = R.buffer(WW, WH, g => {
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const t = map[y * MW + x], X = x * TS, Y = y * TS;
      if (t === 0) {
        g.fillStyle = '#333c57'; g.fillRect(X, Y, TS, TS);
        const hx = y % BLK >= 6, vx = x % BLK >= 6;
        if (hx && !vx && y % BLK === 6) { g.fillStyle = '#ffcd75'; if (x % 2 === 0) g.fillRect(X + 2, Y + 15, 10, 1); }
        if (vx && !hx && x % BLK === 6) { g.fillStyle = '#ffcd75'; if (y % 2 === 0) g.fillRect(X + 15, Y + 2, 1, 10); }
        if (hx && vx) { g.fillStyle = '#3a4462'; g.fillRect(X, Y, TS, TS); }
        if (hx && !vx && (x % BLK === 0 || x % BLK === 5) && false) {}
      } else if (t === 1) { g.fillStyle = '#94b0c2'; g.fillRect(X, Y, TS, TS); g.fillStyle = '#7f9bb0'; g.fillRect(X, Y, TS, 1); g.fillRect(X, Y, 1, TS); }
      else if (t === 3 || t === 4) { g.fillStyle = (x + y) % 2 ? '#38b764' : '#36ad5f'; g.fillRect(X, Y, TS, TS); if (t === 4) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(X + 10, Y + 10, 7, 0, 7); g.fill(); g.fillStyle = '#1f8a55'; g.beginPath(); g.arc(X + 8, Y + 8, 7, 0, 7); g.fill(); g.fillStyle = '#5fcf6a'; g.fillRect(X + 5, Y + 4, 3, 2); } }
    }
    // edificios: un tejado por manzana (4x4 casillas)
    for (let by = 0; by < MH / BLK; by++) for (let bx = 0; bx < MW / BLK; bx++) {
      if (map[(by * BLK + 1) * MW + bx * BLK + 1] !== 2) continue;
      const X = (bx * BLK + 1) * TS, Y = (by * BLK + 1) * TS, W = 4 * TS, c = roofs[(bx * 5 + by * 3) % roofs.length], split = (bx + by) % 3 === 0;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X + 5, Y + 5, W, W);
      const parts = split ? [[0, 0, W, W / 2 - 1], [0, W / 2 + 1, W, W / 2 - 1]] : [[0, 0, W, W]];
      parts.forEach(([px, py, pw, ph], k) => {
        const cc = k ? roofs[(bx * 3 + by * 7 + 2) % roofs.length] : c;
        g.fillStyle = '#0b0b16'; g.fillRect(X + px - 1, Y + py - 1, pw + 2, ph + 2); g.fillStyle = cc; g.fillRect(X + px, Y + py, pw, ph);
        g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(X + px, Y + py, pw, 2); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(X + px, Y + py + ph - 2, pw, 2);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + px + 6, Y + py + 6, 8, 6); g.fillRect(X + px + pw - 18, Y + py + ph - 14, 10, 8);
        g.fillStyle = '#c2d3e0'; g.fillRect(X + px + 7, Y + py + 7, 6, 4);
      });
    }
  });
  mini = R.buffer(48, 48, g => { for (let y = 0; y < MH; y += 2) for (let x = 0; x < MW; x += 2) { const t = map[y * MW + x]; g.fillStyle = t === 0 ? '#566c86' : t === 2 ? '#1a1c2c' : t >= 3 ? '#257179' : '#333c57'; g.fillRect(x / 2, y / 2, 1, 1); } });
}

// ---------- Sprites ----------
const CARCOL = ['#b13e53', '#3b5dc9', '#38b764', '#ffcd75', '#f4f4f4', '#ef7d57', '#5d275d', '#94b0c2'];
const carSpr = (body, roof, extra) => R.spr(['.kk.......kk..', 'kbbbbbbbbbbbbk', 'kbbrrrrrwwbbbk', 'kbbrrrrrwwbbhk', 'kbbrrrrrwwbbbk', 'kbbbbbbbbbbbbk', '.kk.......kk..'], Object.assign({ k: '#0b0b16', b: body, r: roof, w: '#73eff7', h: '#ffcd75' }, extra || {}));
const carRots = CARCOL.map(c => R.rots(carSpr(c, '#1a1c2c'), 32));
const copRots = [R.rots(carSpr('#f4f4f4', '#1a1c2c', { r: '#1a1c2c' }), 32), R.rots(R.spr(['.kk.......kk..', 'kbbbbbbbbbbbbk', 'kbbrrRRBBwbbbk', 'kbbrrRRBBwbbhk', 'kbbrrRRBBwbbbk', 'kbbbbbbbbbbbbk', '.kk.......kk..'], { k: '#0b0b16', b: '#f4f4f4', r: '#1a1c2c', R: '#ff4040', B: '#4080ff', w: '#73eff7', h: '#ffcd75' }), 32)];
const goldRots = R.rots(carSpr('#ffcd75', '#7a4a2a'), 32);
const manRots = (shirt) => R.rots(R.spr(['..kkk...', '.ksssk..', 'kssbsskk', 'kbbbbbks', 'kssbsskk', '.ksssk..', '..kkk...'].map(r => r.replace(/b/g, 'c')), { k: '#0b0b16', s: '#e8b796', c: shirt }), 16);
const meRots = R.rots(R.spr(['..kkk...', '.krrrk..', 'krrbrrkk', 'kbbbbbkg', 'krrbrrkk', '.krrrk..', '..kkk...'], { k: '#0b0b16', r: '#b13e53', b: '#3b5dc9', g: '#e8b796' }), 16);
const pedRots = ['#ef7d57', '#41a6f6', '#a7f070', '#ff77a8', '#ffcd75', '#94b0c2'].map(manRots);

// ---------- Estado ----------
let me, myCar, cars, peds, cops, wanted, wantedT, mission, offer, money, state, camX = 0, camY = 0, msgs = [], radioOn = false;
function laneCenter(dir, x, y) { // devuelve la coordenada fija del carril
  const bx = Math.floor(x / (BLK * TS)) * BLK * TS, by = Math.floor(y / (BLK * TS)) * BLK * TS;
  if (dir === 0) return by + 7 * TS + 8; if (dir === 2) return by + 6 * TS + 8; if (dir === 1) return bx + 6 * TS + 8; return bx + 7 * TS + 8;
}
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
function newCar(kind) {
  // en una calle al azar
  const dir = Math.random() * 4 | 0, b = 1 + (Math.random() * 10 | 0), p = Math.random() * WW;
  const c = { kind: kind || 'civil', col: Math.random() * CARCOL.length | 0, dir, v: 0, a: dir * Math.PI / 2, hp: 100, x: 0, y: 0, turn: null, decided: -1, driver: true, honk: 0 };
  if (dir % 2 === 0) { c.x = p; c.y = laneCenter(dir, 0, b * BLK * TS); } else { c.y = p; c.x = laneCenter(dir, b * BLK * TS, 0); }
  return c;
}
function newPed() { let x, y; do { x = Math.random() * MW | 0; y = Math.random() * MH | 0; } while (T(x, y) !== 1); return { x: x * TS + 8, y: y * TS + 8, dir: Math.random() * 4 | 0, t: 0, down: 0, col: Math.random() * pedRots.length | 0, flee: 0, a: 0 }; }
function start() {
  buildCity(); cars = []; for (let i = 0; i < 26; i++) cars.push(newCar()); peds = []; for (let i = 0; i < 40; i++) peds.push(newPed()); cops = [];
  me = { x: (6 * BLK + 6) * TS - 20, y: (6 * BLK + 2) * TS, a: 0, inCar: null, hp: 100, punch: 0 }; myCar = null;
  wanted = 0; wantedT = 0; mission = null; money = S.money; state = 'play'; offer = newOffer(); R.clearParts();
  note('BIENVENIDO A TONY CITY'); note('△ ENTRAR EN UN COCHE · VE A LA M AMARILLA');
}
function note(t) { msgs.unshift({ t, l: 4 }); if (msgs.length > 3) msgs.pop(); }
function sidewalkSpot() { let x, y; do { x = Math.random() * MW | 0; y = Math.random() * MH | 0; } while (T(x, y) !== 1); return { x: x * TS + 8, y: y * TS + 8 }; }
function newOffer() { const p = sidewalkSpot(); return { x: p.x, y: p.y, kind: R.pick(['reparto', 'carrera', 'robo']) }; }

// ---------- Misiones ----------
function startMission(k) {
  if (k === 'reparto') { const a = sidewalkSpot(); mission = { k, step: 0, pts: [a, sidewalkSpot()], t: 75, pay: 600, txt: 'RECOGE EL PAQUETE' }; }
  if (k === 'carrera') { const pts = []; let p = { x: me.x, y: me.y }; for (let i = 0; i < 5; i++) { let q; do { q = sidewalkSpot(); } while (R.dist(q, p) < 250 || R.dist(q, p) > 600); pts.push(q); p = q; } mission = { k, step: 0, pts, t: 80, pay: 900, txt: 'CARRERA: PASA POR LOS PUNTOS' }; }
  if (k === 'robo') { const c = newCar(); c.kind = 'oro'; cars.push(c); mission = { k, step: 0, car: c, pts: [null, sidewalkSpot()], t: 120, pay: 1200, txt: 'ROBA EL COCHE DORADO' }; }
  K.sfx('win'); K.msg('MISIÓN', mission.txt, 2000); offer = null;
}
function missionTick(dt) {
  const m = mission; if (!m) return; m.t -= dt;
  if (m.t <= 0) { note('MISION FALLIDA: SE ACABO EL TIEMPO'); K.sfx('lose'); endMission(false); return; }
  const pos = me.inCar || me, tgt = targetOf();
  if (m.k === 'robo' && m.step === 0) { if (me.inCar === m.car) { m.step = 1; m.txt = 'LLEVALO AL GARAJE'; K.sfx('pickup'); addWanted(2); } if (m.car.hp <= 0) { note('EL COCHE DORADO HA EXPLOTADO'); endMission(false); } return; }
  if (tgt && R.dist(pos, tgt) < 18) {
    if (m.k === 'robo' && me.inCar !== m.car) return;
    m.step++; K.sfx('coin');
    if (m.k === 'reparto' && m.step === 1) m.txt = 'ENTREGA EL PAQUETE';
    if (m.step >= m.pts.length) endMission(true); else if (m.k === 'carrera') { m.t += 6; m.txt = `PUNTO ${m.step + 1}/5`; }
  }
}
function targetOf() { const m = mission; if (!m) return offer; if (m.k === 'robo' && m.step === 0) return m.car; return m.pts[m.step]; }
function endMission(ok) { if (ok) { money += mission.pay; S.missions++; K.msg('¡MISIÓN CUMPLIDA!', `+$${mission.pay}`, 2200); K.sfx('win'); if (mission.k === 'robo') { const c = mission.car; c.kind = 'civil'; } } mission = null; S.money = money; K.save(SAVE, S); setTimeout(() => { if (!mission) offer = newOffer(); }, 3000); }

// ---------- Búsqueda policial ----------
function addWanted(n) { const old = wanted; wanted = Math.min(5, wanted + n); wantedT = 0; if (wanted > old) { K.tone(880, 0.15, 'square', 0.06); K.tone(660, 0.15, 'square', 0.06, 0.15); } }
function spawnCop() { const a = Math.random() * 6.283, d = 240; const c = newCar('poli'); const p = { x: (me.inCar || me).x + Math.cos(a) * d, y: (me.inCar || me).y + Math.sin(a) * d }; let tx = Math.round(p.x / TS), ty = Math.round(p.y / TS); for (let k = 0; k < 40 && T(tx, ty) !== 0; k++) { tx += R.pick([-1, 1, 0, 0]); ty += R.pick([0, 0, -1, 1]); } c.x = tx * TS + 8; c.y = ty * TS + 8; c.kind = 'poli'; c.v = 0; cops.push(c); }
function busted(wasted) {
  state = 'busted'; const pos = me.inCar || me; me.x = pos.x; me.y = pos.y;
  if (me.inCar) { me.inCar.driver = false; me.inCar = null; }
  const fine = Math.min(money, wasted ? 300 : 500); money -= fine; S.money = money; K.save(SAVE, S);
  K.sfx('lose'); K.stopMusic(); radioOn = false; mission = null;
  K.msg(wasted ? 'HAS CAÍDO' : '¡DETENIDO!', `-$${fine}`, 2400);
  setTimeout(() => { wanted = 0; cops = []; me.hp = 100; me.x = (6 * BLK + 6) * TS - 20; me.y = (6 * BLK + 2) * TS; state = 'play'; offer = newOffer(); }, 2600);
}

// ---------- Coches ----------
function carPhysics(c, thr, steer, hand, dt) {
  const maxV = c.kind === 'poli' ? 155 : c.kind === 'oro' ? 175 : 140;
  if (thr > 0) c.v += thr * 130 * dt; else if (thr < 0) c.v += thr * (c.v > 0 ? 240 : 90) * dt; else c.v *= 1 - 1.2 * dt;
  if (hand) c.v *= 1 - 1.8 * dt;
  c.v = K.clamp(c.v, -55, maxV);
  c.a += steer * (hand ? 3.6 : 2.5) * dt * K.clamp(c.v / 70, -1, 1);
  const nx = c.x + Math.cos(c.a) * c.v * dt, ny = c.y + Math.sin(c.a) * c.v * dt;
  const hitAt = (x, y) => solidAt(x + Math.cos(c.a) * 6, y + Math.sin(c.a) * 6) || solidAt(x - Math.cos(c.a) * 6, y - Math.sin(c.a) * 6) || x < 8 || y < 8 || x > WW - 8 || y > WH - 8;
  if (!hitAt(nx, ny)) { c.x = nx; c.y = ny; }
  else if (!hitAt(nx, c.y)) { c.x = nx; c.v *= 0.9; }
  else if (!hitAt(c.x, ny)) { c.y = ny; c.v *= 0.9; }
  else { if (Math.abs(c.v) > 60) { c.hp -= Math.abs(c.v) * 0.12; R.puff(c.x, c.y, 6, '#c2d3e0', 40, 0.3); if (c === me.inCar) { K.sfx('clang'); R.shake(0.2, 3); } } c.v *= -0.35; }
}
function aiCar(c, dt) {
  // sigue su carril y gira en los cruces
  const tx = c.x / TS | 0, ty = c.y / TS | 0, inX = (tx % BLK >= 6) && (ty % BLK >= 6), key = tx + ',' + ty;
  if (inX && c.decided !== key && !c.turn) {
    c.decided = key; const opts = [c.dir, (c.dir + 1) % 4, (c.dir + 3) % 4].filter(d => { const ex = tx + DX[d] * 3, ey = ty + DY[d] * 3; return ex > 0 && ey > 0 && ex < MW - 1 && ey < MH - 1; });
    const nd = R.pick(opts.length ? opts : [(c.dir + 2) % 4]); if (nd !== c.dir) c.turn = nd;
  }
  if (c.turn != null) {
    const lc = laneCenter(c.turn, c.x, c.y);
    const passed = c.dir % 2 === 0 ? (DX[c.dir] > 0 ? c.x >= lc : c.x <= lc) : (DY[c.dir] > 0 ? c.y >= lc : c.y <= lc);
    if (passed) { if (c.dir % 2 === 0) c.x = lc; else c.y = lc; c.dir = c.turn; c.turn = null; }
  }
  // frena si hay alguien delante
  let block = false; const fx = c.x + DX[c.dir] * 18, fy = c.y + DY[c.dir] * 18;
  for (const o of cars) if (o !== c && Math.abs(o.x - fx) < 10 && Math.abs(o.y - fy) < 10) { block = true; break; }
  if (Math.abs(me.x - fx) < 9 && Math.abs(me.y - fy) < 9 && !me.inCar) block = true;
  const target = block ? 0 : 70; c.v += K.clamp(target - c.v, -200 * dt, 60 * dt);
  if (block && me.inCar && R.dist(c, me.inCar) < 30 && (c.honk -= dt) < 0) { c.honk = 2; K.tone(330, 0.25, 'square', 0.04); K.tone(392, 0.25, 'square', 0.04); }
  const ta = c.dir * Math.PI / 2; c.a += K.wrapA(ta - c.a) * Math.min(1, dt * 8);
  // mantenerse en el carril
  const lc = laneCenter(c.dir, c.x, c.y); if (c.dir % 2 === 0) c.y += (lc - c.y) * Math.min(1, dt * 4); else c.x += (lc - c.x) * Math.min(1, dt * 4);
  c.x += DX[c.dir] * c.v * dt; c.y += DY[c.dir] * c.v * dt;
  if (c.x < -20 || c.y < -20 || c.x > WW + 20 || c.y > WH + 20) Object.assign(c, newCar(), { kind: c.kind });
}
function copAI(c, dt) {
  const tg = me.inCar || me, a = Math.atan2(tg.y - c.y, tg.x - c.x); let da = K.wrapA(a - c.a);
  const probe = solidAt(c.x + Math.cos(c.a) * 20, c.y + Math.sin(c.a) * 20); if (probe) da += 1.2;
  carPhysics(c, R.dist(c, tg) < 25 && !me.inCar ? 0.2 : 1, K.clamp(da * 2, -1, 1), false, dt);
  if (!me.inCar && R.dist(c, me) < 12 && state === 'play') busted(false);
}

// ---------- Actualización ----------
function update(dt) {
  if (state !== 'play') { for (const c of cars) aiCar(c, dt); return; }
  const I = K.input;
  for (const m of msgs) m.l -= dt; while (msgs.length && msgs[msgs.length - 1].l <= 0) msgs.pop();
  if (me.inCar) {
    const c = me.inCar; carPhysics(c, Math.max(I.r2v, K.held('a') ? 1 : 0) - Math.max(I.l2v, K.held('b') ? 1 : 0), I.lx, K.held('x') || K.held('r1'), dt);
    if (Math.abs(c.v) > 150 && R.frame % 30 === 0 && c.kind === 'oro') {}
    // atropellos y golpes
    for (const p of peds) if (!p.down && Math.abs(p.x - c.x) < 8 && Math.abs(p.y - c.y) < 8 && Math.abs(c.v) > 25) { p.down = 8; R.puff(p.x, p.y, 8, '#b13e53', 40, 0.4); K.sfx('hurt'); addWanted(1); }
    for (const o of cars) if (o !== c && Math.abs(o.x - c.x) < 12 && Math.abs(o.y - c.y) < 9) { const k = Math.abs(c.v) * 0.5; o.x += Math.cos(c.a) * 4; o.y += Math.sin(c.a) * 4; c.v *= 0.6; if (k > 30) { c.hp -= k * 0.05; o.hp -= k * 0.1; K.sfx('clang'); R.shake(0.15, 2); if (wanted === 0 && Math.random() < 0.3) addWanted(1); } }
    for (const o of cops) if (Math.abs(o.x - c.x) < 12 && Math.abs(o.y - c.y) < 10) { o.v *= 0.5; c.v *= 0.7; c.hp -= 0.6; if (wanted < 2) addWanted(1); if (R.frame % 8 === 0) K.sfx('clang'); }
    if (K.hit('y') && Math.abs(c.v) < 40) { me.inCar = null; c.driver = false; me.x = c.x + Math.cos(c.a + 1.57) * 12; me.y = c.y + Math.sin(c.a + 1.57) * 12; if (solidAt(me.x, me.y)) { me.x = c.x; me.y = c.y; } K.stopMusic(); radioOn = false; }
    if (c.hp <= 0) { R.puff(c.x, c.y, 40, ['#ef7d57', '#ffcd75', '#1a1c2c'], 100, 1); K.sfx('boom'); R.shake(0.6, 6); busted(true); cars.splice(cars.indexOf(c), 1); return; }
    if (R.frame % 7 === 0) K.tone(55 + Math.abs(c.v) * 0.7, 0.12, 'sawtooth', 0.015);
  } else {
    const sp = K.held('r1') || K.held('x') ? 80 : 50; const nx = me.x + I.lx * sp * dt, ny = me.y + I.ly * sp * dt;
    if (!solidAt(nx, me.y)) me.x = nx; if (!solidAt(me.x, ny)) me.y = ny;
    if (Math.hypot(I.lx, I.ly) > 0.2) me.a = Math.atan2(I.ly, I.lx);
    me.punch -= dt;
    if (K.hit('a') && me.punch <= 0) { me.punch = 0.4; K.sfx('swing'); for (const p of peds) if (!p.down && R.dist(p, me) < 14) { p.down = 6; K.sfx('hit'); addWanted(1); for (const q of peds) if (R.dist(q, p) < 80) q.flee = 4; } }
    if (K.hit('y')) { let best = null, bd = 18; for (const c of cars) { const d = R.dist(c, me); if (d < bd) { bd = d; best = c; } } if (best) { me.inCar = best; if (best.driver && best.kind !== 'poli') { addWanted(best.kind === 'oro' ? 0 : 1); note('¡COCHE ROBADO!'); const p = newPed(); p.x = best.x + 10; p.y = best.y; p.flee = 5; peds.push(p); } best.driver = false; best.kind = best.kind === 'poli' ? 'poli' : best.kind; if (cars.indexOf(best) < 0) cars.push(best); const ci = cops.indexOf(best); if (ci >= 0) { cops.splice(ci, 1); cars.push(best); addWanted(2); } K.sfx('ok'); radioOn = true; R.music(R.pick([[[262, 330, 392], [220, 277, 330], [175, 220, 262], [196, 247, 294]], [[196, 247, 294], [233, 294, 349], [262, 330, 392], [233, 294, 349]], [[330, 415, 494], [277, 349, 415], [294, 370, 440], [247, 311, 370]]]), 128 + Math.random() * 30 | 0, R.pick(['square', 'triangle'])); } }
  }
  // tráfico y peatones
  for (const c of cars) if (c !== me.inCar) { if (c.driver) aiCar(c, dt); else { c.v *= 1 - 2 * dt; c.x += Math.cos(c.a) * c.v * dt; c.y += Math.sin(c.a) * c.v * dt; } }
  for (const p of peds) {
    if (p.down > 0) { p.down -= dt; if (p.down <= 0) Object.assign(p, newPed()); continue; }
    p.t -= dt; p.flee -= dt; const sp = p.flee > 0 ? 45 : 16;
    if (p.flee > 0) { const a = Math.atan2(p.y - (me.inCar || me).y, p.x - (me.inCar || me).x); const nx = p.x + Math.cos(a) * sp * dt, ny = p.y + Math.sin(a) * sp * dt; if (!solidAt(nx, ny)) { p.x = nx; p.y = ny; } p.a = a; continue; }
    const nx = p.x + DX[p.dir] * sp * dt, ny = p.y + DY[p.dir] * sp * dt, nt = T((nx + DX[p.dir] * 6) / TS | 0, (ny + DY[p.dir] * 6) / TS | 0);
    if (nt !== 1 || p.t < 0) { p.dir = Math.random() * 4 | 0; p.t = 2 + Math.random() * 4; } else { p.x = nx; p.y = ny; }
    p.a = p.dir * Math.PI / 2;
  }
  // policía
  if (wanted > 0) { wantedT += dt; const near = cops.some(c => R.dist(c, me.inCar || me) < 160); if (!near && wantedT > 12) { wanted--; wantedT = 0; if (wanted === 0) { note('HAS DESPISTADO A LA POLICIA'); } } }
  while (cops.length < Math.min(wanted * 2, 8)) spawnCop();
  if (wanted === 0 && cops.length) cops.length = 0;
  for (const c of cops) copAI(c, dt);
  if (cops.length && R.frame % 40 === 0) { K.tone(R.frame % 80 ? 700 : 950, 0.3, 'triangle', 0.025); }
  // misión
  if (!mission && offer && R.dist(me.inCar || me, offer) < 16) startMission(offer.kind);
  missionTick(dt);
  const f = me.inCar || me, look = me.inCar ? 0.35 : 0; camX = K.clamp(f.x + Math.cos(f.a) * Math.abs(f.v || 0) * look - R.W / 2, 0, WW - R.W); camY = K.clamp(f.y + Math.sin(f.a) * Math.abs(f.v || 0) * look - R.H / 2, 0, WH - R.H);
}

// ---------- Dibujo ----------
function draw() {
  const sh = R.shakeOff(), cx = camX + sh.x, cy = camY + sh.y;
  R.clear('#000'); R.blitView(buf, cx, cy);
  const vis = (o, m) => o.x > cx - m && o.x < cx + R.W + m && o.y > cy - m && o.y < cy + R.H + m;
  for (const p of peds) if (vis(p, 8)) { if (p.down > 0) { R.rect(p.x - 4 - cx, p.y - 2 - cy, 8, 4, '#b13e53'); R.rect(p.x - 3 - cx, p.y - 1 - cy, 6, 2, '#e8b796'); } else R.drawRot(pedRots[p.col], p.a, p.x - cx, p.y - cy); }
  const tg = targetOf(); if (tg && vis(tg, 10)) { const bob = Math.sin(R.t * 5) * 2; R.disc(tg.x - cx, tg.y - cy, 9, 'rgba(255,205,117,.35)'); R.text(mission ? (mission.k === 'robo' && mission.step === 0 ? '' : '▼') : 'M', tg.x - cx, tg.y - cy - 14 + bob, '#ffcd75', { align: 'center', scale: 2, shadow: true }); }
  for (const c of cars) if (vis(c, 16)) { R.rect(c.x - 6 - cx + 2, c.y - 3 - cy + 3, 13, 7, 'rgba(0,0,0,.3)'); R.drawRot(c.kind === 'oro' ? goldRots : c.kind === 'poli' ? copRots[(R.frame >> 3) % 2] : carRots[c.col], c.a, c.x - cx, c.y - cy); if (c.hp < 40 && R.frame % 6 === 0) R.puff(c.x, c.y, 1, '#566c86', 15, 0.6); }
  for (const c of cops) if (vis(c, 16)) R.drawRot(copRots[(R.frame >> 3) % 2], c.a, c.x - cx, c.y - cy);
  if (!me.inCar && state === 'play') R.drawRot(meRots, me.a, me.x - cx, me.y - cy);
  R.drawParts(cx, cy);
  // flecha al objetivo si está fuera de la pantalla
  if (tg && !vis(tg, -10)) { const f = me.inCar || me, a = Math.atan2(tg.y - f.y, tg.x - f.x), ax = R.W / 2 + Math.cos(a) * 70, ay = R.H / 2 + Math.sin(a) * 60; R.disc(ax, ay, 4, '#ffcd75'); R.disc(ax + Math.cos(a) * 4, ay + Math.sin(a) * 4, 2, '#7a4a2a'); }
  // HUD
  R.text('$' + money, R.W - 4, 4, '#a7f070', { align: 'right', shadow: true });
  let st = ''; for (let i = 0; i < 5; i++) st += i < wanted ? '★' : '·'; R.text(st, R.W - 4, 12, wanted ? (R.frame % 20 < 10 ? '#ffcd75' : '#fff') : '#566c86', { align: 'right', shadow: true });
  R.rect(R.W - 51, 20, 50, 50, 'rgba(0,0,0,.5)'); R.draw(mini, R.W - 50, 21);
  const f = me.inCar || me; R.rect(R.W - 50 + f.x / 32 - 1, 21 + f.y / 32 - 1, 3, 3, '#fff'); if (tg) R.rect(R.W - 50 + tg.x / 32 - 1, 21 + tg.y / 32 - 1, 3, 3, R.frame % 20 < 10 ? '#ffcd75' : '#ef7d57');
  for (const c of cops) R.rect(R.W - 50 + c.x / 32, 21 + c.y / 32, 2, 2, R.frame % 10 < 5 ? '#ff4040' : '#4080ff');
  if (me.inCar) { R.bar(4, R.H - 10, 50, 5, me.inCar.hp / 100, me.inCar.hp > 35 ? '#38b764' : '#b13e53'); R.text(Math.round(Math.abs(me.inCar.v) * 0.8) + ' KM/H', 58, R.H - 10, '#fff', { shadow: true }); if (radioOn) R.text('♪ RADIO TONY', 4, R.H - 18, '#ff77a8', { shadow: true }); }
  if (mission) { R.text(mission.txt, 4, 4, '#ffcd75', { shadow: true }); R.text(Math.ceil(mission.t) + ' S', 4, 12, mission.t < 15 ? '#ff77a8' : '#fff', { shadow: true }); }
  else msgs.forEach((m, i) => R.text(m.t, 4, 4 + i * 8, i ? '#c2d3e0' : '#fff', { shadow: true }));
  if (!me.inCar && state === 'play') { for (const c of cars) if (R.dist(c, me) < 18) { R.text('△ ENTRAR', me.x - cx, me.y - cy - 14, '#fff', { align: 'center', shadow: true }); break; } }
}
function title() {
  state = 'menu';
  K.menu({ title: 'TONY CITY PIXEL', color: '#ffcd75', sub: 'La ciudad desde arriba: coge coches, haz misiones y escapa de la policía.', html: `Dinero <b>$${S.money}</b> · Misiones <b>${S.missions}</b>`,
    items: [{ t: 'Jugar', fn: start }, { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS', 'Andar / girar'], ['✕ R2', 'Acelerar · a pie: golpe'], ['○ L2', 'Frenar / marcha atrás'], ['□ R1', 'Freno de mano · a pie: correr'], ['△', 'Entrar / salir del coche'], ['START', 'Pausa']]), items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#ffcd75', start, [{ t: 'Menú', fn: title }]);
buildCity(); cars = []; for (let i = 0; i < 26; i++) cars.push(newCar()); peds = []; cops = []; me = { x: (6 * BLK + 6) * TS - 20, y: (6 * BLK + 2) * TS, a: 0 }; wanted = 0; money = S.money; state = 'menu'; camX = me.x - R.W / 2; camY = me.y - R.H / 2;
R.loop(update, draw); title();
