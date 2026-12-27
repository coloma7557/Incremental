/* ============================================================
   PROGRESIÓN: desbloqueos, impacto de cada compra, racha de
   tareas y efectos de tu mesa
   ============================================================ */
'use strict';

// ---------- Producción en € por segundo y previsiones ----------
const mps = () => totalPTps() * valuePerPT();
const cycleValue = () => clickPT() * DESK_UNITS * valuePerPT();   // € de cada ciclo de tu mesa

// Calcula cómo quedaría la producción si se aplicara un cambio (sin aplicarlo)
function preview(mut, fn = mps) {
  const real = S;
  S = JSON.parse(JSON.stringify(real));
  try { mut(S); return fn(); } finally { S = real; }
}
function gainText(before, after) {
  const d = after - before;
  if (!(d > 0)) return '';
  if (before <= 0) return `+${money(d)}/s`;
  const p = d / before * 100;
  const pct = p >= 1000 ? fmt(p, 0) : p >= 10 ? Math.round(p) : p >= 1 ? p.toFixed(1).replace('.', ',') : p >= 0.1 ? p.toFixed(1).replace('.', ',') : '';
  return `+${money(d)}/s${pct ? ` (+${pct}%)` : ''}`;
}

// Al comprar algo que sube la producción: lo celebramos encima del contador
function gainPop(before, after) {
  const box = $('.stat.money');
  if (!box || skillsOpen()) return;   // dentro del árbol ya lo dice el propio árbol
  const r = box.getBoundingClientRect();
  const f = el('div', 'gainpop', gainText(before, after) || '');
  if (!f.textContent) return;
  f.style.left = (r.left + r.width / 2) + 'px';
  f.style.top = (r.bottom + 6) + 'px';
  if (before > 0 && after / before >= 1.5) { f.classList.add('huge'); flash('#7dff9a'); }
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1600);
  bump(box);
}
function withGain(fn) {
  return function (...args) {
    const b = mps();
    const r = fn.apply(this, args);
    const a = mps();
    if (a > b * 1.0001) gainPop(b, a);
    return r;
  };
}
// las compras que suben la producción enseñan cuánto
hire = withGain(hire);
buyUpgrade = withGain(buyUpgrade);
buyDecor = withGain(buyDecor);

// Previsiones recalculadas como mucho 3 veces por segundo
let previewAt = 0;
const previewDue = () => Date.now() - previewAt > 330;
let previewTick = true;

// ---------- Desbloqueos progresivos de la interfaz ----------
const UNLOCKS = [
  { id: 'staff',        sel: '[data-tab=staff]',        icon: '👥', name: 'Personal',
    cond: () => S.stats.runEarned >= 15 || totalWorkers() > 0,
    goal: () => `Factura 15 € (${money(Math.min(15, S.stats.runEarned))})`, prog: () => S.stats.runEarned / 15,
    also: '#team-btn',
    text: 'Ya puedes contratar gatos. Mejóralos a todos en el árbol 😺 (tecla J).' },
  { id: 'skills',       sel: '#skills-btn',             icon: '🐾', name: 'Habilidades',
    cond: () => S.level >= 2 || skillCountOf(S) > 0,
    goal: () => 'Sube al nivel 2', prog: () => S.level >= 2 ? 1 : S.xp / xpNeeded(1),
    text: 'Cada nivel te da puntos para mejorar a tu gato (tecla H).' },
  { id: 'office',       sel: '[data-tab=office]',       icon: '🏢', name: 'Ampliar',
    cond: () => S.office > 0 || S.stats.runEarned >= 250 || S.story.chapter >= 3,
    goal: () => `Factura 250 € (${money(Math.min(250, S.stats.runEarned))})`, prog: () => S.stats.runEarned / 250,
    also: '[data-tab=decor]',
    text: 'Amplía la oficina: pulsa 🧱 cuando tengas el dinero.' },
  { id: 'achievements', sel: '[data-tab=achievements]', icon: '🏆', name: 'Logros',
    cond: () => achCount() >= 3, goal: () => `Consigue 3 logros (${Math.min(3, achCount())}/3)`, prog: () => achCount() / 3,
    text: 'Cada logro da producción extra para siempre.' },
  { id: 'stats',        sel: '[data-tab=stats]',        icon: '📊', name: 'Datos',
    cond: () => hiredTotal() >= 5,
    goal: () => `Contrata 5 gatos (${Math.min(5, hiredTotal())}/5)`, prog: () => hiredTotal() / 5,
    text: 'Todas las cifras de tu empresa.' },
];
const isUnlocked = id => !!(S.unlocked && S.unlocked[id]);

let unlockCooldown = 0;
function checkUnlocks(silent = false) {
  S.unlocked = S.unlocked || {};
  let changed = false;
  for (const u of UNLOCKS) {
    if (isUnlocked(u.id) || !u.cond()) continue;
    // de uno en uno, para que cada desbloqueo se luzca
    if (!silent && Date.now() < unlockCooldown) break;
    S.unlocked[u.id] = true;
    changed = true;
    if (silent) continue;
    unlockCooldown = Date.now() + 3500;
    sfx('level');
    banner(`🔓 ¡${u.name.toUpperCase()}!`, 'office', u.text);
    const node = $(u.sel);
    for (const n of [node, u.also && $(u.also)]) if (n) { n.classList.add('just-unlocked'); setTimeout(() => n.classList.remove('just-unlocked'), 8000); }
    if (u.id === 'staff' && activeTab !== 'staff') setTimeout(() => $('[data-tab=staff]').click(), 600);
    break;
  }
  if (changed || silent) applyUnlocks();
}

function applyUnlocks() {
  for (const u of UNLOCKS) {
    const node = $(u.sel);
    if (node) toggle(node, 'lockhide', !isUnlocked(u.id));
    if (u.also && $(u.also)) toggle($(u.also), 'lockhide', !isUnlocked(u.id));
  }
  // si la pestaña activa aún está bloqueada, enseñamos el panel de «aún no»
  const tabBtn = $(`[data-tab=${activeTab}]`);
  const lockedNow = tabBtn && tabBtn.classList.contains('lockhide');
  toggle($('#tab-locked'), 'active', lockedNow);
  if (lockedNow) document.querySelectorAll('.tab-panel').forEach(p => { if (p.id !== 'tab-locked') p.classList.remove('active'); });
  else if (!document.querySelector('.tab-panel.active')) $('#tab-' + activeTab).classList.add('active');
}

// Barra «Próximo desbloqueo»
function renderNextUnlock() {
  const box = $('#unlock-next');
  const u = UNLOCKS.find(x => !isUnlocked(x.id));
  toggle(box, 'hidden', !u);
  if (!u) return;
  setHTML(box.querySelector('.un-text'), `🔓 <b>Próximo:</b> ${u.icon} ${u.name} · ${u.goal()}`);
  box.querySelector('.un-bar i').style.width = Math.max(0, Math.min(100, u.prog() * 100)).toFixed(1) + '%';
  const lockText = $('#tab-locked .tl-goal');
  if (lockText) setHTML(lockText, `${u.icon} <b>${u.name}</b>: ${u.goal()}`);
}

// ---------- Racha ----------
// Sube solo al resolver tareas (el acelerón no cuenta); multiplica lo que factura cada ciclo de tu mesa
const COMBO_MAX = 50;
const combo = { n: 0, last: 0 };
function comboHit(k = 1) {
  combo.n = Math.min(COMBO_MAX, combo.n + k);
  combo.last = performance.now();
  if (combo.n > (S.stats.bestCombo || 0)) S.stats.bestCombo = Math.floor(combo.n);
}
const comboMult = () => 1 + Math.floor(combo.n) * 0.02 + (combo.n >= COMBO_MAX ? 0.5 : 0); // hasta x2,5
function comboFrame(dt) {
  feverFrame(dt);
  splitFrame(dt);
  updateSparks(dt);
  heatFrame();
  applyTheme();
  cycleFrame(dt);
  if (combo.n > 0 && performance.now() - combo.last > 6000) combo.n = Math.max(0, combo.n - dt * comboDecay() / 15);
  const box = $('#combo');
  if (!box) return;
  const show = combo.n >= 10;
  toggle(box, 'hidden', !show);
  if (!show) return;
  const lvl = combo.n >= COMBO_MAX ? 3 : combo.n >= 30 ? 2 : combo.n >= 12 ? 1 : 0;
  box.className = 'combo lvl' + lvl;
  setText(box.querySelector('.cb-mult'), 'x' + comboMult().toFixed(2).replace('.', ','));
  setText(box.querySelector('.cb-label'), lvl === 3 ? '¡EN LLAMAS!' : lvl === 2 ? '¡IMPARABLE!' : 'RACHA');
  box.querySelector('.cb-bar i').style.width = (combo.n / COMBO_MAX * 100).toFixed(1) + '%';
}
// ---------- Árbol de habilidades: previsión de efectos ----------
function skillPreviewRows(s) {
  const mut = st => { st.skills[s.id] = (st.skills[s.id] || 0) + 1; };
  const rows = [];
  const add = (icon, label, b, a, f) => { if (Math.abs(a - b) > Math.max(1e-9, Math.abs(b) * 1e-4)) rows.push({ icon, label, b: f(b), a: f(a), pct: b > 0 ? Math.round((a / b - 1) * 100) : null }); };
  add('💶', 'Producción', mps(), preview(mut), v => money(v) + '/s');
  add('🪑', 'Cada ciclo', cycleValue(), preview(mut, cycleValue), money);
  add('⏱️', 'Ciclo', deskSpeed(), preview(mut, deskSpeed), v => fmt(DESK_SECS / v, 2) + ' s');
  add('⚡', 'Acelerón', pushSecs(), preview(mut, pushSecs), v => v + ' s');
  add('🔋', 'Recarga', 1 / pushCooldown(), preview(mut, () => 1 / pushCooldown()), v => fmt(1 / v) + ' s');
  add('🧹', 'Tus tareas', taskBonus(), preview(mut, taskBonus), v => 'x' + fmt(v, 2));
  add('🏃', 'Velocidad', playerSpeedMult(), preview(mut, playerSpeedMult), v => 'x' + fmt(v, 2));
  add('🔥', 'Recarga de fiebre', feverFill(), preview(mut, feverFill), v => 'x' + fmt(v / FEVER_FILL, 2));
  add('🔥', 'Fiebre', feverSecs(), preview(mut, feverSecs), v => v + ' s');
  add('🧠', 'Experiencia', xpMult(), preview(mut, xpMult), v => 'x' + fmt(v, 2));
  add('🪑', 'Mesas', capacity(), preview(mut, capacity), v => fmt(v));
  add('🎯', 'Críticos', critChance(), preview(mut, critChance), v => Math.round(v * 100) + '%');
  add('🏷️', 'Precios', costDiscount(), preview(mut, costDiscount), v => Math.round(v * 100) + '%');
  add('🤝', 'Coste de contratar', hireDiscount(), preview(mut, hireDiscount), v => Math.round(v * 100) + '%');
  return rows;
}

ACHIEVEMENTS.push(
  { id: 'combo25', icon: '🔥', name: 'Zarpas de fuego', desc: 'Encadena una racha de 25 resolviendo tareas.', check: s => (s.stats.bestCombo || 0) >= 25 },
  { id: 'combo50', icon: '☄️', name: '¡En llamas!',    desc: 'Llega a la racha máxima.',  check: s => (s.stats.bestCombo || 0) >= COMBO_MAX },
);

// ---------- Barras de ciclo de cada perfil (se llenan y «cobran») ----------
const cyclePhase = {};
function cycleFrame(dt) {
  if (paused) return;
  const visible = activeTab === 'staff' && !skillsOpen();
  const vpt = valuePerPT();
  for (const w of WORKERS) {
    const row = workerRows[w.id];
    if (!row) continue;
    const n = owned(w.id);
    const bar = row.querySelector('.w-cycle');
    if (!n) { if (visible && !bar.classList.contains('idle')) bar.classList.add('idle'); continue; }
    const per = 3;
    let ph = (cyclePhase[w.id] || 0) + dt / per;
    if (ph >= 1) {
      ph -= Math.floor(ph);
    }
    cyclePhase[w.id] = ph;
    if (visible) {
      bar.classList.remove('idle');
      bar.firstChild.style.width = (ph * 100).toFixed(1) + '%';
    }
  }
}

// ---------- Interfaz viva: el color cambia con cada ampliación y se calienta con la racha ----------
const OFFICE_THEMES = [
  ['#ff7a59', '#ff4f8b', '#7b5cff'],   // atardecer
  ['#20c9a6', '#3d9bff', '#7b5cff'],   // menta
  ['#ffb02e', '#ff6f61', '#ff4f8b'],   // mango
  ['#ff4f8b', '#b44dff', '#5b6cff'],   // neón
  ['#1fc8e3', '#3d7bff', '#6a3fd8'],   // océano
  ['#ff9a3c', '#ff5f6d', '#a83279'],   // fuego
  ['#5b8cff', '#8b5cf6', '#ff4f8b'],   // noche
  ['#4cd964', '#1fc8e3', '#3d7bff'],   // verde
];
let themeOffice = -1;
function applyTheme() {
  if (themeOffice === S.office) return;
  themeOffice = S.office;
  const [a, b, c] = OFFICE_THEMES[S.office] || OFFICE_THEMES[0];
  const r = document.documentElement.style;
  r.setProperty('--theme-a', a); r.setProperty('--theme-b', b); r.setProperty('--theme-c', c);
}
let heatShown = -1;
function heatFrame() {
  const h = Math.round(Math.min(1, combo.n / COMBO_MAX) * 50) / 50;
  if (h === heatShown) return;
  heatShown = h;
  document.documentElement.style.setProperty('--heat', h);
  document.body.classList.toggle('hot', h >= 0.6);
}

// chispas en la oficina (se dibujan en el lienzo)
const sparks = [];
const SPARK_COLS = ['#ffd23f', '#ff4f8b', '#2ec866', '#3d7bff', '#ff8a1f', '#ffffff'];
function spawnSparks(x, y, n, big) {
  const k = Math.min(1, 2.4 / (world.zoom || 2.4));   // con mucho zoom, que no salgan disparadas fuera de la oficina
  for (let i = 0; i < n && sparks.length < 160; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
    const v = ((big ? 70 : 40) + Math.random() * (big ? 80 : 40)) * k;
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4,
      r: (big ? 1.6 : 1) + Math.random(), col: SPARK_COLS[(Math.random() * SPARK_COLS.length) | 0] });
  }
}
function updateSparks(dt) {
  for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 160 * dt; s.life -= dt; }
  for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) sparks.splice(i, 1);
}
// monedas que saltan de tu mesa en cada ciclo
function spawnCoins(x, y, n) {
  for (let i = 0; i < n && sparks.length < 160; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6, v = 50 + Math.random() * 50;
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7, r: 1.9, col: '#ffd23f', coin: true });
  }
}
function drawSparks() {
  const g = wctx;
  for (const s of sparks) {
    g.globalAlpha = Math.min(1, s.life * 3);
    g.fillStyle = s.col;
    if (s.coin) { // moneda que gira
      const w = Math.abs(Math.cos(s.life * 14)) * s.r + 0.3;
      g.beginPath(); g.ellipse(s.x, s.y, w, s.r, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#c88a00'; g.lineWidth = 0.4; g.stroke();
    } else { g.beginPath(); g.arc(s.x, s.y, s.r, 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
}

// efecto de cada ciclo: chispas y monedas, contador que salta, temblor en los críticos
let lastBump = 0;
function cycleFX(x, y, crit) {
  const mul = feverActive() ? 2 : 1;
  spawnSparks(x, y, (crit ? 22 : 5) * mul, crit);
  spawnCoins(x, y - 2, (crit ? 6 : 3) * mul);
  const now = performance.now();
  if (now - lastBump > 140) { lastBump = now; bump($('.stat.money')); }
  if (crit) {
    // micro-temblor de pantalla (~150 ms)
    const vp = document.body;
    vp.classList.remove('shake'); void vp.offsetWidth; vp.classList.add('shake');
    clearTimeout(vp._shk); vp._shk = setTimeout(() => vp.classList.remove('shake'), 160);
    flash('#ffd23f');
  }
}
function flash(col) {
  const f = $('#flash');
  if (!f) return;
  f.style.background = col;
  f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
}

// tocar el propio cuadro de diálogo también lo hace avanzar (en móvil tapa casi toda la oficina)
$('#dialog').addEventListener('click', e => { if (!e.target.closest('button') && dialogOpen()) advanceDialog(); });
