// GALAXIA PIXEL · matamarcianos horizontal con mejoras y jefes (NOVA RETRO)
R.init();
const SAVE = 'rgalaxiaSave', S = K.load(SAVE, { best: 0, boss: 0, games: 0, stage: 0 });
const shipS = R.spr(['..ww......', '.wbbw.....', 'wbbbbbbww.', 'kbbcccbbbw', 'wbbbbbbww.', '.wbbw.....', '..ww......'], { w: '#f4f4f4', b: '#41a6f6', c: '#73eff7', k: '#ef7d57' });
const EN = {
  dron: { s: R.spr(['..rrrr..', '.rryyrr.', 'rrykkyrr', '.rryyrr.', '..rrrr..'], { r: '#b13e53', y: '#ffcd75', k: '#1a1c2c' }), hp: 2, sc: 100 },
  ala: { s: R.spr(['p.......', 'pp..ppp.', 'ppppwwpp', 'pp..ppp.', 'p.......'], { p: '#b55df0', w: '#fff' }), hp: 3, sc: 150 },
  tanque: { s: R.spr(['..gggggg..', '.gglllggg.', 'ggllkkllgg', 'gggggggggg', '.g.g..g.g.'], { g: '#38b764', l: '#a7f070', k: '#1a1c2c' }), hp: 8, sc: 300 },
  roca: { s: R.spr(['..ssss..', '.ssllss.', 'sslsssss', 'ssssssds', '.ssssdd.', '..sddd..'], { s: '#94b0c2', l: '#c2d3e0', d: '#566c86' }), hp: 5, sc: 50 }
};
const bossS = R.spr(['......rrrrrr......', '....rrrrrrrrrr....', '..rrryyrrrryyrrr..', '.rrrykkyrrykkyrrr.', 'rrrrryyrrrryyrrrrr', 'rrrrrrrrrrrrrrrrrr', 'wwrrrrrrrrrrrrrrww', 'rrrrrrkkkkkkrrrrrr', '.rrrrkkyyyykkrrrr.', '..rrrrkkkkkkrrrr..', '....rrrrrrrrrr....', '......rrrrrr......'], { r: '#b13e53', y: '#ffcd75', k: '#1a1c2c', w: '#c2d3e0' });
for (const k in EN) EN[k].w = R.tint(EN[k].s, '#fff');
const bossW = R.tint(bossS, '#fff');
let me, shots, foes, ebul, pows, stars, score, stage, wave, waveT, state, boss, lives, power;

function start() {
  me = { x: 30, y: 90, inv: 2, cd: 0, bomb: 2 }; shots = []; foes = []; ebul = []; pows = []; score = 0; stage = 1; wave = 0; waveT = 1.5; state = 'play'; boss = null; lives = 3; power = 1;
  stars = []; for (let i = 0; i < 60; i++) stars.push({ x: Math.random() * R.W, y: Math.random() * R.H, z: 0.3 + Math.random() * 1.7 });
  S.games++; K.save(SAVE, S); R.clearParts();
  K.msg('FASE 1', 'Esquiva y dispara', 1500);
  R.music([[220, 262, 330], [196, 247, 294], [175, 220, 262], [196, 247, 330]], 150, 'square');
}
function spawnWave() {
  wave++;
  if (wave % 6 === 0) { boss = { x: R.W + 20, y: 90, hp: 160 + stage * 60, max: 160 + stage * 60, t: 0, cd: 1 }; K.msg('¡JEFE!', 'Nave nodriza', 1600); K.sfx('boom'); return; }
  const kind = R.pick(stage > 1 ? ['dron', 'ala', 'tanque', 'roca', 'ala'] : ['dron', 'ala', 'roca', 'dron']), n = kind === 'tanque' ? 2 : 6, pat = Math.random() * 3 | 0;
  for (let i = 0; i < n; i++) foes.push({ k: kind, x: R.W + 10 + i * (pat === 0 ? 14 : 22), y: pat === 0 ? 30 + i * 22 : pat === 1 ? 90 + Math.sin(i) * 40 : 20 + Math.random() * 140, y0: 0, t: i * 0.3, hp: EN[kind].hp * (1 + (stage - 1) * 0.5), pat, cd: 1 + Math.random() * 2 });
  foes.forEach(f => { if (!f.y0) f.y0 = f.y; });
}
function fire() {
  K.tone(1400, 0.05, 'square', 0.03, 0, 700);
  const p = Math.min(power, 5);
  const add = (dy, vy) => shots.push({ x: me.x + 10, y: me.y + 3 + dy, vx: 330, vy, d: 1 });
  add(0, 0); if (p >= 2) { add(-3, 0); add(3, 0); } if (p >= 3) { add(0, -60); add(0, 60); } if (p >= 4) { add(0, -120); add(0, 120); } if (p >= 5) shots.push({ x: me.x, y: me.y + 3, vx: -250, vy: 0, d: 1 });
}
function hurt() {
  if (me.inv > 0) return; lives--; me.inv = 2.2; power = Math.max(1, power - 1); K.sfx('boom'); R.shake(0.4, 4); R.doFlash(0.2); R.puff(me.x + 5, me.y + 3, 24, ['#41a6f6', '#fff', '#ef7d57'], 80, 0.8);
  if (lives < 0) { state = 'over'; S.best = Math.max(S.best, score); S.stage = Math.max(S.stage, stage); K.save(SAVE, S); setTimeout(() => K.menu({ title: 'GAME OVER', color: '#ff77a8', sub: `Puntos ${score} · Récord ${S.best} · Fase ${stage}`, items: [{ t: 'Otra vez', fn: start }, { t: 'Menú', fn: title }] }), 1200); }
}
function boom(x, y, big) { R.puff(x, y, big ? 40 : 12, ['#ffcd75', '#ef7d57', '#b13e53', '#fff'], big ? 110 : 60, big ? 1 : 0.5); K.noise(big ? 0.8 : 0.25, big ? 0.5 : 0.25, 600, 'lowpass'); if (big) R.shake(0.5, 5); }
function update(dt) {
  for (const s of stars) { s.x -= s.z * 40 * dt; if (s.x < 0) { s.x = R.W; s.y = Math.random() * R.H; } }
  if (state !== 'play') return;
  const I = K.input; me.x = K.clamp(me.x + I.lx * 130 * dt, 2, R.W - 14); me.y = K.clamp(me.y + I.ly * 130 * dt, 10, R.H - 9); me.inv -= dt; me.cd -= dt;
  if ((K.held('a') || K.held('r2') || I.usingPad === false && K.held('a')) && me.cd <= 0) { fire(); me.cd = 0.11; }
  if ((K.hit('x') || K.hit('b')) && me.bomb > 0) { me.bomb--; R.doFlash(0.4); R.shake(0.5, 5); K.sfx('boom'); ebul.length = 0; for (const f of foes) { f.hp -= 20; } if (boss) boss.hp -= 25; }
  if (R.frame % 4 === 0) R.puff(me.x, me.y + 3, 1, ['#ef7d57', '#ffcd75'], 20, 0.25);
  // oleadas
  if (!boss && foes.length === 0) { waveT -= dt; if (waveT <= 0) { spawnWave(); waveT = 1.2; } }
  for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.x += s.vx * dt; s.y += s.vy * dt; if (s.x > R.W + 4 || s.x < -4 || s.y < -4 || s.y > R.H + 4) shots.splice(i, 1); }
  for (let i = foes.length - 1; i >= 0; i--) {
    const f = foes[i], E = EN[f.k]; f.t += dt;
    f.x -= (f.k === 'roca' ? 55 : f.k === 'tanque' ? 30 : 70) * dt;
    if (f.pat === 1) f.y = f.y0 + Math.sin(f.t * 3) * 30; else if (f.pat === 2 && f.k === 'ala') f.y += (me.y - f.y) * dt * 0.8;
    f.cd -= dt; if (f.cd <= 0 && f.x < R.W - 10 && f.k !== 'roca') { f.cd = f.k === 'tanque' ? 1.2 : 2.5 + Math.random() * 2; const a = Math.atan2(me.y - f.y, me.x - f.x); const n = f.k === 'tanque' ? 3 : 1; for (let k = 0; k < n; k++) { const aa = a + (k - (n - 1) / 2) * 0.25; ebul.push({ x: f.x, y: f.y + 2, vx: Math.cos(aa) * 85, vy: Math.sin(aa) * 85 }); } }
    for (let j = shots.length - 1; j >= 0; j--) { const s = shots[j]; if (s.x > f.x - 2 && s.x < f.x + E.s.width + 2 && s.y > f.y - 2 && s.y < f.y + E.s.height + 2) { f.hp -= s.d; shots.splice(j, 1); f.flash = 0.06; if (f.hp <= 0) break; } }
    if (f.hp <= 0) { score += E.sc; boom(f.x + 4, f.y + 3); if (Math.random() < 0.12) pows.push({ x: f.x, y: f.y, k: Math.random() < 0.75 ? 'P' : 'B' }); foes.splice(i, 1); continue; }
    if (f.x < -20) { foes.splice(i, 1); continue; }
    if (Math.abs(f.x + 4 - me.x - 5) < 8 && Math.abs(f.y + 3 - me.y - 3) < 6) hurt();
    f.flash -= dt;
  }
  if (boss) {
    const b = boss; b.t += dt; b.x += ((R.W - 50) - b.x) * dt; b.y = 90 + Math.sin(b.t * 1.2) * 55; b.cd -= dt;
    if (b.cd <= 0) { b.cd = b.hp < b.max / 2 ? 0.55 : 0.85; const n = b.hp < b.max / 2 ? 9 : 6; for (let k = 0; k < n; k++) { const a = Math.PI + (k - (n - 1) / 2) * 0.22 + Math.sin(b.t) * 0.3; ebul.push({ x: b.x, y: b.y, vx: Math.cos(a) * 80, vy: Math.sin(a) * 80 }); } K.tone(220, 0.12, 'sawtooth', 0.05); }
    for (let j = shots.length - 1; j >= 0; j--) { const s = shots[j]; if (Math.abs(s.x - b.x) < 18 && Math.abs(s.y - b.y) < 12) { b.hp -= s.d; b.flash = 0.05; shots.splice(j, 1); if (R.frame % 3 === 0) R.puff(s.x, s.y, 2, '#ffcd75', 30, 0.2); } }
    b.flash -= dt;
    if (b.hp <= 0) { boom(b.x, b.y, true); score += 5000; S.boss++; boss = null; stage++; power = Math.min(5, power + 1); me.bomb++; K.sfx('win'); K.msg(`FASE ${stage}`, '¡Jefe destruido!', 2000); S.stage = Math.max(S.stage, stage); K.save(SAVE, S); }
  }
  for (let i = ebul.length - 1; i >= 0; i--) { const e = ebul[i]; e.x += e.vx * dt; e.y += e.vy * dt; if (e.x < -4 || e.x > R.W + 4 || e.y < -4 || e.y > R.H + 4) { ebul.splice(i, 1); continue; } if (Math.abs(e.x - me.x - 5) < 4 && Math.abs(e.y - me.y - 3) < 3) { ebul.splice(i, 1); hurt(); } }
  for (let i = pows.length - 1; i >= 0; i--) { const p = pows[i]; p.x -= 30 * dt; if (Math.abs(p.x - me.x - 5) < 9 && Math.abs(p.y - me.y - 3) < 9) { if (p.k === 'P') { power = Math.min(5, power + 1); K.msg('¡MEJORA!', `Disparo nivel ${power}`, 900); } else { me.bomb++; K.msg('+1 BOMBA'); } K.sfx('pickup'); pows.splice(i, 1); } else if (p.x < -10) pows.splice(i, 1); }
}
function draw() {
  const sh = R.shakeOff(), g = R.ctx;
  R.clear('#0b0b16');
  for (const s of stars) { g.fillStyle = s.z > 1.4 ? '#f4f4f4' : s.z > 0.8 ? '#94b0c2' : '#566c86'; g.fillRect(s.x | 0, s.y | 0, s.z > 1.4 ? 2 : 1, 1); }
  g.save(); g.translate(sh.x, sh.y);
  g.fillStyle = '#73eff7'; for (const s of shots) g.fillRect(s.x | 0, s.y | 0, 5, 1);
  for (const f of foes) { const s = EN[f.k].s; R.draw(f.flash > 0 ? EN[f.k].w : s, f.x, f.y); }
  if (boss) { R.drawC(boss.flash > 0 ? bossW : bossS, boss.x, boss.y); }
  for (const p of pows) { R.rect(p.x - 4, p.y - 4, 9, 9, p.k === 'P' ? '#38b764' : '#b13e53'); R.text(p.k, p.x - 1, p.y - 2, '#fff'); }
  if (state === 'play' && !(me.inv > 0 && R.frame % 6 < 3)) R.draw(shipS, me.x, me.y);
  for (const e of ebul) { R.rect(e.x - 1, e.y - 1, 3, 3, '#ff77a8'); R.rect(e.x, e.y, 1, 1, '#fff'); }
  R.drawParts(0, 0); g.restore();
  R.drawFlash();
  R.text(String(score).padStart(7, '0'), 4, 4, '#fff', { shadow: true }); R.text('FASE ' + stage, 4, 12, '#73eff7', { shadow: true });
  R.text('♥'.repeat(Math.max(0, lives + 1)), R.W - 4, 4, '#ff77a8', { align: 'right', shadow: true }); R.text('BOMBAS ' + me.bomb, R.W - 4, 12, '#ffcd75', { align: 'right', shadow: true });
  if (boss) R.bar(R.W / 2 - 60, R.H - 8, 120, 5, boss.hp / boss.max, '#b13e53', '#1a1c2c');
}
function title() {
  state = 'menu';
  K.menu({ title: 'GALAXIA PIXEL', color: '#73eff7', sub: 'Matamarcianos: mejora tu disparo, usa bombas y derrota a las naves nodriza.', html: `Récord <b>${S.best}</b> · Jefes <b>${S.boss}</b> · Mejor fase <b>${S.stage || 1}</b>`,
    items: [{ t: 'Despegar', fn: start }, { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS ✚', 'Mover la nave'], ['✕ R2', 'Disparar (mantener)'], ['□ ○', 'Bomba: borra las balas'], ['START', 'Pausa']]), items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#73eff7', start, [{ t: 'Menú', fn: title }]);
me = { x: 30, y: 90, inv: 0, bomb: 2 }; shots = []; foes = []; ebul = []; pows = []; stars = []; for (let i = 0; i < 60; i++) stars.push({ x: Math.random() * R.W, y: Math.random() * R.H, z: 0.3 + Math.random() * 1.7 }); score = 0; stage = 1; lives = 3; state = 'menu';
R.loop(update, draw); title();
