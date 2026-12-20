/* HUELLAS · MOD: Multijugador online (Modo Fiesta) — pon este archivo en la carpeta «Huellas mods» junto a Huellas.exe */
if (!window.HuellasMod) throw new Error("Este mod necesita Huellas 3.0 o más nuevo");
/* =========================================================
   HUELLAS — MODO FIESTA: multijugador online entre dispositivos
   Salas con código de 3 letras. Conexión directa (WebRTC) con PeerJS.
   Juegos: recreo libre, Carrera de bellotas y Pilla-pilla.
   ========================================================= */
const NET = { peer: null, host: false, code: '', conns: {}, players: {}, myId: 'H', sendT: 0, game: null, lib: null, lastState: 0, status: '' };
const ARENA0 = 14150, ARENA1 = 17000;
const PARTY_ANIMALS = ['zorro', 'topo', 'pajaro', 'conejo', 'nutria', 'ciervo', 'jabali', 'lobo', 'oso'];
const ANIMAL_NAME = { zorro: 'Zorro', topo: 'Topo', pajaro: 'Pájaro', conejo: 'Conejo', nutria: 'Nutria', ciervo: 'Ciervo', jabali: 'Jabalí', lobo: 'Lobo', oso: 'Oso' };
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
G.party = false;
let myAnimal = 'zorro', codeIn = ['A', 'A', 'A'], codeSlot = 0;
try { myAnimal = localStorage.getItem('huellas_animal_fiesta') || 'zorro'; } catch (e) { }
function loadPeerLib() {
  if (window.Peer) return Promise.resolve();
  if (NET.lib) return NET.lib;
  const SRC = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'https://toni-games.github.io/huellas/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'];
  NET.lib = new Promise((ok, bad) => {
    let i = 0;
    const next = () => { if (i >= SRC.length) { NET.lib = null; bad(new Error('lib')); return; } const s = document.createElement('script'); s.src = SRC[i++]; s.onload = () => window.Peer ? ok() : next(); s.onerror = next; document.head.appendChild(s); };
    next();
  });
  return NET.lib;
}
const peerId = code => 'huellas-fiesta-' + code.toLowerCase();
function applyAnimal(a) {
  myAnimal = a; try { localStorage.setItem('huellas_animal_fiesta', a); } catch (e) { }
  if (a === 'topo') { P.char = 'mole'; P.h = 20; P.hw = 11; P.form = null; G.X.form = null; }
  else { P.char = 'fox'; P.h = 26; P.hw = 12; P.form = a === 'zorro' ? null : a; G.X.form = P.form; }
  G.X.formT = P.form ? 1e9 : 0;
}
/* ---------- menús ---------- */
function openPartyMenu() {
  openMenu({
    title: 'Multijugador online', desc: true, foot: 'Cada jugador en su ordenador, tablet o móvil, con internet', onBack: () => { UI.menu = null; openTitleMenu(); },
    items: () => [
      { label: 'Tu animal: ' + ANIMAL_NAME[myAnimal], desc: 'Pulsa para cambiar', act: () => { myAnimal = PARTY_ANIMALS[(PARTY_ANIMALS.indexOf(myAnimal) + 1) % PARTY_ANIMALS.length]; try { localStorage.setItem('huellas_animal_fiesta', myAnimal); } catch (e) { } sfx('menu'); } },
      { label: 'Crear sala', desc: 'Te da un código de 3 letras para tus amigos', act: createRoom },
      { label: 'Unirse a una sala', desc: 'Escribe el código de 3 letras de tu amigo', act: openCodeEntry },
      { label: 'Volver', act: () => { UI.menu = null; openTitleMenu(); } },
    ],
  });
}
function openCodeEntry() {
  UI.codeEntry = true; codeSlot = 0;
  openMenu({
    title: 'Código de la sala', desc: true, sub: () => codeIn.map((l, i) => i === codeSlot ? '[' + l + ']' : ' ' + l + ' ').join(' '), foot: 'Escribe las 3 letras con el teclado · o cambia cada letra aquí abajo', onBack: () => { UI.codeEntry = false; openPartyMenu(); },
    items: () => [
      ...[0, 1, 2].map(i => ({ label: 'Letra ' + (i + 1) + ':  ' + codeIn[i], desc: 'Pulsa para pasar a la siguiente letra', act: () => { codeIn[i] = CODE_ABC[(CODE_ABC.indexOf(codeIn[i]) + 1) % CODE_ABC.length]; codeSlot = i; } })),
      { label: '¡Entrar en la sala ' + codeIn.join('') + '!', act: () => { UI.codeEntry = false; joinRoom(codeIn.join('')); } },
      { label: 'Volver', act: () => { UI.codeEntry = false; openPartyMenu(); } },
    ],
  });
}
addEventListener('keydown', e => {
  if (!UI.codeEntry) return;
  const k = e.key.toUpperCase();
  if (k.length === 1 && k >= 'A' && k <= 'Z') { codeIn[codeSlot] = k; codeSlot = Math.min(2, codeSlot + 1); e.preventDefault(); e.stopPropagation(); }
  else if (e.key === 'Backspace') { codeSlot = Math.max(0, codeSlot - 1); e.preventDefault(); }
}, true);
/* ---------- entrar al mundo de fiesta ---------- */
function enterPartyWorld() {
  resetWorld(); pickups.length = 0; npcs.length = 0; enemies.length = 0; UI.humans = [];
  Object.assign(G, { flags: { metOwl: true, djump: true, howl: false, swim: true, cloak: true, wallBroken: true }, hp: 6, maxHp: 6, nuts: 0, berries: 0, cores: [0, 0, 0, 0, 0], inserted: [0, 0, 0, 0, 0] });
  G.party = true; G.X.partner = false; G.X.friend = null; PT = null; G.coop = false; Q = null;
  P.x = 15600 + rnd(-200, 200); P.y = groundY(P.x); P.vx = P.vy = 0; P.lane = 0; P.laneT = 0;
  cam.x = P.x; cam.y = P.y - 105; G.day = .35;
  // todo el mapa abierto: sin rocas, árboles secos ni muros que bloqueen
  for (const s of solids) if (s.id === 'boulder' || s.id === 'minerock' || s.id === 'arena' || s.id === 'wall2' || s.id === 'wall' || s.id === 'bramble') s.dead = true;
  for (const o of objs) if (o.k === 'deadtree') { o.down = true; o.fall = 1; }
  G.flags.swim = true; G.flags.cloak = true; G.flags.wallBroken = true;
  applyAnimal(myAnimal);
  expSetup(); G.modTarget = expTarget; G.modPause = openPartyPause; G.modObjective = () => (NET.game && NET.game.kind !== 'lobby') ? partyObjective() : expObjective();
  UI.menu = null; G.mode = 'play'; G.zone = -1;
  NET.game = { kind: 'lobby', t: 0, dur: 0, acorns: [], scores: {}, it: null, itT: {}, msg: '' };
}
function genCode() { let s = ''; for (let i = 0; i < 3; i++) s += CODE_ABC[(Math.random() * CODE_ABC.length) | 0]; return s; }
function createRoom(tries) {
  tries = tries || 0;
  if (!tries) { if (NET.busy || G.party) return; NET.busy = true; UI.menu = null; G.mode = 'title'; }
  toast('Creando sala...', '#bfe8ff');
  loadPeerLib().then(() => {
    const code = genCode(), peer = new Peer(peerId(code));
    peer.on('open', () => {
      NET.peer = peer; NET.host = true; NET.code = code; NET.myId = 'H'; NET.players = {}; NET.conns = {};
      NET.busy = false; enterPartyWorld(); toast('¡Sala creada! Código: ' + code, '#ffe08a');
      later(2, () => toast('Diles a tus amigos: Multijugador online > Unirse > ' + code, '#ffe08a'));
    });
    peer.on('connection', conn => hostConn(conn));
    peer.on('error', err => { if (err.type === 'unavailable-id' && tries < 5) { peer.destroy(); createRoom(tries + 1); } else { NET.busy = false; netError(err); if (!G.party) openPartyMenu(); } });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
  }).catch(() => { NET.busy = false; toast('No se pudo cargar el multijugador (¿hay internet?)', '#ff9a9a'); openPartyMenu(); });
}
function joinRoom(code) {
  if (NET.busy || G.party) return;
  NET.busy = true; UI.menu = null; G.mode = 'title';
  toast('Buscando la sala ' + code + '...', '#bfe8ff');
  loadPeerLib().then(() => {
    const peer = new Peer();
    peer.on('open', id => {
      const conn = peer.connect(peerId(code), { reliable: true });
      let ok = false;
      const tm = setTimeout(() => { if (!ok) { NET.busy = false; toast('No existe la sala ' + code + ' o no responde', '#ff9a9a'); peer.destroy(); openPartyMenu(); } }, 9000);
      conn.on('open', () => {
        ok = true; clearTimeout(tm); NET.busy = false;
        NET.peer = peer; NET.host = false; NET.code = code; NET.myId = id; NET.conns = { H: conn }; NET.players = {};
        enterPartyWorld(); conn.send({ t: 'hi', a: myAnimal });
        toast('¡Te has unido a la sala ' + code + '!', '#9fe89a');
      });
      conn.on('data', d => clientData(d));
      conn.on('close', () => { if (G.party) { toast('Conexión perdida: reconectando...', '#ffb070'); NET.players = {}; reconnectHost(peer, code, 0); } });
    });
    peer.on('error', err => { NET.busy = false; if (err.type === 'peer-unavailable') { toast('No existe la sala ' + code, '#ff9a9a'); peer.destroy(); openPartyMenu(); } else { netError(err); if (!G.party) openPartyMenu(); } });
  }).catch(() => { NET.busy = false; toast('No se pudo cargar el multijugador (¿hay internet?)', '#ff9a9a'); openPartyMenu(); });
}
function reconnectHost(peer, code, n) {
  if (!G.party || n > 12) { if (G.party) toast('El anfitrión ha cerrado la sala', '#ff9a9a'); return; }
  setTimeout(() => {
    try {
      const c = peer.connect(peerId(code), { reliable: true });
      c.on('open', () => { NET.conns = { H: c }; c.send({ t: 'hi', a: myAnimal }); toast('¡Reconectado!', '#9fe89a'); });
      c.on('data', d => clientData(d));
      c.on('close', () => { if (G.party && NET.conns.H === c) reconnectHost(peer, code, 0); });
      c.on('error', () => reconnectHost(peer, code, n + 1));
      setTimeout(() => { if (!c.open) reconnectHost(peer, code, n + 1); }, 4000);
    } catch (e) { reconnectHost(peer, code, n + 1); }
  }, 1500);
}
function netError(err) { toast('Error de conexión: ' + (err && err.type || 'desconocido'), '#ff9a9a'); }
/* ---------- anfitrión ---------- */
function hostConn(conn) {
  if (Object.keys(NET.conns).length >= 7) { conn.on('open', () => { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 500); }); return; }
  conn.on('open', () => { NET.conns[conn.peer] = conn; });
  conn.on('error', () => { });
  conn.on('data', d => {
    const id = conn.peer;
    if (d.t === 'hi' || d.t === 'st') {
      delete d.n;
      const was = NET.players[id];
      NET.players[id] = Object.assign(was || { n: nextNum() }, d, { at: performance.now() });
      if (!was) toast(ANIMAL_NAME[d.a] + ' (jugador ' + NET.players[id].n + ') se ha unido', '#9fe89a');
    } else if (d.t === 'pick') hostPick(id, d.i);
    storyHostData(id, d);
  });
  conn.on('close', () => { const p = NET.players[conn.peer]; if (p) toast('El jugador ' + p.n + ' se ha ido', '#ffb070'); delete NET.players[conn.peer]; delete NET.conns[conn.peer]; });
}
function nextNum() { const used = Object.values(NET.players).map(p => p.n); for (let n = 2; n < 10; n++) if (used.indexOf(n) < 0) return n; return 9; }
function startPartyGame(kind) {
  const g = NET.game = { kind, t: 0, dur: 90, acorns: [], scores: {}, it: null, itT: {}, msg: '', next: 1 };
  const ids = ['H', ...Object.keys(NET.players)];
  ids.forEach(id => { g.scores[id] = 0; g.itT[id] = 0; });
  if (kind === 'acorns') for (let i = 0; i < 40; i++) spawnAcorn();
  if (kind === 'tag') { g.it = ids[(Math.random() * ids.length) | 0]; g.cd = 2; }
  UI.menu = null; G.mode = 'play';
  broadcast({ t: 'go', kind });
  showGoBanner(kind);
}
function spawnAcorn() { const g = NET.game, x = rnd(ARENA0 + 60, ARENA1 - 60); g.acorns.push({ i: g.next++, x: Math.round(x), y: Math.round(groundY(x) - 20 - (Math.random() < .3 ? rnd(40, 110) : 0)) }); }
function hostPick(id, i) {
  const g = NET.game; if (g.kind !== 'acorns') return;
  const k = g.acorns.findIndex(a => a.i === i); if (k < 0) return;
  g.acorns.splice(k, 1); g.scores[id] = (g.scores[id] || 0) + 1; spawnAcorn(); g.av = (g.av || 0) + 1;
}
function hostTick(dt) {
  const g = NET.game; if (!g) return;
  const now = performance.now();
  for (const id in NET.players) { const p = NET.players[id]; if (!NET.conns[id] || (NET.conns[id] && NET.conns[id].open === false && now - (p.at || now) > 15000)) delete NET.players[id]; }
  if (g.kind !== 'lobby') {
    g.t += dt;
    if (g.kind === 'tag') {
      g.cd = (g.cd || 0) - dt;
      g.itT[g.it] = (g.itT[g.it] || 0) + dt;
      const pos = { H: { x: P.x, y: P.y } }; for (const id in NET.players) pos[id] = NET.players[id];
      const it = pos[g.it];
      if (!it) g.it = 'H';
      else if (g.cd <= 0) for (const id in pos) if (id !== g.it && Math.abs(pos[id].x - it.x) < 30 && Math.abs(pos[id].y - it.y) < 40) { g.it = id; g.cd = 2; broadcast({ t: 'tagged', it: id }); onTagged(id); break; }
    }
    if (g.t >= g.dur) endPartyGame();
  }
  NET.sendT -= dt;
  if (NET.sendT <= 0) {
    NET.sendT = 0;
    const pl = { H: myState() }; for (const id in NET.players) pl[id] = NET.players[id];
    const full = (g.av || 0) !== NET.sentAv || (NET.fullT = (NET.fullT || 0) - .1) < 0; if (full) { NET.sentAv = g.av || 0; NET.fullT = 1.5; }
    broadcast({ t: 's', pl, g: Object.assign({ kind: g.kind, t: g.t, dur: g.dur, scores: g.scores, it: g.it, itT: g.itT, av: g.av || 0 }, full ? { acorns: g.acorns } : {}) });
  }
}
function endPartyGame() {
  const g = NET.game, ids = Object.keys(g.scores);
  let txt = '';
  if (g.kind === 'acorns') { ids.sort((a, b) => g.scores[b] - g.scores[a]); txt = '¡Gana ' + nameOf(ids[0]) + ' con ' + g.scores[ids[0]] + ' bellotas!'; }
  else { ids.sort((a, b) => (g.itT[a] || 0) - (g.itT[b] || 0)); txt = '¡Gana ' + nameOf(ids[0]) + '! (la llevó solo ' + Math.round(g.itT[ids[0]] || 0) + ' s)'; }
  NET.game = { kind: 'lobby', t: 0, acorns: [], scores: {}, it: null, itT: {} };
  broadcast({ t: 'end', txt }); showEnd(txt);
}
function broadcast(m) { for (const id in NET.conns) { try { NET.conns[id].open && NET.conns[id].send(m); } catch (e) { } } }
/* ---------- cliente ---------- */
function clientData(d) {
  storyClientData(d);
  if (d.t === 's') { const pl = d.pl; delete pl[NET.myId]; for (const id in pl) { const o = NET.players[id]; pl[id].at = performance.now(); if (o) { pl[id].px = o.rx != null ? o.rx : o.x; pl[id].py = o.ry != null ? o.ry : o.y; pl[id].rx = o.rx; pl[id].ry = o.ry; } } NET.players = pl; const keep = NET.game && NET.game.acorns; NET.game = Object.assign(NET.game || {}, d.g); if (!d.g.acorns) NET.game.acorns = d.g.kind === 'acorns' ? (keep || []) : []; }
  else if (d.t === 'go') showGoBanner(d.kind);
  else if (d.t === 'end') { showEnd(d.txt); NET.game = { kind: 'lobby', t: 0, acorns: [], scores: {}, it: null, itT: {} }; }
  else if (d.t === 'tagged') onTagged(d.it);
  else if (d.t === 'full') toast('La sala está llena (máximo 8 jugadores)', '#ff9a9a');
}
function myState() { return { a: myAnimal, x: Math.round(P.x), y: Math.round(P.y), vx: Math.round(P.vx), vy: Math.round(P.vy), fx: P.fxT, g: P.onGround ? 1 : 0, n: 1 }; }
/* ---------- común ---------- */
function nameOf(id) { if (id === NET.myId && !NET.host) return 'ti'; const p = id === 'H' ? { n: 1, a: NET.host ? myAnimal : (NET.players.H || {}).a } : NET.players[id]; return p ? 'Jugador ' + (p.n || '?') + ' (' + (ANIMAL_NAME[p.a] || '') + ')' : 'alguien'; }
let goBanner = null;
function showGoBanner(kind) { goBanner = { t: 0, txt: kind === 'acorns' ? '¡CARRERA DE BELLOTAS! Coge todas las que puedas' : '¡PILLA-PILLA! Si la llevas, toca a otro' }; sfx('core'); }
function showEnd(txt) { goBanner = { t: 0, txt, end: true }; sfx('core'); }
function onTagged(id) { if (id === NET.myId) { toast('¡Te ha pillado! Ahora la llevas tú', '#ff8a6a'); G.shake = 5; } sfx('hit'); }
let netLast = 0;
setInterval(() => {
  if (!G.party || !NET.peer) return;
  const now = performance.now(), dt = Math.min(.5, netLast ? (now - netLast) / 1000 : .08); netLast = now;
  if (NET.host) hostTick(dt);
  else if (NET.conns.H && NET.conns.H.open) { try { NET.conns.H.send(Object.assign({ t: 'st' }, myState())); } catch (e) { } }
}, 80);
function partyUpdate(dt) {
  if (!G.party) return;
  if (G.mode === 'play' && hit('form')) openAnimalPick();
  // interpolación de los demás
  for (const id in NET.players) { const r = NET.players[id]; if (r.rx == null) { r.rx = r.x; r.ry = r.y; } r.rx = damp(r.rx, r.x + (r.vx || 0) * .05, 12, dt); r.ry = damp(r.ry, r.y, 12, dt); r.ph = (r.ph || 0) + Math.abs(r.vx || 0) * dt * .05; r.tt = (r.tt || 0) + dt; }
  // coger bellotas
  const g = NET.game;
  if (g && g.kind === 'acorns' && g.acorns) for (let k = g.acorns.length - 1; k >= 0; k--) { const a = g.acorns[k]; if (Math.abs(a.x - P.x) < 22 && Math.abs(a.y - (P.y - 14)) < 30) { g.acorns.splice(k, 1); sfx('pick'); if (NET.host) { g.scores.H = (g.scores.H || 0) + 1; spawnAcorn(); g.av = (g.av || 0) + 1; } else { try { NET.conns.H.send({ t: 'pick', i: a.i }); } catch (e) { } } } }
  if (goBanner) { goBanner.t += dt; if (goBanner.t > 4) goBanner = null; }
  G.hp = G.maxHp;
}
function openAnimalPick() {
  openMenu({ title: 'Elige tu animal', items: () => PARTY_ANIMALS.map(a => ({ label: (a === myAnimal ? '● ' : '') + ANIMAL_NAME[a], act: () => { applyAnimal(a); closeMenu(); setFormFx(); } })) });
}
function setFormFx() { puff(P.x, P.y - 16, 14, { type: 'spark', cols: ['#c8a8ff', '#ffffff'], sp0: 40, sp1: 160, s0: 2, s1: 4 }); sfx('core'); }
function openPartyPause() {
  openMenu({
    title: 'Fiesta · Sala ' + NET.code, sub: () => (Object.keys(NET.players).length + 1) + ' jugadores', items: () => [
      { label: 'Continuar', act: closeMenu },
      ...(NET.host ? [
        { label: 'Empezar: Carrera de bellotas', act: () => startPartyGame('acorns') },
        { label: 'Empezar: Pilla-pilla', act: () => startPartyGame('tag') },
        ...(NET.game && NET.game.kind !== 'lobby' ? [{ label: 'Terminar el juego', act: () => { closeMenu(); endPartyGame(); } }] : []),
      ] : [{ label: 'Solo el que creó la sala puede empezar los juegos', act: closeMenu }]),
      ...Object.keys(NET.players).map(id => ({ label: 'Ir con el jugador ' + (NET.players[id].n || '?') + ' (' + (ANIMAL_NAME[NET.players[id].a] || '') + ')', act: () => { const r = NET.players[id]; closeMenu(); P.x = r.x - 40; P.lane = 0; P.y = Math.min(r.y, groundY(P.x)); P.vx = P.vy = 0; cam.x = P.x; setFormFx(); } })),
      { label: 'Cambiar de animal (T)', act: openAnimalPick },
      { label: 'Opciones y controles', act: openOptions },
      { label: 'Salir del multijugador', act: () => { try { NET.peer && NET.peer.destroy(); } catch (e) { } location.reload(); } },
    ],
  });
}
/* ---------- dibujo ---------- */
function drawAnimalAt(c, an, a) {
  if (an === 'topo') return drawQuad(c, SP.mole, a);
  if (an === 'zorro' || !FORMS[an]) return drawQuad(c, SP.fox, Object.assign(a, { scarf: true }));
  const F = FORMS[an];
  if (F.bird) { c.save(); c.translate(a.x, a.y - 6); c.scale(2.6, 2.6); drawBird(c, { x: 0, y: 0, z: a.airW ? 3 : 0, t: a.t, fx: a.fx < 0 ? -1 : 1, col: '#c8683a' }); c.restore(); return; }
  drawQuad(c, SP[F.spec], Object.assign(a, { scale: (a.scale || 1) * F.scale }));
}
function drawParty(c) {
  if (!G.party) return;
  const g = NET.game;
  if (g && g.kind === 'acorns') for (const a of g.acorns) { const y = a.y + Math.sin(TIME * 3 + a.i) * 3; c.fillStyle = 'rgba(255,220,100,.3)'; circ(c, a.x, y, 10); c.fillStyle = '#d8a030'; ell(c, a.x, y + 2, 6, 7); c.fillStyle = '#7a4a20'; ell(c, a.x, y - 4, 7, 3.5); c.fillStyle = '#fff6c0'; circ(c, a.x - 2, y, 1.6); addLight(a.x, y, 40, 'rgba(255,220,100,1)', .5); }
  for (const id in NET.players) {
    const r = NET.players[id], it = g && g.kind === 'tag' && g.it === id;
    if (r.rx == null) continue;
    if (it) { c.fillStyle = 'rgba(255,80,60,.35)'; circ(c, r.rx, r.ry - 16, 30 + Math.sin(TIME * 8) * 3); }
    const mv = Math.min(1.2, Math.abs(r.vx || 0) / 180);
    drawAnimalAt(c, r.a, { x: r.rx, y: r.ry + 2, t: r.tt || 0, ph: r.ph || 0, mv, gal: Math.abs(r.vx || 0) > 260 ? 1 : 0, fx: r.fx || 1, seed: 40 + (r.n || 0), airW: r.g ? 0 : 1, air: clamp((r.vy || 0) / 520, -1, 1), jrot: r.g ? 0 : clamp((r.vy || 0) / 620, -1, 1) * .35 });
    c.font = FONT(12); c.textAlign = 'center'; const col = ['#7fd0ff', '#ffb050', '#9fe89a', '#ff8ab0', '#c8a8ff', '#ffe08a', '#ffffff', '#ff6a5a'][((r.n || 2) - 1) % 8]; c.fillStyle = 'rgba(10,14,22,.55)'; const nt = (it ? '¡LA LLEVA! ' : '') + 'J' + (r.n || '?'); const nw = c.measureText(nt).width + 10; rrect(c, r.rx - nw / 2, r.ry - 72, nw, 16, 6); c.fillStyle = it ? '#ff6a5a' : col; c.fillText(nt, r.rx, r.ry - 60);
  }
  c.font = FONT(12); c.textAlign = 'center'; c.fillStyle = 'rgba(10,14,22,.55)'; rrect(c, P.x - 14, P.y - 72, 28, 16, 6); c.fillStyle = '#ffffff'; c.fillText('TÚ', P.x, P.y - 60);
  if (g && g.kind === 'tag' && g.it === NET.myId) { c.fillStyle = 'rgba(255,80,60,.35)'; circ(c, P.x, P.y - 16, 30 + Math.sin(TIME * 8) * 3); c.font = FONT(11); c.textAlign = 'center'; c.fillStyle = '#ff6a5a'; c.fillText('¡LA LLEVAS!', P.x, P.y - 62); }
}
function partyHUD(c) {
  if (!G.party) return;
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const S = clamp(VH / 720, .8, 1.3), g = NET.game || {};
  const n = Object.keys(NET.players).length + 1;
  let t = 'Sala ' + NET.code + ' · ' + n + ' jugador' + (n > 1 ? 'es' : '');
  if (g.kind === 'acorns') t += ' · Carrera de bellotas ' + fmtMS(g.dur - g.t);
  else if (g.kind === 'tag') t += ' · Pilla-pilla ' + fmtMS(g.dur - g.t);
  else t += ' · Recreo' + (NET.host ? ' (Esc para empezar un juego)' : '');
  c.font = FONT(14 * S); c.textAlign = 'center'; const w = c.measureText(t).width + 30 * S;
  c.fillStyle = 'rgba(20,24,40,.72)'; rrect(c, VW / 2 - w / 2, 12 * S, w, 28 * S, 14 * S); c.fillStyle = '#ffe08a'; c.fillText(t, VW / 2, 31 * S);
  if (g.kind && g.kind !== 'lobby') {
    const ids = Object.keys(g.scores || {});
    if (g.kind === 'acorns') ids.sort((a, b) => g.scores[b] - g.scores[a]); else ids.sort((a, b) => (g.itT[a] || 0) - (g.itT[b] || 0));
    c.textAlign = 'right'; c.font = FONT(12 * S);
    ids.slice(0, 8).forEach((id, i) => { const me = id === NET.myId; const v = g.kind === 'acorns' ? g.scores[id] + ' bellotas' : Math.round(g.itT[id] || 0) + ' s la lleva'; c.fillStyle = 'rgba(20,24,40,.6)'; rrect(c, VW - 230 * S, 60 * S + i * 24 * S, 216 * S, 20 * S, 8 * S); c.fillStyle = me ? '#ffe08a' : '#ffffff'; c.fillText((i + 1) + '. ' + (me ? 'Tú' : nameOf(id)) + ' · ' + v, VW - 22 * S, 74 * S + i * 24 * S); });
  }
  if (goBanner) { const a = clamp(Math.min(goBanner.t * 3, (4 - goBanner.t) * 2), 0, 1); c.globalAlpha = a; c.font = `700 ${30 * S}px Fredoka, sans-serif`; c.textAlign = 'center'; txtShadow(c, goBanner.txt, VW / 2, VH * .3, goBanner.end ? '#9fe89a' : '#ffe08a'); c.globalAlpha = 1; }
  c.font = FONT(11 * S); c.textAlign = 'left'; c.fillStyle = 'rgba(255,255,255,.7)'; c.fillText('T: cambiar de animal · Esc: ir con un amigo', 16 * S, VH - 44 * S);
  // flechas que señalan a los amigos que no se ven en pantalla
  const COLS = ['#7fd0ff', '#ffb050', '#9fe89a', '#ff8ab0', '#c8a8ff', '#ffe08a', '#ffffff', '#ff6a5a'];
  for (const id in NET.players) {
    const r = NET.players[id]; if (r.rx == null) continue;
    const sx = (r.rx - cam.x) * ZOOM + VW / 2, sy = (r.ry - 20 - cam.y) * ZOOM + VH / 2, m = 40 * S;
    const col = COLS[((r.n || 2) - 1) % COLS.length];
    if (sx > m && sx < VW - m && sy > m && sy < VH - m) continue;
    const ex = clamp(sx, m, VW - m), ey = clamp(sy, m + 30 * S, VH - m), ang = Math.atan2(sy - ey, sx - ex);
    c.save(); c.translate(ex, ey); c.rotate(ang); c.fillStyle = col; c.beginPath(); c.moveTo(16 * S, 0); c.lineTo(-8 * S, -10 * S); c.lineTo(-8 * S, 10 * S); c.fill(); c.restore();
    const dist = Math.round(Math.abs(r.rx - P.x) / 30);
    c.font = FONT(11 * S); c.textAlign = 'center'; c.fillStyle = 'rgba(10,14,22,.65)'; const t = 'J' + (r.n || '?') + ' · ' + dist + ' m'; const w = c.measureText(t).width + 12 * S;
    const lx = clamp(ex - Math.cos(ang) * 34 * S, w / 2 + 4, VW - w / 2 - 4), ly = clamp(ey - Math.sin(ang) * 26 * S, 20 * S, VH - 20 * S);
    rrect(c, lx - w / 2, ly - 9 * S, w, 18 * S, 8 * S); c.fillStyle = col; c.fillText(t, lx, ly + 4 * S);
  }
}
function partyObjective() { const g = NET.game || {}; return g.kind === 'acorns' ? '¡Coge todas las bellotas doradas que puedas!' : g.kind === 'tag' ? (g.it === NET.myId ? '¡La llevas! Toca a otro jugador' : '¡Que no te pille el que la lleva!') : (NET.host ? 'Pulsa Esc para empezar un juego' : 'Esperando a que el anfitrión empiece un juego'); }
/* =========================================================
   MOD MULTIJUGADOR — La Expedición del Arcoíris (mini historia en grupo),
   tienda, bellotas y túneles compartidos entre todos los jugadores.
   ========================================================= */
const STONES = [
  { id: 'verde', name: 'Piedra Verde', col: '#5ae86a', x: 11800, dy: 64, hint: 'enterrada en el Bosque Susurrante (cava con el topo)' },
  { id: 'azul', name: 'Piedra Azul', col: '#5ab8ff', x: 23900, dy: -14, hint: 'en el fondo del Lago Espejo (bucea)' },
  { id: 'roja', name: 'Piedra Roja', col: '#ff5a4a', x: 46600, dy: 56, hint: 'enterrada en el Cañón Rojo (cava con el topo)' },
  { id: 'amarilla', name: 'Piedra Amarilla', col: '#ffd24a', x: 0, buy: true, hint: 'se compra en la tienda de Trapo (40 bellotas)' },
];
const CAPI_X = 16050;
const EXP = { stones: {}, done: false, talked: false };
Object.assign(WHO, { capitana: 'Capitana Bigotes' });
EXT_PORTRAIT.capitana = SP.raccoon;
function expCount() { return STONES.filter(s => EXP.stones[s.id]).length; }
function stoneY(s) { return groundY(s.x) + s.dy; }
/* ---------- montar el mundo de la expedición ---------- */
function expSetup() {
  EXP.stones = {}; EXP.done = false; EXP.talked = false;
  // bellotas por todo el mapa
  for (let x = 6200; x < 50500; x += 260 + Math.random() * 240) { const z = zoneAt(x); if (inLake(x) && groundY(x) > WATER_Y) continue; dropPickup('nut', x, groundY(x) - 30 - Math.random() * 40); }
  // Trapo y su tienda, y la Capitana Bigotes
  npcs.push({ id: 'shop', name: 'Trapo', x: KP.shop - 14, y: groundY(KP.shop - 14), t: 0, spec: SP.raccoon, fx: -1 });
  npcs.push({ id: 'capitana', name: 'Capitana Bigotes', x: CAPI_X, y: groundY(CAPI_X), t: 0, spec: SP.raccoon, fx: 1, talk: capitanaTalk, draw: drawCapitana });
  G.flags.metShop = true;
  addShopStone();
}
let shopStoneAdded = false;
function addShopStone() {
  if (shopStoneAdded) return; shopStoneAdded = true;
  SHOP.unshift({ id: 'piedra_amarilla', label: '¡Piedra Amarilla! (expedición)', desc: 'Una de las 4 piedras del Puente Arcoíris. Solo para el Modo Fiesta.', price: 40, req: () => G.party && !EXP.stones.amarilla, buy: () => { gotStone('amarilla'); } });
}
function drawCapitana(c, n) {
  drawQuad(c, SP.raccoon, { x: n.x, y: n.y + 3, t: n.t, fx: P.x < n.x ? -1 : 1, ph: 0, mv: 0, seed: 9, hd: Math.sin(n.t * 1.2) * .1, scale: 1.15 });
  // sombrero de capitana
  const fx = P.x < n.x ? -1 : 1, hx = n.x + fx * 14, hy = n.y - 34;
  c.fillStyle = '#2a3a6a'; c.fillRect(hx - 12, hy - 4, 24, 5); c.fillRect(hx - 8, hy - 14, 16, 11); c.fillStyle = '#ffd24a'; c.fillRect(hx - 8, hy - 7, 16, 2.5);
  // mástil con bandera
  c.fillStyle = '#6a4a2a'; c.fillRect(n.x - 46, n.y - 90, 4, 92); c.fillStyle = ['#ff5a4a', '#ffd24a', '#5ae86a', '#5ab8ff'][(TIME * 2 | 0) % 4]; c.beginPath(); c.moveTo(n.x - 42, n.y - 90); c.lineTo(n.x - 12 + Math.sin(TIME * 5) * 3, n.y - 82); c.lineTo(n.x - 42, n.y - 72); c.fill();
}
function capitanaTalk() {
  const L = text => ({ who: 'capitana', text }), n = expCount();
  if (EXP.done) { say([L('¡Lo conseguisteis, tripulación! Mirad el arcoíris. Esta pradera será siempre nuestro puerto.')]); return; }
  if (!EXP.talked) {
    EXP.talked = true;
    say([L('¡Ahoy, grumetes! Soy la Capitana Bigotes, exploradora de los siete prados.'), L('Hace mucho, aquí había un Puente Arcoíris que unía a todos los animales. Se rompió en cuatro piedras de colores.'), L('La Verde está enterrada en el bosque y la Roja, en el cañón: ¡necesitaréis a alguien que sepa cavar!'), L('La Azul está en el fondo del lago, y la Amarilla... la tiene ese tramposo de Trapo en su tienda. ¡Juntad bellotas!'), L('Traedme las cuatro y lo reconstruiremos. ¡Trabajad en equipo!')]);
    return;
  }
  if (n < 4) { say([L(`Lleváis ${n} de 4 piedras. ` + STONES.filter(s => !EXP.stones[s.id]).map(s => `La ${s.name.split(' ')[1]} está ${s.hint}.`).join(' '))]); return; }
  if (NET.host) finishExpedition(); else { try { NET.conns.H.send({ t: 'finish' }); } catch (e) { } }
}
function gotStone(id) {
  if (EXP.stones[id]) return;
  EXP.stones[id] = 1; sfx('core'); G.hitstop = .1;
  const s = STONES.find(q => q.id === id);
  toast('¡' + s.name + ' conseguida! (' + expCount() + '/4)', s.col);
  if (NET.host) netStoryChanged(); else { try { NET.conns.H.send({ t: 'stone', id }); } catch (e) { } }
  if (expCount() >= 4) later(1.5, () => toast('¡Las 4 piedras! Llevadlas a la Capitana Bigotes', '#ffe08a'));
}
function finishExpedition() {
  if (EXP.done) return;
  EXP.done = true; netStoryChanged(); bigFinale();
}
let finaleT = 0;
function bigFinale() {
  finaleT = 8; sfx('core');
  say([{ who: 'capitana', text: '¡Las cuatro piedras! ¡A sus puestos, tripulación!' }, { who: 'capitana', text: '¡PUENTE ARCOÍRIS, VUELVE A BRILLAR!' }]);
  later(1, () => toast('¡EXPEDICIÓN COMPLETADA! El Puente Arcoíris brilla de nuevo', '#ffe08a'));
}
/* ---------- red: historia y túneles compartidos ---------- */
function netStoryChanged() { if (NET.host) broadcast({ t: 'story', st: EXP.stones, done: EXP.done }); }
let netApplying = false;
const _digCellOrig = digCell;
window.digCell = function (i, j) {
  const r = _digCellOrig(i, j);
  if (r === 'dug' && G.party && !netApplying && NET.peer) {
    if (NET.host) broadcast({ t: 'dig', i, j }); else { try { NET.conns.H.send({ t: 'dig', i, j }); } catch (e) { } }
  }
  return r;
};
function applyDig(i, j) { netApplying = true; try { _digCellOrig(i, j); } finally { netApplying = false; } }
// el anfitrión recibe y reparte
function storyHostData(id, d) {
  if (d.t === 'dig') { applyDig(d.i, d.j); for (const k in NET.conns) if (k !== id) { try { NET.conns[k].send({ t: 'dig', i: d.i, j: d.j }); } catch (e) { } } }
  else if (d.t === 'stone') { if (!EXP.stones[d.id]) { EXP.stones[d.id] = 1; const s = STONES.find(q => q.id === d.id); toast((s ? s.name : 'Piedra') + ' conseguida por el jugador ' + ((NET.players[id] || {}).n || '?') + ' (' + expCount() + '/4)', s ? s.col : '#fff'); netStoryChanged(); } }
  else if (d.t === 'finish') { if (expCount() >= 4) finishExpedition(); }
  else if (d.t === 'hi') { try { NET.conns[id].send({ t: 'digs', list: dugList.slice(-4000) }); NET.conns[id].send({ t: 'story', st: EXP.stones, done: EXP.done }); } catch (e) { } }
}
function storyClientData(d) {
  if (d.t === 'dig') applyDig(d.i, d.j);
  else if (d.t === 'digs') { for (const k of d.list) applyDig(k % COLS, Math.floor(k / COLS)); }
  else if (d.t === 'story') { const before = expCount(), wasDone = EXP.done; EXP.stones = d.st || {}; EXP.done = !!d.done; if (expCount() > before) { sfx('core'); toast('¡Un compañero ha conseguido una piedra! (' + expCount() + '/4)', '#ffe08a'); } if (EXP.done && !wasDone) bigFinale(); }
}
/* ---------- bucle y dibujo ---------- */
function storyUpdate2(dt) {
  if (!G.party) return;
  for (const s of STONES) if (!s.buy && !EXP.stones[s.id] && Math.abs(P.x - s.x) < 26 && Math.abs(P.y - 10 - stoneY(s)) < 30) gotStone(s.id);
  if (finaleT > 0) { finaleT -= dt; if (Math.random() < dt * 10) { const x = cam.x + rnd(-400, 400), y = cam.y - rnd(80, 220); puff(x, y, 16, { type: 'spark', cols: ['#ff5a4a', '#ffd24a', '#5ae86a', '#5ab8ff', '#ffffff'], sp0: 80, sp1: 220, s0: 2, s1: 4 }); sfx('pick'); } }
}
function storyDraw(c) {
  if (!G.party) return;
  for (const s of STONES) {
    if (s.buy || EXP.stones[s.id] || Math.abs(s.x - cam.x) > 1200) continue;
    const y = stoneY(s) + Math.sin(TIME * 2) * 3;
    c.fillStyle = s.col; c.globalAlpha = .35 + Math.sin(TIME * 3) * .15; circ(c, s.x, y, 16); c.globalAlpha = 1;
    c.beginPath(); c.moveTo(s.x, y - 11); c.lineTo(s.x + 8, y); c.lineTo(s.x, y + 11); c.lineTo(s.x - 8, y); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(s.x - 2, y - 6, 2.5, 6);
    addLight(s.x, y, 110, 'rgba(255,255,255,1)', .7);
  }
  // el Puente Arcoíris cuando se completa
  if (EXP.done) {
    const cx = CAPI_X + 300, gy = groundY(cx), R = 420;
    ['#ff5a4a', '#ff9a3a', '#ffd24a', '#5ae86a', '#5ab8ff', '#8a6aff'].forEach((col, i) => { c.strokeStyle = col; c.globalAlpha = .75; c.lineWidth = 12; c.beginPath(); c.arc(cx, gy + 40, R - i * 12, Math.PI, 0); c.stroke(); });
    c.globalAlpha = 1;
  }
}
function storyHUD(c) {
  if (!G.party) return;
  const S = clamp(VH / 720, .8, 1.3), x = 16 * S, y = 118 * S;
  c.font = FONT(12 * S); c.textAlign = 'left'; c.fillStyle = 'rgba(20,24,40,.6)'; rrect(c, x, y - 14 * S, 200 * S, 24 * S, 10 * S);
  c.fillStyle = '#ffffff'; c.fillText(EXP.done ? 'Expedición completada' : 'Puente Arcoíris:', x + 10 * S, y + 3 * S);
  if (!EXP.done) STONES.forEach((s, i) => { const px = x + 120 * S + i * 18 * S, py = y - 1 * S; c.fillStyle = EXP.stones[s.id] ? s.col : 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(px, py - 7 * S); c.lineTo(px + 5 * S, py); c.lineTo(px, py + 7 * S); c.lineTo(px - 5 * S, py); c.fill(); });
}
function expTarget() {
  if (!EXP.talked || expCount() >= 4 || EXP.done) return EXP.done ? null : { x: CAPI_X };
  let best = null; for (const s of STONES) if (!EXP.stones[s.id]) { const t = s.buy ? { x: KP.shop } : { x: s.x, y: stoneY(s) }; if (!best || Math.abs(t.x - P.x) < Math.abs(best.x - P.x)) best = t; }
  return best;
}
function expObjective() {
  if (EXP.done) return '¡Expedición completada! Explorad y jugad a lo que queráis';
  if (!EXP.talked) return 'Habla con la Capitana Bigotes (la del sombrero, en la pradera)';
  const n = expCount(); if (n >= 4) return '¡Llevad las 4 piedras a la Capitana Bigotes!';
  const next = STONES.find(s => !EXP.stones[s.id]); return `Piedras del Puente Arcoíris ${n}/4 · La ${next.name.split(' ')[1]} está ${next.hint}`;
}
/* ---------- registro del mod ---------- */
HuellasMod.register({
  id: 'multijugador', name: 'Multijugador online (Modo Fiesta)',
  update(dt) { partyUpdate(dt); storyUpdate2(dt); },
  draw(c) { drawParty(c); storyDraw(c); },
  hud(c) { partyHUD(c); storyHUD(c); },
  titleItems: () => [{ label: 'Multijugador online (Modo Fiesta)', act: openPartyMenu }],
});
