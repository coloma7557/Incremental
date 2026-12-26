/* ============================================================
   HISTORIA: «Desde el garaje» — capítulos, diálogos y final
   (El sonido vive ahora en audio.js.)
   ============================================================ */
'use strict';


// ---------- Personajes ----------
const CAST = {
  you:      { name: 'Tú',               style: 'you' },
  lucia:    { name: 'Lucía',            style: 'lucia' },
  gregorio: { name: 'Don Gregorio',     style: 'gregorio' },
  pons:     { name: 'Margarita Pons',   style: 'pons' },
  narr:     { name: 'Narrador',         icon: '📜' },
};
SPRITE_STYLES.lucia = ['#c87850', '#8a4a2a', '#ff7aa8'];
SPRITE_STYLES.gregorio = ['#7a7a90', '#4a4a5e', '#2a2340'];
SPRITE_STYLES.pons = ['#f0c080', '#c07830', '#5b8cff'];
PANTS.lucia = '#3d5a8a'; PANTS.gregorio = '#1f1f2a'; PANTS.pons = '#2a3a5a';

const say = (who, text) => ({ who, say: text });
// El juego termina al comprar MegaCorp (≈ 1 hora de juego). Su precio está en data.js.

// ---------- Objetivos ----------
// La historia es solo el principio (te despiden) y el final (compras MegaCorp).
// Entre medias, el objetivo es ir ampliando la oficina.
const CHAPTERS = [
  {
    title: 'Despedido',
    goal: () => `Siéntate en tu mesa y factura 30 € (${money(Math.min(30, S.stats.runEarned))} / 30 €)`,
    progress: () => S.stats.runEarned / 30,
    check: () => S.stats.runEarned >= 30,
    intro: [
      say('gregorio', '¿Ideas propias? En MegaCorp no te pagamos por pensar. Estás DESPEDIDO.'),
      say('you', 'Pues montaré mi propia empresa. Empezando por este garaje.'),
      say('narr', IS_TOUCH ? 'Toca tu mesa dorada para sentarte: la barra se llena y factura sola mientras estés allí. Recoge los papeles antes de que se amontonen.' : 'Ve a tu mesa dorada (clic o WASD): la barra se llena y factura sola mientras estés sentado. Recoge los papeles antes de que se amontonen.'),
    ],
  },
  ...OFFICES.map((_, i) => i).slice(1).map(i => ({
    title: `Objetivo · ${OFFICES[i].emoji} ${OFFICES[i].name}`,
    goal: () => `Amplía la oficina: ${OFFICES[i].name} (${money(Math.min(S.money, officeCost(i)))} / ${money(officeCost(i))})`,
    progress: () => S.office >= i ? 1 : Math.min(0.99, S.money / officeCost(i)),
    check: () => S.office >= i,
  })),
  {
    title: 'Final · Compra MegaCorp',
    goal: () => `Reúne ${moneyLong(MEGACORP_PRICE)} y compra MegaCorp S.A., la empresa que te despidió`,
    progress: () => Math.min(1, S.money / MEGACORP_PRICE),
    check: () => !!S.story.bought,
    final: true,
  },
];

// ---------- Motor de diálogos ----------
const story = { busy: false, queue: [], done: null, typing: null, full: '', shown: 0, choice: false };

function modalOpen() { return !$('#modal').classList.contains('hidden'); }
function storyBusy() { return story.busy || modalOpen(); }
function dialogOpen() { return story.busy; }

function runScript(steps, done) {
  story.queue = steps.slice();
  story.done = done || null;
  story.busy = true;
  world.keys = {};
  nextStep();
}

function nextStep() {
  const st = story.queue.shift();
  if (!st) {
    story.busy = false;
    $('#dialog').classList.add('hidden');
    const d = story.done; story.done = null;
    if (d) d();
    return;
  }
  if (st.say) showLine(st.who, st.say);
  else if (st.visit) { $('#dialog').classList.add('hidden'); spawnVisitor(st.visit, nextStep); }
  else if (st.leave) { dismissVisitor(); nextStep(); }
  else if (st.choice) showChoice(st);
  else if (st.fn) { st.fn(); nextStep(); }
  else nextStep();
}

function portraitHTML(who) {
  const c = CAST[who];
  if (c.icon) return pixelIcon(c.icon, 'portrait-icon');
  return `<img class="portrait-img" src="${portraitURL(c.style)}" alt="">`;
}

function showLine(who, text) {
  if (skillsOpen()) toggleSkills(false); // que el diálogo se vea
  const box = $('#dialog');
  box.classList.remove('hidden');
  const focusY = Math.max(world.player.y, ...world.visitors.map(v => v.y));
  box.classList.toggle('top', (focusY - world.cam.y) / VIEW_H > 0.5);
  story.choice = false;
  $('#dialog-portrait').innerHTML = portraitHTML(who);
  $('#dialog-name').textContent = CAST[who].name;
  $('#dialog-choices').innerHTML = '';
  $('#dialog-next').classList.add('hidden');
  story.full = text;
  story.shown = 0;
  clearInterval(story.typing);
  const t = $('#dialog-text');
  t.textContent = '';
  story.typing = setInterval(() => {
    story.shown += 1;
    t.textContent = story.full.slice(0, story.shown);
    if (story.shown % 3 === 0 && who !== 'narr') sfx('talk');
    if (story.shown >= story.full.length) finishTyping();
  }, 28);
}
function finishTyping() {
  clearInterval(story.typing);
  story.typing = null;
  $('#dialog-text').textContent = story.full;
  $('#dialog-next').classList.remove('hidden');
}

function showChoice(st) {
  if (skillsOpen()) toggleSkills(false);
  showLine(st.who, st.text);
  finishTyping();
  story.choice = true;
  $('#dialog-next').classList.add('hidden');
  const box = $('#dialog-choices');
  box.innerHTML = '';
  st.choice.forEach(opt => {
    const b = el('button', 'btn choice', opt.label);
    b.addEventListener('click', ev => {
      ev.stopPropagation();
      story.choice = false;
      if (opt.fn) opt.fn();
      story.queue = opt.steps.concat(story.queue);
      nextStep();
    });
    box.appendChild(b);
  });
}

function advanceDialog() {
  if (!story.busy || story.choice) return;
  if ($('#dialog').classList.contains('hidden')) return; // esperando a un visitante
  if (story.typing) { finishTyping(); return; }
  nextStep();
}

// ---------- Visitantes que entran en la oficina ----------
function spawnVisitor(style, onArrive) {
  sfx('door');
  const p = world.player;
  let target;
  if (p.seated) { const d0 = world.desks[0]; target = { tx: d0.x, ty: d0.cy + 1 }; }
  else target = playerTile();
  let route = bfs(world.door.tx, world.door.ty, target.tx, target.ty);
  const start = tileCenter(world.door.tx, world.door.ty);
  const v = { style, x: start.x - 10, y: start.y, dir: 'up', animT: 0, path: null, onArrive: null };
  world.visitors = [v];
  if (!route) { v.x = p.x + 14; v.y = p.y; onArrive(); return; }
  if (!p.seated && route.length) route = route.slice(0, -1);
  v.path = [start].concat(route.map(t => tileCenter(t.tx, t.ty)));
  v.onArrive = () => {
    const dx = p.x - v.x, dy = p.y - v.y;
    v.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    onArrive();
  };
}
function dismissVisitor() {
  const v = world.visitors[0];
  if (!v) return;
  const from = { tx: Math.floor(v.x / TILE), ty: Math.floor((v.y - 3) / TILE) };
  const route = bfs(from.tx, from.ty, world.door.tx, world.door.ty) || [];
  v.path = route.map(t => tileCenter(t.tx, t.ty)).concat([{ x: world.door.tx * TILE - 4, y: world.door.ty * TILE + 11 }]);
  v.onArrive = () => { world.visitors = world.visitors.filter(x => x !== v); sfx('door'); };
}

// ---------- Avance de la historia ----------
function startStory() {
  if (!S.story.started) S.story.started = true;
}

function storyTick() {
  const st = S.story;
  if (!st.started || st.ended || story.busy || modalOpen()) return;
  const ch = CHAPTERS[st.chapter];
  if (!ch) return;
  if (!st.introDone) {
    runScript(ch.intro || [], () => { st.introDone = true; if (ch.onStart) ch.onStart(); });
    return;
  }
  if (ch.check()) {
    if (ch.final) return;
    st.chapter++;          // sin escenas ni premios: solo pasa al siguiente objetivo
    st.introDone = false;
  }
}

function buyMegaCorp() {
  if (S.story.ended || S.office < OFFICES.length - 1 || S.money < MEGACORP_PRICE || story.busy) return;
  S.money -= MEGACORP_PRICE;
  S.story.bought = true;
  sfx('coin');
  runScript([
    say('narr', 'Los papeles están firmados: MegaCorp S.A., la empresa que te despidió, ahora es tuya.'),
    say('you', 'Y todo empezó en un garaje. Misión cumplida.'),
  ], () => {
    S.story.ended = true;
    S.story.endTime = S.stats.playTime;
    sfx('end');
    confetti(innerWidth / 2, innerHeight / 2, 90);
    showEnding();
  });
}

function showEnding() {
  showModal(`<h2>🏆 FIN</h2>
    <p>Te despidieron de MegaCorp. Ahora <b>${S.companyName}</b>, nacida en un garaje, es su dueña.</p>
    <p>⏱️ Tiempo jugado: <b>${fmtTime(S.stats.playTime)}</b><br>💰 Facturación total: <b>${money(S.stats.lifetimeEarned)}</b><br>🐱 Gatos contratados: <b>${fmt(hiredTotal())}</b> · ⭐ Nivel <b>${S.level}</b></p>
    <p style="font-size:18px">🎉 <b>¡Has terminado el juego!</b> Gracias por jugar.</p>
    <div class="end-btns">
      <button class="btn primary big" id="end-new">✨ Nueva partida</button>
      <button class="btn big" id="end-stay">🐾 Seguir mirando la oficina</button>
    </div>`);
  $('#modal-close').classList.add('hidden');
  const close = () => { $('#modal').classList.add('hidden'); $('#modal-close').classList.remove('hidden'); };
  $('#end-stay').addEventListener('click', close);
  $('#end-new').addEventListener('click', () => { close(); save(true); showMenu('main'); menuPage('confirm'); });
}

// ---------- Panel de la historia ----------
function renderQuest() {
  const st = S.story;
  const q = $('#quest');
  const ch = CHAPTERS[st.chapter];
  const canBuy = !!(ch && ch.final && S.money >= MEGACORP_PRICE);
  const key = `${st.chapter}|${st.ended}|${canBuy}`;
  if (q._key !== key) {
    q._key = key;
    // ya con la primera zona abierta, la misión se pliega sola para no tapar la sala; vuelve al poder comprar MegaCorp
    toggle($('#tracker'), 'collapsed', !st.ended && st.chapter > 0 && !canBuy);
    if (st.ended) {
      q.innerHTML = pix(`<div class="q-title">🏆 Historia completada</div>
        <div class="q-goal">¡Juego completado en ${fmtTime(st.endTime || S.stats.playTime)}!</div>
        <button class="btn small q-buy" id="q-credits">🏆 Ver el final otra vez</button>`);
      $('#q-credits').addEventListener('click', showEnding);
      return;
    }
    if (!ch) return;
    q.innerHTML = pix(`<div class="q-title">📜 ${ch.title}</div>
      <div class="q-goal"></div>
      <div class="q-bar"><div class="q-fill"></div></div>
      ${ch.final ? `<button class="btn primary q-buy" id="buy-megacorp" ${canBuy ? '' : 'disabled'}>🏢 Comprar MegaCorp (${money(MEGACORP_PRICE)})</button>` : ''}`);
    const b = $('#buy-megacorp');
    if (b) b.addEventListener('click', buyMegaCorp);
  }
  if (st.ended || !ch) return;
  setHTML(q.querySelector('.q-goal'), ch.goal());
  const pr = Math.max(0, Math.min(1, ch.progress()));
  q.querySelector('.q-fill').style.width = (pr * 100).toFixed(1) + '%';
}
