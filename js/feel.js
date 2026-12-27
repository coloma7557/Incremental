/* ============================================================
   GAME FEEL — fiebre, celebraciones, carga de trabajo y el
   reparto «tú vs. tus gatos». Solo efectos y avisos: los números
   (multiplicadores) viven en economy.js.
   ============================================================ */
'use strict';

// ---------- 🔥 Modo fiebre ----------
// x: cuánto llena (una tarea, un ciclo o un acelerón); los talentos lo multiplican
function feverAdd(x) {
  if (feverActive()) return;
  fever.meter = Math.min(1, fever.meter + x * feverFill() / FEVER_FILL);
  if (fever.meter >= 1) startFever();
}
function startFever() {
  fever.until = Date.now() + feverSecs() * 1000;
  S.stats.fevers = (S.stats.fevers || 0) + 1;
  sfx('fever');
  flash('#ff8a1f');
  const r = $('#fever').getBoundingClientRect();
  confetti(r.left + r.width / 2, r.top + r.height / 2, 40);
}
let feverWas = false;
function feverFrame(dt) {
  const on = feverActive();
  if (on) fever.meter = Math.max(0, (fever.until - Date.now()) / (feverSecs() * 1000));
  if (feverWas && !on) fever.meter = 0;
  feverWas = on;
  const box = $('#fever');
  if (!box) return;
  toggle(box, 'hidden', !on && fever.meter <= 0.001);
  toggle(box, 'on', on);
  toggle(document.body, 'fever', on);
  box.querySelector('i').style.width = (fever.meter * 100).toFixed(1) + '%';
  setText(box.querySelector('.fv-label'), on
    ? `🔥 MODO FIEBRE x${FEVER_MULT} · ${Math.ceil((fever.until - Date.now()) / 1000)} s`
    : `FIEBRE ${Math.floor(fever.meter * 100)}%`);
}

// ---------- 🎉 Celebraciones ----------
const CONFETTI_COLS = ['#ffd23f', '#ff4f8b', '#2ec866', '#3d7bff', '#ff8a1f', '#8b5cf6', '#ffffff'];
function confetti(x, y, n = 24) {
  const box = $('#floaters');
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.className = 'confetti' + (i % 3 === 0 ? ' star' : '');
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 110;
    c.style.left = x + 'px'; c.style.top = y + 'px';
    c.style.setProperty('--dx', (Math.cos(a) * v).toFixed(0) + 'px');
    c.style.setProperty('--dy', (Math.sin(a) * v - 40).toFixed(0) + 'px');
    c.style.setProperty('--r', ((Math.random() - 0.5) * 720).toFixed(0) + 'deg');
    c.style.background = CONFETTI_COLS[i % CONFETTI_COLS.length];
    box.appendChild(c);
    setTimeout(() => c.remove(), 1100);
  }
}
// ---------- 🧱 Ampliación: el gran hito ----------
function officeCelebration(i) {
  const o = OFFICES[i], prev = OFFICES[i - 1];
  sfx('level');
  confetti(innerWidth / 2, innerHeight / 2, 70);
  showModal(`<img class="z-pic" src="${zonePic(i)}" alt="">
    <h2>¡${o.name} lista!</h2>
    <div class="move-list">
      <div>🪑 Mesas: <s>${prev.cap}</s> → <b>${o.cap}</b></div>
      <div class="move-new"><img class="sprite" src="${workerPic('gato')}" alt=""><span>Tus gatos producen <b>x${o.boost}</b></span></div>
      <div>✨ <span>${o.adds}</span></div>
    </div>`);
}

// ---------- ⚖️ ¿Quién trabaja más: tú o tus gatos? ----------
let youRate = 0, youAcc = 0;
function noteManual(earned) { youAcc += earned; }
function splitFrame(dt) {
  // media móvil de lo que facturas tú (tu mesa y las tareas que resuelves)
  const k = Math.min(1, dt / 4);
  youRate += (youAcc / Math.max(dt, 1e-3) - youRate) * k;
  youAcc = 0;
  const cats = staffPTps() * valuePerPT();
  const tot = youRate + cats;
  const box = $('#split');
  if (!box) return;
  toggle(box, 'hidden', tot <= 0 || totalWorkers() === 0);
  if (tot <= 0) return;
  const you = youRate / tot;
  box.querySelector('.sp-you').style.width = (you * 100).toFixed(1) + '%';
  setText(box.querySelector('.sp-t-you'), `🐾 Tú ${Math.round(you * 100)}%`);
  setText(box.querySelector('.sp-t-cats'), `🐱 Gatos ${Math.round((1 - you) * 100)}%`);
}

ACHIEVEMENTS.push(
  { id: 'fever1',  icon: '🔥', name: 'Fiebre del lunes', desc: 'Activa el modo fiebre.',          check: s => (s.stats.fevers || 0) >= 1 },
  { id: 'fever25', icon: '🌋', name: 'Volcán felino',      desc: 'Activa el modo fiebre 25 veces.', check: s => (s.stats.fevers || 0) >= 25 },
);

// ---------- Carga de trabajo: ¿caos o máquina bien engrasada? ----------
function renderLoad() {
  const box = $('#load');
  const show = S.office > 0 || totalWorkers() > 0 || (S.stats.papers || 0) > 0 || world.papers.length > 0;
  toggle(box, 'hidden', !show);
  if (!show) return;
  const t = pendingTasks(), n = t.papers + t.helps + t.jam * 2, slow = Math.round((1 - officeFlow()) * 100);
  const robots = AUTOMATIONS.filter(a => autoOn(a.key)).length;
  const lvl = slow >= 25 || n >= 8 ? 2 : slow > 0 || n >= 4 ? 1 : 0;
  box.className = 'cc-load l' + lvl;
  box.querySelectorAll('.ld-pips i').forEach((p, i) => toggle(p, 'on', i < Math.min(5, Math.ceil(n / 2))));
  setText(box.querySelector('.ld-txt'), lvl === 2 ? `¡Caos! −${slow}%` : slow ? `Atasco −${slow}%` : n >= 4 ? 'Mucho lío' : robots >= 4 ? 'Va sola ✨' : 'Al día');
  box.title = `Pendiente: ${t.papers} papeles, ${t.helps} gatos con «?»${t.jam ? ' y la impresora atascada' : ''}. Lo que se acumula frena la oficina.`;
}
