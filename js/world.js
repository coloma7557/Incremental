/* ============================================================
   EL MUNDO: la oficina en pixel art por la que te mueves
   ============================================================ */
'use strict';

const TILE = 16, BASE_W = 320, BASE_H = 208;
let VIEW_W = BASE_W, VIEW_H = BASE_H;   // tamaño visible del mundo (se acerca en oficinas pequeñas)
const FLOOR = 0, WALL = 1, DESK = 2, CHAIR = 3, DOOR = 4, FURN = 5;
const REACH = 20;                                // distancia para interactuar
const PLAYER_SPEED = 66, NPC_SPEED = 42;

// Con cada ampliación se redecora toda la sala · wall/wain: pared y zócalo · cap: remate · desk: [madera, canto] · rug: [mesas, descanso]
const LOOKS = [
  // 1 · hormigón y ladrillo visto
  { style: 'concrete', floor: ['#a3a0a8', '#98959f'], speck: '#b1aeb6', wall: '#c4785a', wallLine: '#a8603f', brick: true, wain: '#8d6a5e', cap: '#5d4048',
    accent: '#f2b84b', desk: ['#c98f58', '#96622f'], rug: ['#4f7196', '#d98a5b'], chairs: ['#4f7196', '#d9654f', '#6a9a6e'] },
  // 2 · parquet miel y papel salvia
  { style: 'planks', floor: ['#dcab74', '#d29f66'], speck: '#b87838', wall: '#b5d6c0', wallLine: '#a5cab3', wain: '#f7efe0', cap: '#5f8573',
    accent: '#ef8a72', desk: ['#f5e7cf', '#c4a47c'], rug: ['#e3806a', '#5f9e96'], chairs: ['#5f9e96', '#e9b44c', '#e3806a'] },
  // 3 · moqueta azul y pared crema
  { style: 'carpet', floor: ['#6c94c2', '#6189b8'], speck: '#8fb1d8', wall: '#f8e7bd', wallLine: '#ecd49c', wain: '#d9a566', cap: '#94643a',
    accent: '#ee6c4d', desk: ['#f0d3a4', '#bd8f55'], rug: ['#3f6797', '#eeb75a'], chairs: ['#ee6c4d', '#eeb75a', '#74b49b'] },
  // 4 · madera clara y rosa empolvado
  { style: 'planks', floor: ['#e8cda6', '#dfc197'], speck: '#c09a68', wall: '#f4c0c8', wallLine: '#eab0ba', wain: '#fdf6ee', cap: '#a65f73',
    accent: '#d9566f', desk: ['#fbf3e6', '#cdb391'], rug: ['#5fa58a', '#d9849a'], chairs: ['#d9566f', '#5fa58a', '#eab654'] },
  // 5 · baldosa lavanda y agua
  { style: 'tiles', floor: ['#d6cdf0', '#cbc0ea'], speck: '#b3a6dc', wall: '#a9dce2', wallLine: '#95cfd6', wain: '#f6f4fd', cap: '#4b6f8d',
    accent: '#f0a63c', desk: ['#ffffff', '#c3bbdf'], rug: ['#7667ba', '#4fa3b0'], chairs: ['#7667ba', '#f0a63c', '#4fa3b0'] },
  // 6 · nogal, crema y verde inglés
  { style: 'planks', floor: ['#a8704a', '#9b6440'], speck: '#7a4a2c', wall: '#f5e9d0', wallLine: '#e9d8b6', wain: '#3c7a6e', cap: '#28524b',
    accent: '#e2b04a', desk: ['#6d4430', '#472a1d'], rug: ['#b64b3c', '#3c7a6e'], chairs: ['#e2b04a', '#3c7a6e', '#c8604e'] },
  // 7 · mármol, azul noche y oro
  { style: 'marble', floor: ['#eeedf6', '#e3e2f0'], speck: '#c3c2da', wall: '#46528c', wallLine: '#5562a0', wain: '#2c3566', cap: '#1c2247',
    accent: '#f0c35a', desk: ['#343a5e', '#1f2340'], rug: ['#5a6cc4', '#c9a24a'], chairs: ['#f0c35a', '#5a6cc4', '#d8647e'] },
  // 8 · madera clara y verdes
  { style: 'planks', floor: ['#ead0a0', '#e0c390'], speck: '#b8975e', wall: '#c4e4ae', wallLine: '#b2d79a', wain: '#fdfaf0', cap: '#5c8a54',
    accent: '#ff945c', desk: ['#ffffff', '#cfc0a4'], rug: ['#f19a68', '#5fa866'], chairs: ['#5fa866', '#f19a68', '#5b9fd0'] },
];

const world = {
  key: '', map: [], w: 0, h: 0, view: { w: 320, h: 200 }, desks: [], spots: [], decorAt: {}, bots: {}, drone: null, reveal: null, shred: 0, npcs: [], papers: [], visitors: [], distracted: {},
  player: { x: 40, y: 60, dir: 'down', moving: false, animT: 0, seated: false, typeT: 0 },
  cam: { x: 0, y: 0 }, keys: {}, path: null, pending: null, focus: null,
  coffee: { tx: 0, readyAt: 0 }, printer: { tx: 0, jam: false, arm: 0 }, shredder: { x: 0, y: 0 },
  door: { tx: 0, ty: 0 }, coffeeUntil: 0, hidden: 0, time: 0,
  bar: 0, deskOn: false, pushUntil: 0, pushReady: 0,          // ciclo de tu mesa y acelerón
  vac: null, boss: null, sucked: [], coins: [], decorFx: {},
  nextHelp: 0, nextPaper: 0, nextJam: 0, staticLayer: null,
};
let wctx = null, wcanvas = null;

// ---------- Personajes (el dibujo está en sprites.js) ----------
const SKINS = [['#f8cfa8', '#e2ad84'], ['#e8b088', '#cf9468'], ['#c48a5e', '#a8714a'], ['#8f5e3e', '#744a2f']];
const PANTS = { you: '#2e3a66', becario: '#3d5a9a', admin: '#3a3a5a', prog: '#2a2a46', disen: '#4a3a7a',
  analista: '#3d4a6a', jefe: '#252b55', director: '#30304a', socio: '#3a2a6a' };

// Coloca los muebles comprados. Cada uno tiene su sitio fijo: comprar otro no mueve los demás ni reinicia la oficina.
function placeDecor(fx) {
  DECOR.forEach(d => {
    if (!hasDecor(d.id) || world.decor.some(x => x.id === d.id)) return;
    const s = world.decorAt[d.id];
    if (!s) return;
    world.map[s.ty][s.tx] = FURN;
    world.decor.push({ id: d.id, tx: s.tx, ty: s.ty });
    if (fx) { world.decorFx[d.id] = 1; spawnSparks(s.tx * TILE + 8, s.ty * TILE + 4, 24, true); }
  });
  if (!fx) return;
  // lo que hubiera debajo se aparta: papeles fuera, tu gato a la baldosa libre más cercana
  world.papers = world.papers.filter(p => { const t = tileOf(p); return world.map[t.ty][t.tx] === FLOOR; });
  const p = world.player;
  if (!p.seated && collides(p.x, p.y)) {
    let best = null;
    for (let y = 2; y < world.h - 1; y++) for (let x = 1; x < world.w - 1; x++) {
      if (world.map[y][x] !== FLOOR) continue;
      const c = tileCenter(x, y), dd = Math.hypot(c.x - p.x, c.y - p.y);
      if (!best || dd < best.dd) best = { ...c, dd };
    }
    if (best) { p.x = best.x; p.y = best.y; }
    world.path = null; world.pending = null;
  }
  // las rutas en marcha se recalculan
  for (const b of [world.vac, world.boss, ...Object.values(world.bots)]) if (b) { b.path = null; b.onArrive = null; }
}

function solidAt(px, py) {
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= world.w || ty >= world.h) return true;
  return world.map[ty][tx] !== FLOOR;
}
function collides(x, y) {
  return solidAt(x - 4, y - 4) || solidAt(x + 4, y - 4) || solidAt(x - 4, y - 1) || solidAt(x + 4, y - 1);
}
const tileCenter = (tx, ty) => ({ x: tx * TILE + 8, y: ty * TILE + 11 });
const seatPoint = d => ({ x: d.x * TILE + 8, y: d.cy * TILE + 12 });

function bfs(sx, sy, tx, ty) {
  const { w, h, map } = world;
  if (sx === tx && sy === ty) return [];
  if (tx < 0 || ty < 0 || tx >= w || ty >= h || map[ty][tx] !== FLOOR) return null;
  const prev = new Int32Array(w * h).fill(-1);
  const start = sy * w + sx, goal = ty * w + tx;
  prev[start] = start;
  const q = [start];
  for (let qi = 0; qi < q.length; qi++) {
    const cur = q[qi];
    if (cur === goal) break;
    const cx = cur % w, cy = (cur / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || map[ny][nx] !== FLOOR) continue;
      const ni = ny * w + nx;
      if (prev[ni] !== -1) continue;
      prev[ni] = cur;
      q.push(ni);
    }
  }
  if (prev[goal] === -1) return null;
  const path = [];
  for (let c = goal; c !== start; c = prev[c]) path.push({ tx: c % w, ty: (c / w) | 0 });
  return path.reverse();
}
const playerTile = () => ({ tx: Math.floor(world.player.x / TILE), ty: Math.floor((world.player.y - 3) / TILE) });

// ---------- Capa estática: la sala como una maqueta ----------
// Pared alta con zócalo, ventanales con vistas, suelo iluminado y murete delantero bajo.
const ROOM_SIDE = 5;   // grosor de las paredes laterales y del murete
function buildStatic() {
  const L = LOOKS[S.office], tier = S.office;
  if (!world.picturing) fitView();
  const SS = Math.max(2, Math.min(4, Math.ceil(world.renderScale || 3)));
  const W = world.w * TILE, H = world.h * TILE;
  const c = document.createElement('canvas');
  c.width = W * SS; c.height = H * SS;
  const g = c.getContext('2d');
  g.scale(SS, SS);
  g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 0.8;
  let seed = 977 + tier * 31;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fill = (col, x, y, w, h, r = 0) => { g.fillStyle = col; if (r) { rrect(g, x, y, w, h, r); g.fill(); } else g.fillRect(x, y, w, h); };
  const grad = (y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  const fx = TILE, fy = 2 * TILE, fw = W - 2 * TILE, fh = H - 3 * TILE;   // suelo pisable
  const ox = fx - ROOM_SIDE, ow = fw + 2 * ROOM_SIDE, bottom = fy + fh;

  // ---- sombra y canto de la maqueta ----
  g.save(); g.shadowColor = 'rgba(5,3,20,.6)'; g.shadowBlur = 9 * SS; g.shadowOffsetY = 4 * SS;
  fill(shade(L.cap, -0.45), ox, 2, ow, bottom + 9 - 2, 4); g.restore();

  // ---- suelo ----
  g.save();
  g.beginPath(); g.rect(fx, fy, fw, fh); g.clip();
  fill(L.floor[0], fx, fy, fw, fh);
  if (L.style === 'planks') {
    for (let y = fy, row = 0; y < bottom; y += 6, row++) {
      let x = fx - ((row * 17) % 34);
      while (x < fx + fw) {
        const len = 26 + rnd() * 16;
        fill(shade(rnd() < 0.5 ? L.floor[0] : L.floor[1], (rnd() - 0.5) * 0.08), x, y, len, 6);
        fill('rgba(60,30,10,.16)', x + len - 0.5, y, 0.5, 6);
        x += len;
      }
      fill('rgba(60,30,10,.16)', fx, y + 5.5, fw, 0.5);
      fill('rgba(255,255,255,.10)', fx, y, fw, 0.6);
    }
  } else if (L.style === 'tiles') {
    for (let y = fy; y < bottom; y += TILE) for (let x = fx; x < fx + fw; x += TILE) {
      fill(L.floor[Math.round((x + y) / TILE) % 2], x, y, TILE, TILE);
      fill('rgba(255,255,255,.16)', x + 1, y + 1, TILE - 2, 1, 0.5);
    }
    g.strokeStyle = 'rgba(50,40,90,.12)'; g.lineWidth = 0.6;
    for (let x = fx; x <= fx + fw; x += TILE) { g.beginPath(); g.moveTo(x, fy); g.lineTo(x, bottom); g.stroke(); }
    for (let y = fy; y <= bottom; y += TILE) { g.beginPath(); g.moveTo(fx, y); g.lineTo(fx + fw, y); g.stroke(); }
  } else if (L.style === 'marble') {
    for (let y = fy; y < bottom; y += TILE * 2) for (let x = fx; x < fx + fw; x += TILE * 2) fill(L.floor[Math.round((x + y) / TILE / 2) % 2], x, y, TILE * 2, TILE * 2);
    g.strokeStyle = L.speck; g.globalAlpha = 0.5; g.lineWidth = 0.6;
    for (let k = 0; k < fw * fh / 1100; k++) {
      const x = fx + rnd() * fw, y = fy + rnd() * fh;
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 6, y - 4, x + 10, y + 5, x + 18, y + 1); g.stroke();
    }
    g.globalAlpha = 1;
  } else if (L.style === 'carpet') {
    for (let y = fy; y < bottom; y += TILE) for (let x = fx; x < fx + fw; x += TILE) if (Math.round((x + y) / TILE) % 2) fill(L.floor[1], x, y, TILE, TILE);
    g.fillStyle = L.speck; g.globalAlpha = 0.35;
    for (let k = 0; k < fw * fh / 45; k++) g.fillRect(fx + rnd() * fw, fy + rnd() * fh, 0.8, 0.8);
    g.globalAlpha = 1;
  } else {   // hormigón del garaje: juntas, grietas y alguna mancha
    for (let k = 0; k < fw * fh / 260; k++) blob(g, fx + rnd() * fw, fy + rnd() * fh, 2 + rnd() * 5, 1 + rnd() * 2, rnd() < 0.5 ? L.speck : L.floor[1], null);
    g.strokeStyle = 'rgba(30,30,50,.18)'; g.lineWidth = 0.7;
    for (let x = fx + 52; x < fx + fw; x += 52) { g.beginPath(); g.moveTo(x, fy); g.lineTo(x, bottom); g.stroke(); }
    g.strokeStyle = 'rgba(30,30,50,.22)'; g.lineWidth = 0.5;
    for (let k = 0; k < 3; k++) { let x = fx + rnd() * fw, y = fy + rnd() * fh; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 4; q++) { x += 3 + rnd() * 4; y += (rnd() - 0.5) * 6; g.lineTo(x, y); } g.stroke(); }
    blob(g, fx + fw * 0.62, bottom - 14, 9, 3.6, 'rgba(30,28,45,.16)', null);
  }

  // ---- una alfombra discreta bajo cada fila de mesas ----
  const rows = {};
  for (const d of world.desks) { const k = d.zone + '|' + d.dy, r = rows[k] || (rows[k] = { x0: d.x, x1: d.x, dy: d.dy }); r.x0 = Math.min(r.x0, d.x); r.x1 = Math.max(r.x1, d.x); }
  const rug = (col, x, y, w, h, r) => {
    fill('rgba(20,10,40,.16)', x, y + 1.2, w, h, r);
    fill(col, x, y, w, h, r);
    g.strokeStyle = shade(col, 0.35); g.lineWidth = 0.9; rrect(g, x + 2.2, y + 2.2, w - 4.4, h - 4.4, Math.max(1, r - 1.5)); g.stroke();
  };
  ZONES.forEach((z, i) => { if (zoneOpen(i)) drawZoneFloor(g, i, L, rug, fill); });
  for (const k in rows) { const r = rows[k]; rug(L.rug[0], r.x0 * TILE - 7, r.dy * TILE + 6, (r.x1 - r.x0 + 1) * TILE + 14, 25, 5); }

  // ---- luz: charcos cálidos sobre las mesas y sombra de las paredes ----
  g.globalCompositeOperation = 'soft-light';
  for (const k in rows) for (let x = rows[k].x0 * TILE + 8, dy = rows[k].dy; x <= rows[k].x1 * TILE + 24; x += 64) {
    const q = g.createRadialGradient(x, dy * TILE + 14, 2, x, dy * TILE + 14, 44);
    q.addColorStop(0, 'rgba(255,236,170,.75)'); q.addColorStop(1, 'rgba(255,236,170,0)');
    g.fillStyle = q; g.fillRect(x - 46, dy * TILE - 32, 92, 92);
  }
  g.globalCompositeOperation = 'source-over';
  fill(grad(fy, fy + 11, 'rgba(25,12,50,.34)', 'rgba(25,12,50,0)'), fx, fy, fw, 11);
  for (const s of [0, 1]) {
    const x0 = s ? fx + fw : fx, x1 = s ? fx + fw - 7 : fx + 7;
    const q = g.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, 'rgba(25,12,50,.22)'); q.addColorStop(1, 'rgba(25,12,50,0)');
    g.fillStyle = q; g.fillRect(Math.min(x0, x1), fy, 7, fh);
  }
  g.restore();

  // ---- pared del fondo ----
  const wt = 4, wainY = 21;   // remate arriba · dónde empieza el zócalo
  fill(grad(wt, wainY, shade(L.wall, 0.12), shade(L.wall, -0.05)), fx, wt, fw, wainY - wt);
  g.save(); g.beginPath(); g.rect(fx, wt, fw, wainY - wt); g.clip();
  if (L.brick) {
    for (let k = 0; k < 5; k++) for (let x = fx - (k % 2) * 6; x < fx + fw; x += 12) fill(shade(L.wall, (rnd() - 0.6) * 0.16), x + 0.4, wt + k * 3.7 + 0.4, 11.2, 2.9, 0.6);
  } else if (tier % 3 === 1) { for (let x = fx + 3; x < fx + fw; x += 7) fill(L.wallLine, x, wt, 2.4, 20); }
  else if (tier % 3 === 2) { for (let y = wt + 3, k = 0; y < wainY; y += 5, k++) for (let x = fx + (k % 2) * 4 + 2; x < fx + fw; x += 8) blob(g, x, y, 0.75, 0.75, L.wallLine, null); }
  g.restore();
  fill(grad(wainY, fy, L.wain, shade(L.wain, -0.12)), fx, wainY, fw, fy - wainY);
  g.strokeStyle = 'rgba(30,20,60,.14)'; g.lineWidth = 0.6;
  for (let x = fx + 3; x < fx + fw - 10; x += 15) { rrect(g, x, wainY + 3, 12, 5, 0.8); g.stroke(); }
  fill(shade(L.wain, 0.3), fx, wainY - 0.6, fw, 1.8);
  fill(L.accent, fx, wainY + 1.2, fw, 0.8);
  fill(shade(L.wain, -0.35), fx, fy - 1.8, fw, 1.8);

  // ---- lo que cuelga de la pared ----
  // [qué, baldosa, ancho] · de la 6 a la 8 van la impresora y la cafetera
  [['window', 1, 2], ['sign', 3, 3], ['window', 9, 2], ['shelf', 11, 2], ['window', 13, 2], ['art', 15, 1], ['clock', 16, 1],
    ['window', 17, 2], ['art', 19, 1], ['window', 20, 2], ['shelf', 22, 2], ['art', 24, 1],
    ['window', 25, 2], ['shelf', 27, 2], ['window', 29, 2], ['clock', 31, 1], ['art', 32, 1]]
    .forEach(([kind, tx, w], i) => drawWallItem(g, kind, tx * TILE, w * TILE, L, tier, i, fill));

  // ---- guirnalda de bombillas ----
  g.strokeStyle = shade(L.cap, -0.4); g.lineWidth = 0.5;
  for (let x0 = fx; x0 < fx + fw - 8; x0 += 40) {
    const x1 = Math.min(fx + fw, x0 + 40);
    g.beginPath(); g.moveTo(x0, 4); g.quadraticCurveTo((x0 + x1) / 2, 9, x1, 4); g.stroke();
    for (let k = 1; k < 5; k++) {
      const q = k / 5, x = x0 + (x1 - x0) * q, y = 4.6 + 10 * q * (1 - q);
      const gl = g.createRadialGradient(x, y + 0.8, 0.2, x, y + 0.8, 5); gl.addColorStop(0, 'rgba(255,226,140,.7)'); gl.addColorStop(1, 'rgba(255,226,140,0)');
      g.fillStyle = gl; g.fillRect(x - 5, y - 4.2, 10, 10);
      blob(g, x, y + 0.8, 0.95, 1.2, '#fff3c4', null);
    }
  }

  // ---- remate de las paredes y murete delantero ----
  const cap = grad(0, 5, shade(L.cap, 0.3), L.cap);
  fill(cap, ox, 0, ow, wt + 0.6, 2.5);
  for (const x of [ox, fx + fw]) { fill(L.cap, x, 2, ROOM_SIDE, bottom); fill('rgba(255,255,255,.16)', x + 0.6, 3, 1, bottom - 2); }
  fill(shade(L.cap, 0.12), ox, bottom, ow, 3, 1); fill(shade(L.cap, -0.18), ox, bottom + 2.4, ow, 7, 1.5);
  // ---- entrada con felpudo, en la pared izquierda ----
  const ey = world.door.ty * TILE;
  fill(shade(L.floor[0], -0.22), ox - 1, ey - 3, 7, TILE + 6);
  fill(shade(L.cap, -0.3), ox - 1, ey - 5, 8, 3, 1); fill(shade(L.cap, -0.3), ox - 1, ey + TILE + 2, 8, 3, 1);
  fill('rgba(20,10,40,.2)', fx + 1, ey, 11, TILE + 1, 2); fill(L.accent, fx + 1, ey - 1, 11, TILE + 1, 2);
  g.fillStyle = shade(L.accent, -0.45);   // huella
  for (const [a, b, r] of [[6.5, 10, 1.9], [4, 7.4, 0.9], [5.7, 6.2, 0.9], [7.5, 6.2, 0.9], [9.2, 7.4, 0.9]]) { g.beginPath(); g.arc(fx + a, ey + b, r, 0, Math.PI * 2); g.fill(); }

  const wy = TILE;
  // ---- impresora sobre un mueble bajo ----
  {
    const px = world.printer.tx * TILE;
    g.strokeStyle = OUTLINE; g.lineWidth = 0.8;
    fill('rgba(20,10,50,.22)', px, wy + 15, 16, 3, 1.5);
    rrect(g, px + 0.5, wy + 6, 15, 10.5, 1.5); g.fillStyle = L.desk[0]; g.fill(); g.stroke();
    fill(L.desk[1], px + 7.7, wy + 7, 0.7, 9); fill('#fff', px + 5.6, wy + 11, 1, 1.4, 0.4); fill('#fff', px + 9.4, wy + 11, 1, 1.4, 0.4);
    rrect(g, px + 3.5, wy - 5, 9, 4.5, 0.8); g.fillStyle = '#fff'; g.fill(); g.stroke();
    rrect(g, px + 1.5, wy - 2, 13, 8, 2); g.fillStyle = '#e9ebf5'; g.fill(); g.stroke();
    fill('#3b3557', px + 3.5, wy + 2.4, 9, 1.4, 0.6); fill('#5aa9f5', px + 3.4, wy - 0.4, 3.6, 1.6, 0.6);
  }
  // ---- máquina de café ----
  {
    const px = world.coffee.tx * TILE;
    g.strokeStyle = OUTLINE; g.lineWidth = 0.8;
    fill('rgba(20,10,50,.22)', px + 1, wy + 15, 14, 3, 1.5);
    rrect(g, px + 2, wy - 7, 12, 23, 2.5); g.fillStyle = '#5b4a8a'; g.fill(); g.stroke();
    fill('#7c69b4', px + 2.8, wy - 6.2, 10.4, 3, 1.5);
    fill('#f7c948', px + 4.5, wy - 2.4, 7, 2, 1);
    rrect(g, px + 4.4, wy + 1.4, 7.2, 8, 1.5); g.fillStyle = '#2a2145'; g.fill();
    rrect(g, px + 6.1, wy + 5, 3.8, 3.8, 0.8); g.fillStyle = '#fff'; g.fill();
    fill('#7a4a2a', px + 6.7, wy + 5.4, 2.6, 0.9, 0.4);
  }
  // ---- plantas de las esquinas ----
  const plant = (px, py, big) => {
    blob(g, px + 8, py + 15, 6, 1.8, 'rgba(20,10,40,.25)', null);
    g.strokeStyle = OUTLINE; g.lineWidth = 0.7;
    const n = big ? 7 : 5;
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (k - (n - 1) / 2) * (big ? 0.42 : 0.5), len = (big ? 11 : 8) * (1 - Math.abs(k - (n - 1) / 2) * 0.07);
      g.save(); g.translate(px + 8, py + 8); g.rotate(a + Math.PI / 2);
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-3, -len * 0.6, 0, -len); g.quadraticCurveTo(3, -len * 0.6, 0, 0);
      g.fillStyle = k % 2 ? '#3f9d68' : '#58bd7f'; g.fill(); g.stroke(); g.restore();
    }
    g.beginPath(); g.moveTo(px + 3.5, py + 7.5); g.lineTo(px + 12.5, py + 7.5); g.lineTo(px + 11.4, py + 15.4); g.lineTo(px + 4.6, py + 15.4); g.closePath();
    g.fillStyle = '#f3ece0'; g.fill(); g.stroke(); fill(L.accent, px + 4.1, py + 9.4, 7.8, 1.3);
  };
  plant(TILE - 4, wy + 1, true);
  // ---- lo que aún no has construido ----
  ZONES.forEach((z, i) => { if (!zoneOpen(i)) clearClosedZone(g, i); });
  drawPartitions(g, L);

  world.staticLayer = c;
  world.staticScale = SS;
}

// Cuadros, ventanas, baldas… · x: borde izquierdo · w: ancho disponible
function drawWallItem(g, kind, x, w, L, tier, i, fill) {
  g.strokeStyle = OUTLINE; g.lineWidth = 0.7;
  if (kind === 'window') {
    const wx = x + 3, ww = w - 6, y = 6.5, h = 14;
    fill('rgba(20,10,40,.22)', wx - 0.6, y + 0.8, ww + 1.2, h + 1, 1.5);
    fill('#fbf7ef', wx - 1.4, y - 1.4, ww + 2.8, h + 2.6, 1.5);
    g.save(); g.beginPath(); g.rect(wx, y, ww, h); g.clip();
    const sky = g.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#79c7f2'); sky.addColorStop(1, '#ffe3bd');
    g.fillStyle = sky; g.fillRect(wx, y, ww, h);
    blob(g, wx + ww * 0.75, y + 4, 2, 2, '#fff6cf', null);
    blob(g, wx + 7, y + 3.6, 3.4, 1.2, 'rgba(255,255,255,.85)', null); blob(g, wx + 9.5, y + 2.9, 2.2, 1.2, 'rgba(255,255,255,.85)', null);
    if (tier < 2) {   // a pie de calle: jardín y tejados vecinos
      if (tier === 1) for (const [hx, col] of [[2, '#c97b63'], [14, '#a76b7e']]) { g.fillStyle = col; g.beginPath(); g.moveTo(wx + hx - 2, y + 9); g.lineTo(wx + hx + 4, y + 5.4); g.lineTo(wx + hx + 10, y + 9); g.fill(); fill('#f1dcc3', wx + hx - 0.6, y + 9, 9, 6); fill('#7fb6d9', wx + hx + 2.6, y + 10.4, 2.4, 2.4); }
      blob(g, wx + 3, y + h, 6, 4, '#5cae74', null); blob(g, wx + ww - 4, y + h + 1, 8, 4.6, '#479a63', null);
    } else {          // la ciudad crece a la vez que tu empresa
      const top = y + 4 + Math.min(5, tier - 1);
      for (let k = 0; k < 6; k++) {
        const bx = wx + k * 4.6 - 1, by = top + ((k * 7 + i * 3) % 5);
        fill(k % 2 ? '#7d8fc0' : '#5f70a6', bx, by, 4.8, 20);
        for (let q = 0; q < 4; q++) fill((k + q) % 3 ? 'rgba(255,240,170,.85)' : 'rgba(40,50,90,.35)', bx + 0.9 + (q % 2) * 1.7, by + 1.3 + (q >> 1) * 2.2, 0.9, 1.1);
      }
    }
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(wx + 4, y); g.lineTo(wx + 9, y); g.lineTo(wx + 2, y + h); g.lineTo(wx - 3, y + h); g.fill();
    g.restore();
    fill('#fbf7ef', wx + ww / 2 - 0.5, y, 1, h);
    fill('#fff', wx - 2.6, y + h + 0.4, ww + 5.2, 1.8, 0.8);
    if (tier === 1 || tier === 3 || tier === 5) for (const s of [0, 1]) {   // cortinas
      g.fillStyle = L.rug[0]; g.beginPath();
      const a = s ? wx + ww + 2 : wx - 2, d = s ? -1 : 1;
      g.moveTo(a, y - 2); g.lineTo(a + d * 5.5, y - 2); g.quadraticCurveTo(a + d * 4.5, y + 8, a + d * 1.2, y + h); g.lineTo(a, y + h); g.fill();
    }
    return;
  }
  if (kind === 'sign') {   // el rótulo con el nombre de tu empresa
    const name = S.companyName || 'Mi Empresa';
    let fs = 7;
    g.font = `700 ${fs}px ${FONT_UI}`;
    while (g.measureText(name).width > w - 10 && fs > 3.4) { fs -= 0.3; g.font = `700 ${fs}px ${FONT_UI}`; }
    const tw = Math.min(w - 4, g.measureText(name).width + 8), sx = x + (w - tw) / 2;
    fill('rgba(20,10,40,.25)', sx, 9, tw, 10.5, 2.5);
    fill('#2b2346', sx, 8, tw, 10.5, 2.5);
    g.strokeStyle = L.accent; rrect(g, sx + 1, 9, tw - 2, 8.5, 1.8); g.stroke();
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = L.accent; g.shadowBlur = 8;
    g.fillStyle = '#fff6d8'; g.fillText(name, x + w / 2, 13.5, tw - 5); g.restore();
    return;
  }
  if (kind === 'shelf') {
    const sx = x + 3, sw = w - 6;
    fill('rgba(20,10,40,.2)', sx, 18.6, sw, 1.4, 0.6); fill(L.desk[1], sx, 17, sw, 1.8, 0.6);
    const cols = ['#e07a5f', '#3d7ea6', '#f2cc8f', '#81b29a', '#9b72cf'];
    for (let k = 0; k < 6; k++) fill(cols[(k + i) % 5], sx + 1.5 + k * 2.1, 17 - (5 + (k * 3) % 3), 1.8, 5 + (k * 3) % 3, 0.4);
    blob(g, sx + sw - 5, 12.4, 2.6, 2.3, '#58bd7f'); fill('#f3ece0', sx + sw - 6.8, 14, 3.6, 3, 0.6);
    return;
  }
  if (kind === 'clock') {
    blob(g, x + w / 2, 12.5, 4.4, 4.4, '#fbf7ef');
    g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + w / 2, 9.8); g.lineTo(x + w / 2, 12.5); g.lineTo(x + w / 2 + 2, 13.6); g.stroke();
    return;
  }
  // retrato gatuno enmarcado
  const cx = x + w / 2, col = ['#f2b5a7', '#a9cfe8', '#cdb9ee'][i % 3], fur = ['#e58a3c', '#4b4560', '#f3e6d2'][i % 3];
  rrect(g, cx - 5, 6.5, 10, 12, 1); g.fillStyle = '#c99648'; g.fill(); g.stroke();
  fill(col, cx - 3.6, 7.9, 7.2, 9.2, 0.4);
  g.fillStyle = fur; g.beginPath(); g.moveTo(cx - 2.6, 13); g.lineTo(cx - 2.3, 9.2); g.lineTo(cx - 0.6, 10.8); g.lineTo(cx + 0.6, 10.8); g.lineTo(cx + 2.3, 9.2); g.lineTo(cx + 2.6, 13); g.fill();
  blob(g, cx, 13, 2.8, 2.4, fur, null); fill(fur, cx - 2.2, 14.6, 4.4, 2.5, 1);
  blob(g, cx - 1, 12.8, 0.4, 0.5, '#fff', null); blob(g, cx + 1, 12.8, 0.4, 0.5, '#fff', null);
}

// ---------- Sincronizar con la partida ----------
function placePlayerAtDesk() {
  const d = world.desks[0];
  const p = world.player;
  p.seated = false;
  p.x = d.x * TILE + 8;
  p.y = (d.cy + 1) * TILE + 11;
  p.dir = 'up';
  world.path = null; world.pending = null;
}

function syncWorld() {
  for (const w of WORKERS) syncNames(w.id);   // partidas antiguas o reinicios: todos los gatos con nombre
  let fresh = false;
  if (S.office !== world.built || !world.key) {
    // al ampliar, la sala crece alrededor de los gatos; solo se empieza de cero al cargar otra partida
    fresh = !world.key || S.office < world.built;
    world.key = 'ok';
    world.built = S.office;
    if (fresh) { world.spots = []; world.npcs = []; world.papers = []; world.sucked = []; world.vac = null; world.boss = null; world.bots = {}; world.drone = null; world.reveal = null; world.printer.jam = false; world.nextJam = 0; world.zoom = 0; world.cam._init = false; }
    buildMap();
    buildStatic();
    if (fresh) placePlayerAtDesk();
  } else {
    if (world.decor.length < DECOR.filter(d => hasDecor(d.id)).length) placeDecor(true);
    if (world.signName !== S.companyName) buildStatic();   // el cartel lleva el nombre de la empresa
  }
  world.signName = S.companyName;
  // cuántos gatos deberían verse
  const visible = Math.min(totalWorkers(), world.desks.length - 1);
  const want = {};
  let left = visible;
  for (const w of [...WORKERS].reverse()) { want[w.id] = Math.min(owned(w.id), left); left -= want[w.id]; }
  const have = {};
  for (const n of world.npcs) have[n.type] = (have[n.type] || 0) + 1;
  // quitar sobrantes
  for (let i = world.npcs.length - 1; i >= 0; i--) {
    const k = world.npcs[i].type;
    if ((have[k] || 0) > (want[k] || 0)) {
      world.npcs.splice(i, 1); have[k]--;
    }
  }
  // añadir nuevos
  const used = new Set(world.npcs.map(n => n.slot));
  let slot = 1;
  for (const { id: k } of WORKERS) {
    while ((have[k] || 0) < want[k]) {
      while (used.has(slot)) slot++;
      if (slot >= world.desks.length) break;
      used.add(slot);
      world.npcs.push(makeNpc(slot, k, !fresh));
      have[k] = (have[k] || 0) + 1;
    }
  }
  world.hidden = totalWorkers() - visible;
  // cada gato de la oficina sabe cuál es su nombre
  const taken = new Set();
  for (const n of world.npcs) {
    const list = namesOf(n.type);
    if (n.uid != null && list.some(e => e.u === n.uid) && !taken.has(n.uid)) { taken.add(n.uid); continue; }
    const e = list.find(e => !taken.has(e.u));
    n.uid = e ? e.u : null;
    if (e) taken.add(e.u);
  }
}
function npcName(n) {
  const e = n.uid != null && namesOf(n.type).find(e => e.u === n.uid);
  return e ? e.name : '';
}

const chairColor = uid => HAT_COLS[(uid || 0) * 7 % HAT_COLS.length];   // cada gato, su silla

function makeNpc(slot, type, walkIn) {
  const d = world.desks[slot];
  const seat = seatPoint(d);
  const npc = { slot, type, skin: (slot * 7 + type.length) % SKINS.length, x: seat.x, y: seat.y,
    state: 'sit', path: null, onArrive: null, dir: 'up', animT: Math.random() * 3, energy: walkIn ? 1 : 0.15 + Math.random() * 0.85, help: false, helpUntil: 0, waitUntil: 0 };
  if (walkIn) {
    const route = bfs(world.door.tx, world.door.ty, d.x, d.cy + 1);
    if (route) {
      const start = tileCenter(world.door.tx, world.door.ty);
      npc.x = start.x - 10; npc.y = start.y;
      npc.state = 'walk';
      npc.path = [start].concat(route.map(t => tileCenter(t.tx, t.ty)), [seat]);
      npc.onArrive = () => { npc.state = 'sit'; npc.dir = 'up'; };
    }
  }
  return npc;
}

function distractedByType() {
  const m = {};
  for (const n of world.npcs) if (n.help) m[n.type] = (m[n.type] || 0) + 1;
  return m;
}

// ---------- Eventos ----------
function coffeeActive() { return Date.now() < world.coffeeUntil; }
function coffeeReady() { return Date.now() >= world.coffee.readyAt; }

function interactables() {
  const list = [];
  const d0 = world.desks[0];
  if (!d0) return list;
  list.push({ id: 'desk', x: d0.x * TILE + 8, y: d0.cy * TILE + 8, tx: d0.x, ty: d0.cy + 1,
    label: 'Sentarte a trabajar', act: sitDown });
  list.push({ id: 'coffee', x: world.coffee.tx * TILE + 8, y: TILE + 10, tx: world.coffee.tx, ty: 2,
    label: coffeeReady() ? 'Tomar un café (¡subidón!)' : `Café recargando… ${Math.ceil((world.coffee.readyAt - Date.now()) / 1000)} s`,
    act: drinkCoffee });
  if (world.printer.jam) list.push({ id: 'printer', x: world.printer.tx * TILE + 8, y: TILE + 10, tx: world.printer.tx, ty: 2,
    label: '🖨️ Desatascar la impresora', act: fixPrinter });
  for (const n of world.npcs) {
    if (!n.help || n.state !== 'sit') continue;
    const d = world.desks[n.slot];
    list.push({ id: 'npc' + n.slot, x: d.x * TILE + 8, y: d.cy * TILE + 8, tx: d.x, ty: d.cy + 1,
      label: n.help === 'food' ? `🐟 Dar de comer a ${npcName(n) || 'tu gato'}` : `Ayudar a ${npcName(n) || 'tu gato'}`, act: () => helpNpc(n) });
  }
  extraInteractables(list);
  return list;
}

function sitDown() {
  const d = world.desks[0], p = world.player;
  p.seated = true;
  p.x = d.x * TILE + 8;
  p.y = d.cy * TILE + 12;
  p.dir = 'up';
}
function standUp() {
  const d = world.desks[0], p = world.player;
  p.seated = false;
  p.x = d.x * TILE + 8;
  p.y = (d.cy + 1) * TILE + 11;
  p.dir = 'down';
}
// brought: te lo trae el gato supervisor
function drinkCoffee(brought) {
  if (!coffeeReady()) { toast('☕ La cafetera aún se está recargando.', 'warn'); return; }
  world.coffeeUntil = Date.now() + coffeeDuration();
  world.coffee.readyAt = Date.now() + coffeeCooldown();
  if (brought === true) return;
  toast(`☕ ¡Café! Tu mesa va un 50% más rápido y caminas más deprisa durante ${coffeeDuration() / 1000} s.`, 'level');
}
function helpNpc(n, auto) {
  const food = n.help === 'food';
  n.help = false;
  if (food) { n.energy = 1; S.stats.fed = (S.stats.fed || 0) + 1; }
  S.stats.helps = (S.stats.helps || 0) + 1;
  if (auto === true) { n.fx = 0.7; n.thanks = 1.4; }
  else { n.thanks = 1; sfx('coin'); }
  taskPaid(helpPay(), XP_HELP, n.x, n.y - 10, food ? '🐟' : '😺', auto === true);
}

// ---------- Tareas de la oficina ----------
// Al principio las resuelves tú, andando hasta cada cosa. Cada automatización pone en la oficina
// a alguien que las hace por ti: aspiradora (papeles), zarpa mecánica (impresora), supervisor (dudas y café) y camarero (hambre).
const tileOf = o => ({ tx: Math.floor(o.x / TILE), ty: Math.floor((o.y - 3) / TILE) });

// resolver algo a mano alimenta la racha y la fiebre; lo automático paga la mitad y no da racha
function taskPaid(pt, xp, x, y, icon, auto) {
  pt *= auto ? AUTO_PAY : taskBonus();
  addPT(pt, 0, !auto);
  addXP(xp * xpMult() * (auto ? AUTO_XP : 1));
  const txt = '+' + money(pt * valuePerPT());
  if (auto) {   // discreto: una moneda dentro de la oficina
    wctx.font = `700 6.5px ${FONT_UI}`;
    world.coins.push({ x, y: y - 10, vy: -9, life: 1.2, txt, w: wctx.measureText(txt).width, col: '#bdf5ff' });
    return;
  }
  comboHit(TASK_COMBO);
  feverAdd(TASK_FEVER);
  flyCoinsFromWorld(x, y - 6, 4);
  const [cx, cy] = worldToClient(x, y - 10);
  floater(cx, cy, `${icon} ${txt}`);
}

function takePaper(pa, auto) {
  world.papers.splice(world.papers.indexOf(pa), 1);
  S.stats.papers = (S.stats.papers || 0) + 1;
  taskPaid(paperPay() * (auto ? paperAuto() : 1), XP_PAPER, pa.x, pa.y, '📄', auto);
  if (auto && world.drone) world.drone.jobs = 1;
  if (!auto) sfx('paper');
}
function dropPaper(now) {
  world.nextPaper = now + (7 + Math.random() * 6) * 1000;
  if (world.papers.length >= PAPER_MAX || S.stats.runEarned < 2) return;
  for (let tries = 0; tries < 200; tries++) {
    const tx = 1 + ((Math.random() * (world.w - 2)) | 0), ty = 2 + ((Math.random() * (world.h - 3)) | 0);
    if (world.map[ty][tx] !== FLOOR) continue;
    const c = tileCenter(tx, ty);
    if (Math.hypot(c.x - world.player.x, c.y - world.player.y) < 34) continue;
    if (world.papers.some(p => Math.hypot(p.x - c.x, p.y - c.y) < 8)) continue;
    world.papers.push({ x: c.x, y: c.y, born: world.time });
    return;
  }
}

function jamPrinter() {
  world.printer.jam = true;
  world.printer.arm = 0;
  if (!autoOn('print')) sfx('jam');
}
function fixPrinter(auto) {
  if (!world.printer.jam) return;
  world.printer.jam = false;
  world.nextJam = Date.now() + (50 + Math.random() * 40) * 1000;
  S.stats.jams = (S.stats.jams || 0) + 1;
  const x = world.printer.tx * TILE + 8, y = TILE + 8;
  spawnSparks(x, y - 6, auto ? 10 : 16, !auto);
  taskPaid(jamPay(), XP_JAM, x, y, '🖨️', auto === true);
  if (auto !== true) sfx('coin');
}

// cosas pendientes ahora mismo (para el medidor de carga y los avisos)
function pendingTasks() {
  let helps = 0;
  for (const n of world.npcs) if (n.help) helps++;
  return { papers: world.papers.length, helps, jam: world.printer.jam ? 1 : 0 };
}

function walkTo(o, tx, ty, then) {
  const a = tileOf(o), route = bfs(a.tx, a.ty, tx, ty);
  if (!route) return false;
  if (!route.length) { if (then) then(); return true; }
  o.path = route.map(t => tileCenter(t.tx, t.ty));
  o.onArrive = then || null;
  return true;
}
function newBot(tx, ty) { const c = tileCenter(tx, ty); return { x: c.x, y: c.y, dir: 'down', animT: 0, path: null, onArrive: null, rest: 0.6 }; }

// gato aspiradora: va al papel más cercano y, si no hay, patrulla
function updateVac(dt) {
  if (!autoOn('papers')) { world.vac = null; return; }
  const v = world.vac || (world.vac = newBot(world.door.tx, world.door.ty));
  v.suck = Math.max(0, (v.suck || 0) - dt);
  for (const pa of world.papers.slice()) if (Math.hypot(pa.x - v.x, pa.y - v.y) < 7) {
    world.sucked.push({ x: pa.x, y: pa.y, t: 0 });
    v.suck = 0.5; v.rest = 0.25; v.path = null;
    takePaper(pa, true);
  }
  if (v.path) { moveNpc(v, dt, 44 * Math.pow(1.1, upgLvl('m_vac2'))); return; }
  v.animT += dt;
  if ((v.rest -= dt) > 0) return;
  const pa = world.papers.slice().sort((a, b) => Math.hypot(a.x - v.x, a.y - v.y) - Math.hypot(b.x - v.x, b.y - v.y))[0];
  if (pa) { const t = tileOf(pa); if (walkTo(v, t.tx, t.ty)) return; }
  v.rest = 0.8 + Math.random() * 1.5;
  for (let k = 0; k < 40; k++) {
    const tx = 1 + ((Math.random() * (world.w - 2)) | 0), ty = 2 + ((Math.random() * (world.h - 3)) | 0);
    if (world.map[ty][tx] === FLOOR && walkTo(v, tx, ty)) return;
  }
}

// gato supervisor: lleva café a quien tiene un «?» y también a tu mesa
function updateBoss(dt) {
  if (!autoOn('help')) { world.boss = null; return; }
  const b = world.boss || (world.boss = newBot(world.coffee.tx, 2));
  if (b.path) { moveNpc(b, dt, 60); return; }
  b.animT += dt;
  if (b.job) {
    b.dir = 'up';
    if ((b.rest -= dt) > 0) return;
    const job = b.job; b.job = null; b.rest = 0.2;
    job();
    return;
  }
  if ((b.rest -= dt) > 0) return;
  const serve = job => () => { b.job = job; b.rest = 0.7; };
  const n = world.npcs.find(n => n.help === 'duda' && n.state === 'sit');
  if (n) {
    const d = world.desks[n.slot];
    if (walkTo(b, d.x, d.cy + 1, serve(() => { if (n.help && world.npcs.includes(n)) helpNpc(n, true); }))) { b.cup = true; return; }
  }
  if (coffeeReady() && (world.player.seated || autoOn('type'))) {
    const d = world.desks[0];
    if (walkTo(b, d.x, d.cy + 1, serve(() => { if (coffeeReady()) drinkCoffee(true); }))) { b.cup = true; return; }
  }
  const at = tileOf(b);
  if (at.tx !== world.coffee.tx || at.ty !== 2) walkTo(b, world.coffee.tx, 2);
  b.cup = true;
  b.rest = 0.4;
}

function updateTasks(dt, now) {
  if (!world.nextPaper) world.nextPaper = now + 5000;
  if (now >= world.nextPaper) dropPaper(now);
  if (!world.printer.jam) {
    if (!world.nextJam) world.nextJam = now + 60000;
    else if (now >= world.nextJam) jamPrinter();
  }
  if (autoOn('print') && world.printer.jam) { world.printer.arm = (world.printer.arm || 0) + dt; if (world.printer.arm >= 1.8) fixPrinter(true); }
  updateVac(dt);
  updateBoss(dt);
  updateRoamers(dt);
  updateDrone(dt);
  if (world.shred > 0) world.shred = Math.max(0, world.shred - dt);
  if (world.reveal && (world.reveal.t -= dt / 2) <= 0) world.reveal = null;
  for (const s of world.sucked) s.t += dt * 3;
  world.sucked = world.sucked.filter(s => s.t < 1);
  for (const k in world.decorFx) if ((world.decorFx[k] -= dt * 1.6) <= 0) delete world.decorFx[k];
}

// ---------- Tu mesa: el ciclo ----------
// Avanza mientras estás sentado. Con Auto-tecleo, siempre.
function updateDesk(dt) {
  world.deskOn = (world.player.seated || autoOn('type')) && !storyBusy();
  if (!world.deskOn) return;
  world.bar += dt / DESK_SECS * deskSpeed() * (Date.now() < world.pushUntil ? PUSH_MULT : 1) * (coffeeActive() ? COFFEE_DESK : 1);
  for (let k = 0; world.bar >= 1 && k < 10; k++) { world.bar -= 1; deskCycle(); }
}

// ---------- Entrada ----------
function worldToClient(wx, wy) {
  const r = wcanvas.getBoundingClientRect();
  const s = r.width / VIEW_W;
  return [r.left + (wx - world.cam.x) * s, r.top + (wy - world.cam.y) * (r.height / VIEW_H)];
}

function goTo(tx, ty, action) {
  const p = world.player;
  if (p.seated) standUp();
  const pt = playerTile();
  const path = bfs(pt.tx, pt.ty, tx, ty);
  if (!path) return false;
  world.path = path.map(t => tileCenter(t.tx, t.ty));
  world.pending = action || null;
  if (!world.path.length && action) { world.path = null; world.pending = null; action(); }
  return true;
}

function clientToWorld(cx, cy) {
  const r = wcanvas.getBoundingClientRect();
  return [(cx - r.left) / (r.width / VIEW_W) + world.cam.x, (cy - r.top) / (r.height / VIEW_H) + world.cam.y];
}
function npcAt(wx, wy) {
  let best = null, bd = 1e9;
  for (const n of world.npcs) {
    if (Math.abs(wx - n.x) > 7.5 || wy < n.y - 22 || wy > n.y + 3) continue;
    const d = Math.abs(wx - n.x) + Math.abs(wy - (n.y - 10));
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
function onPointerDown(e) {
  if (e.button !== undefined && e.button !== 0) return;
  onCanvasClick(e);
}
// al pasar el ratón por encima de un gato se ve su nombre
function onPointerMove(e) {
  if (e.pointerType !== 'mouse') return;
  const [wx, wy] = clientToWorld(e.clientX, e.clientY);
  world.hover = npcAt(wx, wy);
  if (wcanvas.style.cursor !== 'pointer') wcanvas.style.cursor = 'pointer';
}

function onCanvasClick(e) {
  if (dialogOpen()) { advanceDialog(); return; }
  const [wx, wy] = clientToWorld(e.clientX, e.clientY);
  const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
  const p = world.player;
  const d0 = world.desks[0];
  // clic en tu propia mesa
  if (d0 && tx === d0.x && (ty === d0.dy || ty === d0.cy)) {
    if (p.seated) { pushWork(); return; }
    goTo(d0.x, d0.cy + 1, sitDown);
    return;
  }
  // clic en una mesa vacía que parpadea: contratas a un gato
  const di = world.desks.findIndex((d, i) => i > 0 && tx === d.x && (ty === d.dy || ty === d.cy));
  if (di > 0 && !world.npcs.some(n => n.slot === di)) {
    const w = quickHireTarget();
    if (w) { hire(w.id); renderWorkers(true); return; }
  }
  // clic en un objeto interactivo
  for (const it of interactables()) {
    if (it.id === 'desk') continue;
    if (it.hit) { if (it.hit(tx, ty)) { goTo(it.tx, it.ty, it.act); return; } continue; }
    const hitWall = (it.id === 'coffee' || it.id === 'printer') && tx === it.tx && ty <= 1;
    const d = it.id.startsWith('npc') ? world.desks[+it.id.slice(3)] : null;
    const hitNpc = d && tx === d.x && (ty === d.dy || ty === d.cy);
    if (hitWall || hitNpc) { goTo(it.tx, it.ty, it.act); return; }
  }
  // al suelo; si tocas un mueble, al hueco libre más cercano (con el dedo no se apunta tan fino)
  const near = [];
  for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 2; x <= tx + 2; x++)
    if (y >= 0 && y < world.h && x >= 0 && x < world.w && world.map[y][x] === FLOOR) near.push([Math.hypot((x + 0.5) * TILE - wx, (y + 0.5) * TILE - wy), x, y]);
  near.sort((a, b) => a[0] - b[0]);
  if (world.map[ty] && world.map[ty][tx] === FLOOR) goTo(tx, ty, null);
  else near.some(([, x, y]) => goTo(x, y, null));
}

function onKey(e, down) {
  if (menuOpen()) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = e.key.toLowerCase();
  if (!$('#modal').classList.contains('hidden')) { // ventana de aviso abierta
    if (down && !e.repeat && (k === 'escape' || k === 'enter' || k === 'e')) { e.preventDefault(); $('#modal').classList.add('hidden'); }
    world.keys = {};
    return;
  }
  if (dialogOpen()) {
    if (down && k === 'escape' && !e.repeat) { showMenu('main'); return; }
    if (down && (k === 'e' || k === ' ' || k === 'enter')) { e.preventDefault(); if (!e.repeat) advanceDialog(); }
    world.keys = {};
    return;
  }
  if (down && (k === 'h' || (k === 'escape' && skillsOpen()))) {
    e.preventDefault();
    if (!e.repeat) toggleSkills(k === 'escape' ? false : undefined);
    return;
  }
  if (down && k === 'escape' && !e.repeat) { e.preventDefault(); showMenu('main'); return; } // menú de pausa
  if (skillsOpen()) { world.keys = {}; return; } // con el árbol abierto no te mueves
  const p0 = world.player;
  // sentado en tu mesa, cualquier tecla da un acelerón al ciclo (menos E y las flechas, que te levantan)
  if (p0.seated && !e.ctrlKey && !e.metaKey && !e.altKey && k !== 'e' && k !== 'h' && (k.length === 1 || k === 'enter' || k === 'backspace')) {
    e.preventDefault();
    if (down && !e.repeat) pushWork();
    return;
  }
  if (down && !e.repeat && /^[1-8]$/.test(k)) { // atajos de pestañas
    const tabBtn = document.querySelectorAll('#tabs button')[+k - 1];
    if (tabBtn) tabBtn.click();
    return;
  }
  const moveKeys = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'];
  if (moveKeys.includes(k) || k === ' ') {
    e.preventDefault();
    if (tag === 'BUTTON') document.activeElement.blur();
  }
  world.keys[k] = down;
  if (!down) return;
  const p = world.player;
  if (moveKeys.includes(k) && p.seated) standUp();
  if (k === 'e' || k === 'enter') {
    if (p.seated) standUp();
    else if (world.focus) world.focus.act();
  }
  if (k === ' ' && !e.repeat) {
    if (p.seated) pushWork();
    else if (world.focus) world.focus.act();
  }
}

// ---------- Actualización ----------
function updatePlayer(dt) {
  const p = world.player;
  // Ronroneo contagioso: animas a los gatos distraídos al pasar a su lado
  if (sk('e2') && !p.seated) for (const n of world.npcs) if (n.help && Math.hypot(n.x - p.x, n.y - p.y) < 18) helpNpc(n);
  if (p.squash > 0) p.squash = Math.max(0, p.squash - dt * 5.5);
  p.typeT = Math.max(0, p.typeT - dt);
  if (p.seated) {
    p.moving = false;
    return;
  }
  if (storyBusy()) { p.moving = false; world.focus = null; return; }
  const K = world.keys;
  let dx = (K.arrowright || K.d ? 1 : 0) - (K.arrowleft || K.a ? 1 : 0);
  let dy = (K.arrowdown || K.s ? 1 : 0) - (K.arrowup || K.w ? 1 : 0);
  const speed = PLAYER_SPEED * playerSpeedMult();
  let moved = false;
  if (dx || dy) {
    world.path = null; world.pending = null;
    const len = Math.hypot(dx, dy);
    const vx = dx / len * speed * dt, vy = dy / len * speed * dt;
    if (!collides(p.x + vx, p.y)) { p.x += vx; moved = true; }
    if (!collides(p.x, p.y + vy)) { p.y += vy; moved = true; }
    p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  } else if (world.path) {
    const t = world.path[0];
    const ddx = t.x - p.x, ddy = t.y - p.y, dist = Math.hypot(ddx, ddy);
    const step = speed * dt;
    if (dist <= step) {
      p.x = t.x; p.y = t.y;
      world.path.shift();
      if (!world.path.length) {
        world.path = null;
        const act = world.pending; world.pending = null;
        if (act) act();
      }
    } else {
      p.x += ddx / dist * step; p.y += ddy / dist * step;
    }
    p.dir = Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 'right' : 'left') : (ddy > 0 ? 'down' : 'up');
    moved = true;
  }
  p.moving = moved;
  if (moved) p.animT += dt;

  // recoger papeles
  const reach = 11 + 7 * sk('e6');
  for (const pa of world.papers.slice()) if (Math.hypot(pa.x - p.x, pa.y - p.y + 3) < reach) takePaper(pa);

  // objeto más cercano para interactuar
  let best = null, bd = REACH;
  for (const it of interactables()) {
    const d = Math.hypot(it.x - p.x, it.y - p.y);
    if (d <= bd) { bd = d; best = it; }
  }
  world.focus = best;
}

function moveNpc(n, dt, speed = NPC_SPEED) {
  const t = n.path[0];
  const dx = t.x - n.x, dy = t.y - n.y, dist = Math.hypot(dx, dy);
  const step = speed * dt;
  n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  n.animT += dt;
  if (dist <= step) {
    n.x = t.x; n.y = t.y;
    n.path.shift();
    if (!n.path.length) { n.path = null; const a = n.onArrive; n.onArrive = null; if (a) a(); }
  } else { n.x += dx / dist * step; n.y += dy / dist * step; }
}

// recién descansado y con hierba gatera: va el doble de rápido un rato
const sprinting = n => n.state === 'sit' && !n.help && !n.doze && n.energy > 1 - sprintPart();

function updateWorld(dt) {
  world.time += dt;
  const now = Date.now();
  updatePlayer(dt);
  updateDesk(dt);
  updateTasks(dt, now);

  const typeRate = 1 + Math.log2(orderSpeed()) * 0.15;   // cuanto más rápido trabajan, más deprisa teclean
  for (const n of world.npcs) {
    updateTired(n, dt);
    if (n.treatT > 0) n.treatT -= dt;
    if (n.path) {
      moveNpc(n, dt, 58 * walkSpeed());
      // ordenados: recogen los papeles que se cruzan
      const reach = tidyReach();
      if (reach) for (const pa of world.papers.slice()) if (Math.hypot(pa.x - n.x, pa.y - n.y) < reach) { takePaper(pa, true); n.thanks = 0.6; }
    }
    else n.animT += dt * (n.state === 'sit' ? typeRate * (sprinting(n) ? 1.8 : 1) : 1);
    if (n.fx > 0) n.fx = Math.max(0, n.fx - dt);
    if (n.thanks > 0) n.thanks -= dt;
    if (n.help && now > n.helpUntil) { if (n.help === 'food') n.energy = 0; n.help = false; }
  }
  for (const v of world.visitors.slice()) {
    if (v.path) moveNpc(v, dt, 80);
    else v.animT += dt;
  }
  // cada gato «cobra» al entregar un encargo: cuanto más rápido trabajan, más monedas se ven
  const vpt = valuePerPT();
  const vis = {};
  for (const n of world.npcs) vis[n.type] = (vis[n.type] || 0) + 1;
  for (const n of world.npcs) {
    if (n.state !== 'sit' || n.help || n.doze) continue;
    const period = Math.max(1, orderSecs()) / (sprinting(n) ? 2 : 1);
    n.payT = (n.payT === undefined ? Math.random() * period : n.payT) - dt;
    if (n.payT > 0) continue;
    n.payT = period * (0.8 + Math.random() * 0.4);
    const w = WORKERS.find(x => x.id === n.type);
    const amount = catPTps() / orderBonus() / deskShare() * vpt * Math.max(1, orderSecs());   // un encargo normal
    if (!(amount > 0)) continue;
    const gold = Math.random() < goldChance(), twice = Math.random() < doubleChance();
    // pocas cifras a la vez, para que no se amontonen: el resto son solo monedas (dos si el encargo es doble)
    const say = world.time > (world.sayAt || 0) && (gold || Math.random() < 0.35);
    if (say) world.sayAt = world.time + 0.8;
    const txt = !say ? '' : gold ? '★ +' + money(amount * GOLD_PAY) : '+' + money(amount * (twice ? 2 : 1));
    wctx.font = `700 6.5px ${FONT_UI}`;
    world.coins.push({ x: n.x, y: n.y - 24, vy: gold ? -13 : -9, life: gold ? 1.9 : 1.3, txt, w: wctx.measureText(txt).width, col: gold ? '#ffd23f' : shade(w.color, 0.45) });
    if (twice) world.coins.push({ x: n.x + 6, y: n.y - 27, vy: -9, life: 1.3, txt: '', w: 0, col: '#ffd23f' });
  }
  for (const c of world.coins) { c.y += c.vy * dt; c.vy *= 1 - dt * 1.5; c.life -= dt * 0.8; }
  // de vez en cuando un gato lanza una bola de papel
  world.balls = (world.balls || []).filter(b => b.life > 0);
  for (const b of world.balls) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 90 * dt; b.life -= dt; }
  if (Math.random() < dt * 0.25) {
    const pool = world.npcs.filter(n => n.state === 'sit' && !n.help);
    if (pool.length) { const n = pool[(Math.random() * pool.length) | 0]; world.balls.push({ x: n.x, y: n.y - 14, vx: (Math.random() - 0.5) * 50, vy: -45 - Math.random() * 20, life: 0.9 }); }
  }
  // ¿te llega para contratar un gato y hay mesa libre? (las mesas vacías parpadean)
  world.canHire = !!quickHireTarget();
  world.coins = world.coins.filter(c => c.life > 0).slice(-40);

  // un gato tiene una duda o hambre
  if (now >= world.nextHelp) {
    world.nextHelp = now + (14 + Math.random() * 22) * 1000 * (hasDecor('sofa') ? 1.65 : 1);
    const pool = world.npcs.filter(n => n.state === 'sit' && !n.help && !n.doze);
    if (pool.length) {
      const n = pool[(Math.random() * pool.length) | 0];
      n.help = Math.random() < 0.5 ? 'food' : 'duda';
      n.helpUntil = now + 30000;
    }
  }
}

// ---------- Dibujo ----------
const R = (col, x, y, w, h) => { wctx.fillStyle = col; wctx.fillRect(x, y, w, h); };
const FONT_UI = '"Fredoka", "Nunito", "Segoe UI", sans-serif';

const SCREEN_COLS = ['#7cc7ee', '#8fd6a4', '#f0a3b8', '#f3d27a', '#b9a4ec'];
function drawDesk(d, occupied, mine) {
  const g = wctx, L = LOOKS[S.office];
  const px = d.x * TILE, py = d.dy * TILE;
  const top = mine ? '#f7c95c' : L.desk[0], edge = mine ? '#c98a24' : L.desk[1];
  const box = (x, y, w, h, r, col, line = true) => { rrect(g, px + x, py + y, w, h, r); g.fillStyle = col; g.fill(); if (line) g.stroke(); };
  g.lineWidth = 0.75; g.strokeStyle = OUTLINE;
  box(-3, 13, 22, 3.5, 1.7, 'rgba(20,10,50,.2)', false);
  // patas, cajonera y tablero
  box(-2.2, 7, 2, 8, 0.8, edge); box(16.2, 7, 2, 8, 0.8, edge);
  box(11.4, 8, 5.6, 6, 0.8, shade(edge, 0.12)); box(13.4, 10.2, 1.6, 0.7, 0.3, 'rgba(255,255,255,.7)', false);
  box(-3.2, 2, 22.4, 8, 1.8, edge); box(-2.6, 2.4, 21.2, 5.8, 1.4, top, false);
  box(-1.6, 2.9, 19, 0.8, 0.4, 'rgba(255,255,255,.4)', false);
  // monitor
  box(6.8, 1, 2.4, 3, 0.5, '#4a4365', false); box(4.6, 3.4, 6.8, 1.2, 0.5, '#4a4365', false);
  box(1.6, -7, 12.8, 9, 1.4, '#332c4d'); box(2.6, -6, 10.8, 6.6, 0.8, occupied ? SCREEN_COLS[d.i % SCREEN_COLS.length] : '#4d5470', false);
  if (occupied) {
    const t = world.time * 3 + d.i;
    if (d.i % 2) {   // gráfica que sube
      for (let k = 0; k < 4; k++) { const h = 1.4 + k * 0.8 + Math.sin(t * 0.6 + k) * 0.5; box(3.9 + k * 2.2, -0.3 - h, 1.5, h, 0.3, 'rgba(45,35,75,.6)', false); }
    } else {         // líneas de texto
      box(3.6, -4.9, 5, 0.8, 0.4, 'rgba(45,35,75,.55)', false);
      box(3.6, -3.3, 7.4, 0.8, 0.4, 'rgba(45,35,75,.35)', false);
      box(3.6, -1.7, ((t % 6) | 0) + 1.5, 0.8, 0.4, 'rgba(45,35,75,.55)', false);
    }
    g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(px + 9, py - 6); g.lineTo(px + 13.4, py - 6); g.lineTo(px + 13.4, py - 2); g.closePath(); g.fill();
  }
  // teclado y ratón
  box(3.4, 5, 8, 2.2, 0.7, '#f4f2fa', false); box(12.4, 5.2, 1.5, 1.8, 0.7, '#f4f2fa', false);
  // detalle personal de cada mesa
  const kind = mine ? 0 : (d.i * 7 + 3) % 5;
  g.lineWidth = 0.6;
  if (kind === 0) { box(15, 1.6, 2.8, 3.4, 0.7, mine ? '#e5566f' : '#fff'); }                                   // taza
  else if (kind === 1) { blob(g, px + 16.4, py + 0.4, 1.7, 2.3, '#58bd7f'); box(14.9, 2, 3, 2.8, 0.6, '#f3ece0'); }   // maceta
  else if (kind === 2) { box(-2.2, 3, 4, 3.4, 0.4, '#fff'); box(-1.5, 3.9, 2.6, 0.5, 0.2, '#9aa3c0', false); }   // papeles
  else if (kind === 3) {                                                                                          // flexo encendido
    const gl = g.createRadialGradient(px, py + 2, 0.5, px, py + 2, 8); gl.addColorStop(0, 'rgba(255,232,150,.6)'); gl.addColorStop(1, 'rgba(255,232,150,0)');
    g.fillStyle = gl; g.fillRect(px - 8, py - 6, 16, 16);
    g.beginPath(); g.moveTo(px - 1.4, py + 4); g.lineTo(px - 1.8, py - 1.2); g.lineTo(px, py - 2.4); g.stroke(); blob(g, px + 0.4, py - 1.8, 1.7, 1.1, L.accent);
  } else { box(-2.4, -0.6, 4, 5, 0.4, '#c99648'); box(-1.7, 0.2, 2.6, 3.4, 0.2, '#a9cfe8', false); blob(g, px - 0.4, py + 2.4, 0.9, 0.9, '#e58a3c', null); }   // foto
  if (mine) {   // tu mesa: huella dorada en el frente
    const hx = px + 4, hy = py + 11.4;
    box(-0.2, 9.3, 8.4, 4.4, 1.2, '#332c4d'); g.fillStyle = '#f7c95c';
    for (const [a, b, r] of [[0, 0.7, 1], [-1.4, -0.5, 0.5], [-0.5, -1.1, 0.5], [0.5, -1.1, 0.5], [1.4, -0.5, 0.5]]) { g.beginPath(); g.arc(hx + a, hy + b, r, 0, Math.PI * 2); g.fill(); }
  }
  g.lineWidth = 0.8;
}

function drawEmptyChair(d) {
  const g = wctx, px = d.x * TILE, py = d.cy * TILE;
  if (world.canHire && d.i === world.hireDesk) {   // ¡te llega para llenar esta mesa!
    const k = 0.5 + Math.sin(world.time * 4 + d.i * 0.7) * 0.5;
    g.globalAlpha = 0.25 + k * 0.35;
    blob(g, px + 8, py + 2, 10, 9, '#2ec866', null);
    g.globalAlpha = 1;
  }
  const cs = LOOKS[S.office].chairs, col = cs[d.i % cs.length];
  g.lineWidth = 0.8; g.strokeStyle = OUTLINE;
  g.fillStyle = 'rgba(20,10,50,.18)'; g.beginPath(); g.ellipse(px + 8, py + 13, 5, 1.6, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = OUTLINE; g.fillRect(px + 7.4, py + 9, 1.2, 4);
  rrect(g, px + 3, py + 6, 10, 4.2, 2); g.fillStyle = shade(col, -0.15); g.fill(); g.stroke();
  rrect(g, px + 3.5, py + 0.5, 9, 7, 2.5); g.fillStyle = col; g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.35)'; rrect(g, px + 5, py + 1.5, 6, 1.4, 0.7); g.fill();
  if (world.canHire && d.i === world.hireDesk) {
    const y = py - 5 + Math.sin(world.time * 4 + d.i) * 1.2;
    blob(g, px + 8, y, 3.6, 3.6, '#2ec866');
    g.strokeStyle = '#fff'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(px + 6, y); g.lineTo(px + 10, y); g.moveTo(px + 8, y - 2); g.lineTo(px + 8, y + 2); g.stroke(); g.lineWidth = 0.8;
  }
}

function drawChar(style, skin, x, y, dir, moving, animT, seated, typing, chair) {
  drawPerson(wctx, x, y, { style, skin, dir, moving, anim: animT, seated, typing, chair });
}

function drawBubble(x, y, glyph, color) {
  const g = wctx;
  g.lineWidth = 0.8; g.strokeStyle = OUTLINE;
  g.beginPath();
  if (g.roundRect) g.roundRect(x - 5.5, y - 10, 11, 9, 3.5); else g.rect(x - 5.5, y - 10, 11, 9);
  g.moveTo(x - 1.6, y - 1.2); g.lineTo(x, y + 1.8); g.lineTo(x + 1.6, y - 1.2);
  g.fillStyle = color; g.fill(); g.stroke();
  g.fillStyle = color; g.fillRect(x - 1.4, y - 1.6, 2.8, 1); // tapa la línea bajo el pico
  g.fillStyle = OUTLINE; g.font = `700 7.5px ${FONT_UI}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(glyph, x, y - 5.2);
}

function drawText(txt, x, y, size, col, alpha = 1) {
  const g = wctx;
  g.globalAlpha = alpha;
  g.font = `700 ${size}px ${FONT_UI}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = size * 0.32; g.strokeStyle = OUTLINE; g.lineJoin = 'round';
  g.strokeText(txt, x, y); g.fillStyle = col; g.fillText(txt, x, y);
  g.globalAlpha = 1;
}

// texto sin contorno (números pequeños sobre insignias de color)
function plainText(txt, x, y, size, col) {
  const g = wctx;
  g.font = `700 ${size}px ${FONT_UI}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = col; g.fillText(txt, x, y);
}

function drawArrowDown(x, y, col) {
  const g = wctx;
  g.beginPath(); g.moveTo(x - 4.5, y - 3); g.lineTo(x + 4.5, y - 3); g.lineTo(x, y + 3); g.closePath();
  g.fillStyle = col; g.fill(); g.lineWidth = 0.9; g.strokeStyle = OUTLINE; g.stroke();
}

function renderWorld() {
  const g = wctx;
  easeZoom();
  const K = world.renderScale || 1;
  g.setTransform(K, 0, 0, K, 0, 0);
  g.imageSmoothingEnabled = true;
  g.clearRect(0, 0, VIEW_W, VIEW_H);
  const p = world.player;
  const mw = world.view.w, mh = world.view.h, FW = world.w * TILE, FH = world.h * TILE;
  const cam = world.cam;
  const sa = world.safe || { x: VIEW_W / 2, y: VIEW_H / 2, l: 0, t: 0, r: VIEW_W, b: VIEW_H };
  // centrada en el hueco libre; si no cabe, la cámara sigue a tu gato
  const cx = mw <= sa.r - sa.l ? mw / 2 : Math.max(sa.x - sa.l - 8, Math.min(mw - (sa.r - sa.x) + 8, p.x));
  const cy = mh <= sa.b - sa.t ? mh / 2 : Math.max(sa.y - sa.t - 8, Math.min(mh - (sa.b - sa.y) + 8, p.y));
  const tx = cx - sa.x, ty = cy - sa.y;
  if (cam._init) { cam.x += (tx - cam.x) * 0.15; cam.y += (ty - cam.y) * 0.15; } else { cam.x = tx; cam.y = ty; cam._init = true; }
  if (Math.abs(tx - cam.x) < 0.05) cam.x = tx;
  if (Math.abs(ty - cam.y) < 0.05) cam.y = ty;
  g.save();
  g.translate(-cam.x, -cam.y);
  drawLawn(g);
  g.drawImage(world.staticLayer, 0, 0, FW, FH);

  const t = world.time;
  // vapor de la cafetera
  if (coffeeReady()) {
    const cx = world.coffee.tx * TILE + 8;
    for (let i = 0; i < 3; i++) {
      const k = ((t * 0.8 + i / 3) % 1);
      g.globalAlpha = 0.7 * (1 - k);
      blob(g, cx + Math.sin(t * 3 + i * 2) * 1.5, TILE + 3 - k * 9, 1.2 + k * 1.5, 1.2 + k * 1.5, '#fff', null);
    }
    g.globalAlpha = 1;
  }
  drawPrinter();
  // papeles
  for (const pa of world.papers) drawPaper(pa);
  for (const s of world.sucked) if (world.vac) {   // papel tragado por la aspiradora
    g.save(); g.translate(s.x + (world.vac.x - s.x) * s.t, s.y - 4 + (world.vac.y - s.y) * s.t); g.rotate(s.t * 9); g.scale(1 - s.t, 1 - s.t);
    rrect(g, -3.8, -4.8, 7.6, 9.6, 1); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 0.7; g.strokeStyle = OUTLINE; g.stroke(); g.restore();
  }

  // entidades ordenadas por profundidad
  // solo la siguiente mesa libre invita a contratar
  const taken = new Set(world.npcs.map(n => n.slot));
  world.hireDesk = world.desks.findIndex((d, i) => i > 0 && !taken.has(i));
  const items = [];
  const seated = new Set(world.npcs.filter(n => n.state === 'sit').map(n => n.slot));
  zoneItems(items);
  const robot = autoOn('type') && !p.seated;   // el gato mecanógrafo ocupa tu silla cuando te levantas
  if (p.seated || robot) seated.add(0);
  if (autoOn('type')) drawDeskGlow();
  world.desks.forEach((d, i) => {
    items.push({ y: d.dy * TILE + 12, draw: () => {
      // tu mesa rebota con cada ciclo
      const b = i === 0 ? Math.sin((p.squash || 0) * Math.PI) * 1.3 : 0;
      if (b) { g.save(); g.translate(0, -b); }
      drawDesk(d, seated.has(i), i === 0);
      if (b) g.restore();
    } });
    if (!seated.has(i)) items.push({ y: d.cy * TILE + 6, draw: () => drawEmptyChair(d) });
  });
  for (const n of world.npcs) {
    items.push({ y: n.y, draw: () => {
      const sitting = n.state === 'sit';
      let sc = 1;
      if (n.fx > 0) { sc = 1 + Math.sin((1.2 - n.fx) * 12) * 0.18 * n.fx; g.globalAlpha = Math.min(1, n.fx); g.strokeStyle = '#ffd23f'; g.lineWidth = 1.4; g.beginPath(); g.arc(n.x, n.y - 10, 6 + (1.2 - n.fx) * 18, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
      if (n.state === 'rest') drawResting(g, n, t);
      else drawPerson(g, n.x, n.y, { style: 'becario', skin: n.skin, dir: n.dir, moving: !!n.path, anim: n.animT,
        seated: sitting, typing: sitting && !n.help && !n.doze, chair: chairColor(n.uid), scale: sc, look: catLook(n.uid) });
      drawEnergy(g, n);
      if (sprinting(n)) { const bx = n.x + 8, by = n.y - 20 + Math.sin(t * 12) * 0.7; g.fillStyle = '#ffe14d'; g.strokeStyle = OUTLINE; g.lineWidth = 0.6; g.beginPath(); for (const [a, b] of [[1, -4.5], [-3, 1], [-0.5, 1], [-1.5, 4.5], [3, -1.5], [0.5, -1.5]]) g.lineTo(bx + a, by + b); g.closePath(); g.fill(); g.stroke(); }
      if (n.help === 'food') { const by = n.y - 22 + Math.sin(t * 5); drawBubble(n.x, by, '', '#d6f0ff'); g.lineWidth = 0.6; g.strokeStyle = OUTLINE; drawFish(g, n.x, by - 5.4, 0.95); }
      else if (n.help) drawBubble(n.x, n.y - 22 + Math.sin(t * 5), '?', '#ffffff');
      else if (n.treatT > 0) drawTreat(g, n);
      else if (n.thanks > 0) drawBubble(n.x, n.y - 22, '♥', '#ffd9e6');
      // su nombre, al pasar el ratón por encima
      if (world.hover === n) {
        const nm = npcName(n);
        if (nm) {
          g.font = `700 5.5px ${FONT_UI}`;
          const tw = g.measureText(nm).width + 6;
          g.fillStyle = 'rgba(15,23,42,.85)';
          rrect(g, n.x - tw / 2, n.y - 33 * sc, tw, 8, 3); g.fill();
          plainText(nm, n.x, n.y - 28.6 * sc, 5.5, '#ffffff');
        }
      }
    } });
  }
  for (const v of world.visitors) {
    items.push({ y: v.y, draw: () => {
      drawChar(v.style, 0, v.x, v.y, v.dir, !!v.path, v.animT, false, false);
      if (!v.path && dialogOpen()) drawBubble(v.x, v.y - 20, '!', '#ffd23f');
    } });
  }
  items.push({ y: p.y + 0.5, draw: () => {
    drawPerson(g, p.x, p.y, { style: 'you', skin: 0, dir: p.dir, moving: p.moving, anim: p.seated ? world.time : p.animT, seated: p.seated, typing: p.seated, chair: '#ffd23f', sq: p.squash || 0, lv: playerRank() });
    if (!p.seated) { // estrella que te marca
      g.save(); g.translate(p.x, p.y - 23 + Math.sin(t * 4) * 0.8);
      g.fillStyle = '#ffd23f'; g.strokeStyle = OUTLINE; g.lineWidth = 0.6; g.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 1.1 : 2.6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath(); g.fill(); g.stroke(); g.restore();
    }
  } });
  if (robot) {
    const s = seatPoint(world.desks[0]);
    items.push({ y: s.y, draw: () => drawPerson(g, s.x, s.y, { style: 'robot', skin: 0, dir: 'up', anim: t, seated: true, typing: world.deskOn, chair: '#ffd23f', sq: p.squash || 0 }) });
  }
  if (world.vac) items.push({ y: world.vac.y, draw: () => drawVac(world.vac) });
  if (world.boss) {
    const b = world.boss;
    items.push({ y: b.y, draw: () => {
      drawPerson(g, b.x, b.y, { style: 'super', skin: 0, dir: b.dir, moving: !!b.path, anim: b.animT });
      if (b.cup) {   // bandeja con la taza humeante
        const cx = b.x + (b.dir === 'left' ? -6 : 6), cy = b.y - 7;
        g.lineWidth = 0.6; g.strokeStyle = OUTLINE;
        rrect(g, cx - 3.4, cy + 1.6, 6.8, 1.2, 0.6); g.fillStyle = '#c9cfe4'; g.fill(); g.stroke();
        rrect(g, cx - 1.7, cy - 1.8, 3.4, 3.4, 0.7); g.fillStyle = '#fff'; g.fill(); g.stroke();
        g.fillStyle = '#7a4a2a'; g.fillRect(cx - 1.2, cy - 1.5, 2.4, 0.8);
        const k = (t * 0.9) % 1; g.globalAlpha = 0.6 * (1 - k); blob(g, cx + Math.sin(t * 5) * 0.6, cy - 3 - k * 4, 0.8 + k, 0.8 + k, '#fff', null); g.globalAlpha = 1;
      }
    } });
  }
  extraWorldItems(items);
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();

  // ingresos que salen de cada mesa
  for (const c of world.coins || []) {
    const a = Math.max(0, Math.min(1, c.life * 2));
    const s = 1 + (1 - c.life) * 0.15;
    blob(g, c.x - (c.txt ? c.w / 2 + 2.5 : 0), c.y, 2 * s, 2 * s, '#ffd23f');
    if (c.txt) drawText(c.txt, c.x + 2, c.y, 6.5, c.col || '#7dff9a', a);
  }
  g.globalAlpha = 1;

  drawDrone();
  drawReveal();
  drawDeskBar(autoOn('type'));
  drawTip();
  drawSparks();
  for (const b of world.balls || []) { blob(g, b.x, b.y, 1.6, 1.6, '#ffffff'); g.strokeStyle = 'rgba(42,31,61,.4)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(b.x - 0.8, b.y - 0.3); g.lineTo(b.x + 0.6, b.y + 0.5); g.stroke(); }

  // flechas de guía
  if (!p.seated && S.story.chapter === 0 && !dialogOpen()) drawArrowDown(world.desks[0].x * TILE + 8, world.desks[0].dy * TILE - 21 + Math.sin(t * 6) * 1.5, '#ffd23f');

  // objeto con el que puedes interactuar
  const f = world.focus;
  if (f && !p.seated) drawArrowDown(f.x, f.y - 22 + Math.sin(t * 6), '#ffd23f');
  // destino del clic
  if (world.path && world.path.length) {
    const d = world.path[world.path.length - 1];
    g.strokeStyle = '#ffd23f'; g.lineWidth = 1; g.globalAlpha = 0.6 + Math.sin(t * 8) * 0.3;
    g.beginPath(); g.ellipse(d.x, d.y, 4 + Math.sin(t * 8), 1.8, 0, 0, Math.PI * 2); g.stroke();
    g.globalAlpha = 1;
  }
  g.restore();

  drawVignette(g);
  edgePointers();

  if (coffeeActive()) { g.fillStyle = 'rgba(255,190,90,.08)'; g.fillRect(0, 0, VIEW_W, VIEW_H); }
}

// ---------- Dibujo de las tareas y de quien las automatiza ----------
function drawPaper(pa) {
  const g = wctx, fy = Math.sin(world.time * 3 + pa.x);
  g.fillStyle = 'rgba(20,10,50,.18)'; g.beginPath(); g.ellipse(pa.x, pa.y + 1.5, 4.5, 1.3, 0, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(pa.x, pa.y - 4 + fy); g.rotate(Math.sin(pa.x) * 0.2);
  rrect(g, -3.8, -4.8, 7.6, 9.6, 1); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 0.7; g.strokeStyle = OUTLINE; g.stroke();
  g.fillStyle = '#9aa8d0'; for (let k = 0; k < 3; k++) g.fillRect(-2.4, -2.8 + k * 2, k === 2 ? 3 : 4.8, 0.7);
  g.restore();
}

// aspiradora con orejas: disco, ojos de led y cola de antena
function drawVac(v) {
  const g = wctx, t = v.animT, side = v.dir === 'left' ? -1 : v.dir === 'right' ? 1 : 0;
  g.save(); g.translate(v.x, v.y - 1);
  g.lineWidth = 0.75; g.strokeStyle = OUTLINE; g.lineJoin = 'round';
  g.fillStyle = 'rgba(20,10,50,.22)'; g.beginPath(); g.ellipse(0, 1.4, 8, 2.6, 0, 0, Math.PI * 2); g.fill();
  if (v.suck > 0) {   // remolino al tragar
    g.globalAlpha = v.suck * 1.6; g.strokeStyle = '#7fe9ff';
    for (let k = 0; k < 2; k++) { g.beginPath(); g.ellipse(0, 0, 9 + k * 3 + (0.5 - v.suck) * 6, 3.6 + k * 1.2, 0, t * 9 + k * 2, t * 9 + k * 2 + 4); g.stroke(); }
    g.globalAlpha = 1; g.strokeStyle = OUTLINE;
  }
  for (const s of [-1, 1]) {   // cepillos que giran
    g.strokeStyle = '#6d6a9a';
    for (let k = 0; k < 3; k++) { const a = t * 11 * s + k * 2.1; g.beginPath(); g.moveTo(s * 5.4, 1); g.lineTo(s * 5.4 + Math.cos(a) * 2.6, 1 + Math.sin(a) * 1.2); g.stroke(); }
  }
  g.strokeStyle = OUTLINE;
  g.beginPath(); g.moveTo(5 * -(side || 1), -3.4); g.quadraticCurveTo(9 * -(side || 1), -7, 7 * -(side || 1) + Math.sin(t * 6), -10); g.lineWidth = 1.3; g.stroke(); g.lineWidth = 0.75;
  blob(g, 7 * -(side || 1) + Math.sin(t * 6), -10, 1.1, 1.1, Math.floor(t * 3) % 2 ? '#4ade80' : '#ffd23f');
  for (const s of [-1, 1]) {   // orejas
    g.beginPath(); g.moveTo(s * 5.6, -3.6); g.lineTo(s * 5, -9.2); g.lineTo(s * 1.3, -5.6); g.closePath(); g.fillStyle = '#b9a4ec'; g.fill(); g.stroke();
  }
  rrect(g, -7, -4.6, 14, 6, 3); g.fillStyle = '#7f6bc4'; g.fill(); g.stroke();
  blob(g, 0, -4.2, 7, 2.9, '#cdbcf6');
  if (v.dir !== 'up' || !v.path) {
    rrect(g, -4.2 + side * 1.6, -2.4, 8.4, 2.9, 1.4); g.fillStyle = '#2a2145'; g.fill();
    const blink = t % 3.2 < 0.12;
    for (const s of [-1, 1]) { g.fillStyle = '#5ff0ff'; g.fillRect(s * 2 - 0.7 + side * 1.6, blink ? -1.1 : -1.9, 1.4, blink ? 0.4 : 1.9); }
  }
  g.restore();
}

// impresora: papel, piloto, atasco y zarpa mecánica
function drawPrinter() {
  const g = wctx, pr = world.printer, px = pr.tx * TILE, wy = TILE, t = world.time, jam = pr.jam, arm = autoOn('print');
  g.save();
  g.lineWidth = 0.8; g.strokeStyle = OUTLINE; g.lineJoin = 'round';
  if (jam) g.translate(Math.sin(t * 34) * 0.5, 0);
  if (jam) {   // papel arrugado que asoma, humo
    g.beginPath(); g.moveTo(px + 3.6, wy - 1); g.lineTo(px + 2.6, wy - 6); g.lineTo(px + 5.4, wy - 5); g.lineTo(px + 7, wy - 9); g.lineTo(px + 9.2, wy - 5.4); g.lineTo(px + 13, wy - 7); g.lineTo(px + 12, wy - 1); g.closePath();
    g.fillStyle = '#fff'; g.fill(); g.stroke();
    for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; g.globalAlpha = 0.5 * (1 - k); blob(g, px + 8 + Math.sin(t * 2 + i * 2) * 2.5, wy - 8 - k * 9, 1.4 + k * 2.2, 1.3 + k * 2, '#6d6787', null); }
    g.globalAlpha = 1;
  } else {   // imprime una hoja de vez en cuando
    const k = Math.max(0, Math.sin(t * 0.9)) * 5;
    rrect(g, px + 4.4, wy + 2.8, 7.2, 1 + k, 0.5); g.fillStyle = '#fff'; g.fill(); g.stroke();
  }
  const on = jam ? Math.floor(t * 5) % 2 : 1;
  if (jam && on) { const gl = g.createRadialGradient(px + 12, wy + 0.4, 0.4, px + 12, wy + 0.4, 9); gl.addColorStop(0, 'rgba(255,70,90,.75)'); gl.addColorStop(1, 'rgba(255,70,90,0)'); g.fillStyle = gl; g.fillRect(px + 2, wy - 9, 20, 20); }
  blob(g, px + 12, wy + 0.4, 1, 1, jam ? (on ? '#ff4560' : '#7a2436') : '#4ade80', null);
  g.restore();
  if (arm) {   // zarpa mecánica: reposa a un lado y baja a tirar del papel
    const w = jam ? Math.min(1, (pr.arm || 0) * 2) : 0, pull = jam ? Math.sin(t * 13) * 1.6 : 0;
    const bx = px + 18.5, by = wy + 13, ex = bx + 1.5 - w * 2, ey = by - 13 - w * 3;
    const hx = bx - 3 - w * 6, hy = by - 15 + Math.sin(t * 2) * (1 - w) - w * 3 + pull;
    g.lineCap = 'round'; g.strokeStyle = OUTLINE;
    rrect(g, bx - 3, by - 1, 6, 4, 1.2); g.fillStyle = '#7f6bc4'; g.fill(); g.lineWidth = 0.8; g.stroke();
    for (const [w2, c] of [[3.6, OUTLINE], [2.1, '#cfd6ea']]) { g.strokeStyle = c; g.lineWidth = w2; g.beginPath(); g.moveTo(bx, by - 1); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke(); }
    g.strokeStyle = OUTLINE; g.lineWidth = 0.7;
    blob(g, ex, ey, 1.6, 1.6, '#ffd23f');
    blob(g, hx, hy, 2.9, 2.5, '#ffb7c9');
    for (const s of [-1, 0, 1]) blob(g, hx + s * 2, hy + 2 - Math.abs(s) * 0.5, 0.95, 1, '#fff');
    if (jam && Math.random() < 0.3) spawnSparks(hx, hy, 1, false);
  } else if (jam) drawBubble(px + 8, wy - 9 + Math.sin(t * 6), '!', '#ff8a9a');
}

// barra del ciclo encima de tu mesa
function drawDeskBar(auto) {
  const g = wctx, d = world.desks[0], w = 24, x = d.x * TILE + 8 - w / 2, y = d.dy * TILE - 14;
  const push = Date.now() < world.pushUntil, on = world.deskOn;
  rrect(g, x - 1, y - 1, w + 2, 5.4, 2.7); g.fillStyle = OUTLINE; g.fill();
  rrect(g, x, y, w, 3.4, 1.7); g.fillStyle = on ? '#4a3f73' : '#5a556b'; g.fill();
  if (world.bar > 0.04) { rrect(g, x, y, Math.max(3.4, w * Math.min(1, world.bar)), 3.4, 1.7); g.fillStyle = !on ? '#8f8a9e' : push ? '#ff8a1f' : auto ? '#5ff0ff' : '#ffd23f'; g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + 2, y + 0.6, w - 4, 0.7);
  if (!on && !dialogOpen()) drawText('zZ', x + w + 5, y + 1 + Math.sin(world.time * 3) * 0.8, 6, '#cfc8ea');
  else if (world.player.seated && Date.now() >= world.pushReady) {   // rayo: acelerón listo
    const bx = x + w + 5, by = y + 1.6 + Math.sin(world.time * 6) * 0.5;
    g.beginPath(); g.moveTo(bx + 1, by - 4); g.lineTo(bx - 2.4, by + 0.6); g.lineTo(bx - 0.2, by + 0.6); g.lineTo(bx - 1, by + 4); g.lineTo(bx + 2.4, by - 0.8); g.lineTo(bx + 0.2, by - 0.8); g.closePath();
    g.fillStyle = '#ffd23f'; g.fill(); g.lineWidth = 0.7; g.strokeStyle = OUTLINE; g.stroke();
  }
}
// resplandor de tu mesa cuando trabaja sola: late con cada ciclo
function drawDeskGlow() {
  const g = wctx, d = world.desks[0], x = d.x * TILE + 8, y = d.dy * TILE + 8, k = world.deskOn ? 0.3 + 0.55 * world.bar : 0.15;
  const gl = g.createRadialGradient(x, y, 3, x, y, 26);
  gl.addColorStop(0, `rgba(95,240,255,${k.toFixed(2)})`); gl.addColorStop(0.55, `rgba(255,210,63,${(k * 0.45).toFixed(2)})`); gl.addColorStop(1, 'rgba(255,210,63,0)');
  g.fillStyle = gl; g.fillRect(x - 26, y - 26, 52, 52);
}

let lastFrame = 0;
function frame(ts) {
  requestAnimationFrame(frame);   // lo primero: si algo falla, el siguiente fotograma llega igual y el juego no se congela
  const dt = Math.min(0.05, (ts - lastFrame) / 1000 || 0);
  lastFrame = ts;
  if (!paused) updateWorld(dt);
  if (!skillsOpen()) {   // el árbol tapa la oficina: no hace falta dibujarla
    wctx.save();
    try { renderWorld(); } finally { wctx.restore(); }
  }
  updatePrompt();
  juiceFrame(dt);
  comboFrame(dt);
}

// pantallas táctiles: sin teclado, todo se hace tocando
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
// Consejo: algo que puedes comprar y llevas un rato sin ver. Un solo aviso, en la barra de siempre.
const ADVICE_AFTER = 25000;
const adviceSeen = {};
let adviceNow = null, adviceAt = 0;
function advice() {
  const now = Date.now();
  if (now - adviceAt < 1000 && now >= adviceAt) return adviceNow;
  adviceAt = now;
  const cheap = list => list.some(u => upgOpen(u) && upgradeCost(u) <= S.money * 0.6);
  const all = [
    ['puntos', SKILLS.some(s => skillState(s) === 'affordable'), `⭐ Tienes ${S.sp} punto${S.sp === 1 ? '' : 's'} para mejorar a tu gato`, () => toggleSkills(true, 'you')],
    ['gato', freeDesks() > 0 && workerCost(WORKERS[0]) <= S.money, '🐱 Puedes contratar otro gato', () => hire('gato')],
    ['equipo', cheap(TEAM), '😺 Puedes mejorar a tus gatos', () => toggleSkills(true, 'team')],
    ['bots', cheap(BOTS), '🤖 Puedes comprar algo para tus máquinas', () => toggleSkills(true, 'bots')],
  ];
  adviceNow = null;
  for (const [k, ok, txt, act] of all) {
    if (!ok) { delete adviceSeen[k]; continue; }
    if (!adviceSeen[k]) adviceSeen[k] = now;
    if (!adviceNow && now - adviceSeen[k] > ADVICE_AFTER) adviceNow = { txt, act: () => { delete adviceSeen[k]; adviceAt = 0; act(); } };
  }
  return adviceNow;
}
const hungryCat = () => world.npcs.find(n => n.help === 'food' && n.state === 'sit');
const goHelp = n => { const d = world.desks[n.slot]; if (d) goTo(d.x, d.cy + 1, () => { if (n.help) helpNpc(n); }); };
const nextZone = () => { const o = OFFICES[S.office + 1]; return o && S.money >= officeCost(S.office + 1) ? o : null; };

// ---------- Tutorial ----------
// Una frase la primera vez que pasa cada cosa, con una flecha que la señala. Nunca para el juego ni se repite.
// when: devuelve qué señalar (o algo verdadero) · act: lo que hace al tocar el aviso
const TIP_SECS = 7, TIP_GAP = 5;
const TIPS = {
  hire: { txt: '🐱 ¡Contrata a tu primer gato! Trabaja solo', when: () => !totalWorkers() && quickHireTarget() && deskPoint(1), act: () => hire('gato') },
  paper: { txt: '📄 Recoge los papeles pasando por encima: si se acumulan, frenan la oficina', when: () => world.papers[0], act: p => { const t = tileOf(p); goTo(t.tx, t.ty, null); } },
  food: { txt: '🐟 Tiene hambre y ha parado: llévale comida', when: hungryCat, act: goHelp },
  duda: { txt: '❓ Tiene una duda y ha parado: ve a ayudarle', when: () => world.npcs.find(n => n.help === 'duda' && n.state === 'sit'), act: goHelp },
  rest: { txt: '😴 Está cansado: descansa y vuelve él solo', when: () => world.npcs.find(n => n.state === 'rest' || n.doze) },
  jam: { txt: '🖨️ Impresora atascada: arréglala, que frena la oficina', when: () => world.printer.jam && { x: world.printer.tx * TILE + 8, y: 2 * TILE + 8 }, act: () => goTo(world.printer.tx, 2, fixPrinter) },
  tree: { txt: '🌳 Aquí mejoras a tus gatos y compras máquinas que hacen tareas por ti', when: () => totalWorkers() > 0 && TEAM.some(u => teamState(u) === 'affordable'), act: () => toggleSkills(true, 'team') },
  zona: { txt: '🧱 ¡Amplía! Más mesas y tus gatos producen mucho más', when: nextZone, act: () => moveOffice(S.office + 1) },
};
const deskPoint = i => { const d = world.desks[i]; return d && { x: d.x * TILE + 8, y: d.cy * TILE + 8 }; };
function updateTip() {
  const t = world.tip;
  if (t && (world.time > t.until || !TIPS[t.id].when())) { world.tip = null; world.tipNext = world.time + TIP_GAP; }
  if (world.tip || storyBusy() || skillsOpen() || world.time < (world.tipNext || 0)) return;
  if (!S.tips) S.tips = {};
  for (const id of TIP_IDS) {
    if (S.tips[id]) continue;
    const at = TIPS[id].when();
    if (!at) continue;
    S.tips[id] = true;
    world.tip = { id, at, until: world.time + TIP_SECS };
    sfx('soft');
    return;
  }
}
// flecha que bota encima de lo que explica el aviso
function drawTip() {
  const at = world.tip && world.tip.at;
  if (!at || at.x === undefined) return;
  drawArrowDown(at.x, at.y - (at.help ? 47 : 32) + Math.sin(world.time * 7) * 2, '#ffd23f');
}
function updatePrompt() {
  updateTip();
  const p = world.player;
  const f = !p.seated && world.focus;
  const K = IS_TOUCH ? '👆' : '[E]';
  const todo = pendingTasks();
  let txt = '', alert = false, act = null;
  const tip = world.tip && TIPS[world.tip.id], zone = nextZone();
  if (tip) { txt = tip.txt; act = tip.act ? () => { const at = world.tip && world.tip.at; world.tip = null; world.tipNext = world.time + TIP_GAP; tip.act(at); } : null; }
  else if (f && f.id !== 'desk') txt = `${K} ${f.label}`;
  else if (todo.jam && !autoOn('print')) { txt = '🖨️ ¡Impresora atascada! Todo va un 20% más lento · toca aquí para ir'; alert = true; }
  else if (todo.papers >= 6 && !autoOn('papers')) { txt = `📄 ${todo.papers} papeles por el suelo frenan la oficina: pásales por encima`; alert = true; }
  else if (zone) { txt = `🧱 Te conviene ampliar: tus gatos producirán x${zone.boost} · toca aquí`; act = () => moveOffice(S.office + 1); }
  else if (f) txt = `${K} ${f.label}`;
  else if (p.seated && (S.stats.pushes || 0) >= 6 && advice()) { txt = advice().txt + ' · toca aquí'; act = advice().act; }
  else if (p.seated) txt = (S.stats.pushes || 0) < 6 ? (IS_TOUCH ? '⚡ La barra factura sola · toca tu mesa para un acelerón' : '⚡ La barra factura sola · pulsa una tecla para un acelerón · [E] levantarte') : '';
  else txt = autoOn('type') ? '' : 'Tu mesa está parada: vuelve a la dorada para facturar · toca aquí para ir';
  const pr = $('#prompt');
  world.promptAct = act;
  setHTML(pr, txt);
  toggle(pr, 'alert', alert);
  toggle(pr, 'jam', alert && todo.jam && txt.startsWith('🖨️'));   // en móvil la impresora puede quedar tapada: se va tocando el aviso
  toggle(pr, 'tip', !!tip);
  toggle(pr, 'grow', !tip && !!zone && txt.startsWith('🧱'));
}

function initWorld() {
  wcanvas = $('#world');
  wctx = wcanvas.getContext('2d');
  fitView();
  const now = Date.now();
  world.nextHelp = now + 20000;
  syncWorld();
  wcanvas.addEventListener('pointerdown', onPointerDown);
  wcanvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('resize', () => fitView());
  window.addEventListener('keydown', e => onKey(e, true));
  window.addEventListener('keyup', e => onKey(e, false));
  window.addEventListener('blur', () => { world.keys = {}; });
  requestAnimationFrame(frame);
}

// El lienzo ocupa toda la ventana. La oficina se centra en el hueco que dejan
// los paneles flotantes (arriba la barra, a la derecha el panel si está abierto).
function safeArea() {
  const W = innerWidth, H = innerHeight;
  const mobile = W < 700;
  const hud = document.querySelector('.hud-top');
  const card = document.querySelector('.cc-body');
  const top = mobile && hud ? Math.max(92, hud.getBoundingClientRect().bottom + 6, card ? card.getBoundingClientRect().bottom + 14 : 0) : Math.min(172, H * 0.21);
  const panel = $('#side');
  const right = !mobile && panel && !panel.classList.contains('closed') ? panel.getBoundingClientRect().width + 24 : 16;
  const bottom = mobile ? (panel && !panel.classList.contains('closed') ? H * 0.5 : 70) : 64;
  return { l: mobile ? 0 : 16, t: top, r: right, b: bottom, W, H };
}
function fitView() {
  if (!wcanvas) return;
  const a = safeArea();
  const freeW = Math.max(120, a.W - a.l - a.r), freeH = Math.max(120, a.H - a.t - a.b);
  world.zoomTo = Math.max(a.W < 700 ? 1.7 : 1.3, Math.min(4.6, freeW / (world.view.w + 10), freeH / (world.view.h + 6)));
  // al abrir una zona la cámara se aleja poco a poco; en lo demás, al momento
  if (!world.zoom || !world.reveal) setZoom(world.zoomTo, a); else setZoom(world.zoom, a);
}
function easeZoom() {
  if (!world.zoomTo || world.zoom === world.zoomTo) return;
  const d = world.zoomTo - world.zoom;
  setZoom(Math.abs(d) < 0.004 ? world.zoomTo : world.zoom + d * 0.07, safeArea());
}
function setZoom(z, a) {
  const freeW = Math.max(120, a.W - a.l - a.r), freeH = Math.max(120, a.H - a.t - a.b);
  world.zoom = z;
  VIEW_W = a.W / z;
  VIEW_H = a.H / z;
  world.safe = { x: (a.l + freeW / 2) / z, y: (a.t + freeH / 2) / z, l: a.l / z, t: a.t / z, r: (a.l + freeW) / z, b: (a.t + freeH) / z };
  const dpr = Math.min(window.devicePixelRatio || 1, IS_TOUCH ? 2 : 3);   // en móvil, más resolución no se nota y cuesta el doble
  world.renderScale = z * dpr;
  const cw = Math.round(a.W * dpr), ch = Math.round(a.H * dpr);
  if (wcanvas.width !== cw) wcanvas.width = cw;
  if (wcanvas.height !== ch) wcanvas.height = ch;
  if (world.staticLayer && Math.ceil(world.renderScale) > (world.staticScale || 0) && world.staticScale < 4) {
    clearTimeout(world.rebuildT);
    world.rebuildT = setTimeout(buildStatic, 200);
  }
}

// ---------- Contratación rápida ----------
// ¿puedes contratar ahora mismo? (hay mesa libre y dinero)
function quickHireTarget() {
  if (freeDesks() <= 0 || storyBusy()) return null;
  return workerCost(WORKERS[0]) <= S.money ? WORKERS[0] : null;
}
