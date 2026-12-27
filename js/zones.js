/* ============================================================
   ZONAS: el plano de la oficina (una sola sala que se amplía),
   los descansos de los gatos y las máquinas que los cuidan
   ============================================================ */
'use strict';

// ---------- Plano ----------
// Ocho zonas de 8×7 baldosas en cuatro columnas y dos filas, en el orden en que se abren (= S.office).
// desks: mesas · spots: sitios para descansar (at: dónde se pone, from: baldosa desde la que llega)
// solid: baldosas ocupadas · decor: sitio de cada mueble comprado. Todo en baldosas dentro de la zona.
const ZW = 8, ZH = 7;
const ROW4 = [[1, 1], [3, 1], [5, 1], [7, 1]], ROW3 = ROW4.slice(0, 3);
const lie = (kind, xs, y) => xs.map(x => ({ kind, at: [x, y], from: [x, y - 1], dir: 'down' }));
const ZONES = [
  { c: 0, r: 0, desks: [[1, 1], [3, 1], [1, 4], [3, 4]], spots: [...lie('puff', [5, 7], 3), ...lie('bowl', [6], 3)], solid: [], decor: { plant: [5, 5], radio: [7, 5] } },
  { c: 1, r: 0, desks: ROW3, spots: [], solid: [[7, 1], [4, 5], [7, 5]], decor: { sofa: [1, 5] } },
  { c: 0, r: 1, desks: ROW3, spots: lie('puff', [1, 3, 5], 5), solid: [[7, 1]], decor: { arcade: [7, 4] } },
  { c: 1, r: 1, desks: ROW3, spots: lie('bowl', [5, 6], 5), solid: [[7, 1], [0, 5], [1, 5], [2, 5]], decor: { coffeepro: [3, 5], water: [7, 5] } },
  { c: 2, r: 0, desks: ROW4, solid: [[2, 5], [3, 5], [4, 5], [5, 5]], decor: { aquarium: [7, 5] },
    spots: [[2, 4, 'down'], [4, 4, 'down'], [3, 6, 'up'], [5, 6, 'up']].map(([x, y, dir]) => ({ kind: 'table', at: [x, y], from: [x, y], dir })) },
  { c: 2, r: 1, desks: ROW4, spots: lie('bed', [1, 3, 5, 7], 5), solid: [], decor: { trophy: [0, 5] } },
  { c: 3, r: 0, desks: ROW4, spots: [], solid: [[1, 5], [2, 5], [3, 5], [6, 5]], decor: {} },
  { c: 3, r: 1, desks: [...ROW3, [1, 4], [3, 4], [5, 4]], spots: [{ kind: 'tree', at: [7, 2], from: [7, 3], dir: 'down' }, { kind: 'puff', at: [7, 5], from: [7, 4], dir: 'down' }], solid: [], decor: {} },
];
// muebles comprados antes de abrir su zona: esperan en el garaje
const GARAGE_SPARE = { sofa: [2, 6], arcade: [6, 5], water: [2, 1], trophy: [4, 1], coffeepro: [0, 1], aquarium: [7, 1] };
const zoneOpen = i => i >= 0 && i <= S.office;
// rectángulo de una zona en píxeles del mundo (las de arriba incluyen su trozo de pared)
function zoneRect(i) {
  const z = ZONES[i], x = (1 + z.c * ZW) * TILE, y = z.r ? (2 + ZH) * TILE : 0;
  return { x, y, w: ZW * TILE, h: (2 + ZH * (z.r + 1)) * TILE - y };
}

function buildMap() {
  const w = 2 + ZW * 4, h = 3 + ZH * 2;
  const map = Array.from({ length: h }, () => new Array(w).fill(WALL));
  const desks = [], spots = [], old = world.spots || [];
  world.decorAt = {};
  ZONES.forEach((z, i) => {
    if (!zoneOpen(i)) return;
    const X = 1 + z.c * ZW, Y = 2 + z.r * ZH;
    for (let y = 0; y < ZH; y++) for (let x = 0; x < ZW; x++) map[Y + y][X + x] = FLOOR;
    for (const [x, y] of z.desks) {
      map[Y + y][X + x] = DESK;
      map[Y + y + 1][X + x] = CHAIR;
      desks.push({ i: desks.length, x: X + x, dy: Y + y, cy: Y + y + 1, zone: i });
    }
    for (const [x, y] of z.solid) map[Y + y][X + x] = FURN;
    for (const s of z.spots) {
      const o = old[spots.length], tx = X + s.at[0], ty = Y + s.at[1];
      if (s.kind !== 'table') map[ty][tx] = FURN;
      spots.push({ kind: s.kind, dir: s.dir, zone: i, tx, ty, fx: X + s.from[0], fy: Y + s.from[1], x: tx * TILE + 8, y: ty * TILE + 12, by: o ? o.by : null });
    }
    for (const id in z.decor) world.decorAt[id] = { tx: X + z.decor[id][0], ty: Y + z.decor[id][1] };
  });
  for (const id in GARAGE_SPARE) if (!world.decorAt[id]) world.decorAt[id] = { tx: 1 + GARAGE_SPARE[id][0], ty: 2 + GARAGE_SPARE[id][1] };
  // sin la sala de trabajo, el archivador está en un rincón del garaje
  world.shredder = S.office ? { x: (1 + ZW + 7) * TILE + 8, y: 7 * TILE + 14 } : { x: 8 * TILE + 8, y: 8 * TILE + 14 };
  if (!S.office) map[8][8] = FURN;
  Object.assign(world, { map, w, h, desks, spots });
  world.door = { tx: 1, ty: 5 };          // la entrada está en la pared izquierda
  world.printer.tx = 6;
  world.coffee.tx = 8;
  world.decor = [];
  // encuadre: solo lo que ya está abierto. Al ampliar, la pantalla se abre para que quepa lo nuevo
  let c = 0, r = 0;
  for (let i = 0; i <= S.office; i++) { c = Math.max(c, ZONES[i].c); r = Math.max(r, ZONES[i].r); }
  world.view = { w: (2 + ZW * (c + 1)) * TILE, h: (3 + ZH * (r + 1)) * TILE };
  placeDecor(false);
}

// ---------- Suelo propio de cada zona (capa estática) ----------
function drawZoneFloor(g, i, L, rug, fill) {
  const z = ZONES[i], X = (1 + z.c * ZW) * TILE, Y = (2 + z.r * ZH) * TILE, W = ZW * TILE;
  const ay = Y + 3.6 * TILE, ah = 3.2 * TILE;   // la mitad de abajo, donde no hay mesas
  if (i === 0) rug(L.rug[1], X + 74, Y + 40, 52, 30, 7);   // garaje: el rincón de descansar
  else if (i === 1) rug(L.rug[1], X + 8, ay + 2, W - 40, ah - 8, 7);
  else if (i === 2) rug(L.rug[1], X + 6, ay + 4, W - 34, ah - 10, 9);
  else if (i === 3 || i === 4) {   // cocina y comedor: baldosas claras
    const c = i === 3 ? ['#fbf6ec', '#f3c9a8'] : ['#fdf3f3', '#f2a9a4'];
    g.save(); rrect(g, X + 1, ay, W - 2, ah + 4, 3); g.clip();
    for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) fill(c[(x + y) % 2], X + x * 8, ay + y * 8, 8, 8);
    g.restore();
    g.strokeStyle = 'rgba(40,20,60,.3)'; g.lineWidth = 0.8; rrect(g, X + 1, ay, W - 2, ah + 4, 3); g.stroke();
  } else if (i === 5) {   // siestas: alfombra de noche con estrellas
    rug('#4a4a8c', X + 4, ay, W - 8, ah + 2, 8);
    g.fillStyle = '#ffe9a8';
    for (let k = 0; k < 22; k++) { g.globalAlpha = 0.35 + (k % 3) * 0.2; g.beginPath(); g.arc(X + 10 + (k * 37) % (W - 20), ay + 6 + (k * 23) % (ah - 8), 0.6 + (k % 3) * 0.3, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  } else if (i === 6) {   // taller: chapa con franjas de aviso
    fill('rgba(20,10,40,.2)', X + 4, ay + 2, W - 8, ah, 4); fill('#8d94ad', X + 4, ay, W - 8, ah, 4);
    g.save(); rrect(g, X + 4, ay, W - 8, ah, 4); g.clip();
    for (let x = -4; x < W; x += 9) for (const y of [ay, ay + ah - 4]) { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(X + x, y + 4); g.lineTo(X + x + 4, y); g.lineTo(X + x + 8, y); g.lineTo(X + x + 4, y + 4); g.fill(); }
    g.restore();
    g.fillStyle = 'rgba(40,40,70,.35)';
    for (let x = 14; x < W - 8; x += 14) for (const y of [10, 26, 42]) { g.beginPath(); g.arc(X + x, ay + y, 0.9, 0, 7); g.fill(); }
  } else {   // jardín: césped con flores
    fill('#3f8f55', X + 1, Y + 1.5 * TILE + 2, W - 2, ZH * TILE - 26, 8); fill('#66bf6d', X + 1, Y + 1.5 * TILE, W - 2, ZH * TILE - 26, 8);
    for (let k = 0; k < 60; k++) {
      const x = X + 6 + (k * 41) % (W - 12), y = Y + 30 + (k * 29) % (ZH * TILE - 38);
      if (k % 5) { g.strokeStyle = '#4aa457'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x - 1, y); g.lineTo(x - 0.4, y - 2); g.moveTo(x + 0.6, y); g.lineTo(x + 1, y - 2.2); g.stroke(); }
      else blob(g, x, y, 1.2, 1.2, ['#ffd23f', '#ff8fb8', '#ffffff'][k % 3], null);
    }
  }
}

// lo que aún no está construido no existe: se borra de la maqueta y debajo se ve la parcela
function clearClosedZone(g, i) {
  const { x, y, w, h } = zoneRect(i), z = ZONES[i], m = 40;
  const x0 = z.c === 0 ? x - m : x, x1 = z.c === 3 ? x + w + m : x + w, y0 = z.r ? y : y - m, y1 = z.r ? y + h + m : y + h;
  g.clearRect(x0, y0, x1 - x0, y1 - y0);
}
// paredes que dan al jardín
function drawPartitions(g, L) {
  const at = (c, r) => ZONES.findIndex(z => z.c === c && z.r === r);
  ZONES.forEach((z, i) => {
    if (!zoneOpen(i)) return;
    const X = (1 + z.c * ZW) * TILE, Y = z.r ? (2 + ZH) * TILE : 2, bottom = (2 + ZH * (z.r + 1)) * TILE, w = ZW * TILE;
    const solid = (col, x, y, ww, hh, r) => { rrect(g, x, y, ww, hh, r); g.fillStyle = col; g.fill(); };
    for (const s of [-1, 1]) {
      const n = at(z.c + s, z.r);
      if (n < 0 || zoneOpen(n)) continue;
      const x = s < 0 ? X - 5 : X + w;
      const q = g.createLinearGradient(x + 5, 0, x + 17, 0); q.addColorStop(0, 'rgba(10,25,30,.4)'); q.addColorStop(1, 'rgba(10,25,30,0)');
      if (s > 0) { g.fillStyle = q; g.fillRect(x + 5, Y + 4, 12, bottom - Y + 4); }
      solid(L.cap, x, Y, 5, bottom - Y + 3, 1); solid('rgba(255,255,255,.16)', x + 0.6, Y + 1, 1, bottom - Y, 0.5);
    }
    if (z.r === 0 && !zoneOpen(at(z.c, 1))) {
      const q = g.createLinearGradient(0, bottom + 8, 0, bottom + 20); q.addColorStop(0, 'rgba(10,25,30,.4)'); q.addColorStop(1, 'rgba(10,25,30,0)'); g.fillStyle = q; g.fillRect(X, bottom + 8, w, 12);
      solid(shade(L.cap, 0.12), X - 5, bottom, w + 10, 3, 1); solid(shade(L.cap, -0.18), X - 5, bottom + 2.4, w + 10, 7, 1.5); }
    if (z.r === 1 && !zoneOpen(at(z.c, 0))) solid(L.cap, X - 5, Y - 5, w + 10, 5, 1);
  });
}

// ---------- La parcela ----------
const LAWN = { mx: 420, my: 320, k: 1.5 };
function drawTree(g, x, y, s, col) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 0.9; g.strokeStyle = OUTLINE;
  blob(g, 3, 1, 15, 4.5, 'rgba(10,30,30,.28)', null);
  rrect(g, -2.6, -14, 5.2, 15, 1.4); g.fillStyle = '#8a5a3a'; g.fill(); g.stroke();
  for (const [a, b, q] of [[-8, -19, 8.5], [8, -19, 8.5], [0, -28, 10.5], [0, -18, 9]]) blob(g, a, b, q, q * 0.92, col);
  for (const [a, b, q] of [[-8, -19, 7.7], [8, -19, 7.7], [0, -28, 9.7], [0, -18, 9]]) blob(g, a, b, q, q * 0.92, col, null);
  for (const [a, b, q] of [[-3, -32, 4.6], [-10, -22, 3.2], [6, -22, 3]]) blob(g, a, b, q, q * 0.7, shade(col, 0.22), null);
  g.restore();
}
function drawBush(g, x, y, s, col, fl) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 0.9; g.strokeStyle = OUTLINE;
  blob(g, 1, 1, 11, 3, 'rgba(10,30,30,.26)', null);
  for (const [a, q] of [[-6, 5], [6, 5], [0, 7]]) blob(g, a, -q * 0.7, q, q * 0.85, col);
  for (const [a, q] of [[-6, 4.3], [6, 4.3], [0, 6.3]]) blob(g, a, -q * 0.72, q, q * 0.8, col, null);
  for (const [a, b] of [[-6, -5], [-1, -8], [3, -4], [7, -5]]) blob(g, a, b, 1.1, 1.1, fl, null);
  g.restore();
}
// césped, camino, árboles: una sola imagen que se rehace al ampliar
function buildLawn() {
  const { mx, my, k } = LAWN, FW = world.w * TILE, FH = world.h * TILE, c = document.createElement('canvas');
  c.width = (FW + 2 * mx) * k; c.height = (FH + 2 * my) * k;
  const g = c.getContext('2d'); g.scale(k, k); g.translate(mx, my); g.lineJoin = 'round'; g.lineCap = 'round';
  let seed = 4211; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const x0 = -mx, y0 = -my, w = FW + 2 * mx, h = FH + 2 * my;
  g.fillStyle = '#4d8f63'; g.fillRect(x0, y0, w, h);
  g.fillStyle = 'rgba(255,255,255,.035)'; for (let x = x0; x < x0 + w; x += 64) g.fillRect(x, y0, 32, h);   // recién cortado
  for (let q = 0; q < 1100; q++) {
    const x = x0 + rnd() * w, y = y0 + rnd() * h;
    if (q % 9) { g.strokeStyle = q % 2 ? '#3f7d55' : '#62a575'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - 1.4, y); g.lineTo(x - 0.8, y - 2.6); g.moveTo(x + 0.6, y); g.lineTo(x + 1.2, y - 3); g.stroke(); }
    else { const col = ['#ffd76a', '#ffb3cf', '#ffffff'][q % 3]; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) blob(g, x + a, y + b, 0.8, 0.8, col, null); blob(g, x, y, 0.6, 0.6, '#d98a2b', null); }
  }
  const py = world.door.ty * TILE + 9;   // camino de losas hasta la puerta
  for (let x = 2, q = 0; x > x0; x -= 17, q++) { rrect(g, x - 13, py - 8 + Math.sin(q) * 2.4, 14, 15, 4); g.fillStyle = 'rgba(10,30,30,.25)'; g.fill(); rrect(g, x - 13, py - 9.4 + Math.sin(q) * 2.4, 14, 15, 4); g.fillStyle = q % 2 ? '#d3cbbd' : '#c4bbad'; g.fill(); }
  // vegetación, de atrás adelante (también donde aún no has construido)
  const G = ['#4fae6c', '#3f9d68', '#69bd6a'], P = [];
  for (let x = -330; x < FW + 380; x += 58) { P.push(['t', x + rnd() * 26, -58 - rnd() * 30, 1.1 + rnd() * 0.4]); P.push(['t', x + rnd() * 30, FH + 74 + rnd() * 60, 1.1 + rnd() * 0.4]); P.push(['b', x + 20 + rnd() * 22, FH + 34 + rnd() * 10, 1]); }
  for (const y of [30, 160, 240]) { P.push(['t', -64 - rnd() * 40, y, 1.2]); P.push(['b', -30, y + 26, 0.9]); P.push(['t', FW + 50 + rnd() * 40, y, 1.2]); }
  ZONES.forEach((z, i) => { if (zoneOpen(i)) return; const X = zoneRect(i).x, Y = (2 + z.r * ZH) * TILE; P.push(['t', X + 38, Y + 50, 1.15], ['t', X + 98, Y + 86, 1.3], ['b', X + 74, Y + 42, 1], ['b', X + 28, Y + 92, 1.1]); });
  P.sort((a, b) => a[2] - b[2]).forEach(([k2, x, y, s], q) => k2 === 't' ? drawTree(g, x, y, s, G[q % 3]) : drawBush(g, x, y, s, G[(q + 1) % 3], ['#ff8fb8', '#ffe27a', '#ffffff'][q % 3]));
  world.lawn = c; world.lawnKey = S.office;
}
function drawLawn(g) {
  if (!world.lawn || world.lawnKey !== S.office) buildLawn();
  g.fillStyle = '#4d8f63'; g.fillRect(world.cam.x, world.cam.y, VIEW_W, VIEW_H);
  g.drawImage(world.lawn, -LAWN.mx, -LAWN.my, world.w * TILE + 2 * LAWN.mx, world.h * TILE + 2 * LAWN.my);
}
// oscurece los bordes de la pantalla para que se lean los marcadores
function drawVignette(g) {
  let q = g.createLinearGradient(0, 0, 0, world.safe.t); q.addColorStop(0, 'rgba(14,16,40,.82)'); q.addColorStop(0.75, 'rgba(14,16,40,.5)'); q.addColorStop(1, 'rgba(14,16,40,0)');
  g.fillStyle = q; g.fillRect(0, 0, VIEW_W, world.safe.t);
  q = g.createLinearGradient(0, VIEW_H, 0, VIEW_H - 60); q.addColorStop(0, 'rgba(14,16,40,.55)'); q.addColorStop(1, 'rgba(14,16,40,0)');
  g.fillStyle = q; g.fillRect(0, VIEW_H - 60, VIEW_W, 60);
}

// inauguración: se retira la lona a rayas
function drawReveal() {
  const v = world.reveal;
  if (!v) return;
  const { x, y, w, h } = zoneRect(v.i), g = wctx, p = Math.max(0, Math.min(1, (1 - v.t) * 1.35 - 0.2)), e = p * p * (3 - 2 * p), x0 = x + w * e;
  if (e >= 1) return;
  g.save(); g.beginPath(); g.moveTo(x0, y);
  for (let q = 0; q <= 10; q++) g.lineTo(x0 + Math.sin(q * 1.3 + world.time * 14) * 5 * Math.min(1, p * 6), y + h * q / 10);
  g.lineTo(x + w, y + h); g.lineTo(x + w, y); g.closePath(); g.clip();
  for (let q = 0; q < 9; q++) { g.fillStyle = q % 2 ? '#fff6e6' : '#ff7f6b'; g.fillRect(x0 + q * w / 8 * (1 - e * 0.6), y, w / 8 + 0.5, h); }
  const s = g.createLinearGradient(x0, 0, x0 + 16, 0); s.addColorStop(0, 'rgba(40,10,40,.45)'); s.addColorStop(1, 'rgba(40,10,40,0)'); g.fillStyle = s; g.fillRect(x0 - 6, y, 24, h);
  g.restore();
  if (p > 0 && Math.random() < 0.7) spawnSparks(x0, y + Math.random() * h, 2, true);
}

// foto de una zona ya terminada (para el panel): se dibuja la sala de verdad y se recorta
const zonePics = {};
function zonePic(i) {
  if (zonePics[i]) return zonePics[i];
  const keepW = { ...world }, office = S.office, ctx = wctx, K = 3, { x, y, w, h } = zoneRect(i);
  const c = document.createElement('canvas'); c.width = w * K; c.height = h * K;
  try {
    S.office = i; world.reveal = null; world.spots = []; world.bots = {}; world.renderScale = 3; world.picturing = true;
    buildMap(); world.decor = []; buildStatic();
    wctx = c.getContext('2d'); wctx.scale(K, K); wctx.translate(-x, -y); wctx.lineJoin = 'round'; wctx.lineCap = 'round';
    wctx.drawImage(world.staticLayer, 0, 0, world.w * TILE, world.h * TILE);
    const items = []; zoneItems(items);
    world.canHire = false;
    for (const d of world.desks) if (d.zone === i) { items.push({ y: d.dy * TILE + 12, draw: () => drawDesk(d, true, false) }, { y: d.cy * TILE + 12, draw: () => drawPerson(wctx, d.x * TILE + 8, d.cy * TILE + 12, { style: 'becario', dir: 'up', seated: true, typing: false, anim: d.i, chair: chairColor(d.i), look: catLook(900 + d.i) }) }); }
    items.sort((a, b) => a.y - b.y).forEach(q => q.draw());
  } finally { S.office = office; wctx = ctx; for (const k in world) if (!(k in keepW)) delete world[k]; Object.assign(world, keepW); }
  return (zonePics[i] = c.toDataURL());
}
// ---------- Cansancio ----------
const freeSpots = () => world.spots.filter(s => !s.by || !world.npcs.includes(s.by));
function updateTired(n, dt) {
  if (n.state === 'rest') {
    n.energy = Math.min(1, n.energy + dt / n.restFor);
    if (n.energy >= 1) backToDesk(n);
    return;
  }
  if (n.state !== 'sit' || n.help) return;
  if (n.doze) {   // sin sitio libre: se echa la siesta en la mesa
    n.energy = Math.min(1, n.energy + dt / restSecs());
    if (n.energy >= 1) n.doze = false;
    return;
  }
  n.energy -= dt / workSecs();
  if (n.energy <= 0) { n.energy = 0; if (!goRest(n)) n.doze = true; }
}
function goRest(n) {
  const d = world.desks[n.slot];
  const s = freeSpots().sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y))[0];
  const route = s && bfs(d.x, d.cy + 1, s.fx, s.fy);
  if (!route) return false;
  s.by = n; n.spot = s;
  n.path = [tileCenter(d.x, d.cy + 1)].concat(route.map(t => tileCenter(t.tx, t.ty)), [{ x: s.x, y: s.y }]);
  n.state = 'walk';
  n.restFor = Math.max(2, restSecs());
  n.onArrive = () => { n.state = 'rest'; n.dir = s.dir; };
  return true;
}
function backToDesk(n) {
  const d = world.desks[n.slot], s = n.spot, route = s && bfs(s.fx, s.fy, d.x, d.cy + 1);
  if (s) s.by = null;
  n.spot = null; n.energy = 1;
  const seat = seatPoint(d);
  if (!route) { n.x = seat.x; n.y = seat.y; n.state = 'sit'; n.dir = 'up'; return; }
  n.path = [tileCenter(s.fx, s.fy)].concat(route.map(t => tileCenter(t.tx, t.ty)), [seat]);
  n.state = 'walk';
  n.onArrive = () => { n.state = 'sit'; n.dir = 'up'; };
}

// ---------- Máquinas que se pasean ----------
// Cada una va de mesa en mesa. treat: lo que recibe el gato · secs: lo que tarda en cada uno
const ROAMERS = [
  { id: 'a_cart', treat: 'cafe', secs: 0.9, speed: () => 44 * Math.pow(1.07, upgLvl('m_cart2')), home: [6, 6] },
  { id: 'a_waiter', treat: 'pez', secs: 0.7, speed: () => 54 * Math.pow(1.12, upgLvl('m_waiter2')), home: [7, 6] },
  { id: 'a_massage', treat: 'amor', secs: 2.4, speed: () => 46, home: [5, 5] },
];
function updateRoamers(dt) {
  world.bots = world.bots || {};
  for (const R of ROAMERS) {
    if (!hasUpg(R.id)) { delete world.bots[R.id]; continue; }
    const b = world.bots[R.id] || (world.bots[R.id] = newBot(R.home[0], R.home[1]));
    b.animT += b.path ? 0 : dt;
    // el camarero atiende primero a quien tiene hambre
    const hungry = R.treat === 'pez' && !(b.target && b.target.help === 'food') && world.npcs.find(n => n.help === 'food' && n.state === 'sit');
    if (hungry) { b.target = hungry; b.path = null; b.busy = 0; if (!goServe(b)) b.target = null; }
    if (b.path) { moveNpc(b, dt, R.speed()); continue; }
    if (b.target) {
      b.dir = 'up';
      if ((b.busy += dt) < R.secs) continue;
      const n = b.target; b.target = null; b.rest = 0.5 + Math.random();
      if (n.state === 'sit' && world.npcs.includes(n)) {
        if (n.help === 'food' && R.treat === 'pez') helpNpc(n, true);
        else if (!n.help) { n.treat = R.treat; n.treatT = 1.5; }
      }
      continue;
    }
    if ((b.rest -= dt) > 0) continue;
    const pool = world.npcs.filter(n => n.state === 'sit' && !n.help);
    b.rest = 1;
    if (pool.length) { b.target = pool[(Math.random() * pool.length) | 0]; b.busy = 0; if (!goServe(b)) b.target = null; }
  }
}
function goServe(b) { const d = world.desks[b.target.slot]; return walkTo(b, d.x, d.cy + 1); }

// dron: recoge lo que traga la aspiradora y lo lleva a la trituradora
function updateDrone(dt) {
  if (!hasUpg('a_drone') || !world.vac) { world.drone = null; return; }
  const s = world.shredder, d = world.drone || (world.drone = { x: s.x, y: s.y - 26, load: 0, jobs: 0 });
  const to = d.load ? { x: s.x, y: s.y - 24 } : d.jobs ? { x: world.vac.x, y: world.vac.y - 18 } : { x: world.vac.x + 14, y: world.vac.y - 24 };
  const dx = to.x - d.x, dy = to.y - d.y, q = Math.hypot(dx, dy), step = 120 * Math.pow(1.1, upgLvl('m_drone2')) * dt;
  if (q > step) { d.x += dx / q * step; d.y += dy / q * step; return; }
  d.x = to.x; d.y = to.y;
  if (d.load) { d.load = 0; world.shred = 1; spawnCoins(s.x, s.y - 14, 5); }
  else if (d.jobs) { d.jobs = 0; d.load = 1; }
}

// ---------- Dibujo: muebles de cada zona ----------
function zoneItems(items) {
  const g = wctx, t = world.time;
  const put = (y, draw) => items.push({ y, draw: () => { g.lineWidth = 0.8; g.strokeStyle = OUTLINE; draw(); } });
  for (const s of world.spots) if (s.kind !== 'table') put(s.y - 3, () => drawSpot(g, s, t));
  ZONES.forEach((z, i) => {
    if (!zoneOpen(i)) return;
    const X = (1 + z.c * ZW) * TILE, Y = (2 + z.r * ZH) * TILE;
    const box = (x, y, w, h, r, col, line = true) => { rrect(g, X + x, Y + y, w, h, r); g.fillStyle = col; g.fill(); if (line) g.stroke(); };
    if (z.solid.some(([x, y]) => x === 7 && y === 1)) put(Y + 30, () => drawFloorPlant(g, X + 112, Y + 16, t));
    if (i === 1) {
      put(Y + 94, () => {   // mesita con un portátil
        blob(g, X + 72, Y + 92, 11, 2.6, 'rgba(20,10,50,.2)', null); box(70.6, 84, 2.8, 9, 1, '#96622f'); blob(g, X + 72, Y + 83, 11, 4.6, '#c98f58'); blob(g, X + 72, Y + 82.2, 9.4, 3.4, '#e0ab74', null);
        box(67, 76.5, 9, 5.6, 1, '#332c4d'); box(67.9, 77.3, 7.2, 4, 0.5, '#8fd6a4', false); blob(g, X + 79, Y + 82, 1.5, 1.3, '#fff');
      });
    } else if (i === 3) put(Y + 94, () => {   // encimera: nevera, fogón y fregadero
      box(0, 92, 48, 3.4, 1.6, 'rgba(20,10,50,.2)', false);
      box(1, 66, 14, 28, 2, '#dff1f7'); box(1, 76, 14, 0.8, 0, OUTLINE, false); box(12, 70, 1.2, 4, 0.6, '#8fa3b8', false); box(12, 79, 1.2, 6, 0.6, '#8fa3b8', false); blob(g, X + 6, Y + 71, 1.6, 1.4, '#ff8fb8', null);
      box(15, 79, 33, 15, 1.5, '#e07a5f'); box(15, 76.5, 33, 5, 1.2, '#fff6e6'); box(17, 85, 13, 8, 0.8, '#3b3557'); box(18.5, 86.5, 10, 4, 0.6, '#ffb347', false); box(33, 85, 13, 8, 0.8, '#c9604a');
      blob(g, X + 23.5, Y + 76, 5.4, 2.2, '#5a556b'); box(18.6, 70, 9.8, 6, 2, '#7c8db0'); box(17.4, 69, 12.2, 1.6, 0.8, '#97a8c8');
      for (let k = 0; k < 3; k++) { const q = (t * 0.6 + k / 3) % 1; g.globalAlpha = 0.6 * (1 - q); blob(g, X + 23.5 + Math.sin(t * 2 + k * 2) * 2, Y + 67 - q * 9, 1.2 + q * 1.8, 1.2 + q * 1.6, '#fff', null); } g.globalAlpha = 1;
      g.lineWidth = 0.8; g.strokeStyle = OUTLINE; g.beginPath(); g.moveTo(X + 40, Y + 77); g.lineTo(X + 40, Y + 72); g.lineTo(X + 43.5, Y + 72); g.lineTo(X + 43.5, Y + 73.6); g.stroke();
    });
    else if (i === 4) put(Y + 94, () => drawDiningTable(g, X + 30, Y + 78, t));
    else if (i === 6) {
      put(Y + 94, () => {   // banco de trabajo con un robot a medio hacer
        box(16, 92, 48, 3.4, 1.6, 'rgba(20,10,50,.2)', false); box(18, 82, 3, 12, 0.8, '#6b4a34'); box(59, 82, 3, 12, 0.8, '#6b4a34'); box(16, 77, 48, 6.5, 1.5, '#b9824f'); box(17, 78, 46, 1, 0.5, 'rgba(255,255,255,.35)', false);
        const px = X + 30, py = Y + 72; blob(g, px, py, 6.4, 5.2, '#cfd6ea');
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(px + s * 5.6, py - 2); g.lineTo(px + s * 5, py - 7.6); g.lineTo(px + s * 1.4, py - 4.6); g.closePath(); g.fillStyle = '#97a1c2'; g.fill(); g.stroke(); }
        rrect(g, px - 4.2, py - 1.6, 8.4, 3, 1.4); g.fillStyle = '#2a2145'; g.fill(); if (Math.floor(t * 2) % 3) for (const s of [-1, 1]) { g.fillStyle = '#5ff0ff'; g.fillRect(px + s * 2 - 0.7, py - 1, 1.4, 1.7); }
        box(44, 71, 10, 6, 1, '#e5566f'); box(47, 69, 4, 2.4, 0.8, '#a83c52'); if (Math.random() < 0.02) spawnSparks(px + 7, py + 3, 5, false);
      });
      put(Y + 94, () => { box(97, 88, 14, 5, 1.5, '#4a4466'); const k = 0.5 + Math.sin(t * 3) * 0.5; g.globalAlpha = 0.25 + k * 0.4; blob(g, X + 104, Y + 88, 7, 2.4, '#5ff0ff', null); g.globalAlpha = 1; box(108, 68, 4, 22, 1.5, '#7f6bc4'); g.beginPath(); g.moveTo(X + 112, Y + 80); g.lineTo(X + 109, Y + 74); g.lineTo(X + 111, Y + 74); g.closePath(); g.fillStyle = '#ffd23f'; g.fill(); });
    }
  });
  put(world.shredder.y, () => drawShredder(g, world.shredder.x - 8, world.shredder.y - 14, t));
  // máquinas
  for (const R of ROAMERS) {
    const b = world.bots && world.bots[R.id];
    if (b) put(b.y, () => R.id === 'a_cart' ? drawCart(g, b, t) : drawRobot(g, b, t, R.id === 'a_waiter'));
  }
}

function drawFloorPlant(g, px, py, t) {
  blob(g, px + 8, py + 13.5, 5.6, 1.8, 'rgba(20,10,40,.22)', null);
  for (let k = 0; k < 5; k++) {
    g.save(); g.translate(px + 8, py + 6); g.rotate((k - 2) * 0.52 + Math.sin(t * 1.6 + k) * 0.03);
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-3.4, -6, 0, -11); g.quadraticCurveTo(3.4, -6, 0, 0); g.fillStyle = k % 2 ? '#3f9d68' : '#58bd7f'; g.fill(); g.stroke(); g.restore();
  }
  g.beginPath(); g.moveTo(px + 3.4, py + 5.6); g.lineTo(px + 12.6, py + 5.6); g.lineTo(px + 11.4, py + 13.6); g.lineTo(px + 4.6, py + 13.6); g.closePath(); g.fillStyle = '#f3ece0'; g.fill(); g.stroke();
}

function drawSpot(g, s, t) {
  const x = s.x, y = s.y, hot = hasUpg('a_beds') && (s.kind === 'puff' || s.kind === 'bed');
  if (hot) { const k = 0.35 + Math.sin(t * 2 + s.tx) * 0.12, gl = g.createRadialGradient(x, y - 1, 2, x, y - 1, 14); gl.addColorStop(0, `rgba(255,150,60,${k})`); gl.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = gl; g.fillRect(x - 14, y - 15, 28, 28); }
  if (s.kind === 'puff') {
    const c = ['#ff8fb8', '#ffc53d', '#6cc5f0', '#7fd08f'][(s.tx / 2 | 0) % 4];
    blob(g, x, y + 2.4, 8, 2.6, 'rgba(20,10,40,.22)', null); blob(g, x, y - 1.4, 7.8, 5, c); blob(g, x, y - 3.4, 5.6, 2.6, shade(c, 0.3), null);
  } else if (s.kind === 'bowl') {
    blob(g, x, y + 1.6, 6, 1.8, 'rgba(20,10,40,.22)', null);
    g.beginPath(); g.moveTo(x - 5.4, y - 3); g.lineTo(x + 5.4, y - 3); g.lineTo(x + 4.2, y + 1.6); g.lineTo(x - 4.2, y + 1.6); g.closePath(); g.fillStyle = '#5fb7e8'; g.fill(); g.stroke();
    blob(g, x, y - 3.2, 5.4, 1.9, '#b87333'); for (const k of [-2.4, 0, 2.4]) blob(g, x + k, y - 3.8, 1.2, 0.8, '#e0a060', null);
    if (hasUpg('a_sushi')) for (const k of [-2.6, 0.4, 3]) { g.lineWidth = 0.5; rrect(g, x + k - 1.4, y - 6, 2.8, 2.2, 0.7); g.fillStyle = '#fffaf0'; g.fill(); g.stroke(); rrect(g, x + k - 1.5, y - 6.8, 3, 1.3, 0.6); g.fillStyle = k > 1 ? '#ffc53d' : '#ff7a5c'; g.fill(); }
  } else if (s.kind === 'bed') {
    const wool = hasUpg('m_beds2');
    blob(g, x, y + 2.6, 8.6, 2.6, 'rgba(10,5,30,.35)', null);
    rrect(g, x - 8, y - 7, 16, 10, 4.5); g.fillStyle = wool ? '#ff8fb8' : hot ? '#f08a4b' : '#8b7fd0'; g.fill(); g.stroke();
    blob(g, x, y - 2.4, 6, 3, '#fff4e2', null);
  } else {   // rascador gigante
    blob(g, x, y + 2, 9, 2.8, 'rgba(20,10,40,.25)', null);
    rrect(g, x - 8, y - 1, 16, 4, 1.6); g.fillStyle = '#d9a566'; g.fill(); g.stroke();
    rrect(g, x + 2.2, y - 34, 4.4, 34, 1); g.fillStyle = '#e8c794'; g.fill(); g.stroke(); g.lineWidth = 0.4; for (let k = 2; k < 33; k += 2.4) { g.beginPath(); g.moveTo(x + 2.4, y - 34 + k); g.lineTo(x + 6.4, y - 33 + k); g.stroke(); } g.lineWidth = 0.8;
    for (const [dy, dx, w] of [[-14, -7, 14], [-26, 0, 11], [-37, -3, 13]]) { rrect(g, x + dx, y + dy, w, 3.4, 1.6); g.fillStyle = '#7fc98a'; g.fill(); g.stroke(); }
    g.beginPath(); g.moveTo(x - 5, y - 11); g.lineTo(x - 5 + Math.sin(t * 2) * 1.4, y - 5); g.stroke(); blob(g, x - 5 + Math.sin(t * 2) * 1.4, y - 4, 1.5, 1.5, '#ff5c8a');
  }
}

function drawDiningTable(g, x, y, t) {   // 68 px de largo; con la cinta, los platos dan vueltas
  const W = 68, on = hasUpg('a_sushi');
  rrect(g, x, y + 14, W, 3.4, 1.6); g.fillStyle = 'rgba(20,10,50,.2)'; g.fill();
  for (const k of [3, W - 6]) { rrect(g, x + k, y + 7, 3, 9, 0.8); g.fillStyle = '#8a4a28'; g.fill(); g.stroke(); }
  rrect(g, x, y, W, 10, 4); g.fillStyle = '#b0643a'; g.fill(); g.stroke(); rrect(g, x + 1, y + 0.6, W - 2, 7.4, 3.4); g.fillStyle = '#d98a54'; g.fill();
  if (on) { rrect(g, x + 4, y + 1.6, W - 8, 5, 2.4); g.fillStyle = '#4a4466'; g.fill(); }
  for (let k = 0; k < (on ? 6 : 3); k++) {
    const px = on ? x + 7 + ((k / 6 + t * 0.07) % 1) * (W - 14) : x + 14 + k * 20, py = y + 4;
    blob(g, px, py, 3.6, 1.9, ['#ffffff', '#ffd9e6', '#d6f0ff'][k % 3]);
    rrect(g, px - 1.9, py - 2.2, 3.8, 1.9, 0.8); g.fillStyle = '#fffaf0'; g.fill(); rrect(g, px - 2.1, py - 3, 4.2, 1.4, 0.7); g.fillStyle = ['#ff8a5c', '#ff5c6e', '#ffc53d'][k % 3]; g.fill();
  }
}

// archivador que, con el dron, se convierte en trituradora
function drawShredder(g, px, py, t) {
  const on = hasUpg('a_drone'), sh = world.shred || 0, x = px + (sh > 0 ? Math.sin(t * 40) * 0.6 : 0);
  blob(g, px + 8, py + 14, 7.4, 2, 'rgba(20,10,50,.22)', null);
  rrect(g, x + 1.5, py - 5, 13, 19, 1.8); g.fillStyle = on ? '#6b5fb0' : '#9fb0cc'; g.fill(); g.stroke();
  if (!on) { for (const k of [0, 6.2, 12.4]) { rrect(g, x + 3, py - 3.4 + k, 10, 5, 0.8); g.fillStyle = '#b9c8e0'; g.fill(); g.stroke(); rrect(g, x + 6.4, py - 1.4 + k, 3.2, 1, 0.5); g.fillStyle = '#5a6788'; g.fill(); } return; }
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + 8 + s * 6, py - 4); g.lineTo(x + 8 + s * 5.6, py - 9); g.lineTo(x + 8 + s * 2, py - 5); g.closePath(); g.fillStyle = '#6b5fb0'; g.fill(); g.stroke(); }
  rrect(g, x + 3.4, py - 3.6, 9.2, 1.8, 0.9); g.fillStyle = '#1c1633'; g.fill();
  for (const s of [-1, 1]) blob(g, x + 8 + s * 2.6, py + 0.6, 1, 1.2, sh > 0 ? '#ffd23f' : '#5ff0ff', null);
  for (let k = 0; k < 5; k++) { rrect(g, x + 4 + k * 1.8, py + 4, 1.1, 5 + Math.sin(k * 2 + t * (sh > 0 ? 20 : 0)) * 1.6, 0.4); g.fillStyle = '#fff'; g.fill(); }
}

// carrito de café: una cafetera con ruedas y orejas
function drawCart(g, b, t) {
  g.save(); g.translate(b.x, b.y - (b.path ? Math.abs(Math.sin(t * 12)) * 0.5 : 0));
  blob(g, 0, 0.6, 7.6, 2.2, 'rgba(20,10,50,.22)', null);
  for (const s of [-1, 1]) blob(g, s * 4.6, -0.4, 1.7, 1.7, '#3b3557');
  rrect(g, -7, -8, 14, 7, 2); g.fillStyle = '#e07a5f'; g.fill(); g.stroke(); rrect(g, -5.4, -6.4, 10.8, 1.2, 0.6); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-1.4 + s * 3.8, -15.4); g.lineTo(-1.4 + s * 3.6, -19.6); g.lineTo(-1.4 + s * 0.8, -16.6); g.closePath(); g.fillStyle = '#5b4a8a'; g.fill(); g.stroke(); }
  rrect(g, -6, -16.4, 9.2, 8.6, 2.4); g.fillStyle = '#7c69b4'; g.fill(); g.stroke();
  for (const s of [-1, 1]) blob(g, -1.4 + s * 2, -13.2, 0.8, 1, '#ffe27a', null); rrect(g, -3.2, -11, 3.6, 2.6, 0.6); g.fillStyle = '#3a2a1e'; g.fill();
  rrect(g, 4, -11, 3, 3, 0.7); g.fillStyle = '#fff'; g.fill(); g.stroke();
  for (let k = 0; k < 2; k++) { const q = (t * 0.8 + k / 2) % 1; g.globalAlpha = 0.6 * (1 - q); blob(g, 5.4 + Math.sin(t * 4 + k) * 0.8, -12 - q * 7, 0.9 + q, 0.9 + q, '#fff', null); }
  g.globalAlpha = 1; g.restore();
}
// camarero (bandeja con pescado) y masajista (dos manos que amasan)
function drawRobot(g, b, t, waiter) {
  drawPerson(g, b.x, b.y, { style: waiter ? 'camarero' : 'masajista', skin: 0, dir: b.dir, moving: !!b.path, anim: b.animT });
  const s = b.dir === 'left' ? -1 : 1;
  g.lineWidth = 0.7; g.strokeStyle = OUTLINE;
  if (waiter) {
    const x = b.x + s * 6.5, y = b.y - 9;
    rrect(g, x - 5, y + 1.4, 10, 1.4, 0.7); g.fillStyle = '#dfe5f5'; g.fill(); g.stroke(); drawFish(g, x, y - 0.6, 1);
    if (hasUpg('m_waiter2')) for (const k of [-3, 3]) blob(g, b.x + k, b.y + 0.4, 1.2, 1.2, '#ff5c8a');
  } else {
    const k = b.path ? 0 : Math.sin(t * 11) * 2.4;
    for (const q of [-1, 1]) { blob(g, b.x + q * 5.4, b.y - 12 - (b.path ? 0 : 3) + q * k, 2, 1.8, '#ffd9e6'); }
  }
}
function drawFish(g, x, y, k = 1) {
  g.beginPath(); g.moveTo(x - 3.6 * k, y); g.quadraticCurveTo(x - 0.6 * k, y - 2.8 * k, x + 2 * k, y); g.lineTo(x + 3.8 * k, y - 1.8 * k); g.lineTo(x + 3.8 * k, y + 1.8 * k); g.lineTo(x + 2 * k, y); g.quadraticCurveTo(x - 0.6 * k, y + 2.8 * k, x - 3.6 * k, y);
  g.closePath(); g.fillStyle = '#5fb7e8'; g.fill(); g.stroke(); blob(g, x - 1.9 * k, y - 0.4 * k, 0.45 * k, 0.45 * k, OUTLINE, null);
}
function drawDrone() {
  const d = world.drone;
  if (!d) return;
  const g = wctx, t = world.time, y = d.y + Math.sin(t * 4) * 1.2;
  g.lineWidth = 0.75; g.strokeStyle = OUTLINE;
  blob(g, d.x, d.y + 22, 5, 1.5, 'rgba(20,10,50,.16)', null);
  if (d.load) { rrect(g, d.x - 3, y + 3.6, 6, 7, 0.8); g.fillStyle = '#fff'; g.fill(); g.stroke(); }
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(d.x + s * 4, y); g.lineTo(d.x + s * 8.4, y - 2.4); g.stroke(); g.globalAlpha = 0.55; blob(g, d.x + s * 8.4, y - 3.4, 1.5 + Math.abs(Math.sin(t * 30 + s)) * 4, 0.9, '#bfe9ff', null); g.globalAlpha = 1; }
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(d.x + s * 4.4, y - 2); g.lineTo(d.x + s * 4, y - 6.4); g.lineTo(d.x + s, y - 3.6); g.closePath(); g.fillStyle = '#ffc53d'; g.fill(); g.stroke(); }
  blob(g, d.x, y, 5.4, 4, '#ffd76a'); rrect(g, d.x - 3.4, y - 1.4, 6.8, 2.8, 1.3); g.fillStyle = '#2a2145'; g.fill();
  for (const s of [-1, 1]) { g.fillStyle = '#5ff0ff'; g.fillRect(d.x + s * 1.7 - 0.6, y - 0.9, 1.2, 1.7); }
}

// ---------- Dibujo: gatos descansando ----------
function drawResting(g, n, t) {
  const s = n.spot, eat = s && (s.kind === 'bowl' || s.kind === 'table');
  if (eat) {   // comiendo: mastica con la cabeza en el plato
    const up = s.kind === 'bowl' ? -9 : 0;
    drawPerson(g, n.x, n.y + up + Math.abs(Math.sin(t * 7 + n.slot)) * 0.9, { style: 'becario', dir: s.dir, moving: false, anim: n.animT, look: catLook(n.uid) });
    if (s.kind === 'bowl') drawSpot(g, s, t);
  } else drawSleeper(g, n.x, n.y - (s && s.kind === 'tree' ? 16 : 3.4), n, t);
}
// gato enroscado
function drawSleeper(g, x, y, n, t) {
  const k = catLook(n.uid) || { fur: '#fbf4ea', mark: '#f0a030', light: '#ffffff' }, br = Math.sin(t * 2 + n.slot) * 0.3;
  g.save(); g.translate(x, y); g.lineWidth = 0.75; g.strokeStyle = OUTLINE; g.lineJoin = 'round';
  blob(g, 1, -1.2 - br / 2, 7, 4.3 + br, k.fur);
  g.save(); g.beginPath(); g.ellipse(1, -1.2, 6.6, 3.9, 0, 0, 7); g.clip(); for (const q of [1, 3.6, 6]) { g.beginPath(); g.moveTo(q, -6); g.quadraticCurveTo(q + 1.6, -3.4, q + 0.6, -1.6); g.strokeStyle = k.mark; g.lineWidth = 1.2; g.stroke(); } g.restore();
  g.beginPath(); g.moveTo(7, 0); g.quadraticCurveTo(5, 4, -2, 2.6); g.strokeStyle = OUTLINE; g.lineWidth = 3; g.stroke(); g.strokeStyle = k.mark; g.lineWidth = 1.7; g.stroke();
  g.lineWidth = 0.75; g.strokeStyle = OUTLINE;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-4 + s * 4, -3); g.lineTo(-4 + s * 3.9, -7.4); g.lineTo(-4 + s * 1, -5); g.closePath(); g.fillStyle = k.fur; g.fill(); g.stroke(); }
  blob(g, -4, -1.6, 4.6, 3.8, k.fur); blob(g, -4, -0.2, 2.2, 1.5, k.light, null);
  for (const s of [-1, 1]) { g.beginPath(); g.arc(-4 + s * 2, -2, 1.1, 0.2, Math.PI - 0.2); g.stroke(); }
  blob(g, -4, -0.8, 0.6, 0.4, '#ff7a9a', null);
  g.restore();
  const q = (t * 0.45 + n.slot * 0.37) % 1;
  drawText('z', x + 5 + q * 4, y - 7 - q * 8, 4 + q * 3, '#dcd6ff', 1 - q);
}
// barra de energía: solo mientras está cansado o descansando
function drawEnergy(g, n) {
  if (!(n.state === 'rest' || n.doze || (n.state === 'sit' && n.energy < 0.18 && !n.help))) return;
  const w = 13, x = n.x - w / 2, y = n.y - (n.state === 'rest' && n.spot && !/bowl|table/.test(n.spot.kind) ? n.spot.kind === 'tree' ? 30 : 17 : 28);
  rrect(g, x - 0.8, y - 0.8, w + 1.6, 3.6, 1.8); g.fillStyle = OUTLINE; g.fill();
  if (n.energy > 0.06) { rrect(g, x, y, Math.max(2, w * n.energy), 2, 1); g.fillStyle = n.energy < 0.3 ? '#ff6b6b' : n.energy < 0.7 ? '#ffc53d' : '#4ade80'; g.fill(); }
}
// lo que le acaba de traer una máquina
function drawTreat(g, n) {
  const y = n.y - 22 - (1.5 - n.treatT) * 3;
  g.globalAlpha = Math.min(1, n.treatT * 2); g.lineWidth = 0.7; g.strokeStyle = OUTLINE;
  if (n.treat === 'pez') drawFish(g, n.x, y, 1);
  else if (n.treat === 'cafe') { rrect(g, n.x - 2.4, y - 2, 4.8, 4.4, 1); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.fillStyle = '#7a4a2a'; g.fillRect(n.x - 1.6, y - 1.5, 3.2, 1); }
  else { g.beginPath(); g.moveTo(n.x, y + 2.6); g.bezierCurveTo(n.x - 5, y - 1, n.x - 2.6, y - 4, n.x, y - 1.4); g.bezierCurveTo(n.x + 2.6, y - 4, n.x + 5, y - 1, n.x, y + 2.6); g.fillStyle = '#ff5c8a'; g.fill(); g.stroke(); }
  g.globalAlpha = 1;
}
