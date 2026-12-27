/* ============================================================
   ECONOMÍA Y ESTADO — números puros, sin tocar la interfaz:
   estado de la partida, formatos, multiplicadores y costes.
   ============================================================ */
'use strict';

const SAVE_KEY = 'oficina-incremental-save-v1';
const TICK_MS = 100;
const CLICK_BASE = 0.2;        // valor base de tu trabajo: un ciclo de tu mesa vale DESK_UNITS veces esto
const CRIT_MULT = 5;          // un golpe crítico vale x5 (x8 con «Café cargado»)
const FEVER_MULT = 3;         // el modo fiebre triplica toda la producción

// ---------- Tu mesa dorada: trabaja por ciclos (una barra que se llena y factura sola) ----------
const DESK_SECS = 4;           // segundos que tarda un ciclo al empezar
const DESK_UNITS = 4;          // cuánto vale cada ciclo
const DESK_XP = 3;             // experiencia por ciclo
const PUSH_MULT = 4, PUSH_SECS = 4, PUSH_COOLDOWN = 12;   // acelerón (una tecla o un toque) y su recarga
const COFFEE_DESK = 1.5;       // con café tu mesa va un 50 % más rápido
// ---------- Tareas pendientes: si se acumulan, frenan toda la oficina ----------
const PAPER_MAX = 10, PAPER_FREE = 3, PAPER_SLOW = 0.05;   // a partir de 3 papeles, cada uno resta un 5 %
const JAM_SLOW = 0.2;                                      // impresora atascada: -20 %
const TASK_COMBO = 15, TASK_FEVER = 0.15, DESK_FEVER = 0.012, PUSH_FEVER = 0.04;   // racha y fiebre por tarea y por ciclo

// ---------- Estado ----------
function defaultState() {
  return {
    version: 3,
    companyName: 'Mi Empresa S.L.',
    money: 0,
    xp: 0,
    level: 1,
    sp: 0,
    office: 0,
    workers: {},
    auto: {},        // automatizaciones encendidas/apagadas (por defecto encendidas)
    names: {},       // tus gatos: names.gato = [{ u: identificador (de él sale su aspecto), name }]
    catUid: 0,
    catSeed: 1 + Math.floor(Math.random() * 2e9),   // cada partida reparte gatos distintos
    hired: {},
    upgrades: {},
    skills: {},
    achievements: {},
    decor: {},
    tips: {},        // avisos de primera vez que ya se han visto
    story: { chapter: 0, started: false, ended: false, ending: null, v: 3 },
    muted: false,
    stats: {
      cycles: 0, pushes: 0, crits: 0, runEarned: 0, lifetimeEarned: 0, totalPT: 0,
      playTime: 0, startTime: Date.now(),
    },
    lastSave: Date.now(),
  };
}

const TIP_IDS = ['hire', 'paper', 'food', 'duda', 'rest', 'jam', 'tree', 'zona'];
let S = defaultState();
let officeDirty = true;

// ---------- Formato de números ----------
// Escala española: K (miles) · M (millones) · B (billones = un millón de millones) · T (trillones)
// 40.000 M son cuarenta mil millones; 100 B son cien billones.
const SCALE = [[1e18, 'T'], [1e12, 'B'], [1e6, 'M'], [1e3, 'K']];
function fmt(n, decimals = 1) {
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n, decimals);
  if (n < 1000) {
    if (n < 100 && n % 1 !== 0) {
      return n.toLocaleString('es-ES', { maximumFractionDigits: n < 10 ? decimals : 1 });
    }
    return Math.floor(n).toLocaleString('es-ES');
  }
  if (n >= 1e24) return n.toExponential(2).replace('e+', 'e');
  const [k, suf] = SCALE.find(s => n >= s[0]);
  const v = n / k;
  // 1,2K · 45,6M · 20.000 M · 100 B
  return v.toLocaleString('es-ES', { maximumFractionDigits: v < 100 ? 1 : 0, useGrouping: 'always' }) + (n >= 1e9 ? ' ' : '') + suf;
}
const money = n => fmt(n) + ' €';
// con palabras, para las metas grandes: «20.000 millones de €», «100 billones de €»
function moneyLong(n) {
  const w = [[1e18, 'trillón', 'trillones'], [1e12, 'billón', 'billones'], [1e6, 'millón', 'millones']].find(x => n >= x[0]);
  if (!w) return money(n);
  const v = n / w[0];
  return v.toLocaleString('es-ES', { maximumFractionDigits: 1, useGrouping: 'always' }) + ' ' + (v === 1 ? w[1] : w[2]) + ' de €';
}
function fmtTime(sec) {
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h > 0) return `${h} h ${m} min`;
  if (m > 0) return `${m} min ${s} s`;
  return `${s} s`;
}

// ---------- Utilidades de estado ----------
const sk = id => S.skills[id] || 0;
const owned = id => S.workers[id] || 0;            // gatos en la oficina
const hiredOf = id => (S.hired && S.hired[id]) || 0; // gatos contratados (marca el precio del siguiente)
const upgLvl = id => +S.upgrades[id] || 0;           // nivel comprado de una mejora
const hasUpg = id => upgLvl(id) > 0;
const upgPow = u => Math.pow(u.value, upgLvl(u.id));  // lo que aporta con todos sus niveles
const totalWorkers = () => { let n = 0; for (const k in S.workers) n += S.workers[k]; return n; };
const hiredTotal = () => totalWorkersOf(S);

function addCats(id, n) { S.workers[id] = Math.max(0, owned(id) + n); syncNames(id); }

// ---------- Nombres de los gatos ----------
// Cada gato tiene un nombre (editable en el panel) que conserva siempre.
const CAT_NAMES = ['Bigotes', 'Pelusa', 'Mishi', 'Tofu', 'Luna', 'Simba', 'Nala', 'Kiwi', 'Oreo', 'Garfio', 'Canela',
  'Churro', 'Mantequilla', 'Sushi', 'Pimienta', 'Nube', 'Trufa', 'Galleta', 'Atún', 'Croqueta', 'Bolita', 'Ronroneo',
  'Zarpas', 'Copito', 'Fideo', 'Chispa', 'Mango', 'Olivia', 'Pistacho', 'Rayas', 'Salem', 'Tigre', 'Whiskas', 'Bombón',
  'Cachito', 'Dalí', 'Frida', 'Gofre', 'Lince', 'Miga', 'Nacho', 'Pompón', 'Queso', 'Rufo', 'Saturno', 'Turrón', 'Yuki'];
function namesOf(id) {
  if (!S.names) S.names = {};
  return S.names[id] || (S.names[id] = []);
}
function newCatName() {
  const used = new Set();
  for (const id in S.names || {}) for (const e of S.names[id]) used.add(e.name);
  const free = CAT_NAMES.filter(n => !used.has(n));
  if (free.length) return free[Math.floor(Math.random() * free.length)];
  return CAT_NAMES[Math.floor(Math.random() * CAT_NAMES.length)] + ' ' + (2 + Math.floor(Math.random() * 98));
}
// deja tantos nombres como gatos haya (los nuevos reciben uno al azar)
function syncNames(id) {
  const n = namesOf(id), want = owned(id);
  while (n.length < want) { S.catUid = (S.catUid || 0) + 1; n.push({ u: S.catUid, name: newCatName() }); }
  if (n.length > want) n.length = want;
}
const achCount = () => Object.keys(S.achievements).length;

// ---------- Fórmulas ----------
const capacity = () => OFFICES[S.office].cap;

// producto de un efecto (work, rest, staff, paper…) de las máquinas compradas
const botMul = k => BOTS.reduce((m, b) => b[k] ? m * Math.pow(b[k], upgLvl(b.id)) : m, 1);

// lo que suman todos los niveles de un tipo de mejora del equipo (multiplicando o sumando)
const teamMul = t => TEAM.reduce((m, u) => u.type === t ? m * upgPow(u) : m, 1);
const teamSum = t => TEAM.reduce((n, u) => u.type === t ? n + u.value * upgLvl(u.id) : n, 0);

// ---------- Cansancio ----------
// Desde el primer día, cada gato trabaja un rato, se cansa y va a descansar. Lo que producen es la media:
// el tiempo que pasan trabajando. (En la oficina se les ve ir y volver con esos mismos tiempos.)
const WORK_SECS = 50, REST_SECS = 30;
const WALK_SECS = 12;   // ir y volver andando
const workSecs = () => WORK_SECS * botMul('work') * teamMul('stamina');
const restSecs = () => REST_SECS * botMul('rest') * teamMul('sleep');
const walkSpeed = () => teamMul('walk');
const walkSecs = () => WALK_SECS / walkSpeed();
const workShare = () => workSecs() / (workSecs() + walkSecs() + restSecs());

// Ánimo: cuanto más aguantan y menos les cuesta descansar, mejor rinden. No tiene tope.
const MOOD_POW = 0.6;
const mood = () => Math.pow(workSecs() / restSecs() / (WORK_SECS / REST_SECS), MOOD_POW) * teamMul('mood');

// ---------- Cómo trabajan los gatos ----------
// Cada gato entrega un encargo cada orderSecs(). Lo que producen es la media de todo lo de abajo.
const ORDER_SECS = 8;
const orderSpeed = () => teamMul('speed') * botMul('speed') * (1 + teamSum('teamsize') * totalWorkers());
const orderSecs = () => ORDER_SECS / orderSpeed();
const doubleChance = () => teamSum('double');
const goldChance = () => teamSum('gold');
const sprintPart = () => teamSum('sprint');       // parte del turno que van con acelerón
const focusPart = () => teamSum('focus');         // lo que rinden mientras esperan ayuda
const tidyReach = () => teamSum('tidy') ? 5 + 3 * teamSum('tidy') : 0;
const orderBonus = () => (1 + doubleChance()) * (1 + goldChance() * (GOLD_PAY - 1));
// parte del tiempo que su mesa produce, contando su ánimo y el acelerón de la vuelta
const deskShare = () => { const s = workShare(); return s * mood() * (1 + sprintPart()); };

// Ritmo de la oficina (1 = todo al día): los papeles sin recoger y la impresora atascada lo frenan
function officeFlow() {
  if (typeof world === 'undefined') return 1;
  const papers = Math.max(0, (world.papers || []).length - PAPER_FREE);
  return (1 - PAPER_SLOW * papers) * (world.printer && world.printer.jam ? 1 - JAM_SLOW : 1);
}

// Empujón: si llevas más de 8 minutos en la misma zona, cada minuto extra suma un 10 %. A partir de los 20 minutos
// se dobla cada 4: así nadie se queda atrapado, aunque ignore un árbol entero. Un jugador con soltura nunca lo ve.
const BOOST_FROM = 480, BOOST_HARD = 1200, BOOST_DOUBLE = 240;
function zoneBoost() {
  if (S.story && S.story.ended) return 1;
  const secs = (S.stats.playTime || 0) - (S.stats.zoneAt || 0);
  return (1 + Math.max(0, secs - BOOST_FROM) / 600) * Math.pow(2, Math.max(0, secs - BOOST_HARD) / BOOST_DOUBLE);
}

function globalMult() {
  let m = 1 + achPct() / 100 * achCount();
  if (sk('final')) m *= 2;
  if (S.story && S.story.ended) m *= 2;
  if (feverActive()) m *= FEVER_MULT;
  return m * officeFlow() * zoneBoost();
}

// Cada ampliación hace que todos los gatos rindan más
function officeBoost() {
  let m = 1;
  for (let i = 0; i <= S.office; i++) m *= OFFICES[i].boost;
  return m;
}

function staffMult() {
  return (hasDecor('plant') ? 1.1 : 1) * officeBoost() * orderSpeed() * orderBonus() * deskShare();
}

// lo que produce cada gato por segundo
const catPTps = () => WORKERS[0].base * staffMult() * globalMult();
// …y lo que producen todos (los que tienen una duda o hambre paran, salvo que estén espabilados)
function workerPTps(w) {
  const distracted = (typeof world !== 'undefined' && world.distracted && world.distracted[w.id]) || 0;
  return Math.max(0, owned(w.id) - distracted * (1 - focusPart())) * catPTps();
}
function staffPTps() {
  let t = 0;
  for (const w of WORKERS) t += workerPTps(w);
  return t;
}

function clickMult() {
  let m = 1;
  for (const u of UPGRADES) if (u.type === 'click') m *= upgPow(u);
  if (sk('root')) m *= 2;
  if (sk('a2')) m *= 2;
  if (sk('a5')) m *= 2;
  return m;
}
function clickPct() {
  return 0.00625 * sk('a3') + teamSum('clickpct');
}
// valor de tu trabajo; tu mesa factura DESK_UNITS veces esto en cada ciclo
function clickPT() {
  const base = CLICK_BASE * (1 + sk('a1'));
  return base * clickMult() * globalMult() + clickPct() * staffPTps();
}
const upgSum = t => UPGRADES.reduce((a, u) => a + (u.type === t && hasUpg(u.id) ? u.value : 0), 0);
function critChance() { return 0.08 + 0.04 * sk('a4') + upgSum('critchance'); }  // 8 % base
function critMult() { let m = sk('a5') ? 8 : CRIT_MULT; for (const u of UPGRADES) if (u.type === 'crit' && hasUpg(u.id)) m = Math.max(m, u.value); return m; }

// ---------- Modo fiebre ----------
// La barra se llena con las tareas que resuelves tú y con cada ciclo; al 100 % toda la producción va x3
const FEVER_SECS = 10, FEVER_FILL = 0.008;
const feverSecs = () => FEVER_SECS + upgSum('feverlen') + 3 * sk('d3');
const feverFill = () => FEVER_FILL * (1 + upgSum('feverfill') + 0.5 * sk('d2')) * (sk('e5') ? 1.25 : 1);

// ---------- Tu gato (árbol de habilidades del personaje) ----------
function playerSpeedMult() {
  let m = (1 + 0.15 * sk('e1')) * (sk('e5') ? 2 : 1);
  if (typeof coffeeActive === 'function' && coffeeActive()) m *= 1.5 + 0.25 * sk('e3');
  return m;
}
const comboDecay = () => 30 / (1 + 0.5 * sk('e4'));
// rango visual de tu gato según cuántas habilidades has aprendido (pañuelo, insignia, aura, corona…)
function playerRank() {
  let n = 0;
  for (const id in S.skills) n += S.skills[id] || 0;
  return Math.min(8, 1 + Math.floor(n / 4));
}
const fever = { meter: 0, until: 0, last: 0 };
const feverActive = () => Date.now() < fever.until;

// tu mesa: velocidad del ciclo y lo que rinde por segundo mientras está en marcha
const typeAuto = () => typeof autoOn === 'function' && autoOn('type');
function deskSpeed() { return (1 + 0.3 * sk('a2')) * (1 + 0.5 * sk('a5')) * (1 + 0.1 * sk('d4')) * (typeAuto() ? 1.5 * botMul('desk') : 1); }
function deskPTps() { return clickPT() * DESK_UNITS / DESK_SECS * deskSpeed(); }
function totalPTps() { return staffPTps() + deskPTps(); }

const pushSecs = () => PUSH_SECS + sk('a6');
const pushCooldown = () => PUSH_COOLDOWN - sk('a6');
const taskBonus = () => 1 + 0.3 * sk('d6');   // solo las tareas que resuelves tú

// lo que se gana al resolver cada tarea
const paperPay = () => Math.max(4, totalPTps() * 2.5 + clickPT() * 3) * (hasDecor('radio') ? 2 : 1);
const paperAuto = () => botMul('paper');   // los que recogen las máquinas
const helpPay = () => Math.max(15, totalPTps() * 4) * (hasDecor('sofa') ? 2 : 1);
const jamPay = () => Math.max(20, totalPTps() * 5);

function valuePerPT() {
  let v = 1;
  if (hasDecor('aquarium')) v *= 1.25;
  for (const u of UPGRADES) if (u.type === 'value') v *= upgPow(u);
  return v;
}
function xpMult() {
  let m = 1 + 0.2 * sk('d1');
  if (sk('d5')) m *= 2;
  if (hasDecor('arcade')) m *= 1.05;
  if (hasDecor('water')) m *= 1.25;
  return m;
}
// experiencia por acción y lo que cuesta cada nivel (curva suave: crece poco a poco)
const XP_PAPER = 5, XP_HELP = 8, XP_JAM = 8, XP_ARCADE = 50;
const AUTO_PAY = 0.3;           // …y mucho menos dinero: lo bueno es que ya no frenan ni te quitan tiempo
const AUTO_XP = 0.5;            // las tareas automáticas dan la mitad de experiencia
const XP_A = 22, XP_P = 1;      // cada nivel pide 22 de experiencia más que el anterior
function xpNeeded(level) { return Math.round(XP_A * Math.pow(level, XP_P)); }
function costDiscount() { return 1; }
function hireDiscount() { return UPGRADES.reduce((m, u) => u.type === 'hire' ? m * upgPow(u) : m, 1) * botMul('hire'); }

// ---------- Costes ----------
function workerCost(w) { return w.cost * Math.pow(w.growth, hiredOf(w.id)) * hireDiscount(); }
function freeDesks() { return Math.max(0, capacity() - totalWorkers()); }
// la del siguiente nivel; el primero de cada máquina depende de cuántas máquinas tengas ya
const machineCount = () => BOTS.reduce((n, b) => n + (b.machine && hasUpg(b.id) ? 1 : 0), 0);
const machineCost = () => MACHINE_COST[Math.min(machineCount(), MACHINE_COST.length - 1)];
function upgradeCost(u) {
  const l = upgLvl(u.id);
  return (u.machine ? l ? u.cost * Math.pow(u.grow, l - 1) : machineCost() : u.cost * Math.pow(u.grow, l)) * costDiscount();
}
const upgMaxed = u => upgLvl(u.id) >= u.max;
const upgOpen = u => !upgMaxed(u) && (!u.after || hasUpg(u.after));   // se puede comprar si llega el dinero
function officeCost(i) { return OFFICES[i].cost * costDiscount(); }

function mergeState(data) {
  const base = defaultState();
  const st = Object.assign(base, data);
  st.stats = Object.assign(defaultState().stats, data.stats || {});
  if (st.stats.zoneAt === undefined) st.stats.zoneAt = st.stats.playTime || 0;
  st.story = Object.assign(defaultState().story, data.story || {});
  for (const k of ["workers", "hired", "upgrades", "skills", "achievements", "decor"]) if (!st[k] || typeof st[k] !== "object") st[k] = {};
  if (!data.tips) st.tips = Object.fromEntries(TIP_IDS.map(k => [k, true]));   // quien ya jugaba no necesita los avisos
  migrateCats(st, data);
  // antes las mejoras no tenían niveles: las que ya eran tuyas pasan a estar al máximo
  for (const u of UPGRADES) if (st.upgrades[u.id] === true) st.upgrades[u.id] = u.max;
  // habilidades que se han ido al árbol del equipo: se devuelven sus puntos
  for (const k in st.skills) if (!SKILLS.some(s => s.id === k)) { st.sp = (st.sp || 0) + (OLD_SKILL_COST[k] || 1) * st.skills[k]; delete st.skills[k]; }
  // historia: 0 despido · 1-7 ampliaciones · 8 comprar MegaCorp. Las versiones anteriores tenían otros capítulos
  if (st.story.v !== 3) {
    const ch = st.story.chapter || 0;
    st.story.chapter = st.story.ended ? OFFICES.length : ch >= 1 ? Math.min(OFFICES.length, (st.office || 0) + 1) : 0;
    if (ch >= 1) st.story.introDone = true;
    st.story.v = 3;
  }
  return st;
}

// Partidas anteriores (gatos con niveles, razas o puestos): ahora todos son iguales.
// Se quedan los que caben en las mesas, con su nombre y su aspecto; primero los de más rango.
function migrateCats(st, data) {
  const OLD = ['socio', 'director', 'jefe', 'analista', 'disen', 'prog', 'admin', 'becario'];
  if (data.cats || OLD.some(k => k in st.workers || k in st.hired)) {
    let n = 0;
    const names = [];
    for (const k of OLD) {
      n += data.cats ? (data.cats[k] || []).reduce((a, b) => a + (b || 0), 0) : st.workers[k] || 0;
      for (const e of ((data.names || {})[k] || []).flat()) if (e && e.name) names.push(e);
    }
    n = Math.min(n, Math.floor(OFFICES[st.office || 0].cap));
    st.workers = { gato: n }; st.hired = { gato: n }; st.names = { gato: names.slice(0, n) };
  }
  delete st.cats;
  // automatizaciones que ya no existen: se devuelve lo que costaron
  if (st.upgrades.a_train) { delete st.upgrades.a_train; st.money += 2e7; }
  if (st.upgrades.a_merge) { delete st.upgrades.a_merge; st.money += 6000; }
  // y los logros retirados dejan de contar
  for (const k of ['train1', 'merge1', 'merge50', 'catlv4', 'catlv7', 'sell1', 'sell5']) delete st.achievements[k];
  st.version = 3;
}


