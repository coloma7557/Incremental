/* ============================================================
   OFICINA INCREMENTAL — acciones, guardado y bucle principal
   ============================================================ */
'use strict';


// ---------- Ganar recursos ----------
// xp: experiencia por la ACCIÓN (3 por ciclo, 5 por papel…), no por el dinero: así no hay
// una bola de nieve de niveles. manual: cuenta como «lo haces tú» en el reparto.
function addPT(pt, xp = 0, manual = xp > 0) {
  if (pt <= 0) return;
  const earned = pt * valuePerPT();
  S.money += earned;
  S.stats.runEarned += earned;
  S.stats.lifetimeEarned += earned;
  S.stats.totalPT += pt;
  if (xp) addXP(xp * xpMult());
  if (manual) noteManual(earned);
}

function addXP(xp) {
  S.xp += xp;
  let leveled = 0;
  while (S.xp >= xpNeeded(S.level)) {
    S.xp -= xpNeeded(S.level);
    S.level++;
    let gain = 1;
    if (S.level % 10 === 0) gain += 2;
    if (sk('d5') && S.level % 5 === 0) gain += 1;
    S.sp += gain;
    leveled += gain;
  }
  if (leveled > 0) { sfx('level'); bump(document.querySelector('.chip-level')); }
}

// ---------- Acciones ----------
// Un ciclo de tu mesa se completa: factura. (La barra avanza en updateDesk, en world.js.)
function deskCycle() {
  const d = world.desks[0], x = d.x * TILE + 8, y = d.cy * TILE + 8;
  let pt = clickPT() * DESK_UNITS * comboMult();
  const crit = Math.random() < critChance();
  if (crit) { pt *= critMult(); S.stats.crits++; }
  S.stats.cycles = (S.stats.cycles || 0) + 1;
  addPT(pt, DESK_XP, true);
  feverAdd(DESK_FEVER);
  world.player.squash = 1;          // la mesa y el gato dan un botecito
  const [cx, cy] = worldToClient(x, y - 20);
  if (crit || Math.random() < 1 / deskSpeed()) floater(cx, cy, (crit ? `¡CRÍTICO x${critMult()}! ` : '') + '+' + money(pt * valuePerPT()), crit, combo.n);
  if (crit) sfx('crit'); else if (world.player.seated) sfx('type', { pitch: combo.n / COMBO_MAX });
  cycleFX(x, y - 14, crit);
}
// Acelerón: una tecla o un toque en tu mesa. Aporrear no sirve de nada: hay que esperar a que se recargue.
function pushWork() {
  const now = Date.now();
  if (!world.player.seated || storyBusy() || now < world.pushReady) return;
  world.pushUntil = now + pushSecs() * 1000;
  world.pushReady = now + pushCooldown() * 1000;
  S.stats.pushes = (S.stats.pushes || 0) + 1;
  comboHit(8);
  feverAdd(PUSH_FEVER);
  sfx('event');
  spawnSparks(world.player.x, world.player.y - 14, 12, true);
}

function hire(id, quiet = false) {
  const w = WORKERS[0];
  if (freeDesks() <= 0) { if (!quiet) toast('🪑 No quedan mesas libres: amplía la oficina.', 'warn'); return; }
  const cost = workerCost(w);
  if (S.money < cost) return;
  S.money -= cost;
  addCats(w.id, 1);
  S.hired[w.id] = hiredOf(w.id) + 1;
  S.stats.hired = (S.stats.hired || 0) + 1;
  officeDirty = true;
  if (quiet) return;
  bump(workerRows[w.id]);
  sfx('buy');
}

function buyUpgrade(id) {
  const u = UPGRADES.find(x => x.id === id);
  if (!u || !upgOpen(u)) return;
  const cost = upgradeCost(u);
  if (S.money < cost) return;
  const before = mps();
  S.money -= cost;
  S.upgrades[id] = upgLvl(id) + 1;
  sfx('buy');
  if (u.tree) treeBurst(u, gainText(before, mps()));
  if (u.tab === 'bots') officeDirty = true;
  if (u.type === 'auto') {
    if (!S.auto) S.auto = {};
    S.auto[u.key] = true;
    banner(`🤖 ¡${u.name.toUpperCase()}!`, 'office', u.relief);
    sfx('level');
    renderWorkers(true);
  }
  renderUpgrades(true);
}

// ---------- Automatización ----------
const autoOn = key => { const a = AUTOMATIONS.find(x => x.key === key); return !!a && hasUpg(a.id) && (S.auto || {})[key] !== false; };
let autoNext = 0;
function autoTick(now) {
  if (now < autoNext || storyBusy() || dialogOpen()) return;
  autoNext = now + 1500;
  let did = false;
  if (autoOn('hire') && freeDesks() > 0 && workerCost(WORKERS[0]) <= S.money * 0.15) { hire('gato', true); did = true; }
  if (autoOn('upg')) {
    for (const u of UPGRADES) {
      if (u.tab !== 'team' || !upgOpen(u)) continue;
      const c = upgradeCost(u);
      if (c <= S.money * 0.1) { S.money -= c; S.upgrades[u.id] = upgLvl(u.id) + 1; did = true; }
    }
    if (did) renderUpgrades(true);
  }
  if (did) renderWorkers();
}

// Ampliar: se abre la siguiente zona de la misma sala
function moveOffice(i) {
  if (i !== S.office + 1) return;
  const cost = officeCost(i);
  if (S.money < cost) return;
  S.money -= cost;
  S.office = i;
  S.stats.zoneAt = S.stats.playTime;
  officeDirty = true;
  sfx('level');
  world.reveal = { i, t: 1 };
  syncWorld();
  setTimeout(() => officeCelebration(i), 2300);   // primero se abre la pantalla y se retira la lona
  renderOffices(true);
  renderDecor(true);
  renderWorkers(true);
  save();
}

function skillState(s) {
  const lvl = sk(s.id);
  if (lvl >= s.max) return 'maxed';
  const unlocked = s.req.every(r => sk(r) > 0);
  if (!unlocked) return 'locked';
  return S.sp >= s.cost ? 'affordable' : 'available';
}

function learnSkill(id) {
  const s = SKILLS.find(x => x.id === id);
  if (skillState(s) !== 'affordable') return;
  const before = mps();
  S.sp -= s.cost;
  S.skills[id] = sk(id) + 1;
  sfx('level');
  if (id === 'd2') officeDirty = true;
  // celebración: el nodo estalla y se descubren los siguientes
  const node = skillNodes[id];
  if (node) { node.classList.remove('burst'); void node.offsetWidth; node.classList.add('burst'); setTimeout(() => node.classList.remove('burst'), 900); }
  const revealed = SKILLS.filter(x => x.req.includes(id) && sk(id) === 1);
  const after = mps();
  const g = gainText(before, after);
  toast(`${s.icon} ${s.name} (${sk(id)}/${s.max})${g ? ' · ' + g : ''}${revealed.length ? ` · 🔍 ¡${revealed.length} habilidad${revealed.length > 1 ? 'es' : ''} descubierta${revealed.length > 1 ? 's' : ''}!` : ''}`, 'level');
  if (after > before * 1.0001) gainPop(before, after);
  const box = $('#drawer-gain');
  if (box) {
    box.innerHTML = pix(`${catIcon(s.id, s.icon)} <b>${s.name}</b> ${g ? '· ' + g : '· ¡aprendida!'}`);
    box.classList.remove('show'); void box.offsetWidth; box.classList.add('show');
  }
  renderSkills();
}

// ---------- Logros ----------
function checkAchievements() {
  for (const a of ACHIEVEMENTS) {
    if (!S.achievements[a.id] && a.check(S)) {
      S.achievements[a.id] = Date.now();
      toast(`🏆 ${a.name}`, 'gold');
      renderAchievements();
    }
  }
}

// ---------- Guardado ----------
function save(silent = true) {
  S.lastSave = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    if (!silent) toast('💾 Partida guardada');
  } catch (e) { console.error(e); }
}

function load() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return false;
  try { S = mergeState(JSON.parse(raw)); return true; }
  catch (e) { console.error(e); return false; }
}

// Nada avanza si no estás jugando: sin ganancias mientras estás fuera.
function applyOffline() {
  S.lastSave = Date.now();
}

// ---------- Bucle principal ----------
let lastTick = Date.now();
function tick() {
  if (paused || document.hidden) { lastTick = Date.now(); return; }   // pestaña oculta = juego en pausa
  const now = Date.now();
  const dt = Math.min((now - lastTick) / 1000, 5);
  lastTick = now;
  S.stats.playTime += dt;

  addPT(staffPTps() * dt);
  world.distracted = distractedByType();

  checkAchievements();
  autoTick(now);
  checkUnlocks();
  renderNextUnlock();
  storyTick();
  renderQuest();
  applyHints();
  renderTop();
  renderLoad();
  renderActiveTab();
  renderOfficeGrid();
}

// ---------- Inicio ----------
function init() {
  pixelizeStatic(document.body);
  hasSave = load();
  checkUnlocks(true);
  buildSkillTree();
  bindUI();
  initWorld();
  officeDirty = false;
  renderAll();
  setMuted(S.muted, true);
  bindMenu();
  showMenu('main');   // el juego espera en la pantalla de título
}

