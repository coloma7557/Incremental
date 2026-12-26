/* ============================================================
   CONTENIDO EXTRA: mobiliario y máquina recreativa
   ============================================================ */
'use strict';

// ---------- Mobiliario ----------
const DECOR = [
  { id: 'plant',     icon: '🪴', name: 'Plantas de interior',  minOffice: 0, cost: 300,   color: '#2ec866',
    desc: 'Tus gatos producen un 10% más.' },
  { id: 'radio',     icon: '📻', name: 'Radio con música',     minOffice: 0, cost: 2500,  color: '#ff4f8b',
    desc: 'Cada papel recogido vale el doble.' },
  { id: 'sofa',      icon: '🛋️', name: 'Sofá de descanso',     minOffice: 1, cost: 4e4,   color: '#8b5cf6',
    desc: 'Piden ayuda un 40% menos y ayudarles paga el doble.' },
  { id: 'arcade',    icon: '🕹️', name: 'Máquina recreativa',   minOffice: 2, cost: 1.5e5, color: '#3d7bff',
    desc: '+5% de experiencia. Juega cada 90 s y gana más.' },
  { id: 'water',     icon: '🚰', name: 'Fuente de agua',       minOffice: 3, cost: 3e6,   color: '#1fc8e3',
    desc: '+25% de experiencia.' },
  { id: 'coffeepro', icon: '☕', name: 'Cafetera profesional', minOffice: 3, cost: 1e7,   color: '#ff8a1f',
    desc: 'Tu café dura el doble y se recarga antes.' },
  { id: 'aquarium',  icon: '🐠', name: 'Acuario',              minOffice: 4, cost: 2e8,   color: '#22b8d8',
    desc: 'Todo el dinero que ganas, un 25% más.' },
  { id: 'trophy',    icon: '🏆', name: 'Vitrina de trofeos',   minOffice: 5, cost: 8e9,   color: '#ffb020',
    desc: 'Cada logro da un 3% de producción en vez de un 2%.' },
];
const hasDecor = id => !!(S.decor && S.decor[id]);
const decorKey = () => DECOR.filter(d => hasDecor(d.id)).map(d => d.id).join(',');
const decorCost = d => d.cost * costDiscount();
const achPct = () => hasDecor('trophy') ? 3 : 2;
const coffeeDuration = () => (hasDecor('coffeepro') ? 60000 : 30000) * (1 + 0.5 * sk('e3'));
const coffeeCooldown = () => hasDecor('coffeepro') ? 45000 : 75000;

function buyDecor(id) {
  const d = DECOR.find(x => x.id === id);
  if (!d || hasDecor(id) || S.office < d.minOffice) return;
  const cost = decorCost(d);
  if (S.money < cost) return;
  S.money -= cost;
  S.decor[id] = true;
  syncWorld();          // aparece al momento en la oficina, sin reiniciarla
  save();
  sfx('buy');
  toast(`${d.icon} <b>${d.name}</b> · ${d.desc}`, 'level');
  renderDecor(true);
}

let decorSig = '';
function renderDecor(force = false) {
  const list = $('#decor-list');
  if (!list) return;
  const sig = decorKey() + '|' + S.office;
  if (force || sig !== decorSig || !list.children.length) {
    decorSig = sig;
    list.innerHTML = '';
    for (const d of DECOR) {
      const b = el('button', 'upgrade decor');
      b.dataset.id = d.id;
      b.style.setProperty('--c', d.color);
      b.innerHTML = pix(`<span class="w-fill"></span>
        <span class="up-tag">${hasDecor(d.id) ? '✔ Instalado' : S.office < d.minOffice ? '🔒 ' + OFFICES[d.minOffice].name : 'Mobiliario'}</span>
        <span class="up-icon">${pixelIcon(d.icon)}</span>
        <span class="up-name">${d.name}</span>
        <span class="up-desc">${d.desc}</span>
        <span class="up-cost"></span>
        <span class="up-eta"></span>`);
      b.addEventListener('click', () => buyDecor(d.id));
      list.appendChild(b);
    }
  }
  for (const b of list.children) {
    const d = DECOR.find(x => x.id === b.dataset.id);
    const own = hasDecor(d.id), locked = S.office < d.minOffice;
    const cost = decorCost(d);
    const can = !own && !locked && S.money >= cost;
    b.disabled = !can;
    toggle(b, 'can', can);
    toggle(b, 'owned', own);
    toggle(b, 'locked', locked);
    setText(b.querySelector('.up-cost'), own ? 'Instalado' : money(cost));
    setText(b.querySelector('.up-eta'), own || locked ? '' : etaText(cost));
    b.querySelector('.w-fill').style.height = own || locked ? '0' : Math.min(100, S.money / cost * 100).toFixed(1) + '%';
  }
}

// Muebles (se dibujan cada fotograma: algunos tienen animación)
function drawDecor(id, tx, ty) {
  const g = wctx, px = tx * TILE, py = ty * TILE, t = world.time;
  const box = (x, y, w, h, r, col) => { rrect(g, px + x, py + y, w, h, r); g.fillStyle = col; g.fill(); g.stroke(); };
  const flat = (x, y, w, h, r, col) => { rrect(g, px + x, py + y, w, h, r); g.fillStyle = col; g.fill(); };
  g.lineWidth = 0.8; g.strokeStyle = OUTLINE;
  g.fillStyle = 'rgba(20,10,50,.2)'; g.beginPath(); g.ellipse(px + 8, py + 14, 7, 2, 0, 0, Math.PI * 2); g.fill();
  switch (id) {
    case 'plant': {
      const sway = Math.sin(t * 2) * 0.12;
      for (const [col, dx, dy, rx, ry, rot] of [['#1f9e50', -4, -3, 3, 6, -0.5], ['#2ec866', 0, -7, 3.4, 8.5, 0], ['#1f9e50', 4, -2.5, 3, 5.5, 0.5], ['#5be08a', 1.5, -4, 2.2, 4.5, 0.2]]) {
        g.beginPath(); g.ellipse(px + 8 + dx, py + 4 + dy, rx, ry, rot + sway, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.stroke();
      }
      blob(g, px + 3.5, py + 1, 1.3, 1.3, '#ff4f8b'); blob(g, px + 12.5, py + 2.5, 1.3, 1.3, '#ffd23f');
      g.beginPath(); g.moveTo(px + 3, py + 6.5); g.lineTo(px + 13, py + 6.5); g.lineTo(px + 11.6, py + 15); g.lineTo(px + 4.4, py + 15); g.closePath();
      g.fillStyle = '#ff8a1f'; g.fill(); g.stroke(); flat(3.8, 8, 8.4, 1.4, 0.6, '#ffd23f');
      break;
    }
    case 'radio': {
      box(1, 4, 14, 3.5, 1.5, '#c87a3c'); box(2.2, 7, 2, 8, 1, '#9a5524'); box(11.8, 7, 2, 8, 1, '#9a5524');
      box(3, -4.5, 10, 8.5, 2.5, '#ff4f8b');
      blob(g, px + 6, py, 2.2, 2.2, '#2a2340'); blob(g, px + 6, py, 0.9, 0.9, '#ff9ac0', null);
      flat(9, -2.5, 3, 1.2, 0.6, '#ffd23f'); flat(9, -0.2, 3, 1.2, 0.6, '#fff');
      g.beginPath(); g.moveTo(px + 11.5, py - 4.5); g.lineTo(px + 13, py - 9); g.stroke();
      for (let i = 0; i < 2; i++) { const k = (t * 0.7 + i * 0.5) % 1; g.globalAlpha = 1 - k; g.fillStyle = i ? '#8b5cf6' : '#3d7bff'; g.font = `700 ${5 + k * 2}px ${FONT_UI}`; g.textAlign = 'center'; g.fillText('♪', px + 12 + i * 3 + Math.sin(k * 6) * 2, py - 6 - k * 10); }
      g.globalAlpha = 1;
      break;
    }
    case 'sofa': {
      box(0, 0, 16, 9, 3.5, '#8b5cf6');
      box(0.5, 6, 15, 7.5, 3, '#a07cff');
      box(-0.5, 3, 3.5, 10, 1.8, '#6a3fd0'); box(13, 3, 3.5, 10, 1.8, '#6a3fd0');
      blob(g, px + 8, py + 4.5, 2, 2, '#ffd23f');
      flat(3, 1, 10, 1.2, 0.6, 'rgba(255,255,255,.35)');
      break;
    }
    case 'arcade': {
      const ready = Date.now() >= (world.arcadeReadyAt || 0);
      box(2, -11, 12, 26, 3, '#3d7bff');
      flat(2.8, -10.2, 10.4, 2.5, 1.2, '#ffd23f');
      box(4, -7, 8, 7, 1.5, '#2a2340');
      flat(4.8, -6.2, 6.4, 5.4, 1, ready ? ['#2ec866', '#ff4f8b', '#ffd23f'][Math.floor(t * 3) % 3] : '#3a4660');
      if (ready) blob(g, px + 6 + (Math.floor(t * 4) % 4), py - 3.5, 0.7, 0.7, '#fff', null);
      box(2.5, 1, 11, 4.2, 1.5, '#1fc8e3');
      g.beginPath(); g.moveTo(px + 5.5, py + 2.6); g.lineTo(px + 5.5, py - 0.4); g.stroke(); blob(g, px + 5.5, py - 0.6, 1.1, 1.1, '#ff4545');
      blob(g, px + 9.5, py + 3, 0.8, 0.8, '#ff4545'); blob(g, px + 11.5, py + 3, 0.8, 0.8, '#ffd23f');
      break;
    }
    case 'water': {
      box(4, -9, 8, 8.5, 3, '#7ad0ff');
      flat(5.5, -7.5, 1.6, 5, 0.8, 'rgba(255,255,255,.6)');
      box(4.5, -1, 7, 16, 2, '#eef0fa');
      blob(g, px + 6.5, py + 2.5, 0.9, 0.9, '#3d7bff'); blob(g, px + 9.5, py + 2.5, 0.9, 0.9, '#ff4545');
      const k = (t * 0.6) % 1; g.globalAlpha = 1 - k; blob(g, px + 8, py - 3 - k * 4, 0.8 + k, 0.8 + k, '#fff', 'rgba(61,123,255,.5)'); g.globalAlpha = 1;
      break;
    }
    case 'coffeepro': {
      box(0, 2, 16, 13, 2.5, '#e6e8f2'); flat(1, 11, 14, 3, 1.2, '#b8bed4');
      box(2, -8, 12, 11, 3, '#c8ccd8'); flat(2.8, -7.2, 10.4, 2.5, 1.2, '#ff8a1f');
      blob(g, px + 5, py - 3, 1.2, 1.2, '#ff4545');
      box(7, -3.5, 4, 3.5, 1, '#2a2340');
      box(7, 0.6, 4, 3, 1, '#fff');
      for (let i = 0; i < 2; i++) { const k = (t * 0.8 + i * 0.5) % 1; g.globalAlpha = 0.7 * (1 - k); blob(g, px + 9 + Math.sin(t * 3 + i) * 1.2, py - 1 - k * 7, 0.8 + k, 0.8 + k, '#fff', null); }
      g.globalAlpha = 1;
      break;
    }
    case 'aquarium': {
      box(0, 3, 16, 12, 2, '#8a4a28');
      box(0, -9, 16, 13, 3, '#1fc8e3');
      flat(1, -8, 14, 2.4, 1.2, 'rgba(255,255,255,.45)');
      flat(1, 1.5, 14, 2, 1, '#ffe48a');
      g.strokeStyle = '#2ec866'; g.lineWidth = 1;
      for (const x of [3.5, 5]) { g.beginPath(); g.moveTo(px + x, py + 2); g.quadraticCurveTo(px + x + Math.sin(t * 2 + x) * 1.5, py - 2, px + x, py - 5); g.stroke(); }
      g.strokeStyle = OUTLINE; g.lineWidth = 0.8;
      const fish = (fx, fy, col, dirR) => { blob(g, fx, fy, 1.8, 1.1, col, null); g.fillStyle = col; g.beginPath(); g.moveTo(fx + (dirR ? -1.5 : 1.5), fy); g.lineTo(fx + (dirR ? -3 : 3), fy - 1.1); g.lineTo(fx + (dirR ? -3 : 3), fy + 1.1); g.closePath(); g.fill(); };
      const f1 = px + 8 + Math.sin(t * 1.3) * 4, f2 = px + 8 + Math.sin(t * 0.9 + 2) * 4.5;
      fish(f1, py - 4.5, '#ff8a1f', Math.cos(t * 1.3) > 0);
      fish(f2, py - 1, '#ffd23f', Math.cos(t * 0.9 + 2) > 0);
      const k = (t * 0.5) % 1; g.globalAlpha = 1 - k; blob(g, px + 11, py - 2 - k * 6, 0.6, 0.6, null, '#fff'); g.globalAlpha = 1;
      break;
    }
    case 'trophy': {
      box(0, -11, 16, 26, 2.5, '#8a4a28');
      flat(1.5, -9.5, 13, 10.5, 1.5, '#c8ecff'); flat(1.5, 2, 13, 11, 1.5, '#c8ecff');
      const cup = (cx, cy, s) => {
        g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(cx - 2 * s, cy - 2 * s); g.lineTo(cx + 2 * s, cy - 2 * s); g.quadraticCurveTo(cx + 2 * s, cy + 1.5 * s, cx, cy + 1.5 * s); g.quadraticCurveTo(cx - 2 * s, cy + 1.5 * s, cx - 2 * s, cy - 2 * s); g.fill(); g.stroke();
        g.fillRect(cx - 0.5 * s, cy + 1.5 * s, s, 1.2 * s); flat(cx - px - 1.5 * s, cy - py + 2.5 * s, 3 * s, 0.9 * s, 0.4, '#ffd23f');
      };
      cup(px + 5, py - 5, 0.9); cup(px + 11, py - 5.5, 1.1);
      [['#ff4545', 4], ['#3d7bff', 8], ['#2ec866', 12]].forEach(([col, x]) => { flat(x - 1.2, 5, 2.4, 4, 0.6, col); });
      if (Math.floor(t * 1.5) % 4 === 0) blob(g, px + 12, py - 7, 0.8, 0.8, '#fff', null);
      break;
    }
  }
}

// ---------- Máquina recreativa ----------
function playArcade() {
  const now = Date.now();
  if (now < (world.arcadeReadyAt || 0)) {
    toast(`🕹️ Alguien está jugando… vuelve en ${Math.ceil((world.arcadeReadyAt - now) / 1000)} s`, 'warn');
    return;
  }
  world.arcadeReadyAt = now + 90000;
  S.stats.arcade = (S.stats.arcade || 0) + 1;
  const xp = XP_ARCADE * xpMult();
  addXP(xp);
  sfx('level');
  const d = (world.decor || []).find(x => x.id === 'arcade');
  if (d) {
    const [cx, cy] = worldToClient(d.tx * TILE + 8, d.ty * TILE - 12);
    floater(cx, cy, `🕹️ +${fmt(xp)} XP`, true);
  }
  toast(`🕹️ ¡Nuevo récord! Desconectar un rato te inspira: +${fmt(xp)} XP`, 'level');
}

// ---------- Ganchos para el mundo ----------
function extraInteractables(list) {
  const a = (world.decor || []).find(d => d.id === 'arcade');
  if (a) {
    const left = Math.ceil(((world.arcadeReadyAt || 0) - Date.now()) / 1000);
    list.push({ id: 'arcade', x: a.tx * TILE + 8, y: a.ty * TILE + 8, tx: a.tx, ty: a.ty + 1,
      label: left > 0 ? `🕹️ Recreativa ocupada… ${left} s` : '🕹️ Echar una partida (+XP)',
      act: playArcade, hit: (tx, ty) => tx === a.tx && (ty === a.ty || ty === a.ty - 1) });
  }
}

function extraWorldItems(items) {
  for (const d of world.decor || []) items.push({ y: d.ty * TILE + 14, draw: () => {
    const fx = world.decorFx[d.id];
    if (!fx) { drawDecor(d.id, d.tx, d.ty); return; }
    // recién comprado: cae del techo y rebota
    const k = 1 - fx, h = Math.abs(Math.cos(k * Math.PI * 1.5)) * (1 - k) * 34, x = d.tx * TILE + 8, y = d.ty * TILE + 14, s = 1 + Math.sin(k * 14) * 0.12 * fx;
    wctx.save(); wctx.translate(x, y - h); wctx.scale(2 - s, s); wctx.translate(-x, -y);
    drawDecor(d.id, d.tx, d.ty);
    wctx.restore();
  } });
}

// ---------- Logros nuevos ----------
ACHIEVEMENTS.push(
  { id: 'decor1',   icon: '🪴', name: 'Hogar, dulce oficina',   desc: 'Compra tu primer mueble.',                check: s => Object.keys(s.decor || {}).length >= 1 },
  { id: 'decorAll', icon: '🛋️', name: 'Interiorista',           desc: 'Ten todo el mobiliario a la vez.',        check: s => DECOR.every(d => s.decor && s.decor[d.id]) },
  { id: 'arcade10', icon: '🕹️', name: 'Récord de la oficina',   desc: 'Juega 10 partidas en la recreativa.',     check: s => (s.stats.arcade || 0) >= 10 },
);

// ---------- Flechas en el borde cuando algo importante queda fuera de la vista ----------
function edgePointers() {
  const targets = [];
  if (world.printer.jam && !autoOn('print')) targets.push({ x: world.printer.tx * TILE + 8, y: TILE + 6, col: '#ff5c5c' });
  if (!autoOn('help')) { const n = world.npcs.find(n => n.help); if (n) targets.push({ x: n.x, y: n.y - 10, col: '#ffffff' }); }
  const t = world.time;
  for (const g of targets) {
    const sx = g.x - world.cam.x, sy = g.y - world.cam.y;
    const m = 10;
    if (sx >= 0 && sx <= VIEW_W && sy >= 0 && sy <= VIEW_H) continue;
    const cx = Math.max(m, Math.min(VIEW_W - m, sx)), cy = Math.max(m, Math.min(VIEW_H - m, sy));
    const ang = Math.atan2(sy - cy, sx - cx);
    const pulse = 1 + (Math.floor(t * 4) % 2);
    wctx.save();
    wctx.translate(Math.round(cx), Math.round(cy));
    wctx.rotate(ang);
    wctx.fillStyle = '#1b1b2a';
    wctx.beginPath(); wctx.moveTo(8 + pulse, 0); wctx.lineTo(-5, -7); wctx.lineTo(-5, 7); wctx.closePath(); wctx.fill();
    wctx.fillStyle = g.col;
    wctx.beginPath(); wctx.moveTo(5 + pulse, 0); wctx.lineTo(-3, -4); wctx.lineTo(-3, 4); wctx.closePath(); wctx.fill();
    wctx.restore();
  }
}

// Clic en el aviso de abajo: ir directamente a lo que importa
function promptGo() {
  if (storyBusy()) return;
  if (world.promptAct) { world.promptAct(); return; }
  if (world.printer.jam && !autoOn('print')) { goTo(world.printer.tx, 2, fixPrinter); return; }
  if (!world.player.seated && world.focus) { world.focus.act(); return; } // tocar el aviso = pulsar E
  if (!world.player.seated) { const d0 = world.desks[0]; goTo(d0.x, d0.cy + 1, sitDown); }
}
