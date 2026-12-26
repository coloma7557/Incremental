/* ============================================================
   ARTE CARTOON: gatitos vectoriales, retratos e iconos
   (todo se dibuja con formas redondeadas en canvas)
   ============================================================ */
'use strict';

// Paletas por tipo de gato: [pelaje, manchas/rayas, complemento]
const SPRITE_STYLES = {
  you:      ['#ff9a3c', '#d8661a', '#ff4f6a'],
  becario:  ['#fbf4ea', '#f0a030', '#4cd07a'],
  admin:    ['#9a9ab4', '#6a6a86', '#5b8cff'],
  prog:     ['#3a3452', '#26213a', '#45d0ff'],
  disen:    ['#ffffff', '#ffc2d6', '#ff6f9e'],
  analista: ['#f0e2c4', '#6a4a3a', '#2ec4a8'],
  jefe:     ['#a8693e', '#6e4224', '#ff4f6a'],
  director: ['#dcdce8', '#8a8aa6', '#ffd23f'],
  socio:    ['#ffd23f', '#d89a00', '#8a4ce0'],
  robot:    ['#cfd6ea', '#97a1c2', '#22d3ee'],   // auto-tecleo: el gato mecanógrafo
  super:    ['#544d75', '#3a3456', '#ff8a1f'],   // auto-ayuda: el gato supervisor
  camarero:  ['#e6eaf6', '#8fa3c8', '#ff5c6e'],
  masajista: ['#ffd3e2', '#e58fb0', '#b06af5'],
};
// Rasgos de cada gato: dibujo del pelaje y complementos
const LOOK_TRAITS = {
  you:      { pat: 'tabby', scarf: true },
  becario:  { pat: 'calico', collar: true },
  admin:    { pat: 'socks', glasses: true },
  prog:     { pat: 'none', phones: true },
  disen:    { pat: 'none', bow: true },
  analista: { pat: 'siamese', glasses: true },
  jefe:     { pat: 'tabby', tie: true },
  director: { pat: 'tux', tie: true, beard: true },
  socio:    { pat: 'spots', tie: true, crown: true },
  robot:    { pat: 'none', phones: true },
  camarero:  { pat: 'none', phones: true, bow: true },
  masajista: { pat: 'none', phones: true, scarf: true },
  super:    { pat: 'tux', tie: true, glasses: true },
  lucia:    { pat: 'tabby', bow: true },
  gregorio: { pat: 'tux', beard: true, tie: true },
  pons:     { pat: 'spots', glasses: true },
};
const OUTLINE = '#2a1f3d';

/* ---------- Aspecto único de cada gato ----------
   Se genera al azar al contratarlo: pelaje, dibujo, ojos, orejas, cola, cuerpo, marcas y complementos.
   Sale de la semilla de la partida + su identificador, así que el gato es siempre el mismo
   aunque te mudes, y en otra partida te tocan otros. */
// pelajes: [nombre, tono, saturación, luz] del pelo y [tono, saturación, luz] de las manchas
const CAT_COATS = [
  ['naranja', 27, 92, 61, 22, 80, 46], ['gris', 240, 12, 65, 240, 13, 46], ['negro', 252, 20, 26, 252, 22, 17], ['blanco', 36, 45, 96, 30, 20, 78],
  ['crema', 38, 60, 84, 28, 45, 58], ['canela', 24, 46, 45, 22, 46, 29], ['gris azulado', 216, 20, 57, 216, 22, 40], ['chocolate', 18, 30, 33, 18, 35, 22],
  ['miel', 33, 62, 61, 28, 45, 44], ['plata', 235, 18, 87, 235, 14, 58], ['humo', 245, 9, 39, 245, 11, 27], ['dorado', 42, 88, 69, 34, 74, 54],
  ['rojizo', 12, 68, 50, 10, 66, 34], ['arena', 45, 32, 73, 32, 28, 48], ['lila', 280, 22, 76, 280, 20, 52], ['blanco y negro', 40, 30, 95, 250, 22, 24],
  ['blanco y naranja', 38, 50, 95, 25, 88, 57], ['negro y dorado', 250, 20, 27, 38, 85, 60],
];
const RARE_COATS = [
  ['azul', 205, 75, 68, 215, 65, 46], ['rosa', 338, 80, 81, 335, 68, 60], ['menta', 155, 48, 73, 162, 45, 45], ['lavanda', 262, 65, 78, 262, 48, 54],
  ['turquesa', 180, 55, 60, 188, 60, 38], ['galáctico', 262, 45, 32, 300, 75, 68],
];
const CAT_PATS = ['none', 'tabby', 'tabby', 'tiger', 'calico', 'socks', 'spots', 'leopard', 'tux', 'siamese', 'split', 'hood', 'mask', 'star', 'blaze', 'heart'];
const PAT_NAMES = { tabby: 'atigrado', tiger: 'rayas de tigre', calico: 'tres colores', socks: 'calcetines', spots: 'manchas', leopard: 'leopardo', tux: 'esmoquin', siamese: 'siamés',
  split: 'mitad y mitad', hood: 'capucha', mask: 'antifaz', star: 'estrella en la frente', blaze: 'lista blanca', heart: 'mancha de corazón' };
const CAT_EYES = ['#3fbf5a', '#3d8bff', '#e8a317', '#8a5a2b', '#2ec4a8', '#c070ff', '#ffe14d', '#ff7a3c', '#8fd9ff', '#ff5c8a'];
const CAT_HATS = ['cap', 'tophat', 'beret', 'beanie', 'cowboy', 'hardhat', 'party', 'flower', 'bucket', 'chef',
  'pirate', 'viking', 'wizard', 'crown', 'phones', 'bow', 'bandana', 'detective', 'propeller', 'sailor', 'halo', 'leaf'];
const HAT_COLS = ['#ff4f6a', '#3d7bff', '#2ec866', '#ffd23f', '#8b5cf6', '#ff8a1f', '#1fc8e3', '#ff6fb5', '#f4f1ff', '#3a3452'];
const HAT_NAMES = { cap: 'gorra', tophat: 'sombrero de copa', beret: 'boina', beanie: 'gorro de lana', cowboy: 'sombrero vaquero', hardhat: 'casco de obra',
  party: 'gorro de fiesta', flower: 'flor', bucket: 'gorro de pescador', chef: 'gorro de cocinero', pirate: 'sombrero pirata', viking: 'casco vikingo', wizard: 'sombrero de mago',
  crown: 'corona', phones: 'auriculares', bow: 'lazo', bandana: 'pañuelo', detective: 'gorra de detective', propeller: 'gorra con hélice', sailor: 'gorro de marinero', halo: 'aureola', leaf: 'hojita' };
const CAT_GLASSES = ['round', 'square', 'shades', 'heart', '3d'];
const GLASS_NAMES = { round: 'gafas redondas', square: 'gafas cuadradas', shades: 'gafas de sol', heart: 'gafas de corazón', '3d': 'gafas 3D' };
const CAT_NECKS = ['collar', 'bell', 'tie', 'bowtie', 'scarf', 'medal', 'neckerchief', 'lei', 'pearls'];
const NECK_NAMES = { collar: 'collar', bell: 'cascabel', tie: 'corbata', bowtie: 'pajarita', scarf: 'bufanda', medal: 'medalla', neckerchief: 'pañuelo al cuello', lei: 'collar de flores', pearls: 'perlas' };
const CAT_EARS = ['normal', 'normal', 'normal', 'fold', 'tuft', 'big', 'notch'];
const EAR_NAMES = { fold: 'orejas caídas', tuft: 'orejas de lince', big: 'orejones', notch: 'oreja mordida' };
const CAT_TAILS = ['normal', 'normal', 'fluffy', 'bob', 'rings', 'tip'];
const TAIL_NAMES = { fluffy: 'cola de plumero', bob: 'rabicorto', rings: 'cola anillada', tip: 'punta de la cola blanca' };
// marcas de la cara: de 0 a 2 por gato
const CAT_EXTRAS = ['scar', 'scar', 'patch', 'patch', 'monocle', 'bandaid', 'freckles', 'mustache', 'earring', 'fang', 'hetero', 'sleepy', 'mole', 'tongue', 'brows', 'paint', 'lashes', 'goatee', 'stitches', 'cheeks'];
const EXTRA_NAMES = { scar: 'cicatriz', patch: 'parche', monocle: 'monóculo', bandaid: 'tirita', freckles: 'pecas', mustache: 'bigotón', earring: 'pendiente', fang: 'colmillo',
  hetero: 'ojos de dos colores', sleepy: 'ojos de sueño', mole: 'lunar', tongue: 'lengua fuera', brows: 'cejas pobladas', paint: 'pintura de guerra', lashes: 'pestañas largas',
  goatee: 'perilla', stitches: 'puntos de sutura', cheeks: 'mofletes peludos' };
const EYE_THINGS = ['patch', 'monocle', 'hetero', 'sleepy', 'lashes'];

function hslHex(h, s, l) {
  s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(6, Math.min(97, l)) / 100;
  const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  return '#' + f(0) + f(8) + f(4);
}
let lookCache = new Map(), lookSeed = null;
function catLook(u) {
  if (u == null) return null;
  const seed = (typeof S !== 'undefined' && S.catSeed) || 1;
  if (seed !== lookSeed) { lookSeed = seed; lookCache = new Map(); }
  let lk = lookCache.get(u);
  if (!lk) lookCache.set(u, lk = makeLook(seed, Number(u)));
  return lk;
}
function makeLook(seed, u) {
  let h = (Math.imul(u + 1, 2654435761) ^ Math.imul(seed, 1597334677)) >>> 0;
  const r = n => { h = (h + 0x6D2B79F5) >>> 0; let x = Math.imul(h ^ (h >>> 15), h | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) % n; };
  const pick = a => a[r(a.length)], odds = p => r(100) < p, jit = k => r(k * 2 + 1) - k;
  const c = odds(10) ? pick(RARE_COATS) : pick(CAT_COATS);
  const dh = jit(5), dl = jit(5);          // cada gato tiene su propio matiz
  const fur = hslHex((c[1] + dh + 360) % 360, c[2] + jit(7), c[3] + dl), mark = hslHex((c[4] + dh + 360) % 360, c[5] + jit(7), c[6] + dl);
  const pat = pick(CAT_PATS);
  const n = r(100), count = n < 25 ? 0 : n < 72 ? 1 : 2, ex = [];
  while (ex.length < count) { const k = pick(CAT_EXTRAS); if (!ex.includes(k) && !(EYE_THINGS.includes(k) && ex.some(e => EYE_THINGS.includes(e)))) ex.push(k); }
  const eyeBusy = ex.some(e => EYE_THINGS.includes(e) && e !== 'hetero');
  return {
    coat: c[0], fur, mark, pat, light: pat === 'socks' || pat === 'tux' ? '#ffffff' : pat === 'siamese' ? mark : shade(fur, 0.35 + r(4) * 0.1),
    third: pick(['#3a3040', '#ffffff', '#c8763a']), nose: pick(['#ff7a9a', '#ff7a9a', '#e0607e', '#5a4458', '#c98a6a']), inner: pick(['#ff9ab8', '#ffb7a0', '#e889b4']),
    eye: pick(CAT_EYES), eye2: pick(CAT_EYES), ears: pick(CAT_EARS), tail: pick(CAT_TAILS), ex,
    hat: odds(62) ? pick(CAT_HATS) : null, hatCol: pick(HAT_COLS),
    glass: !eyeBusy && odds(20) ? pick(CAT_GLASSES) : null, glassCol: pick(HAT_COLS),
    neck: odds(60) ? pick(CAT_NECKS) : null, neckCol: pick(HAT_COLS),
    size: 0.88 + r(23) / 100, wide: 0.93 + r(18) / 100,
  };
}
const hasEx = (lk, k) => !!(lk && lk.ex && lk.ex.includes(k));
// descripción corta del aspecto (al pasar por encima de su nombre)
function catLookText(u) {
  const lk = catLook(u);
  if (!lk) return '';
  const t = [lk.coat + (PAT_NAMES[lk.pat] ? ', ' + PAT_NAMES[lk.pat] : ''), EAR_NAMES[lk.ears], TAIL_NAMES[lk.tail], HAT_NAMES[lk.hat], GLASS_NAMES[lk.glass], NECK_NAMES[lk.neck], ...lk.ex.map(k => EXTRA_NAMES[k])];
  return t.filter(Boolean).join(' · ');
}

// Dibujo del pelaje sobre el cuerpo (ya recortado a su silueta)
function drawBodyPat(g, lk, bob) {
  const m = lk.mark;
  g.fillStyle = m; g.strokeStyle = m; g.lineCap = 'round';
  if (lk.pat === 'tiger' || lk.pat === 'tabby') {
    g.lineWidth = lk.pat === 'tiger' ? 1.1 : 0.7;
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const y = -8 + k * 2.3 + bob; g.beginPath(); g.moveTo(s * 5.4, y); g.lineTo(s * (lk.pat === 'tiger' ? 1.6 : 2.8), y + 0.7); g.stroke(); }
  } else if (lk.pat === 'spots') { for (const [x, y, a] of [[-2.6, -5.6, 1.4], [2.7, -3.4, 1.1], [1.6, -7.6, 1.2]]) blob(g, x, y + bob, a, a * 0.8, m, null); }
  else if (lk.pat === 'leopard') { g.lineWidth = 0.55; for (const [x, y] of [[-3, -7.4], [0.2, -6.4], [3.1, -7.6], [-1.6, -4.2], [2.4, -4.2], [-3.8, -2.4]]) { g.beginPath(); g.arc(x, y + bob, 0.85, 0.4, 5.4); g.stroke(); } }
  else if (lk.pat === 'calico') { blob(g, -2.6, -6 + bob, 1.9, 1.5, m, null); blob(g, 2.8, -3.6 + bob, 1.5, 1.2, lk.third, null); }
  else if (lk.pat === 'split') g.fillRect(0, -10, 8, 11);
  else if (lk.pat === 'hood') g.fillRect(-8, -10, 16, 3.6 + bob);
}
// …y sobre la cabeza
function drawHeadPat(g, lk, cx, hy, side, back) {
  const m = lk.mark, top = hy - 4.9;
  g.fillStyle = m; g.strokeStyle = m; g.lineCap = 'round';
  const lines = (w, xs, len) => { g.lineWidth = w; for (const k of xs) { g.beginPath(); g.moveTo(cx + k, top); g.lineTo(cx + k * 0.8, top + len); g.stroke(); } };
  switch (lk.pat) {
    case 'tabby': lines(0.9, [-1.4, 0, 1.4], back ? 5 : 2.4); break;
    case 'tiger':
      lines(1, [-2, 0, 2], back ? 6 : 2.8);
      for (const s of side ? [-1] : [-1, 1]) for (const y of [0, 1.8]) { g.beginPath(); g.moveTo(cx + s * 5.6, hy + y); g.lineTo(cx + s * 3.7, hy + y + 0.2); g.stroke(); }
      break;
    case 'calico': blob(g, cx - 3.4, hy - 2.4, 2.8, 2.4, m, null); blob(g, cx + 3.6, hy - 2.8, 2.3, 2.1, lk.third, null); break;
    case 'spots': blob(g, cx + 3, hy - 2.6, 1.9, 1.6, m, null); if (back) blob(g, cx - 2.4, hy + 0.8, 1.7, 1.3, m, null); break;
    case 'leopard':
      g.lineWidth = 0.55;
      for (const [x, y] of back ? [[-3, -2.4], [0, -3.2], [3, -2], [-1.6, 0.4], [1.8, 0.8], [-3.8, 1.4]] : [[-2.8, -3], [0, -3.7], [2.8, -3], [-4.6, 0.2], [4.6, 0.2]]) { g.beginPath(); g.arc(cx + x, hy + y, 0.85, 0.4, 5.4); g.stroke(); }
      break;
    case 'socks': blob(g, cx - 3.2, hy - 2.6, 2.4, 2.2, m, null); break;
    case 'split': g.fillRect(cx, hy - 6, 7, 12); break;
    case 'hood':
      g.beginPath(); g.moveTo(cx - 7, hy - 6); g.lineTo(cx + 7, hy - 6);
      if (back) { g.lineTo(cx + 7, hy + 3); g.lineTo(cx - 7, hy + 3); }
      else { g.lineTo(cx + 7, hy - 0.4); g.quadraticCurveTo(cx + 2, hy - 0.8, cx, hy - 3.2); g.quadraticCurveTo(cx - 2, hy - 0.8, cx - 7, hy - 0.4); }
      g.fill();
      break;
    case 'siamese': if (!back) blob(g, cx + (side ? 2.6 : 0), hy + 1.3, 3.5, 2.8, m, null); break;
    case 'mask': if (!back) for (const e of side ? [cx + 2.8] : [-2.4, 2.4]) blob(g, e, hy - 0.1, 2.3, 1.9, m, null); break;
    case 'tux': if (!back) blob(g, cx + (side ? 2.4 : 0), hy + 2.6, side ? 2.6 : 3.6, 2.6, '#ffffff', null); break;
    case 'blaze':
      if (!back) { const x = cx + (side ? 3 : 0); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x - 0.6, top); g.lineTo(x + 0.6, top); g.lineTo(x + 1.9, hy + 5); g.lineTo(x - 1.9, hy + 5); g.fill(); }
      break;
    case 'star': {
      if (back) break;
      const x = cx + (side ? 2 : 0), y = hy - 3;
      g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? 0.7 : 1.6; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill();
      break;
    }
    case 'heart': {
      const x = cx + (side ? 1 : 2.2), y = hy - 2.8;
      g.beginPath(); g.moveTo(x, y + 1.7); g.bezierCurveTo(x - 3, y - 0.4, x - 1.4, y - 2, x, y - 0.6); g.bezierCurveTo(x + 1.4, y - 2, x + 3, y - 0.4, x, y + 1.7); g.fill();
      break;
    }
  }
}
// Gafas
function drawGlasses(g, kind, col, ex, hy, side) {
  g.lineWidth = 0.6; g.strokeStyle = kind === 'shades' ? OUTLINE : col === '#f4f1ff' ? '#8b86a8' : col;
  ex.forEach((e, i) => {
    if (kind === 'round') { g.beginPath(); g.arc(e, hy - 0.1, 1.8, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(); g.stroke(); }
    else if (kind === 'square') { rrect(g, e - 1.8, hy - 1.5, 3.6, 2.8, 0.6); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(); g.stroke(); }
    else if (kind === 'shades') { rrect(g, e - 1.9, hy - 1.3, 3.8, 2.3, 0.9); g.fillStyle = OUTLINE; g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(e - 1.2, hy - 0.9, 1.1, 0.4); }
    else if (kind === '3d') { rrect(g, e - 1.9, hy - 1.4, 3.8, 2.5, 0.3); g.fillStyle = i ? '#3db8ff' : '#ff4f5e'; g.fill(); g.strokeStyle = '#ffffff'; g.stroke(); }
    else { g.beginPath(); g.moveTo(e, hy + 1.6); g.bezierCurveTo(e - 3.6, hy - 0.6, e - 1.7, hy - 2.6, e, hy - 1); g.bezierCurveTo(e + 1.7, hy - 2.6, e + 3.6, hy - 0.6, e, hy + 1.6); g.fillStyle = '#ff5c8a'; g.fill(); g.strokeStyle = '#b8315e'; g.stroke(); }
  });
  if (!side) { g.beginPath(); g.moveTo(-0.4, hy - 0.3); g.lineTo(0.4, hy - 0.3); g.stroke(); }
  g.lineWidth = 0.75; g.strokeStyle = OUTLINE;
}
// Lo que lleva al cuello (también se ve de espaldas)
function drawNeck(g, kind, col, cx, hy, side, back) {
  const y = hy + 4.3, dark = shade(col, -0.25);
  const done = () => { g.lineWidth = 0.75; g.strokeStyle = OUTLINE; };
  g.strokeStyle = OUTLINE; g.lineWidth = 0.5;
  const band = (c, h = 1.2) => { rrect(g, cx - 3.6, y - h / 2, 7.2, h, h / 2); g.fillStyle = c; g.fill(); g.stroke(); };
  if (kind === 'scarf') { band(col, 2); if (!back) { rrect(g, cx + 1.4, y + 0.4, 1.9, 3.6, 0.7); g.fillStyle = dark; g.fill(); g.stroke(); } return done(); }
  if (kind === 'lei') { for (let k = -3; k <= 3; k++) blob(g, cx + k * 1.15, y + (back ? 0 : 1 - Math.abs(k) * 0.35), 0.85, 0.85, ['#ff6fb5', '#ffd23f', '#ffffff'][(k + 3) % 3]); return done(); }
  if (kind === 'pearls') { for (let k = -3; k <= 3; k++) blob(g, cx + k * 1.05, y + (back ? 0 : 0.8 - Math.abs(k) * 0.3), 0.6, 0.6, '#fffaf0'); return done(); }
  if (kind === 'neckerchief') {
    band(col, 1.4);
    if (!back) {
      g.beginPath(); g.moveTo(cx - 2.8, y + 0.4); g.lineTo(cx + 2.8, y + 0.4); g.lineTo(cx, y + 3.8); g.closePath(); g.fillStyle = col; g.fill(); g.stroke();
      for (const [a, b] of [[-1, 1.2], [1, 1.2], [0, 2.3]]) blob(g, cx + a, y + b, 0.32, 0.32, 'rgba(255,255,255,.85)', null);
    }
    return done();
  }
  if (kind !== 'tie' || back) band(kind === 'medal' ? '#ff4f6a' : col, 1.1);
  if (back) return done();
  if (kind === 'collar') { rrect(g, cx - 0.9, y + 0.3, 1.8, 1.6, 0.5); g.fillStyle = '#ffd23f'; g.fill(); g.stroke(); }
  if (kind === 'bell') { blob(g, cx, y + 1.1, 1.15, 1.15, '#ffd23f'); g.beginPath(); g.moveTo(cx - 0.8, y + 1.1); g.lineTo(cx + 0.8, y + 1.1); g.stroke(); }
  if (kind === 'medal') { blob(g, cx, y + 2.2, 1.5, 1.5, '#ffd23f'); g.fillStyle = '#c88a00'; g.fillRect(cx - 0.3, y + 1.4, 0.6, 1.6); }
  if (kind === 'tie') { g.fillStyle = col; g.beginPath(); g.moveTo(cx, y - 0.4); g.lineTo(cx + 1.2, y + 1.4); g.lineTo(cx, y + 4.6); g.lineTo(cx - 1.2, y + 1.4); g.closePath(); g.fill(); g.stroke(); }
  if (kind === 'bowtie') { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx, y + 0.4); g.lineTo(cx + s * 2.4, y - 0.8); g.lineTo(cx + s * 2.4, y + 1.6); g.closePath(); g.fillStyle = col; g.fill(); g.stroke(); } blob(g, cx, y + 0.4, 0.6, 0.6, dark); }
  done();
}

// Rasgos de la cara
function drawFaceExtras(g, lk, ex, nx, cx, hy, fur, side) {
  const R = ex[ex.length - 1], Lx = ex[0];
  for (const k of lk.ex) {
    g.strokeStyle = OUTLINE; g.lineWidth = 0.5;
    if (k === 'scar') {            // cicatriz sobre el ojo
      g.strokeStyle = '#c0506a'; g.lineWidth = 0.55;
      g.beginPath(); g.moveTo(Lx - 1.6, hy - 3); g.lineTo(Lx + 1.4, hy + 1.6); g.stroke();
      for (const t of [0.3, 0.65]) { const x = Lx - 1.6 + 3 * t, y = hy - 3 + 4.6 * t; g.beginPath(); g.moveTo(x - 0.7, y + 0.3); g.lineTo(x + 0.7, y - 0.3); g.stroke(); }
    } else if (k === 'patch') {    // parche de pirata
      g.strokeStyle = OUTLINE; g.lineWidth = 0.45; g.beginPath(); g.moveTo(R - 4, hy - 3.6); g.lineTo(R + 3.4, hy + 0.8); g.stroke();
      g.fillStyle = ['negro', 'chocolate', 'humo', 'negro y dorado', 'galáctico'].includes(lk.coat) ? '#d9405e' : OUTLINE; g.beginPath(); g.ellipse(R, hy - 0.1, 1.7, 1.5, 0, 0, Math.PI * 2); g.fill();
    } else if (k === 'monocle') {  // monóculo con cadenita
      g.strokeStyle = '#ffd23f'; g.lineWidth = 0.55; g.beginPath(); g.arc(R, hy - 0.1, 1.8, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 0.3; g.beginPath(); g.moveTo(R + 1.5, hy + 1); g.quadraticCurveTo(R + 2.4, hy + 3.4, R + 0.6, hy + 4.4); g.stroke();
    } else if (k === 'bandaid') {  // tirita en la frente
      const bx = cx + (side ? 1 : 2), by = hy - 3.2;
      g.save(); g.translate(bx, by); g.rotate(-0.35);
      rrect(g, -1.8, -0.55, 3.6, 1.1, 0.5); g.fillStyle = '#f4c89a'; g.fill(); g.stroke();
      g.fillStyle = '#d9a070'; g.fillRect(-0.45, -0.45, 0.9, 0.9); g.restore();
    } else if (k === 'freckles') { // pecas
      g.fillStyle = 'rgba(120,70,40,.75)';
      for (const e of (side ? [cx + 2.6] : [-3.4, 3.4])) for (const [dx, dy] of [[-0.6, 0], [0.5, 0.2], [0, 0.8]]) { g.beginPath(); g.arc(e + dx, hy + 1.3 + dy, 0.25, 0, Math.PI * 2); g.fill(); }
    } else if (k === 'mustache') { // bigotón
      g.fillStyle = OUTLINE;
      for (const s of (side ? [1] : [-1, 1])) { g.beginPath(); g.moveTo(nx, hy + 2); g.quadraticCurveTo(nx + s * 2, hy + 1.4, nx + s * 3, hy + 2.6); g.quadraticCurveTo(nx + s * 1.6, hy + 2.8, nx, hy + 2.5); g.closePath(); g.fill(); }
    } else if (k === 'fang') {     // colmillo
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(nx + 0.3, hy + 2.5); g.lineTo(nx + 1.1, hy + 2.5); g.lineTo(nx + 0.7, hy + 3.6); g.closePath(); g.fill(); g.stroke();
    } else if (k === 'sleepy') {   // párpados caídos
      g.fillStyle = fur;
      for (const e of ex) { g.beginPath(); g.ellipse(e, hy - 0.75, 1.15, 0.85, 0, Math.PI, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(e - 1.1, hy - 0.6); g.lineTo(e + 1.1, hy - 0.6); g.stroke(); }
    } else if (k === 'tongue') {   // lengua fuera
      g.fillStyle = '#ff6f91'; rrect(g, nx - 0.75, hy + 2.3, 1.5, 2, 0.75); g.fill(); g.stroke();
    } else if (k === 'brows') {    // cejas pobladas
      g.strokeStyle = OUTLINE; g.lineWidth = 0.95;
      ex.forEach((e, i) => { const s = side ? 1 : i ? 1 : -1; g.beginPath(); g.moveTo(e - 1.2 * s, hy - 1.9); g.lineTo(e + 1.3 * s, hy - 2.5); g.stroke(); });
    } else if (k === 'paint') {    // pintura de guerra
      g.strokeStyle = lk.hatCol; g.lineWidth = 0.65;
      for (const s of side ? [1] : [-1, 1]) for (const d of [0, 1]) { const x = cx + s * (side ? 2 : 3.2); g.beginPath(); g.moveTo(x - 0.9, hy + 1.5 + d); g.lineTo(x + 0.9, hy + 1.5 + d); g.stroke(); }
    } else if (k === 'lashes') {   // pestañas largas
      g.lineWidth = 0.45;
      ex.forEach((e, i) => { const s = side ? 1 : i ? 1 : -1; for (const d of [0, 0.7]) { g.beginPath(); g.moveTo(e + s * (0.6 + d * 0.4), hy - 0.9 + d * 0.6); g.lineTo(e + s * (1.7 + d * 0.5), hy - 1.9 + d); g.stroke(); } });
    } else if (k === 'goatee') {   // perilla
      g.fillStyle = shade(lk.mark, -0.2); g.beginPath(); g.moveTo(nx - 1.2, hy + 3.1); g.quadraticCurveTo(nx, hy + 6.6, nx + 1.2, hy + 3.1); g.closePath(); g.fill(); g.stroke();
    } else if (k === 'stitches') { // puntos de sutura en la mejilla
      const x = cx + (side ? 0 : -3.4), y = hy + 1; g.strokeStyle = '#7a2f55'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x - 1.5, y); g.lineTo(x + 1.5, y + 0.8); g.stroke();
      for (const d of [-0.9, 0, 0.9]) { g.beginPath(); g.moveTo(x + d, y - 0.4 + d * 0.27); g.lineTo(x + d - 0.2, y + 1.1 + d * 0.27); g.stroke(); }
    } else if (k === 'mole') {     // lunar
      g.fillStyle = OUTLINE; g.beginPath(); g.arc(nx + (side ? 1.6 : 1.8), hy + 3, 0.32, 0, Math.PI * 2); g.fill();
    }
  }
  g.lineWidth = 0.75; g.strokeStyle = OUTLINE;
}

// Sombreros y gorras (cx: centro de la cabeza, top: su parte de arriba)
function drawHat(g, kind, col, cx, top, hy, side, back) {
  const dark = shade(col, -0.3);
  g.strokeStyle = OUTLINE; g.lineWidth = 0.5;
  const fillS = c => { g.fillStyle = c; g.fill(); g.stroke(); };
  const half = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2); g.closePath(); };
  switch (kind) {
    case 'cap':        // gorra con visera
      half(cx, top + 1.2, 4.4, 3.4); fillS(col);
      if (back) { rrect(g, cx - 1.2, top + 0.6, 2.4, 0.9, 0.4); fillS('#ffffff'); }
      else if (side) { rrect(g, cx + 2, top + 0.6, 5, 1.3, 0.6); fillS(dark); }
      else { g.beginPath(); g.ellipse(cx, top + 1.3, 4.8, 1.3, 0, 0, Math.PI); g.closePath(); fillS(dark); }
      blob(g, cx, top - 2.1, 0.6, 0.5, dark, null);
      break;
    case 'tophat':     // sombrero de copa
      rrect(g, cx - 4.6, top + 0.4, 9.2, 1.4, 0.7); fillS('#2a2438');
      rrect(g, cx - 2.9, top - 5.6, 5.8, 6.4, 0.7); fillS('#2a2438');
      rrect(g, cx - 2.9, top - 1.2, 5.8, 1.3, 0); fillS(col);
      break;
    case 'beret':      // boina
      g.beginPath(); g.ellipse(cx - 0.6, top + 0.4, 5, 2, -0.15, 0, Math.PI * 2); fillS(col);
      blob(g, cx - 0.4, top - 1.8, 0.5, 0.7, dark, null);
      break;
    case 'beanie':     // gorro de lana con pompón
      half(cx, top + 1.6, 4.6, 4.2); fillS(col);
      rrect(g, cx - 4.9, top + 0.4, 9.8, 1.8, 0.9); fillS(dark);
      blob(g, cx, top - 2.8, 1.4, 1.4, '#ffffff');
      break;
    case 'cowboy':     // sombrero vaquero
      g.beginPath(); g.ellipse(cx, top + 0.8, 7.4, 1.5, 0, 0, Math.PI * 2); fillS('#b07a42');
      g.beginPath(); g.moveTo(cx - 3, top + 0.8); g.lineTo(cx - 2.6, top - 3.4); g.quadraticCurveTo(cx, top - 2.2, cx + 2.6, top - 3.4); g.lineTo(cx + 3, top + 0.8); g.closePath(); fillS('#c48a52');
      rrect(g, cx - 3, top - 0.6, 6, 1.1, 0); fillS(col);
      break;
    case 'hardhat':    // casco de obra
      half(cx, top + 1.4, 4.4, 4); fillS('#ffd23f');
      rrect(g, cx - 5.4, top + 0.6, 10.8, 1.2, 0.6); fillS('#f0b400');
      rrect(g, cx - 0.6, top - 2.6, 1.2, 3.2, 0.5); fillS('#f0b400');
      break;
    case 'party': {    // gorro de fiesta
      g.beginPath(); g.moveTo(cx - 2.6, top + 1); g.lineTo(cx + 2.6, top + 1); g.lineTo(cx + 0.5, top - 6.4); g.closePath(); fillS(col);
      g.fillStyle = '#ffffff'; for (const [dx, dy] of [[-0.8, -0.6], [0.9, -2.6], [0, -4.4]]) { g.beginPath(); g.arc(cx + dx, top + dy, 0.45, 0, Math.PI * 2); g.fill(); }
      blob(g, cx + 0.5, top - 6.6, 1, 1, '#ffd23f');
      break;
    }
    case 'flower': {   // flor junto a la oreja
      const fx = cx + (side ? -1.6 : -3.4), fy = hy - 4;
      for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; blob(g, fx + Math.cos(a) * 1.3, fy + Math.sin(a) * 1.3, 1, 1, col); }
      blob(g, fx, fy, 0.8, 0.8, '#ffd23f');
      break;
    }
    case 'bucket':     // gorro de pescador
      g.beginPath(); g.moveTo(cx - 5.6, top + 1.6); g.lineTo(cx - 3.4, top - 0.4); g.lineTo(cx + 3.4, top - 0.4); g.lineTo(cx + 5.6, top + 1.6); g.closePath(); fillS(dark);
      rrect(g, cx - 3.4, top - 3, 6.8, 3.2, 1.6); fillS(col);
      break;
    case 'chef':       // gorro de cocinero
      for (const [dx, dy, r] of [[-2, -2.4, 2], [2, -2.4, 2], [0, -3.6, 2.3]]) blob(g, cx + dx, top + dy, r, r, '#ffffff');
      rrect(g, cx - 3.4, top - 1.6, 6.8, 2.8, 0.6); fillS('#ffffff');
      break;
    case 'pirate':     // sombrero pirata con calavera
      g.beginPath(); g.moveTo(cx - 6.6, top + 1.4); g.quadraticCurveTo(cx - 4, top - 5.4, cx, top - 4.6); g.quadraticCurveTo(cx + 4, top - 5.4, cx + 6.6, top + 1.4); g.quadraticCurveTo(cx, top - 0.6, cx - 6.6, top + 1.4); g.closePath(); fillS('#2a2438');
      if (!back) { blob(g, cx, top - 2.2, 1.1, 1, '#fff', null); g.fillStyle = '#fff'; g.fillRect(cx - 0.6, top - 1.6, 1.2, 0.9); g.fillStyle = '#2a2438'; g.fillRect(cx - 0.6, top - 2.5, 0.4, 0.5); g.fillRect(cx + 0.2, top - 2.5, 0.4, 0.5); }
      break;
    case 'viking':     // casco con cuernos
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 3.4, top + 0.6); g.quadraticCurveTo(cx + s * 7.4, top + 0.2, cx + s * 6.4, top - 4.8); g.quadraticCurveTo(cx + s * 5, top - 1.6, cx + s * 3, top - 1.4); g.closePath(); fillS('#fff3d6'); }
      half(cx, top + 1.6, 4.5, 4.2); fillS('#aab4cc'); rrect(g, cx - 4.8, top + 0.5, 9.6, 1.4, 0.6); fillS('#7d88a6');
      break;
    case 'wizard':     // sombrero de mago con estrellas
      g.beginPath(); g.moveTo(cx - 3.6, top + 0.8); g.quadraticCurveTo(cx - 0.6, top - 3.4, cx + 2.4, top - 8.2); g.quadraticCurveTo(cx + 2.4, top - 3, cx + 3.6, top + 0.8); g.closePath(); fillS('#5a48b8');
      g.beginPath(); g.ellipse(cx, top + 0.9, 6.6, 1.4, 0, 0, Math.PI * 2); fillS('#46379a');
      blob(g, cx - 0.4, top - 1.6, 0.55, 0.55, '#ffd23f', null); blob(g, cx + 1.5, top - 4, 0.45, 0.45, '#ffd23f', null);
      break;
    case 'crown':      // corona
      g.beginPath(); g.moveTo(cx - 3, top + 0.8); g.lineTo(cx - 3.4, top - 2.6); g.lineTo(cx - 1.5, top - 0.9); g.lineTo(cx, top - 3.4); g.lineTo(cx + 1.5, top - 0.9); g.lineTo(cx + 3.4, top - 2.6); g.lineTo(cx + 3, top + 0.8); g.closePath(); fillS('#ffd23f');
      blob(g, cx, top - 0.2, 0.5, 0.5, '#ff4f6a', null);
      break;
    case 'phones':     // auriculares
      for (const [c, w] of [[OUTLINE, 1.9], [col, 1.1]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, hy - 0.2, 6, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      g.strokeStyle = OUTLINE; g.lineWidth = 0.5;
      for (const s of side ? [0] : [-1, 1]) blob(g, cx + s * 5.7, hy + 0.2, side ? 1.9 : 1.3, 2, col);
      break;
    case 'bow': {      // lazo
      const bx = cx + (side ? -1 : 3), by = hy - 4.4;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + s * 2.7, by - 1.7); g.lineTo(bx + s * 2.7, by + 1.5); g.closePath(); fillS(col); }
      blob(g, bx, by, 0.8, 0.8, dark);
      break;
    }
    case 'bandana':    // pañuelo de lunares anudado
      half(cx, top + 2, 4.9, 2.8); fillS(col);
      for (const [a, b] of [[-2.6, 1], [0, 0], [2.6, 1]]) blob(g, cx + a, top + b, 0.4, 0.4, '#ffffff', null);
      if (back || side) { const kx = side ? cx - 4.6 : cx; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(kx, top + 1.8); g.lineTo(kx + s * 1.8, top + 4.4); g.lineTo(kx + s * 0.4, top + 4.6); g.closePath(); fillS(dark); } }
      break;
    case 'detective':  // gorra de detective
      half(cx, top + 1.4, 4.4, 3.8); fillS('#b98a58');
      g.strokeStyle = '#8c6238'; for (const k of [-2, 0, 2]) { g.beginPath(); g.moveTo(cx + k, top - 1.6); g.lineTo(cx + k, top + 1.2); g.stroke(); } g.strokeStyle = OUTLINE;
      g.beginPath(); g.ellipse(cx, top + 1.4, 6, 1.1, 0, 0, Math.PI * 2); fillS('#a87846');
      blob(g, cx, top - 2.6, 0.9, 0.6, col);
      break;
    case 'propeller': { // gorra con hélice
      half(cx, top + 1.3, 4.3, 3.3); fillS(col); g.beginPath(); g.moveTo(cx - 1.4, top + 1.3); g.lineTo(cx, top - 2); g.lineTo(cx + 1.4, top + 1.3); g.closePath(); fillS('#ffd23f');
      g.beginPath(); g.moveTo(cx, top - 2); g.lineTo(cx, top - 3.4); g.stroke();
      const w = 1 + Math.abs(Math.cos((typeof world !== 'undefined' && world.time || 0) * 9)) * 2.6; g.beginPath(); g.ellipse(cx, top - 3.5, w, 0.6, 0, 0, Math.PI * 2); fillS('#5ff0ff');
      break;
    }
    case 'sailor':     // gorro de marinero
      g.beginPath(); g.ellipse(cx, top - 0.8, 4.6, 2, 0, 0, Math.PI * 2); fillS('#ffffff'); rrect(g, cx - 3.8, top - 0.4, 7.6, 1.8, 0.8); fillS('#3d5fc4');
      break;
    case 'halo':       // aureola
      g.beginPath(); g.ellipse(cx, top - 3.6, 3.6, 1.1, 0, 0, Math.PI * 2);
      g.strokeStyle = '#c88a00'; g.lineWidth = 1.7; g.stroke(); g.strokeStyle = '#ffe27a'; g.lineWidth = 0.9; g.stroke();
      break;
    case 'leaf':       // hojita
      g.beginPath(); g.moveTo(cx, top + 0.4); g.lineTo(cx + 0.3, top - 1.6); g.stroke();
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + 0.3, top - 1.5); g.quadraticCurveTo(cx + s * 2.6, top - 4.4, cx + s * 3.8, top - 2); g.quadraticCurveTo(cx + s * 2, top - 0.8, cx + 0.3, top - 1.5); fillS('#4cc268'); }
      break;
  }
  g.lineWidth = 0.75;
}
// color de cada rango de TU gato (pañuelo, insignia y aura)
const LEVEL_COLS = ['#e8e4f4', '#2ec866', '#3d7bff', '#8b5cf6', '#ff8a1f', '#ff4f8b', '#ff4545', '#ffd23f', '#1fc8e3', '#ffffff'];
const levelCol = L => LEVEL_COLS[Math.max(1, Math.min(L, LEVEL_COLS.length)) - 1];

// ---------- Utilidades de dibujo ----------
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, '0')).join('');
}
function rrect(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
}
function blob(g, x, y, rx, ry, fill, stroke = OUTLINE) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.stroke(); }
}

/* ---------- Gatito cartoon ----------
   (x, y) son las patas. Mide unas 20 unidades de alto (1 baldosa = 16).
   o: { style, skin, dir, moving, anim, seated, typing, chair, scale, lv, sq }
   lv: rango de tu gato (cambia su aspecto; los demás no tienen) · sq: rebote al teclear (0..1) */
function drawPerson(g, x, y, o) {
  const st = SPRITE_STYLES[o.style] || SPRITE_STYLES.becario;
  const lk = o.look || null;                        // aspecto único del gato (pelaje, ojos, sombrero)
  const tr = lk ? { pat: lk.pat } : (LOOK_TRAITS[o.style] || { pat: 'none' });
  const v = lk ? 0 : ((o.skin || 0) - 1.5) * 0.07;
  const fur = shade(lk ? lk.fur : st[0], v), mark = shade(lk ? lk.mark : st[1], v), acc = st[2];
  const light = lk ? lk.light : shade(fur, 0.55);
  const dir = o.dir || 'down';
  const side = !o.seated && (dir === 'left' || dir === 'right');
  const back = o.seated || dir === 'up';
  const t = o.anim || 0;
  const sw = o.moving ? Math.sin(t * 14) : 0;
  const bob = o.moving ? -Math.abs(sw) * 0.9 : Math.sin(t * 2.2 + (o.skin || 0)) * 0.25;
  const wag = Math.sin(t * (o.moving ? 9 : 2.4) + (o.skin || 0) * 1.7);

  g.save();
  g.translate(x, y);
  if (o.scale) g.scale(o.scale, o.scale);
  if (lk) g.scale(lk.size * lk.wide, lk.size);
  if (dir === 'left' && !o.seated) g.scale(-1, 1);
  if (o.sq) { const k = Math.sin(o.sq * Math.PI) * 0.6 + o.sq * 0.4; g.scale(1 + k * 0.16, 1 - k * 0.14); }  // aplastar y estirar
  g.lineWidth = 0.75; g.lineJoin = 'round'; g.lineCap = 'round';
  const lv = o.lv || 1, lc = levelCol(lv);
  // rango 4+: aura de su color detrás
  if (lv >= 4) {
    const pul = 0.75 + Math.sin(t * 3 + (o.skin || 0)) * 0.25;
    const rg = g.createRadialGradient(0, -10, 1, 0, -10, 13 + lv * 0.6);
    rg.addColorStop(0, lc + 'aa'); rg.addColorStop(1, lc + '00');
    g.globalAlpha = pul; g.fillStyle = rg; g.beginPath(); g.arc(0, -10, 13 + lv * 0.6, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  }

  if (!o.seated) { g.fillStyle = 'rgba(30,20,60,.22)'; g.beginPath(); g.ellipse(0, 0, 5, 1.6, 0, 0, Math.PI * 2); g.fill(); }

  const hy = -12.4 + bob, HX = 5.7, HY = 4.9;     // cabeza grande y redonda

  // cola (detrás del cuerpo salvo de espaldas)
  const tail = () => {
    const bx = side ? -3.2 : (back ? 0 : 3.4), by = -2.2;
    g.beginPath();
    g.moveTo(bx, by);
    if (side) g.bezierCurveTo(bx - 4, by - 1, bx - 5 + wag, by - 7, bx - 3.5 + wag * 1.4, by - 10);
    else if (back) g.bezierCurveTo(bx + 3 * wag, by - 1, bx + 5 * wag, by - 6, bx + 3 * wag, by - 10);
    else g.bezierCurveTo(bx + 4, by, bx + 5.5 + wag * 0.6, by - 4, bx + 4.6 + wag, by - 8);
    const kind = lk ? lk.tail : 'normal', fat = kind === 'fluffy' ? 2 : 0;
    if (kind === 'bob') { g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + (side ? -2.4 : back ? 1.6 * wag : 2.8), by - (back ? 1 : 2)); }
    g.strokeStyle = OUTLINE; g.lineWidth = 3.4 + fat; g.stroke();
    g.strokeStyle = tr.pat === 'siamese' || tr.pat === 'tux' ? mark : fur; g.lineWidth = 2.1 + fat; g.stroke();
    if (kind === 'rings') { g.strokeStyle = mark; g.lineCap = 'butt'; g.setLineDash([1.3, 1.7]); g.stroke(); g.setLineDash([]); g.lineCap = 'round'; }
    if (kind === 'tip') {
      const tx = side ? bx - 3.5 + wag * 1.4 : back ? bx + 3 * wag : bx + 4.6 + wag, ty = side || back ? by - 10 : by - 8;
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(tx, ty, 1.05, 0, Math.PI * 2); g.fill();
    }
    g.lineWidth = 0.75;
  };
  if (!back) tail();

  if (o.seated) {
    // patitas hacia el teclado
    const ty = o.typing ? Math.sin(t * 30) * 0.9 : 0;
    blob(g, -4.4, -8 - ty, 1.5, 1.4, light);
    blob(g, 4.4, -8 + ty, 1.5, 1.4, light);
    rrect(g, -4.4, -9 + bob * 0.5, 8.8, 7.5, 3.6); g.fillStyle = fur; g.fill();
    if (lk) { g.save(); g.clip(); drawBodyPat(g, lk, bob * 0.5); g.restore(); rrect(g, -4.4, -9 + bob * 0.5, 8.8, 7.5, 3.6); }
    g.lineWidth = 0.75; g.strokeStyle = OUTLINE; g.stroke();
  } else {
    // patas
    if (side) {
      for (const k of [1, -1]) blob(g, 1 + k * sw * 1.6 + k * 1.4, -0.9, 1.5, 1.1, light);
    } else {
      const lift = [Math.max(0, sw) * 1.2, Math.max(0, -sw) * 1.2];
      blob(g, -2.3, -0.9 - lift[0], 1.6, 1.1, light);
      blob(g, 2.3, -0.9 - lift[1], 1.6, 1.1, light);
    }
    // cuerpo en forma de pera
    const bodyPath = () => {
      g.beginPath();
    if (side) { g.ellipse(-0.4, -4.6 + bob, 4.6, 3.9, 0, 0, Math.PI * 2); }
    else { g.moveTo(-3, -9 + bob); g.bezierCurveTo(-5.6, -6 + bob, -5.6, -1, -3, -0.8); g.lineTo(3, -0.8); g.bezierCurveTo(5.6, -1, 5.6, -6 + bob, 3, -9 + bob); g.closePath(); }
    };
    bodyPath(); g.fillStyle = fur; g.fill();
    if (lk) { g.save(); g.clip(); drawBodyPat(g, lk, bob); g.restore(); bodyPath(); }
    g.lineWidth = 0.75; g.strokeStyle = OUTLINE; g.stroke();
    // barriguita
    if (!back) { g.fillStyle = tr.pat === 'siamese' ? shade(fur, 0.4) : light; g.beginPath(); g.ellipse(side ? 1.2 : 0, -4 + bob, side ? 1.8 : 2.3, 2.9, 0, 0, Math.PI * 2); g.fill(); }
    if (tr.pat === 'tux' && !back) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(side ? 1.4 : 0, -4.2 + bob, side ? 1.9 : 2.5, 3.3, 0, 0, Math.PI * 2); g.fill(); }
    if (!lk && tr.pat === 'spots') { g.fillStyle = mark; blob(g, -2.4, -5 + bob, 1.2, 0.9, mark, null); blob(g, 2.6, -3 + bob, 0.9, 0.8, mark, null); }
    if (!lk && tr.pat === 'calico') { blob(g, -2.6, -6 + bob, 1.6, 1.3, mark, null); blob(g, 2.8, -3.4 + bob, 1.2, 1, '#3a3040', null); }
    if (tr.tie && !back) {
      const tx = side ? 2.2 : 0;
      g.fillStyle = acc; g.beginPath();
      g.moveTo(tx, -8.4 + bob); g.lineTo(tx + 1.1, -6.6 + bob); g.lineTo(tx, -4.4 + bob); g.lineTo(tx - 1.1, -6.6 + bob);
      g.closePath(); g.fill(); g.strokeStyle = OUTLINE; g.lineWidth = 0.4; g.stroke(); g.lineWidth = 0.75;
    }
  }
  if (back) tail();

  // rango 2+: pañuelo al cuello · rango 3+: insignia de estrella
  if (lv >= 2) {
    const ny = hy + HY - 0.6, nx = side ? 0.6 : 0;
    g.fillStyle = lc; g.strokeStyle = OUTLINE; g.lineWidth = 0.5;
    rrect(g, nx - 3.6, ny - 0.6, 7.2, 1.7, 0.8); g.fill(); g.stroke();
    if (!back) { g.beginPath(); g.moveTo(nx - 2, ny + 0.8); g.lineTo(nx + 2, ny + 0.8); g.lineTo(nx, ny + 3.4); g.closePath(); g.fill(); g.stroke(); }
    g.lineWidth = 0.75;
  }
  if (lv >= 3 && !back && !o.seated) {
    const sx = side ? 2.4 : -2.6, sy = -5.2 + bob;
    g.fillStyle = '#ffd23f'; g.strokeStyle = OUTLINE; g.lineWidth = 0.35; g.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.55 : 1.3; g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); }
    g.closePath(); g.fill(); g.stroke(); g.lineWidth = 0.75;
  }
  // orejas
  const earKind = lk ? lk.ears : 'normal', tipY = hy - (earKind === 'big' ? 10 : earKind === 'fold' ? 6.4 : 8.3);
  const ear = (ex, flip) => {
    if (earKind === 'fold') {   // orejitas dobladas hacia delante
      g.beginPath(); g.moveTo(ex - 2.3 * flip, hy - 2.8); g.lineTo(ex - 0.4 * flip, tipY); g.quadraticCurveTo(ex + 2 * flip, tipY + 0.4, ex + 2.8 * flip, hy - 3.4); g.closePath();
      g.fillStyle = fur; g.fill(); g.strokeStyle = OUTLINE; g.stroke();
      if (!back) { g.beginPath(); g.moveTo(ex - 0.9 * flip, tipY + 0.8); g.lineTo(ex - 1.6 * flip, hy - 3); g.lineTo(ex + 1.8 * flip, tipY + 1.8); g.closePath(); g.fillStyle = shade(fur, -0.18); g.fill(); g.stroke(); }
      return;
    }
    if (earKind === 'tuft') { g.strokeStyle = OUTLINE; g.lineWidth = 0.7; for (const d of [-0.7, 0, 0.7]) { g.beginPath(); g.moveTo(ex + 0.4 * flip, tipY + 0.6); g.lineTo(ex + 0.4 * flip + d, tipY - 2.2); g.stroke(); } g.lineWidth = 0.75; }
    g.beginPath();
    g.moveTo(ex - 2.3 * flip, hy - 2.6); g.lineTo(ex + 0.4 * flip, tipY);
    if (earKind === 'notch' && flip < 0) { g.lineTo(ex + 1.2 * flip, hy - 6.6); g.lineTo(ex + 0.5 * flip, hy - 6); g.lineTo(ex + 1.7 * flip, hy - 5.5); } g.lineTo(ex + 2.6 * flip, hy - 3.6); g.closePath();
    g.fillStyle = tr.pat === 'siamese' ? mark : fur; g.fill(); g.strokeStyle = OUTLINE; g.stroke();
    if (!back) { g.beginPath(); g.moveTo(ex - 1.1 * flip, hy - 3.3); g.lineTo(ex + 0.4 * flip, hy - 6.6); g.lineTo(ex + 1.6 * flip, hy - 3.8); g.closePath(); g.fillStyle = lk ? lk.inner : '#ff9ab8'; g.fill(); }
  };
  if (side) { ear(-1.6, 1); ear(2.4, 1); }
  else { ear(-3.4, 1); ear(3.4, -1); }

  // cabeza
  if (hasEx(lk, 'cheeks')) for (const s of side ? [-1] : [-1, 1]) { g.beginPath(); g.moveTo((side ? 0.6 : 0) + s * 4.4, hy - 1); g.lineTo(s * 7.4, hy + 1); g.lineTo(s * 5.8, hy + 1.7); g.lineTo(s * 6.8, hy + 3.2); g.lineTo(s * 3, hy + 4.2); g.closePath(); g.fillStyle = fur; g.fill(); g.stroke(); }
  blob(g, side ? 0.6 : 0, hy, HX, HY, fur);
  const cx = side ? 0.6 : 0;
  // dibujo del pelaje en la cabeza
  g.save(); g.beginPath(); g.ellipse(cx, hy, HX - 0.35, HY - 0.35, 0, 0, Math.PI * 2); g.clip();
  if (lk) drawHeadPat(g, lk, cx, hy, side, back);
  else {
  if (tr.pat === 'tabby') { g.strokeStyle = mark; g.lineWidth = 0.9; for (const k of [-1.4, 0, 1.4]) { g.beginPath(); g.moveTo(cx + k, hy - HY); g.lineTo(cx + k * 0.8, hy - HY + 2.4); g.stroke(); } }
  if (tr.pat === 'calico') { blob(g, cx - 3.4, hy - 2.4, 2.6, 2.2, mark, null); blob(g, cx + 3.6, hy - 2.8, 2.2, 2, '#3a3040', null); }
  if (tr.pat === 'spots') blob(g, cx + 3, hy - 2.6, 1.8, 1.5, mark, null);
  if (tr.pat === 'socks') blob(g, cx - 3.2, hy - 2.6, 2.4, 2.2, mark, null);
  if (tr.pat === 'siamese' && !back) blob(g, cx + (side ? 2.6 : 0), hy + 1.6, 3.2, 2.5, mark, null);
  if (tr.pat === 'tux' && !back) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx + (side ? 2.4 : 0), hy + 2.6, side ? 2.6 : 3.6, 2.6, 0, 0, Math.PI * 2); g.fill(); }
  if (back && tr.pat === 'tabby') { g.strokeStyle = mark; g.lineWidth = 0.9; for (const k of [-2, 0, 2]) { g.beginPath(); g.moveTo(cx + k, hy - 2.5); g.lineTo(cx + k * 0.8, hy + 2); g.stroke(); } }
  }
  g.restore();
  g.lineWidth = 0.75; g.strokeStyle = OUTLINE;
  g.beginPath(); g.ellipse(cx, hy, HX, HY, 0, 0, Math.PI * 2); g.stroke();
  // brillo
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(cx - 2.2, hy - 2.6, 1.6, 0.7, -0.3, 0, Math.PI * 2); g.fill();

  // cara
  if (!back) {
    const ex = side ? [cx + 2.8] : [-2.2, 2.2];
    const blink = t > 0 && (Math.floor(t * 0.7 + (o.skin || 0)) % 6 === 0) && ((t * 0.7) % 1) < 0.12;
    for (const e of ex) {
      if (blink) { g.strokeStyle = OUTLINE; g.lineWidth = 0.6; g.beginPath(); g.moveTo(e - 0.9, hy); g.lineTo(e + 0.9, hy); g.stroke(); continue; }
      g.fillStyle = OUTLINE; g.beginPath(); g.ellipse(e, hy - 0.1, 0.95, 1.25, 0, 0, Math.PI * 2); g.fill();
      if (lk) { g.fillStyle = hasEx(lk, 'hetero') && e === ex[ex.length - 1] ? lk.eye2 : lk.eye; g.beginPath(); g.ellipse(e, hy - 0.1, 0.72, 1.02, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = OUTLINE; g.beginPath(); g.ellipse(e, hy - 0.05, 0.36, 0.85, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#fff'; g.beginPath(); g.arc(e + 0.35, hy - 0.55, 0.42, 0, Math.PI * 2); g.fill();
    }
    g.lineWidth = 0.75;
    // nariz y boca «ω»
    const nx = side ? cx + 4.6 : 0;
    g.fillStyle = lk ? lk.nose : '#ff7a9a'; g.beginPath(); g.moveTo(nx - 0.7, hy + 1.3); g.lineTo(nx + 0.7, hy + 1.3); g.lineTo(nx, hy + 2); g.closePath(); g.fill();
    g.strokeStyle = OUTLINE; g.lineWidth = 0.5;
    g.beginPath(); g.arc(nx - 0.6, hy + 2.1, 0.6, 0, Math.PI); g.stroke();
    if (!side) { g.beginPath(); g.arc(nx + 0.6, hy + 2.1, 0.6, 0, Math.PI); g.stroke(); }
    // bigotes
    g.strokeStyle = 'rgba(42,31,61,.7)'; g.lineWidth = 0.35;
    const wh = side ? [1] : [-1, 1];
    for (const s of wh) for (const k of [-0.5, 0.5]) { g.beginPath(); const a = side ? -1.6 : 2.2, b = side ? 2.6 : 5.4; g.moveTo(nx + s * a, hy + 1.8 + k); g.lineTo(nx + s * b, hy + 1.4 + k * 2.2); g.stroke(); }
    g.lineWidth = 0.75;
    g.fillStyle = 'rgba(255,110,140,.45)';
    for (const e of (side ? [cx + 2.6] : [-3.6, 3.6])) { g.beginPath(); g.ellipse(e, hy + 1.9, 1.1, 0.6, 0, 0, Math.PI * 2); g.fill(); }
    if (lk && lk.glass) drawGlasses(g, lk.glass, lk.glassCol, ex, hy, side);
    if (lk && lk.ex.length) drawFaceExtras(g, lk, ex, nx, cx, hy, fur, side);
    if (tr.beard) { // perilla y bigote de gato sabio
      g.fillStyle = '#ffffff'; g.strokeStyle = OUTLINE; g.lineWidth = 0.5;
      g.beginPath(); g.moveTo(nx - 1.4, hy + 3); g.quadraticCurveTo(nx, hy + 6.4, nx + 1.4, hy + 3); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 0.75;
    }
    if (tr.glasses) {
      g.strokeStyle = acc; g.lineWidth = 0.6;
      for (const e of ex) { g.beginPath(); g.arc(e, hy - 0.1, 1.75, 0, Math.PI * 2); g.stroke(); }
      if (!side) { g.beginPath(); g.moveTo(-0.45, hy - 0.2); g.lineTo(0.45, hy - 0.2); g.stroke(); }
      g.lineWidth = 0.75; g.strokeStyle = OUTLINE;
    }
    if (tr.shades) { g.fillStyle = OUTLINE; for (const e of ex) { rrect(g, e - 1.8, hy - 1.2, 3.6, 2, 0.8); g.fill(); } if (!side) g.fillRect(-0.5, hy - 0.8, 1, 0.5); }
  }
  // complementos
  if (lk && lk.neck) drawNeck(g, lk.neck, lk.neckCol, cx, hy, side, back);
  if (tr.collar && !back) { g.strokeStyle = acc; g.lineWidth = 1.1; g.beginPath(); g.arc(cx, hy + 1.2, 3.6, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); g.lineWidth = 0.75; blob(g, cx, hy + 4.9, 0.9, 0.9, '#ffd23f'); }
  if (tr.scarf && !back) { g.fillStyle = acc; rrect(g, cx - 4, hy + 3.6, 8, 1.9, 0.9); g.fill(); g.strokeStyle = OUTLINE; g.lineWidth = 0.5; g.stroke(); rrect(g, cx + 1.6, hy + 4.4, 1.8, 3.4, 0.8); g.fill(); g.stroke(); g.lineWidth = 0.75; }
  if (tr.bow) { const bx = cx + (side ? -1 : 3.2), by = hy - 4.2; g.fillStyle = acc; g.strokeStyle = OUTLINE; g.lineWidth = 0.5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + s * 2.2, by - 1.3); g.lineTo(bx + s * 2.2, by + 1.3); g.closePath(); g.fill(); g.stroke(); } blob(g, bx, by, 0.7, 0.7, shade(acc, -0.2)); g.lineWidth = 0.75; }
  if (hasEx(lk, 'earring')) { const ox = side ? cx - 1.4 : cx + 4.4; g.strokeStyle = '#ffd23f'; g.lineWidth = 0.6; g.beginPath(); g.arc(ox, hy - 2.2, 0.9, 0, Math.PI * 2); g.stroke(); g.lineWidth = 0.75; }
  if (lk && lk.hat && !(tr.crown || lv >= 6)) drawHat(g, lk.hat, lk.hatCol, cx, hy - HY + 0.2, hy, side, back);
  if (tr.crown || lv >= 6) { const by = hy - HY + 0.2; g.fillStyle = '#ffd23f'; g.strokeStyle = OUTLINE; g.lineWidth = 0.5; g.beginPath(); g.moveTo(cx - 2.2, by); g.lineTo(cx - 2.2, by - 2.4); g.lineTo(cx - 1.1, by - 1.2); g.lineTo(cx, by - 2.8); g.lineTo(cx + 1.1, by - 1.2); g.lineTo(cx + 2.2, by - 2.4); g.lineTo(cx + 2.2, by); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 0.75; }
  if (tr.phones) {
    g.strokeStyle = acc; g.lineWidth = 0.9; g.beginPath(); g.arc(cx, hy, HX + 0.3, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); g.lineWidth = 0.75;
    if (!side || dir === 'right') blob(g, cx + HX, hy + 0.2, 1.3, 1.9, acc);
    if (!side) blob(g, -HX, hy + 0.2, 1.3, 1.9, acc);
  }

  if (lv >= 8) {
    for (let k = 0; k < 3; k++) {
      const a = t * 2.2 + k * Math.PI * 2 / 3, ox = Math.cos(a) * 8, oy = hy - 2 + Math.sin(a) * 2.6;
      g.fillStyle = k % 2 ? '#fff' : '#ffd23f'; g.beginPath();
      for (let q = 0; q < 8; q++) { const b = q * Math.PI / 4, r = q % 2 ? 0.35 : 1.1; g.lineTo(ox + Math.cos(b) * r, oy + Math.sin(b) * r); }
      g.closePath(); g.fill();
    }
  }
  // silla (de espaldas, tapa la parte baja del cuerpo)
  if (o.seated) {
    const ch = o.chair || '#6a7090';
    rrect(g, -5.6, -4.6, 11.2, 5.2, 2.5); g.fillStyle = ch; g.fill(); g.strokeStyle = OUTLINE; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.3)'; rrect(g, -4.6, -4, 9.2, 1.2, 0.6); g.fill();
    g.fillStyle = OUTLINE; g.fillRect(-0.6, 0.6, 1.2, 1.6);
  }
  g.restore();
}

// ---------- Retratos para tarjetas y diálogos ----------
const portraitCache = {};
function portraitURL(style, skin = 0) {
  const key = style + '|' + skin;
  if (portraitCache[key]) return portraitCache[key];
  const c = document.createElement('canvas');
  c.width = 96; c.height = 104;
  drawPerson(c.getContext('2d'), 48, 100, { style, skin, dir: 'down', scale: 4.7 });
  return (portraitCache[key] = c.toDataURL());
}
// retrato de un gato concreto, con su aspecto único
function catPortraitURL(style, u) {
  const key = 'cat|' + (S.catSeed || 1) + '|' + u;
  if (portraitCache[key]) return portraitCache[key];
  const c = document.createElement('canvas');
  c.width = 120; c.height = 132;   // con sitio para colas y sombreros
  drawPerson(c.getContext('2d'), 54, 128, { style, dir: 'down', scale: 4.4, look: catLook(u) });
  return (portraitCache[key] = c.toDataURL());
}
// gato por contratar: una silueta, porque aún no se sabe cómo será
function mysteryURL(id) {
  const key = 'myst|' + id;
  if (portraitCache[key]) return portraitCache[key];
  const w = WORKERS.find(x => x.id === id), c = document.createElement('canvas');
  c.width = 96; c.height = 120;
  const g = c.getContext('2d');
  drawPerson(g, 48, 116, { style: 'becario', dir: 'down', scale: 4.7 });
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = shade(w.color, -0.35); g.fillRect(0, 0, 96, 120);
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ffffff'; g.font = '800 44px "Fredoka", "Nunito", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 48, 60);
  return (portraitCache[key] = c.toDataURL());
}
// retrato del equipo: el último gato contratado o, si no hay, la silueta
function workerPic(id) { const n = namesOf(id); return n.length ? catPortraitURL(id, n[n.length - 1].u) : mysteryURL(id); }

function spriteImg(type, cls = 'sprite') {
  return `<img class="${cls}" src="${portraitURL(type)}" alt="" draggable="false">`;
}

/* ---------- Iconos: emojis nativos a todo color ----------
   Se envuelven en un <span class="picon"> para darles tamaño y animación */
const EMOJI_RE = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*/gu;
const iconCache = {};
function pixelIconURL(emoji) { // el emoji como imagen (monedas que vuelan, etc.)
  if (iconCache[emoji]) return iconCache[emoji];
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '52px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  g.fillText(emoji, 32, 35);
  return (iconCache[emoji] = c.toDataURL());
}
function pixelIcon(emoji, cls = '') {
  return `<span class="picon ${cls}" aria-hidden="true">${emoji}</span>`;
}
const PIX_RE = new RegExp(`<span class="picon[^>]*>[^<]*</span>|${EMOJI_RE.source}`, 'gu');
function pix(str) {
  return String(str).replace(PIX_RE, m => m[0] === '<' ? m : pixelIcon(m));
}
function pixelizeStatic(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (n.parentElement.closest('script,style,textarea,title,.picon')) continue;
    EMOJI_RE.lastIndex = 0;
    if (EMOJI_RE.test(n.nodeValue)) nodes.push(n);
  }
  for (const n of nodes) {
    const span = document.createElement('span');
    span.innerHTML = pix(n.nodeValue);
    n.replaceWith(...span.childNodes);
  }
}
