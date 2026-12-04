/* NOVA KIT 3D · piezas para juegos de acción en tercera persona (personajes, cámara, terreno, disparos y HUD). */
(function () {
  const K3 = window.K3 = {};
  const L = c => new THREE.MeshLambertMaterial({ color: c });
  // ---------- Personaje humanoide con animación ----------
  K3.humanoid = function (o) {
    o = o || {};
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const skin = L(o.skin || 0xf0c49c), shirt = L(o.shirt || 0x3a6aff), pants = L(o.pants || 0x2a2a3a), shoe = L(o.shoes || 0x222226), hairM = L(o.hair || 0x3a2a1a);
    const cyl = (rt, rb, h, mat, seg) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat);
    const sph = (r, mat, ws, hs) => new THREE.Mesh(new THREE.SphereGeometry(r, ws || 12, hs || 10), mat);
    const at = (m, x, y, z, parent) => { m.position.set(x, y, z); parent.add(m); return m; };
    // Cadera y torso (formas redondeadas, proporciones humanas)
    const hip = new THREE.Group(); hip.position.y = 0.95; body.add(hip);
    const pelvis = at(cyl(0.17, 0.15, 0.2, pants), 0, 0.02, 0, hip); pelvis.scale.set(1.25, 1, 0.85);
    const torso = at(cyl(0.225, 0.165, 0.56, shirt, 14), 0, 0.38, 0, hip); torso.scale.set(1.22, 1, 0.74);
    const chest = at(sph(0.2, shirt, 14, 8), 0, 0.62, 0, hip); chest.scale.set(1.36, 0.32, 0.82);
    const belt = at(cyl(0.175, 0.175, 0.05, L(0x2a1a10)), 0, 0.12, 0, hip); belt.scale.set(1.27, 1, 0.82);
    for (const x of [-0.255, 0.255]) at(sph(0.078, shirt), x, 0.6, 0, hip);
    at(cyl(0.065, 0.075, 0.12, skin), 0, 0.68, 0, hip);
    // Cabeza
    const headG = new THREE.Group(); headG.position.y = 0.72; hip.add(headG);
    const head = at(sph(0.155, skin, 16, 14), 0, 0.15, 0, headG); head.scale.set(0.92, 1.08, 1);
    const jaw = at(sph(0.12, skin), 0, 0.07, 0.025, headG); jaw.scale.set(0.95, 0.75, 1);
    for (const x of [-0.145, 0.145]) at(sph(0.035, skin, 8, 6), x, 0.14, 0, headG);
    const nose = at(sph(0.028, skin, 8, 6), 0, 0.12, 0.15, headG); nose.scale.set(0.8, 1, 1.2);
    for (const x of [-0.055, 0.055]) { at(sph(0.026, L(0xffffff), 8, 6), x, 0.17, 0.128, headG); at(sph(0.014, L(0x2a1a10), 8, 6), x, 0.17, 0.148, headG); at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.012), hairM), x, 0.205, 0.14, headG); }
    at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.01), L(0xb05a4a)), 0, 0.07, 0.137, headG);
    if (!o.helmet) { const hair = at(new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM), 0, 0.17, -0.012, headG); hair.scale.set(0.96, 1.08, 1.05); if (o.longHair) { const back = at(cyl(0.13, 0.1, 0.26, hairM), 0, 0.04, -0.07, headG); back.scale.z = 0.6; } }
    else { const hm = at(new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), L(o.helmet)), 0, 0.16, 0, headG); }
    if (o.visor) at(new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 8, -0.9, 1.8, Math.PI * 0.32, Math.PI * 0.22), new THREE.MeshLambertMaterial({ color: o.visor, emissive: o.visor, emissiveIntensity: 0.6 })), 0, 0.15, 0, headG).rotation.y = Math.PI / 2 - Math.PI / 2;
    // Brazos con codo
    const arm = (x) => { const sh = new THREE.Group(); sh.position.set(x, 0.56, 0); hip.add(sh); const up = at(cyl(0.07, 0.06, 0.3, shirt), 0, -0.15, 0, sh);
      const el = new THREE.Group(); el.position.y = -0.3; sh.add(el); at(sph(0.058, skin, 8, 6), 0, 0, 0, el); at(cyl(0.056, 0.047, 0.26, skin), 0, -0.13, 0, el); const hand = at(sph(0.058, skin, 10, 8), 0, -0.29, 0.01, el); hand.scale.set(0.85, 1.15, 0.7); sh.userData.el = el; return sh; };
    const armL = arm(-0.29), armR = arm(0.29);
    // Piernas con rodilla
    const leg = (x) => { const hp = new THREE.Group(); hp.position.set(x, -0.04, 0); hip.add(hp); at(cyl(0.095, 0.075, 0.44, pants), 0, -0.22, 0, hp);
      const kn = new THREE.Group(); kn.position.y = -0.44; hp.add(kn); at(sph(0.075, pants, 8, 6), 0, 0, 0, kn); at(cyl(0.072, 0.055, 0.42, pants), 0, -0.21, 0, kn);
      const sh = at(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.27), shoe), 0, -0.45, 0.05, kn); const toe = at(sph(0.06, shoe, 8, 6), 0, -0.45, 0.17, kn); toe.scale.set(1, 0.75, 1); hp.userData.kn = kn; return hp; };
    const legL = leg(-0.1), legR = leg(0.1);
    if (o.backpack) { const bp = at(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.16), L(o.backpack)), 0, 0.38, -0.2, hip); }
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);
    return { g, body, hip, torso, headG, head, armL, armR, legL, legR, elL: armL.userData.el, elR: armR.userData.el, knL: legL.userData.kn, knR: legR.userData.kn, t: 0, shadow: sh, item: null };
  };
  // estado: { speed (m/s), air, aim (bool), swing (0-1 ataque), dead, crouch }
  K3.animate = function (h, dt, s) {
    h.t += dt * (2 + (s.speed || 0) * 1.35);
    const mv = Math.min(1, (s.speed || 0) / 6), run = Math.min(1, Math.max(0, ((s.speed || 0) - 4) / 3)), ph = h.t * 2.2, sw = Math.sin(ph) * (0.55 + 0.45 * run) * mv;
    const kn = v => Math.max(0, v);
    if (s.air) { h.legL.rotation.x = -0.7; h.legR.rotation.x = 0.25; h.knL.rotation.x = 1.1; h.knR.rotation.x = 0.5; }
    else { h.legL.rotation.x = sw; h.legR.rotation.x = -sw; h.knL.rotation.x = kn(-Math.sin(ph + 0.9)) * (0.6 + run * 0.9) * mv + 0.05; h.knR.rotation.x = kn(Math.sin(ph + 0.9)) * (0.6 + run * 0.9) * mv + 0.05; }
    if (s.crouch) { h.legL.rotation.x -= 0.9; h.legR.rotation.x -= 0.9; h.knL.rotation.x += 1.5; h.knR.rotation.x += 1.5; }
    h.hip.position.y = (s.crouch ? 0.62 : 0.95) - Math.abs(Math.cos(ph)) * 0.045 * mv;
    h.hip.rotation.x = (0.08 + run * 0.18) * mv; h.headG.rotation.x = -h.hip.rotation.x * 0.8; h.hip.rotation.y = Math.sin(ph) * 0.1 * mv;
    if (s.aim) { h.armR.rotation.set(-Math.PI / 2 + (s.pitch || 0), 0, 0); h.armL.rotation.set(-Math.PI / 2 + (s.pitch || 0) - 0.1, 0.55, 0); h.elR.rotation.x = 0; h.elL.rotation.x = -0.35; }
    else if (s.swing > 0) { h.armR.rotation.set(-2.6 + s.swing * 3.4, 0, -0.2); h.elR.rotation.x = -0.4 * (1 - s.swing); h.armL.rotation.set(-sw * 0.8, 0, 0); h.elL.rotation.x = -0.5; }
    else { h.armL.rotation.set(-sw * 1.0, 0, 0.08); h.armR.rotation.set(sw * 1.0, 0, -0.08); h.elL.rotation.x = -0.25 - run * 1.1; h.elR.rotation.x = -0.25 - run * 1.1 - (h.item ? 0.5 : 0); }
    h.body.rotation.x = s.dead ? -Math.PI / 2 : 0; h.body.position.y = s.dead ? 0.25 : 0;
  };
  // Arma sencilla en la mano derecha
  K3.gun = function (h, kind) {
    if (h.item) h.item.parent && h.item.parent.remove(h.item);
    const g = new THREE.Group(), dark = L(0x2a2a30), col = { pistola: 0x555555, fusil: 0x3a4a2a, escopeta: 0x6a3a1a, franco: 0x2a3a4a, lanza: 0x2a5a2a, hacha: 0x888888, espada: 0xcccccc }[kind] || 0x444444;
    const len = { pistola: 0.4, fusil: 0.95, escopeta: 0.8, franco: 1.2, lanza: 1.0 }[kind] || 0.6;
    if (kind === 'hacha' || kind === 'espada') {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.9), L(0x5a3a20)); handle.position.z = 0.3; g.add(handle);
      const blade = new THREE.Mesh(kind === 'hacha' ? new THREE.BoxGeometry(0.06, 0.42, 0.32) : new THREE.BoxGeometry(0.05, 0.12, 1.0), L(col)); blade.position.set(0, kind === 'hacha' ? 0.12 : 0, kind === 'hacha' ? 0.68 : 1.1); g.add(blade);
    } else {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, len), L(col)); b.position.z = len / 2; g.add(b);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.1), dark); grip.position.set(0, -0.14, 0.08); g.add(grip);
      if (kind === 'franco') { const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), dark); sc.rotation.x = Math.PI / 2; sc.position.set(0, 0.12, 0.35); g.add(sc); }
      if (kind === 'lanza') { const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.0, 10), L(0x3a5a2a)); tube.rotation.x = Math.PI / 2; tube.position.z = 0.4; g.add(tube); }
    }
    g.position.set(0, -0.3, 0.04); g.rotation.x = Math.PI / 2; (h.elR || h.armR).add(g); h.item = g; return g;
  };
  // ---------- Cámara en tercera persona ----------
  K3.tpsCam = function (camera, o) {
    o = o || {};
    const c = { yaw: 0, pitch: 0.25, dist: o.dist || 5.5, h: o.h || 1.9, side: o.side || 0.9, aimF: 0, pos: new THREE.Vector3(), look: new THREE.Vector3() };
    c.update = function (tx, ty, tz, dt, aim, rx, ry, sens) {
      sens = sens || 1;
      c.yaw -= rx * 2.8 * sens * dt * (aim ? 0.55 : 1); c.pitch = Math.max(c.fp ? -1.25 : -0.65, Math.min(c.fp ? 1.25 : 1.05, c.pitch + ry * 2.0 * sens * dt * (aim ? 0.55 : 1)));
      if (c.fp) { // primera persona
        c.aimF += ((aim ? 1 : 0) - c.aimF) * Math.min(1, dt * 10);
        const ey = ty + (o.eye || 1.66), cp = Math.cos(c.pitch), fx0 = Math.sin(c.yaw), fz0 = Math.cos(c.yaw);
        c.pos.set(tx + fx0 * 0.15, ey, tz + fz0 * 0.15); camera.position.copy(c.pos);
        c.look.set(c.pos.x + fx0 * cp * 10, ey - Math.sin(c.pitch) * 10, c.pos.z + fz0 * cp * 10); camera.lookAt(c.look); return;
      }
      c.aimF += ((aim ? 1 : 0) - c.aimF) * Math.min(1, dt * 10);
      const dist = c.dist * (1 - c.aimF * 0.55), side = c.side * (0.6 + c.aimF * 0.6);
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rxv = -fz, rzv = fx;
      const cx = tx - fx * dist * Math.cos(c.pitch) + rxv * side, cz = tz - fz * dist * Math.cos(c.pitch) + rzv * side, cy = ty + c.h + dist * Math.sin(c.pitch);
      c.pos.set(cx, o.floor ? Math.max(cy, o.floor(cx, cz) + 0.4) : cy, cz);
      camera.position.lerp(c.pos, Math.min(1, dt * 14));
      c.look.set(tx + fx * 8 + rxv * side, ty + c.h * 0.8 - Math.sin(c.pitch) * 6 + 1, tz + fz * 8 + rzv * side);
      camera.lookAt(c.look);
    };
    // Dirección a la que apunta la cámara (para disparar)
    c.dir = new THREE.Vector3(); c.aimDir = function () { camera.getWorldDirection(c.dir); return c.dir; };
    return c;
  };
  // ---------- Terreno por función de altura ----------
  K3.terrain = function (size, seg, hf, colorFn) {
    const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), y = hf(x, z); pos.setY(i, y); colorFn(x, y, z, c); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  };
  // ---------- Rayos de disparo ----------
  // objetivos: [{x,y,z,r,h}] cilindros verticales; devuelve {t, o}
  K3.ray = function (ox, oy, oz, dx, dy, dz, targets, maxT) {
    let best = null, bt = maxT || 300;
    for (const o of targets) {
      if (!o || o.dead) continue;
      const px = ox - o.x, pz = oz - o.z, a = dx * dx + dz * dz, b = 2 * (px * dx + pz * dz), cc = px * px + pz * pz - o.r * o.r, disc = b * b - 4 * a * cc;
      if (disc < 0 || a < 1e-6) continue; const t = (-b - Math.sqrt(disc)) / (2 * a); if (t < 0 || t > bt) continue;
      const y = oy + dy * t; if (y < o.y || y > o.y + o.h) continue; bt = t; best = o;
    }
    return best ? { t: bt, o: best } : null;
  };
  const trs = [];
  K3.tracer = function (scene, a, b, color) {
    const g = new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()]), m = new THREE.LineBasicMaterial({ color: color || 0xffe08a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
    const l = new THREE.Line(g, m); scene.add(l); trs.push({ l, t: 0.08, scene });
  };
  K3.update = function (dt) { for (let i = trs.length - 1; i >= 0; i--) { const t = trs[i]; t.t -= dt; t.l.material.opacity = Math.max(0, t.t / 0.08); if (t.t <= 0) { t.scene.remove(t.l); t.l.geometry.dispose(); trs.splice(i, 1); } } };
  // ---------- HUD ----------
  const css = document.createElement('style');
  css.textContent = `.k3x{position:fixed;left:50%;top:50%;width:22px;height:22px;margin:-11px;border:2px solid rgba(255,255,255,.85);border-radius:50%;pointer-events:none;z-index:12;box-shadow:0 0 4px rgba(0,0,0,.6)}
  .k3x:after{content:'';position:absolute;left:7px;top:7px;width:4px;height:4px;background:#fff;border-radius:50%}
  .k3x.hit{border-color:#ff4a4a;transform:scale(1.25)}
  .k3bar{height:12px;border-radius:7px;background:rgba(0,0,0,.45);overflow:hidden;margin-top:5px}.k3bar u{display:block;height:100%;transition:width .15s}
  .k3feed{position:fixed;top:90px;right:22px;z-index:12;font:700 14px Inter,sans-serif;text-align:right;pointer-events:none}.k3feed div{background:rgba(0,0,0,.45);padding:5px 10px;border-radius:8px;margin-bottom:5px;animation:k3f 4s forwards}
  @keyframes k3f{0%,80%{opacity:1}100%{opacity:0}}
  .k3vig{position:fixed;inset:0;pointer-events:none;z-index:11;box-shadow:inset 0 0 160px rgba(255,0,0,.0);transition:box-shadow .3s}
  .k3dmg{position:fixed;z-index:13;font:800 20px 'Russo One',sans-serif;color:#ffe066;text-shadow:0 2px 4px #000;pointer-events:none;transition:transform .7s,opacity .7s}`;
  document.head.appendChild(css);
  K3.crosshair = () => { const d = document.createElement('div'); d.className = 'k3x'; document.body.appendChild(d); return { el: d, hit() { d.classList.add('hit'); clearTimeout(d._t); d._t = setTimeout(() => d.classList.remove('hit'), 120); }, show(v) { d.style.display = v ? '' : 'none'; } }; };
  let feed = null; K3.feed = t => { if (!feed) { feed = document.createElement('div'); feed.className = 'k3feed'; document.body.appendChild(feed); } const d = document.createElement('div'); d.innerHTML = t; feed.prepend(d); setTimeout(() => d.remove(), 4000); while (feed.children.length > 5) feed.lastChild.remove(); };
  let vig = null; K3.hurtFlash = v => { if (!vig) { vig = document.createElement('div'); vig.className = 'k3vig'; document.body.appendChild(vig); } vig.style.boxShadow = `inset 0 0 160px rgba(255,0,0,${v})`; clearTimeout(vig._t); vig._t = setTimeout(() => vig.style.boxShadow = 'inset 0 0 160px rgba(255,0,0,0)', 220); };
  const pv = new THREE.Vector3();
  K3.dmgNum = (camera, x, y, z, txt, col) => { pv.set(x, y, z).project(camera); if (pv.z > 1) return; const d = document.createElement('div'); d.className = 'k3dmg'; d.textContent = txt; if (col) d.style.color = col; d.style.left = ((pv.x + 1) / 2 * innerWidth) + 'px'; d.style.top = ((1 - pv.y) / 2 * innerHeight) + 'px'; document.body.appendChild(d); requestAnimationFrame(() => { d.style.transform = 'translateY(-40px)'; d.style.opacity = 0; }); setTimeout(() => d.remove(), 800); };
})();
