/* ============================================================
   MENÚ PRINCIPAL Y PAUSA
   ============================================================ */
'use strict';

let gameStarted = false;   // ya se ha pulsado Continuar o Nueva partida
let paused = true;         // el juego está detenido (menú abierto)
let hasSave = false;

const menuOpen = () => !$('#menu').classList.contains('hidden');

// Desfile de personajes caminando por la parte de abajo del menú
function buildParade() {
  const box = $('#menu-parade');
  if (!box || box.children.length) return;
  const cast = ['you', 'becario', 'becario', 'becario', 'becario', 'becario', 'becario', 'becario', 'becario'];
  cast.forEach((style, i) => {
    const sheet = document.createElement('canvas');
    sheet.width = 4 * 90; sheet.height = 100;   // con sitio para sombreros y colas
    const g = sheet.getContext('2d');
    for (let f = 0; f < 4; f++) drawPerson(g, f * 90 + 45, 96, { style, skin: (i * 3) % SKINS.length, dir: 'right', moving: true, anim: f * (Math.PI * 2 / 14) / 4 + 0.01, scale: 3.3, look: style === 'you' ? null : catLook(i * 7 + 3) });
    const d = document.createElement('div');
    d.className = 'walker';
    d.style.backgroundImage = `url(${sheet.toDataURL()})`;
    d.style.animationDelay = `0s, ${-i * 2.1}s`;
    box.appendChild(d);
  });
}

function saveSummary() {
  if (!hasSave) return '';
  const ch = S.story.ended ? '🏆 Historia completada' : (CHAPTERS[S.story.chapter] || {}).title || '';
  return `<div class="ms-name">${S.companyName}</div>
    <div class="ms-grid">
      <span>🏢 Zonas ${S.office + 1}/${OFFICES.length}</span>
      <span>⭐ Nivel ${S.level}</span>
      <span>💰 ${money(S.money)}</span>
      <span>🐱 ${fmt(totalWorkers())} gatos</span>
      <span>📖 ${ch}</span>
      <span>⏱️ ${fmtTime(S.stats.playTime)}</span>
    </div>`;
}

function showMenu(page = 'main') {
  if (gameStarted) save();
  hasSave = hasSave || !!localStorage.getItem(SAVE_KEY);
  paused = true;
  world.keys = {};
  if (typeof skillsOpen === 'function' && skillsOpen()) toggleSkills(false);
  $('#menu').classList.remove('hidden');
  $('#menu').classList.toggle('ingame', gameStarted);
  menuPage(page);
}
function hideMenu() {
  $('#menu').classList.add('hidden');
  paused = false;
  lastTick = Date.now();
}

function menuPage(page) {
  document.querySelectorAll('.menu-page').forEach(p => p.classList.toggle('active', p.id === 'menu-' + page));
  if (page === 'main') {
    const cont = $('#m-continue');
    cont.classList.toggle('hidden', !hasSave);
    setHTML($('#m-continue-label'), gameStarted ? '▶️ Volver al juego' : '▶️ Continuar');
    setHTML($('#m-summary'), saveSummary());
    $('#m-summary').classList.toggle('hidden', !hasSave);
    $('#m-new').classList.toggle('primary', !hasSave);
    (hasSave ? cont : $('#m-new')).focus();
  }
  if (page === 'name') {
    const inp = $('#m-name-input');
    inp.value = 'Mi Empresa S.L.';
    setTimeout(() => { inp.focus(); inp.select(); }, 50);
  }
  if (page === 'options') {
    setHTML($('#m-sound'), S.muted ? '🔇 Sonido: no' : '🔊 Sonido: sí');
    setHTML($('#m-full'), document.fullscreenElement ? '🗗 Salir de pantalla completa' : '⛶ Pantalla completa');
  }
  sfx('soft');
}

// Arranca la partida (la primera vez pone en marcha los relojes del juego)
function beginPlay(fresh) {
  hideMenu();
  if (!gameStarted) {
    gameStarted = true;
    if (!fresh && hasSave) applyOffline();
    startStory();
    lastTick = Date.now();
    setInterval(tick, TICK_MS);
    setInterval(save, 10000);
  }
  renderAll();
}

// Limpia todo lo que está «en marcha» al cambiar de partida (nueva, importada o borrada)
function resetRuntime() {
  officeDirty = true;
  world.key = '';
  world.visitors = [];
  world.tip = null; world.tipNext = 0;
  world.printer.jam = false; world.nextJam = 0; world.nextPaper = 0;
  world.bar = 0; world.pushUntil = 0; world.pushReady = 0;
  world.vac = null; world.boss = null; world.arcadeReadyAt = 0;
  world.coffeeUntil = 0;
  world.coffee.readyAt = 0;
  world.coins = [];
  world.papers = [];
  world.path = null; world.pending = null;
  combo.n = 0;
  fever.meter = 0; fever.until = 0;
  world.npcs = [];
  shownMoney = null;
  selectedSkill = null;
  skillSig = '';
  if (typeof story !== 'undefined' && story.busy) story.busy = false;
  $('#dialog').classList.add('hidden');
  $('#modal').classList.add('hidden');
  $('#toasts').innerHTML = '';
  $('#name-input').value = S.companyName;
}

function newGame(name) {
  const muted = S.muted;
  localStorage.removeItem(SAVE_KEY);
  S = defaultState();
  S.muted = muted;
  S.companyName = (name || '').trim() || 'Mi Empresa S.L.';
  resetRuntime();
  hasSave = true;
  save();
  renderAll();
  beginPlay(true);
  if (gameStarted) startStory();
  toast(`🏢 ¡Bienvenido a ${S.companyName}! Todo empieza en un garaje…`, 'level');
}

function bindMenu() {
  buildParade();
  $('#m-continue').addEventListener('click', () => beginPlay(false));
  $('#m-new').addEventListener('click', () => menuPage(hasSave ? 'confirm' : 'name'));
  $('#m-confirm-yes').addEventListener('click', () => menuPage('name'));
  $('#m-how').addEventListener('click', () => menuPage('how'));
  $('#m-options').addEventListener('click', () => menuPage('options'));
  document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => menuPage('main')));
  $('#m-start').addEventListener('click', () => newGame($('#m-name-input').value));
  $('#m-name-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') newGame(e.target.value);
    if (e.key === 'Escape') menuPage('main');
    e.stopPropagation();
  });
  $('#m-sound').addEventListener('click', () => {
    setMuted(!S.muted);
    if (gameStarted) save();
  });
  $('#m-full').classList.toggle('hidden', !document.documentElement.requestFullscreen);   // el iPhone no la tiene
  $('#m-full').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => toast('No se pudo activar la pantalla completa', 'warn'));
    setTimeout(() => menuPage('options'), 300);
  });
  $('#m-save').addEventListener('click', () => { save(false); });
  $('#menu-btn').addEventListener('click', () => showMenu('main'));

  // teclado dentro del menú
  window.addEventListener('keydown', e => {
    if (!menuOpen()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      const active = document.querySelector('.menu-page.active');
      if (active && active.id !== 'menu-main') menuPage('main');
      else if (gameStarted) beginPlay(false);
      e.stopPropagation();
    }
  }, true);
}

init();
