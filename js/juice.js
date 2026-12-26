/* ============================================================
   EFECTOS: contadores fluidos, monedas que vuelan, rótulos
   y pistas visuales que te guían.
   ============================================================ */
'use strict';

// ---------- Contador de dinero fluido ----------
let shownMoney = null;
function juiceFrame(dt) {
  if (shownMoney === null || !isFinite(shownMoney)) shownMoney = S.money;
  const diff = S.money - shownMoney;
  if (Math.abs(diff) <= Math.max(0.05, Math.abs(S.money) * 1e-5)) shownMoney = S.money;
  else shownMoney += diff * Math.min(1, dt * 9);
  setText($('#money'), money(shownMoney));
}

function bump(node) {
  if (!node) return;
  node.classList.remove('bump');
  void node.offsetWidth;
  node.classList.add('bump');
}

// ---------- Monedas que vuelan hasta el contador ----------
const COIN_IMG = () => pixelIconURL('🪙');
function flyCoins(x, y, n = 6, target = '#money') {
  if (skillsOpen()) return;
  const dest = $(target);
  if (!dest) return;
  const r = dest.getBoundingClientRect();
  const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
  n = Math.min(n, 12);
  for (let i = 0; i < n; i++) {
    const c = document.createElement('img');
    c.src = COIN_IMG();
    c.className = 'coin-fly';
    const sx = x + (Math.random() * 40 - 20), sy = y + (Math.random() * 30 - 15);
    c.style.left = sx + 'px';
    c.style.top = sy + 'px';
    document.body.appendChild(c);
    const delay = i * 55;
    setTimeout(() => {
      c.style.transform = `translate(${tx - sx}px, ${ty - sy}px) scale(.7)`;
      c.style.opacity = '0.9';
    }, 30 + delay);
    setTimeout(() => {
      c.remove();
      if (i === n - 1) bump(dest.closest('.stat') || dest);
      if (i % 3 === 0) sfx('soft');
    }, 680 + delay);
  }
}
function flyCoinsFromWorld(wx, wy, n) {
  const [cx, cy] = worldToClient(wx, wy);
  flyCoins(cx, cy, n);
}

// ---------- Rótulos grandes sobre la oficina ----------
let bannerTimer = null;
function banner(text, kind = 'level', sub = '') {
  const vp = $('.viewport');
  if (!vp) return;
  let b = $('#banner');
  if (!b) { b = el('div', 'banner'); b.id = 'banner'; vp.appendChild(b); }
  b.className = 'banner ' + kind;
  b.innerHTML = pix(`<div class="banner-main">${text}</div>${sub ? `<div class="banner-sub">${sub}</div>` : ''}`);
  void b.offsetWidth;
  b.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.remove('show'), 2200);
}

// ---------- Pistas: resalta lo que hay que tocar ----------
const CHAPTER_HINTS = { 8: ['#buy-megacorp'] };
let hintSig = '';
function applyHints() {
  const st = S.story;
  const sels = (!st.ended && CHAPTER_HINTS[st.chapter]) || [];
  // las mejoras y habilidades disponibles también se señalan
  const extra = [];
  if (S.sp > 0 && !sels.includes('#skills-btn') && S.level >= 3 && !skillsOpen()) extra.push('#skills-btn');
  const all = sels.concat(extra);
  const sig = all.join('|') + '|' + activeTab + skillsOpen();
  if (sig === hintSig) return;
  hintSig = sig;
  document.querySelectorAll('.hint').forEach(n => n.classList.remove('hint'));
  for (const s of all) document.querySelectorAll(s).forEach(n => {
    // no resaltes la pestaña en la que ya estás
    if (n.dataset.tab && n.dataset.tab === activeTab) return;
    n.classList.add('hint');
  });
}
function refreshHints() { hintSig = ''; applyHints(); }

// ---------- Tiempo hasta poder pagar algo ----------
function etaText(cost) {
  if (S.money >= cost) return '¡Ya puedes!';
  const rate = totalPTps() * valuePerPT();
  if (rate <= 0) return 'Trabaja para ganarlo';
  const s = (cost - S.money) / rate;
  if (s > 3600 * 24 * 30) return 'Muy lejos…';
  return 'en ' + fmtTime(Math.max(1, s));
}
