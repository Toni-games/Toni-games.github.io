// AVENTURA PIXEL · plataformas con salto variable, impulso y 5 mundos (NOVA RETRO)
R.init();
const TS = 16, ROWS = 11, SAVE = 'raventuraSave', S = K.load(SAVE, { world: 1, coins: 0, wins: 0, best: {} });
// Trozos de nivel (16 de ancho). # suelo · = bloque · ? caja con moneda · o moneda · ^ pinchos · E bicho · F murciélago · S muelle · ~ vacío mortal · C bandera de control
const CH = [
  ['................', '................', '................', '................', '................', '................', '................', '................', '................', '################', '################'],
  ['................', '................', '................', '................', '.......ooo......', '......=?==......', '................', '................', '.....E......E...', '################', '################'],
  ['................', '................', '................', '................', '................', '.....ooo........', '................', '....======......', '................', '####......######', '####~~~~~~######'],
  ['................', '................', '................', '..........o.....', '.........===....', '................', '.....===........', '................', '..o.......^^^...', '################', '################'],
  ['................', '................', '................', '.......F........', '................', '...o..o..o..o...', '................', '................', '................', '##..##..##..####', '##~~##~~##~~####'],
  ['................', '................', '...........ooo..', '...........===..', '................', '.......===......', '................', '...===..........', '................', '################', '################'],
  ['................', '................', '................', '................', '.............o..', '............###.', '.........o..###.', '........###.###.', '.....o..###.###.', '################', '################'],
  ['................', '................', '................', '.......ooo......', '................', '................', '................', '................', '...S.....E...S..', '######^^^^######', '################'],
  ['................', '................', '................', '................', '.......?.?......', '................', '................', '..E.....E.....E.', '................', '################', '################'],
  ['................', '................', '................', '......F...F.....', '................', '..==........==..', '................', '................', '......o..o......', '###..........###', '###~~~~~~~~~~###'],
  ['................', '................', '...o.......o....', '..===.....===...', '................', '.......=........', '......===.......', '................', '................', '####..####..####', '####~~####~~####'],
  ['................', '................', '................', '................', '................', '...ooooooooo....', '..===========...', '................', '..E...^...E...^.', '################', '################']
];
const WORLDS = [
  { n: 'PRADERA', sky: ['#41a6f6', '#73eff7'], g: '#38b764', d: '#7a4a2a', b: '#c79a6b', hills: '#257179' },
  { n: 'CUEVA CRISTAL', sky: ['#1a1c2c', '#333c57'], g: '#73eff7', d: '#29366f', b: '#566c86', hills: '#29366f' },
  { n: 'MONTE NEVADO', sky: ['#94b0c2', '#f4f4f4'], g: '#f4f4f4', d: '#566c86', b: '#94b0c2', hills: '#c2d3e0' },
  { n: 'CASTILLO LAVA', sky: ['#5d275d', '#b13e53'], g: '#ef7d57', d: '#333c57', b: '#566c86', hills: '#3a1530' },
  { n: 'CIELO ESTELAR', sky: ['#0b0b16', '#29366f'], g: '#ffcd75', d: '#5d275d', b: '#ff77a8', hills: '#1a1c2c' }
];
const heroR = R.spr(['..rrrr..', '.rrrrrr.', '.sskss..', '.ssssss.', '..ss....', '.bbbbbb.', 'sbbbbbbs', '..bbbb..', '..b..b..', '.kk..kk.'], { r: '#b13e53', s: '#f0c8a0', k: '#1a1c2c', b: '#3b5dc9' });
const heroL = R.flip(heroR);
const heroRun = R.spr(['..rrrr..', '.rrrrrr.', '.sskss..', '.ssssss.', '..ss....', '.bbbbbb.', 'sbbbbbbs', '..bbbb..', '.b....b.', 'kk....kk'], { r: '#b13e53', s: '#f0c8a0', k: '#1a1c2c', b: '#3b5dc9' }), heroRunL = R.flip(heroRun);
const bugS = [R.spr(['..gggg..', '.gggggg.', 'gwkggwkg', 'gggggggg', '.gggggg.', '.k....k.'], { g: '#a7f070', w: '#fff', k: '#1a1c2c' }), R.spr(['..gggg..', '.gggggg.', 'gwkggwkg', 'gggggggg', '.gggggg.', 'k......k'], { g: '#a7f070', w: '#fff', k: '#1a1c2c' })];
const batS = [R.spr(['p......p', 'pp.pp.pp', '.pwppwp.', '..pppp..'], { p: '#b55df0', w: '#fff' }), R.spr(['........', '.pppppp.', 'ppwppwpp', 'p.pppp.p'], { p: '#b55df0', w: '#fff' })];
let lvl, W, buf, coins, foes, springs, flags, me, cam, state, wi, lives, ccount, timer, checkpoint, goalX;

function seedRand(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function build(w) {
  wi = w; const th = WORLDS[w], rnd = seedRand(w * 977 + 13), nCh = 9 + w * 2;
  const pick = []; pick.push(0); for (let i = 0; i < nCh; i++) pick.push(1 + Math.floor(rnd() * Math.min(CH.length - 1, 5 + w * 2)));
  pick.push(0); pick.push(0);
  lvl = []; for (let r = 0; r < ROWS; r++) lvl.push(pick.map(k => CH[k][r]).join('').split(''));
  W = lvl[0].length; coins = []; foes = []; springs = []; flags = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < W; c++) {
    const t = lvl[r][c];
    if (t === 'o') { coins.push({ x: c * TS + 8, y: r * TS + 12, got: false }); lvl[r][c] = '.'; }
    if (t === 'E') { foes.push({ k: 'bug', x: c * TS, y: r * TS + 14, vx: -22, vy: 0, alive: true }); lvl[r][c] = '.'; }
    if (t === 'F') { foes.push({ k: 'bat', x: c * TS, y: r * TS + 8, y0: r * TS + 8, vx: -28, t: c, alive: true }); lvl[r][c] = '.'; }
    if (t === 'S') { springs.push({ x: c * TS, y: r * TS + 16 }); lvl[r][c] = '.'; }
  }
  // banderas de control a mitad
  const mid = Math.floor(pick.length / 2) * 16; flags.push({ x: mid * TS, got: false }); goalX = (W - 8) * TS;
  // el mapa se dibuja una vez
  buf = R.buffer(W * TS, 180, g => {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < W; c++) {
      const t = lvl[r][c], X = c * TS, Y = r * TS + 4;
      if (t === '#') { const top = r === 0 || lvl[r - 1][c] !== '#'; g.fillStyle = th.d; g.fillRect(X, Y, TS, TS); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(X + ((c * 7) % 11), Y + 6 + ((r * 3) % 7), 3, 2); if (top) { g.fillStyle = th.g; g.fillRect(X, Y, TS, 5); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X, Y, TS, 1); g.fillStyle = th.g; g.fillRect(X + 3, Y + 5, 2, 2); g.fillRect(X + 10, Y + 5, 2, 1); } }
      else if (t === '=' || t === '?') { g.fillStyle = t === '?' ? '#ffcd75' : th.b; g.fillRect(X, Y, TS, TS); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X, Y + TS - 2, TS, 2); g.fillRect(X + TS - 2, Y, 2, TS); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X, Y, TS, 1); g.fillRect(X, Y, 1, TS); if (t === '?') { g.fillStyle = '#7a4a2a'; g.fillRect(X + 6, Y + 3, 4, 2); g.fillRect(X + 9, Y + 5, 2, 3); g.fillRect(X + 7, Y + 8, 2, 2); g.fillRect(X + 7, Y + 11, 2, 2); } else { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(X, Y + 7, TS, 1); g.fillRect(X + 7, Y, 1, 7); g.fillRect(X + 3, Y + 8, 1, 8); } }
      else if (t === '^') { g.fillStyle = '#c2d3e0'; for (let k = 0; k < 4; k++) { for (let h = 0; h < 6; h++) g.fillRect(X + k * 4 + (h >> 1), Y + TS - 1 - h, 4 - (h >> 1) * 2 || 1, 1); } }
    }
  });
}
const tile = (c, r) => (r < 0 ? '.' : r >= ROWS ? '~' : c < 0 || c >= W ? '#' : lvl[r][c]);
const solidT = t => t === '#' || t === '=' || t === '?';
function solidAt(x, y) { return solidT(tile(Math.floor(x / TS), Math.floor((y - 4) / TS))); }

function start(w, keep) {
  build(w); if (!keep) { lives = 3; ccount = 0; }
  me = { x: 40, y: 100, vx: 0, vy: 0, w: 8, h: 10, ground: false, coyote: 0, buf: 0, face: 1, dash: 0, dashCd: 0, canDash: true, dead: 0, inv: 0, jumps: 0 };
  checkpoint = { x: 40, y: 100 }; cam = 0; timer = 0; state = 'play'; R.clearParts();
  K.msg(`MUNDO ${w + 1}`, WORLDS[w].n, 1800);
  const mus = [[[262, 330, 392], [349, 440, 523], [392, 494, 587], [262, 330, 392]], [[220, 262, 330], [175, 220, 262], [196, 247, 294], [165, 208, 247]], [[294, 370, 440], [247, 311, 370], [262, 330, 392], [220, 277, 330]], [[196, 233, 294], [175, 208, 262], [156, 196, 233], [175, 220, 262]], [[330, 415, 494], [294, 370, 440], [262, 330, 392], [294, 370, 440]]][w];
  R.music(mus, 140 + w * 6, w === 1 ? 'triangle' : 'square');
}
function die() {
  if (me.dead) return; me.dead = 1; lives--; K.sfx('lose'); R.shake(0.3, 4); R.puff(me.x + 4, me.y + 5, 20, ['#b13e53', '#3b5dc9', '#f0c8a0'], 70, 0.8, 100);
}
function respawn() {
  if (lives <= 0) { state = 'over'; K.menu({ title: 'FIN DE LA PARTIDA', color: '#ff77a8', sub: `Monedas: ${ccount} · Llegaste al mundo ${wi + 1}`, items: [{ t: 'Reintentar este mundo', fn: () => start(wi) }, { t: 'Menú', fn: title }] }); return; }
  Object.assign(me, { x: checkpoint.x, y: checkpoint.y, vx: 0, vy: 0, dead: 0, inv: 1.5, dash: 0 });
}
function collide(axis) {
  const x0 = me.x, y0 = me.y, w = me.w, h = me.h;
  const pts = axis === 'x' ? [[me.vx > 0 ? x0 + w : x0, y0 + 1], [me.vx > 0 ? x0 + w : x0, y0 + h - 1]] : [[x0 + 1, me.vy > 0 ? y0 + h : y0], [x0 + w - 1, me.vy > 0 ? y0 + h : y0]];
  for (const [px, py] of pts) {
    const c = Math.floor(px / TS), r = Math.floor((py - 4) / TS), t = tile(c, r);
    if (solidT(t)) {
      if (axis === 'x') { me.x = me.vx > 0 ? c * TS - w - 0.01 : (c + 1) * TS + 0.01; me.vx = 0; }
      else {
        if (me.vy > 0) { me.y = r * TS + 4 - h - 0.01; me.ground = true; me.jumps = 0; me.canDash = true; }
        else { me.y = (r + 1) * TS + 4 + 0.01; if (t === '?') { lvl[r][c] = '='; repaint(c, r); ccount++; S.coins++; K.sfx('coin'); R.puff(c * TS + 8, r * TS, 8, '#ffcd75', 50, 0.5, -40); } else K.tone(140, 0.06, 'square', 0.08); }
        me.vy = 0;
      }
      return;
    }
  }
}
function repaint(c, r) { const g = buf.getContext('2d'), X = c * TS, Y = r * TS + 4, th = WORLDS[wi]; g.fillStyle = th.b; g.fillRect(X, Y, TS, TS); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X, Y + TS - 2, TS, 2); g.fillRect(X + TS - 2, Y, 2, TS); }

function update(dt) {
  if (state !== 'play') return;
  timer += dt;
  if (me.dead) { me.dead += dt; me.vy += 500 * dt; me.y += me.vy * dt; if (me.dead > 1.4) respawn(); return; }
  const I = K.input, run = 105, acc = me.ground ? 900 : 620;
  me.inv -= dt; me.dashCd -= dt;
  // impulso (□ / R1): un sprint en el aire
  if ((K.hit('x') || K.hit('r1')) && me.canDash && me.dashCd <= 0) { me.dash = 0.16; me.dashCd = 0.45; me.canDash = me.ground; me.vx = me.face * 260; me.vy = 0; K.sfx('swing'); R.puff(me.x + 4, me.y + 5, 6, '#fff', 40, 0.3); }
  if (me.dash > 0) { me.dash -= dt; if (R.frame % 2 === 0) R.puff(me.x + 4, me.y + 5, 1, '#73eff7', 5, 0.3); }
  else {
    const tx = I.lx * run; if (Math.abs(I.lx) > 0.1) me.face = Math.sign(I.lx);
    me.vx += K.clamp(tx - me.vx, -acc * dt, acc * dt);
    me.vy += (me.vy < 0 && !K.held('a') ? 1100 : 620) * dt; me.vy = Math.min(me.vy, 340);
  }
  // salto con tiempo de gracia y doble salto
  me.coyote = me.ground ? 0.1 : me.coyote - dt; me.buf = K.hit('a') ? 0.12 : me.buf - dt;
  if (me.buf > 0 && (me.coyote > 0 || me.jumps < 2)) { if (me.coyote <= 0) { me.jumps = 2; R.puff(me.x + 4, me.y + 10, 6, '#fff', 30, 0.3); K.tone(700, 0.1, 'square', 0.06, 0, 1200); } else { me.jumps = 1; K.tone(500, 0.1, 'square', 0.06, 0, 900); } me.vy = -238; me.buf = 0; me.coyote = 0; me.ground = false; }
  me.ground = false;
  me.x += me.vx * dt; collide('x'); me.y += me.vy * dt; collide('y');
  if (me.x < cam) me.x = cam;
  // muelles
  for (const s of springs) if (me.vy > 0 && Math.abs(me.x + 4 - s.x - 8) < 9 && Math.abs(me.y + me.h - s.y) < 6) { me.vy = -390; me.jumps = 1; K.tone(300, 0.25, 'triangle', 0.12, 0, 900); s.t = 0.2; }
  // pinchos y vacío
  const ft = tile(Math.floor((me.x + 4) / TS), Math.floor((me.y + me.h - 4 + 1) / TS));
  if (ft === '^' && me.inv <= 0) die();
  if (me.y > 190) die();
  // monedas
  for (const c of coins) if (!c.got && Math.abs(c.x - me.x - 4) < 9 && Math.abs(c.y - me.y - 5) < 10) { c.got = true; ccount++; S.coins++; K.sfx('coin'); R.puff(c.x, c.y, 5, '#ffcd75', 30, 0.3); if (ccount % 50 === 0) { lives++; K.msg('+1 VIDA'); } }
  // enemigos
  for (const f of foes) if (f.alive) {
    if (Math.abs(f.x - me.x) > 260) continue;
    if (f.k === 'bug') { f.vy += 600 * dt; f.x += f.vx * dt; const ahead = f.vx > 0 ? f.x + 9 : f.x - 1; if (solidAt(ahead, f.y + 2) || !solidAt(ahead, f.y + 9)) f.vx *= -1; f.y += f.vy * dt; if (solidAt(f.x + 4, f.y + 6)) { f.y = Math.floor((f.y + 6 - 4) / TS) * TS + 4 - 6; f.vy = 0; } }
    else { f.t += dt; f.x += f.vx * dt; f.y = f.y0 + Math.sin(f.t * 3) * 14; if (Math.abs(f.x - me.x) < 4 || f.t % 4 < dt) f.vx = (me.x > f.x ? 1 : -1) * 28; }
    if (Math.abs(f.x + 4 - me.x - 4) < 9 && Math.abs(f.y + 3 - me.y - 5) < 9 && !me.dead) {
      if (me.vy > 40 && me.y + me.h < f.y + 6 || me.dash > 0) { f.alive = false; me.vy = -200; me.jumps = 1; me.canDash = true; K.sfx('hit'); R.puff(f.x + 4, f.y + 3, 10, f.k === 'bug' ? '#a7f070' : '#b55df0', 50, 0.4); S.coins++; ccount++; }
      else if (me.inv <= 0) die();
    }
  }
  // bandera de control y meta
  for (const fl of flags) if (!fl.got && me.x > fl.x) { fl.got = true; checkpoint = { x: fl.x, y: 60 }; K.sfx('pickup'); K.msg('¡CONTROL!', '', 900); }
  if (me.x > goalX) { state = 'win'; K.sfx('win'); S.world = Math.max(S.world, wi + 2); const k = 'w' + wi; if (!S.best[k] || timer < S.best[k]) S.best[k] = timer; if (wi === 4) S.wins++; K.save(SAVE, S);
    setTimeout(() => K.menu({ title: wi === 4 ? '¡AVENTURA COMPLETADA!' : '¡MUNDO SUPERADO!', color: '#ffcd75', sub: `Tiempo ${timer.toFixed(1)} s · Monedas ${ccount}`, items: wi < 4 ? [{ t: `Mundo ${wi + 2}`, fn: () => start(wi + 1, true) }, { t: 'Menú', fn: title }] : [{ t: 'Menú', fn: title }] }), 700); }
  cam = K.clamp(Math.max(cam, me.x - 130), 0, W * TS - R.W);
}
function draw() {
  const th = WORLDS[wi || 0], sh = R.shakeOff(), cx = Math.round(cam) + sh.x;
  R.rect(0, 0, R.W, 90, th.sky[0]); R.rect(0, 90, R.W, 90, th.sky[1]);
  // colinas lejanas (paralaje)
  const g = R.ctx; g.fillStyle = th.hills; for (let i = -1; i < 6; i++) { const x = i * 80 - (cam * 0.3) % 80; for (let k = 0; k < 30; k++) g.fillRect(x + k * 2, 140 - Math.sin(k / 30 * Math.PI) * 40, 2, 60); }
  if (wi === 4 || wi === 1) { g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect((i * 97 - cam * 0.1) % R.W + (i * 97 - cam * 0.1 < 0 ? R.W : 0), (i * 53) % 90, 1, 1); }
  R.ctx.drawImage(buf, cx, 0, R.W, 180, 0, 0, R.W, 180);
  for (const s of springs) { R.rect(s.x - cx + 3, s.y - 3, 10, 3, '#b13e53'); R.rect(s.x - cx + 5, s.y, 6, 4, '#c2d3e0'); }
  for (const c of coins) if (!c.got && c.x > cam - 8 && c.x < cam + R.W + 8) { const w = [4, 3, 1, 3][(R.frame >> 3) % 4]; R.rect(c.x - w / 2 - cx, c.y - 3, w, 7, '#ffcd75'); R.rect(c.x - w / 2 - cx, c.y - 3, 1, 7, '#fff'); }
  for (const f of flags) { R.rect(f.x - cx, 60, 2, 92, '#c2d3e0'); R.rect(f.x - cx + 2, 60, 10, 7, f.got ? '#38b764' : '#b13e53'); }
  R.rect(goalX - cx, 40, 2, 112, '#f4f4f4'); for (let k = 0; k < 4; k++) R.rect(goalX - cx + 2, 40 + k * 4, 14, 2, k % 2 ? '#ffcd75' : '#fff');
  for (const f of foes) if (f.alive && f.x > cam - 10 && f.x < cam + R.W + 10) R.draw(f.k === 'bug' ? bugS[(R.frame >> 3) % 2] : batS[(R.frame >> 2) % 2], f.x - cx, f.y);
  if (!(me.inv > 0 && R.frame % 6 < 3)) { const moving = Math.abs(me.vx) > 20 && me.ground && (R.frame >> 3) % 2; R.draw(me.face > 0 ? (moving ? heroRun : heroR) : (moving ? heroRunL : heroL), me.x - cx, me.y); }
  R.drawParts(cx, 0);
  R.text(`MUNDO ${wi + 1}`, 4, 4, '#fff', { shadow: true }); R.text(`♥ ${lives}`, 4, 12, '#ff77a8', { shadow: true }); R.text(`$ ${ccount}`, 4, 20, '#ffcd75', { shadow: true });
  R.text(timer.toFixed(0), R.W - 4, 4, '#fff', { align: 'right', shadow: true });
  const p = K.clamp(me.x / goalX, 0, 1); R.rect(R.W / 2 - 40, 5, 80, 2, 'rgba(0,0,0,.5)'); R.rect(R.W / 2 - 40 + p * 78, 3, 3, 6, '#ffcd75');
}
function title() {
  state = 'menu';
  const opts = []; for (let w = 0; w < Math.min(5, S.world); w++) opts.push({ t: `Mundo ${w + 1}: ${WORLDS[w].n}${S.best['w' + w] ? ' · ' + S.best['w' + w].toFixed(1) + ' s' : ''}`, fn: () => start(w) });
  K.menu({ title: 'AVENTURA PIXEL', color: '#ffcd75', sub: 'Corre, salta, haz doble salto e impulsos por 5 mundos.', html: `Monedas totales <b>${S.coins}</b>`,
    items: [...opts, { t: 'Controles', fn: () => K.menu({ title: 'CONTROLES', html: K.keysHtml([['LS ✚', 'Moverse'], ['✕', 'Saltar (mantén = más alto) · doble salto'], ['□ R1', 'Impulso'], ['START', 'Pausa']]), items: [{ t: 'Volver', fn: title }], back: title }) }] });
}
R.pauseMenu('PAUSA', '#ffcd75', () => start(wi), [{ t: 'Menú', fn: title }]);
build(0); me = { x: 40, y: 100, vx: 0, vy: 0, w: 8, h: 10, face: 1 }; cam = 0; lives = 3; ccount = 0; timer = 0; state = 'menu';
R.loop(update, draw); title();
