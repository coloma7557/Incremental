/* ============================================================
   INTERFAZ — todo lo que se pinta en pantalla (HUD, panel,
   tarjetas, avisos). Lee el estado; las acciones están en game.js.
   ============================================================ */
'use strict';

let selectedSkill = null;

// ---------- DOM helpers ----------
const $ = sel => document.querySelector(sel);
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = pix(html);
  return e;
}
function setHTML(node, html) { if (node._raw !== html) { node._raw = html; node.innerHTML = pix(html); } }
function setText(node, txt) { if (node.textContent !== txt) node.textContent = txt; }
function toggle(node, cls, on) { if (node.classList.contains(cls) !== on) node.classList.toggle(cls, on); }

function toast(msg, kind = '') {
  const box = $('#toasts');
  while (box.children.length >= 2) box.firstChild.remove();
  const t = el('div', 'toast ' + kind, msg);
  $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), 2600);
  setTimeout(() => t.remove(), 3100);
}
function floater(x, y, txt, crit, comboN = 0) {
  if (skillsOpen()) return; // el árbol tapa la oficina: no hace falta animar nada
  const box = $('#floaters');
  while (box.children.length >= 8) box.firstChild.remove(); // nunca más de 8 a la vez
  const f = el('div', 'floater' + (crit ? ' crit' : '') + (comboN >= 30 ? ' hot' : comboN >= 12 ? ' warm' : ''), txt);
  f.style.left = (x + (Math.random() * 60 - 30)) + 'px';
  f.style.top = (y - (crit ? 46 : 10)) + 'px';
  box.appendChild(f);
  setTimeout(() => f.remove(), 1000);
}
function showModal(html) {
  $('#modal-body').innerHTML = pix(html);
  $('#modal-close').classList.remove('hidden');
  $('#modal').classList.remove('hidden');
}

// ---------- Render: gatos ----------
// Una sola tarjeta para contratar y, debajo, tu plantilla: un retrato y un nombre por gato.
const workerRows = {};
function renderWorkers(rebuild = false) {
  const list = $('#worker-list'), w = WORKERS[0];
  if (rebuild || !list.children.length) {
    list.innerHTML = '';
    const row = el('div', 'wcard hire');
    row.style.setProperty('--c', w.color);
    row.innerHTML = `
      <span class="w-av"><img class="sprite" src="${mysteryURL(w.id)}" alt="" draggable="false"></span>
      <span class="w-body">
        <span class="w-name">Contratar gato</span>
        <span class="w-prod"></span>
        <span class="w-count"></span>
      </span>
      <button class="w-buy"><span class="w-cost"></span><span class="w-gain"></span></button>
      <span class="w-cycle idle"><i></i></span>`;
    row.querySelector('.w-buy').addEventListener('click', () => hire(w.id));
    list.append(row, el('div', 'roster'));
    workerRows[w.id] = row;
  }
  const row = workerRows[w.id], free = freeDesks(), n = owned(w.id), vpt = valuePerPT(), cost = workerCost(w);
  setText($('#capacity'), `${n} / ${capacity()} mesas`);
  renderAutoBar();
  setText(row.querySelector('.w-prod'), `${money(catPTps() * vpt)}/s cada uno`);
  setText(row.querySelector('.w-count'), n ? `Todos juntos: ${money(workerPTps(w) * vpt)}/s` : 'No sabes cómo será hasta que llega');
  setText(row.querySelector('.w-cost'), free > 0 ? money(cost) : S.office < OFFICES.length - 1 ? '🪑 Sin mesa' : '✅ Completo');
  if (previewTick || !row._gain) row._gain = gainText(mps(), preview(st => { st.workers[w.id] = (st.workers[w.id] || 0) + 1; })).replace(/ \(.*\)$/, '');
  setText(row.querySelector('.w-gain'), free > 0 ? row._gain : S.office < OFFICES.length - 1 ? 'amplía' : '');
  const can = free > 0 && S.money >= cost;
  row.querySelector('.w-buy').disabled = !can;
  toggle(row, 'can', can);
  renderRoster();
  const badge = $('#badge-staff');
  toggle(badge, 'hidden', !can);
  setText(badge, '!');
}

// Interruptores de las automatizaciones compradas
function renderAutoBar() {
  const bar = $('#auto-bar');
  if (!bar) return;
  const have = AUTOMATIONS.filter(a => hasUpg(a.id));
  const sig = have.map(a => a.key + (autoOn(a.key) ? 1 : 0)).join(',');
  if (bar._sig === sig) return;
  bar._sig = sig;
  toggle(bar, 'hidden', !have.length);
  bar.innerHTML = '';
  for (const a of have) {
    const on = autoOn(a.key);
    const b = el('button', 'auto-chip' + (on ? ' on' : ''), catIcon(a.id, a.icon));
    b.title = `${a.label}: ${on ? 'en marcha' : 'apagada'} · pulsa para ${on ? 'apagarla' : 'encenderla'}`;
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', () => { if (!S.auto) S.auto = {}; S.auto[a.key] = !autoOn(a.key); sfx('soft'); toast(`🤖 ${a.label}: ${autoOn(a.key) ? 'en marcha' : 'apagada'}`); renderAutoBar(); });
    bar.appendChild(b);
  }
}

// Tu plantilla: pulsa un nombre para cambiarlo ahí mismo
function renderRoster() {
  const box = $('#worker-list .roster');
  if (!box || (box.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) return;   // no rehacer mientras escribes
  const all = namesOf('gato'), sig = S.catSeed + '|' + all.map(e => e.u + e.name).join('|');
  if (box._sig === sig) return;
  const seen = box._seen;
  box._sig = sig;
  box._seen = new Set(all.map(e => e.u));
  box.innerHTML = '';
  for (const e of [...all].reverse()) {   // los últimos en llegar, primero
    const b = el('button', 'rcat' + (seen && !seen.has(e.u) ? ' new' : ''));
    const face = el('img');
    face.src = catPortraitURL('gato', e.u); face.alt = ''; face.draggable = false;
    const nm = el('span');
    nm.textContent = e.name;
    b.append(face, nm);
    b.title = 'Pulsa para cambiarle el nombre · ' + catLookText(e.u);
    b.addEventListener('click', () => editName(box, e, nm));
    box.appendChild(b);
  }
}
function editName(box, e, nm) {
  if (nm.tagName !== 'SPAN' || !nm.isConnected) return;
  const inp = el('input', 'nm-in');
  inp.maxLength = 16;
  inp.value = e.name;
  inp.spellcheck = false;
  const old = e.name;
  inp.addEventListener('click', ev => ev.stopPropagation());
  inp.addEventListener('keydown', ev => {
    ev.stopPropagation();   // que escribir no cuente como teclear en el juego
    if (ev.key === 'Escape') inp.value = old;
    if (ev.key === 'Enter' || ev.key === 'Escape') inp.blur();
  });
  inp.addEventListener('keyup', ev => ev.preventDefault());   // un botón se «pulsa» al soltar la barra espaciadora
  inp.addEventListener('blur', () => {
    e.name = inp.value.trim() || old;
    box._sig = null;
    setTimeout(renderRoster, 0);
  });
  nm.replaceWith(inp);
  inp.focus();
  inp.select();
}

// ---------- Render: mejoras ----------
const UPG_HINT = { auto: '🤖 Trabaja por ti' };
function renderUpgrades() { skillSig = ''; renderSkills(); }

// ---------- Render: ampliaciones ----------
// Solo se enseña lo siguiente: una foto de cómo quedará, lo que trae y el botón. Al final, MegaCorp.
function renderOffices(rebuild = false) {
  const list = $('#office-list'), i = S.office + 1, o = OFFICES[i], sig = (o ? i : 'mega') + '|' + S.story.ended;
  if (rebuild || list._sig !== sig || !list.children.length) {
    list._sig = sig;
    list.innerHTML = '';
    const card = el('div', 'zcard' + (o ? '' : ' mega'), o ? `<img class="z-pic" src="${zonePic(i)}" alt="">
      <div class="z-name">${o.name}</div>
      <ul class="z-gains">
        <li>🪑 <b>+${o.cap - OFFICES[i - 1].cap}</b> mesas</li>
        <li>🐱 Tus gatos producen <b>x${o.boost}</b></li>
        <li>✨ <span>${o.adds}</span></li>
      </ul>
      <button class="z-buy"><i></i><span></span></button>` : `<div class="z-crown">👑</div>
      <div class="z-name">MegaCorp S.A.</div>
      <p class="z-text">La empresa que te despidió. Cómprala y ganas el juego.</p>
      <button class="z-buy"><i></i><span></span></button>`);
    card.querySelector('.z-buy').addEventListener('click', () => o ? moveOffice(i) : buyMegaCorp());
    list.append(card, el('div', 'z-dots', OFFICES.map((_, k) => `<i class="${k <= S.office ? 'on' : k === i ? 'next' : ''}"></i>`).join('') + `<span>${S.office + 1} de ${OFFICES.length} zonas</span>`));
  }
  const cost = o ? officeCost(i) : MEGACORP_PRICE, b = list.querySelector('.z-buy'), done = !o && S.story.ended, can = !done && S.money >= cost;
  b.disabled = !can;
  toggle(b, 'can', can);
  b.querySelector('i').style.width = done ? '0' : Math.min(100, S.money / cost * 100).toFixed(1) + '%';
  setText(b.querySelector('span'), done ? 'Ya es tuya' : can ? `${o ? 'Ampliar' : 'Comprar'} · ${money(cost)}` : `${money(cost)} · ${etaText(cost)}`);
}

// ---------- Render: oficina visual ----------
function renderOfficeGrid() {
  if (!officeDirty) return;
  officeDirty = false;
  syncWorld();
}

// ---------- Render: los tres árboles (tu gato · tu equipo · máquinas) ----------
// Cada rama es un árbol de su color que crece hacia arriba desde un tronco común.
const BRANCH_META = {
  '🐾 Zarpas':     { t: 'Zarpas',     sub: 'Tu mesa y críticos',         c: '#ffb020' },
  '🏃 Patas':      { t: 'Patas',      sub: 'Velocidad y café',           c: '#22d3ee' },
  '🧠 Mente':      { t: 'Mente',      sub: 'Experiencia y maña',         c: '#c084fc' },
  '⚡ Trabajo':        { t: 'Trabajo',    sub: 'Trabajan más rápido',      c: '#22d3ee' },
  '🐾 Energía felina': { t: 'Energía',    sub: 'Andar, dormir y volver',   c: '#ff6fb5' },
  '📣 Encargos':       { t: 'Encargos',   sub: 'Cada uno paga más',        c: '#ffb020' },
  '🤝 Equipo':         { t: 'Equipo',     sub: 'Se ayudan y te ayudan',    c: '#4ade80' },
  '🧹 Limpieza':   { t: 'Limpieza',   sub: 'Papeles e impresora',     c: '#22d3ee' },
  '🧑‍💼 Gestión':    { t: 'Gestión',    sub: 'Trabajan por ti',         c: '#c084fc' },
  '☕ Energía':     { t: 'Energía',    sub: 'Tardan más en cansarse',  c: '#ffb020' },
  '🍣 Descansos':  { t: 'Descansos',  sub: 'Descansan más rápido',    c: '#ff6fb5' },
};
const SKILL_SHORT = { root: 'Tu mesa x2', a1: 'Más por ciclo', a2: 'Tu mesa x2', a6: 'Acelerón +1 s', a3: '+2,5% de tus gatos', a4: '+4% de crítico', a5: 'Tu mesa x2',
  e1: '+15% de velocidad', e2: 'Ayudas al pasar', e6: 'Recoges de lejos', e3: 'Café +50%', e4: 'Racha +50%', e5: 'Velocidad x2',
  d1: '+20% experiencia', d2: 'Fiebre 50% antes', d6: 'Tareas +30%', d3: 'Fiebre +3 s', d4: 'Tu mesa +10%', d5: 'Experiencia x2', final: 'Todo x3' };
function shortOf(s) {
  if (!s.tree) return SKILL_SHORT[s.id] || '';
  if (s.short) return s.short;
  return { speed: 'Rapidez +17%', double: 'Dobles +10%', walk: 'Andan +15%', sleep: 'Descansos −12%', stamina: 'Aguantan +15%', mood: 'Ánimo +12%', sprint: 'Acelerón +10%',
    value: 'Precio +35%', gold: 'Dorados +1%', hire: 'Contratar −7%', focus: 'Con dudas +20%', tidy: 'Recogen papeles', teamsize: '+1% por gato', clickpct: 'Tu mesa +8%' }[s.type] || '';
}
const branchColor = s => s.id === 'final' ? '#ffd23f' : (BRANCH_META[s.branch] || {}).c || '#ffd23f';

let skillNodes = {};
let treeTab = 'you';
const isTeam = () => treeTab !== 'you';        // los dos árboles que se pagan con dinero
const isBots = () => treeTab === 'bots';
const treeList = () => isBots() ? BOTS : isTeam() ? TEAM : SKILLS;
// de dónde sale cada rama: en tu gato, del talento que hace falta; en los otros dos, del nodo de debajo
const nodeReqs = s => s.tree ? (s.prev ? [s.prev] : []) : s.req;
const lvlOf = id => isTeam() ? upgLvl(id) : sk(id);
function teamState(u) {
  if (upgMaxed(u)) return 'maxed';
  if (!upgOpen(u)) return 'locked';
  return S.money >= upgradeCost(u) ? 'affordable' : 'available';
}
const nodeState = s => s.tree ? teamState(s) : skillState(s);
const SVGNS = 'http://www.w3.org/2000/svg';

// ---------- Árbol en pantallas pequeñas ----------
// Un árbol entero no cabe en un móvil: se ve una rama cada vez, de arriba abajo,
// y cada mejora explica qué hace y se compra desde su propia fila.
const treePhone = () => innerWidth < 700 || innerHeight < 500;
const treeBranch = {};   // rama abierta en cada árbol
function setTreeBranch(b) {
  treeBranch[treeTab] = b;
  for (const n of $('#skill-tree').querySelectorAll('.trow')) toggle(n, 'hidden', !!n.dataset.branch && n.dataset.branch !== b);
  for (const n of $('#tree-branches').children) toggle(n, 'active', n.dataset.branch === b);
  $('.skills-layout').scrollTop = 0;
}
function buildTreeRows() {
  const tree = $('#skill-tree'), bar = $('#tree-branches'), list = treeList();
  const branches = [...new Set(list.filter(s => s.branch).map(s => s.branch))];
  bar.innerHTML = '';
  for (const b of branches) {
    const c = el('button', '', BRANCH_META[b].t);
    c.dataset.branch = b;
    c.style.setProperty('--bc', BRANCH_META[b].c);
    c.addEventListener('click', () => { setTreeBranch(b); sfx('soft'); });
    bar.appendChild(c);
  }
  for (const s of [...list].sort((a, b) => a.y - b.y)) {
    if (s.id === 'root' && sk('root')) continue;   // ya comprada: no quita sitio (pero no desaparece al pulsarla)
    const n = el('div', 'trow', `<span class="tn-ring"><span class="tn-icon">${catIcon(s.id, s.icon)}</span><i class="tn-lock">🔒</i></span>
      <div class="tr-info"><div class="tr-top"><b class="tr-name">${s.name}</b><small class="tr-lvl"></small></div><p class="tr-desc">${s.desc}</p><div class="tr-stat"></div></div>
      <button class="tr-buy"></button>`);
    n.dataset.branch = s.branch || '';
    n.dataset.id = s.id;
    n.style.setProperty('--bc', branchColor(s));
    n.querySelector('.tr-buy').addEventListener('click', () => s.tree ? buyUpgrade(s.id) : learnSkill(s.id));
    tree.appendChild(n);
    skillNodes[s.id] = n;
  }
  // se abre por la rama de la mejor compra; después, por la última que miraste
  const top = bestBuy(list), any = list.find(s => s.branch && nodeState(s) === 'affordable');
  setTreeBranch(treeBranch[treeTab] || (top && top.branch) || (any && any.branch) || branches[0]);
}
// qué cambia el siguiente nivel: «antes → después»
function rowStat(s, st) {
  const cur = T => `${T[0]} `;
  if (s.tree) {
    const T = TEAM_STATS[s.type], up = s2 => { s2.upgrades[s.id] = upgLvl(s.id) + 1; };
    if (T) return cur(T) + (st === 'maxed' ? `<b>${T[3](T[2]())}</b>` : `${T[3](T[2]())} → <b>${T[3](preview(up, T[2]))}</b>`);
    const g = st !== 'maxed' && gainText(mps(), preview(up));
    return g ? `<b>${g}</b>` : '';
  }
  const w = st !== 'maxed' && skillPreviewRows(s)[0];
  return w ? `${w.icon} ${w.b} → <b>${w.a}</b>` : '';
}
function renderTreeRow(n, s, st, lvl, best) {
  const cls = 'trow ' + st + (s.branch ? '' : ' core') + (lvl > 0 ? ' owned' : '') + (best ? ' best' : '');
  const keep = ['hidden', 'burst'].filter(c => n.classList.contains(c)).map(c => ' ' + c).join('');
  if (n.className !== cls + keep) n.className = cls + keep;
  setText(n.querySelector('.tr-lvl'), s.max > 1 ? `Nv ${lvl}/${s.max}` : '');
  const need = st !== 'locked' ? '' : s.tree ? UPGRADES.find(x => x.id === s.after).name
    : s.req.filter(q => !sk(q)).map(q => SKILLS.find(x => x.id === q).name).join(' y ');
  setHTML(n.querySelector('.tr-stat'), need ? `🔒 Primero: <b>${need}</b>` : rowStat(s, st));
  const b = n.querySelector('.tr-buy');
  setHTML(b, st === 'maxed' ? (s.max > 1 ? '⭐ Máx.' : '✅') : `${s.tree ? money(upgradeCost(s)) : s.cost + ' 🐾'}<small>${st === 'affordable' ? (best ? '👍 ' : '') + (s.tree && !lvl ? 'Comprar' : 'Mejorar') : st === 'locked' ? 'Bloqueada' : s.tree ? 'Sin dinero' : 'Sin puntos'}</small>`);
  b.disabled = st !== 'affordable';
}

function buildSkillTree() {
  const phone = treePhone();
  toggle($('.tdrawer'), 'phone', phone);
  const tree = $('#skill-tree');
  const svg = $('#skill-lines');
  tree.querySelectorAll('.tnode, .trow, .tb-head, .tb-seed').forEach(n => n.remove());
  svg.innerHTML = '';
  skillNodes = {};
  if (phone) { selectedSkill = null; buildTreeRows(); return; }
  const list = treeList();
  const branches = [...new Set(list.filter(s => s.branch).map(s => s.branch))];
  const units = branches.map(() => 1), total = units.reduce((a, b) => a + b, 0);
  const edge = 64;
  const W = Math.max(total * 122, tree.clientWidth || 760), H = Math.max(420, tree.clientHeight || 560);
  svg.setAttribute('width', W);
  svg.setAttribute('height', H);
  const colAt = units.map((u, i) => (units.slice(0, i).reduce((a, b) => a + b, 0) + u / 2) * W / total);
  const topY = 102, rootY = H - (isTeam() ? 34 : 64), lowY = rootY - (isTeam() ? 76 : 98);
  // si falta alto, nodos más pequeños para que no se monten
  const rows = Math.max(...branches.map(b => new Set(list.filter(s => s.branch === b).map(s => s.y)).size));
  const rowStep = (lowY - topY) / Math.max(1, rows - 1);
  tree.classList.toggle('money', isTeam());   // con sitio para el efecto de cada mejora
  tree.classList.toggle('compact', rowStep < 100);
  tree.classList.toggle('tight', rowStep < 76);
  const P = {};
  const caps = new Set();
  branches.forEach((b, bi) => {
    const ns = list.filter(s => s.branch === b);
    const ys = [...new Set(ns.map(s => s.y))].sort((a, c) => a - c);
    const baseX = ns[0].x, cx = colAt[bi], colW = W / total * units[bi];
    const step = (lowY - topY) / Math.max(1, ys.length - 1);
    for (const s of ns) {
      const r = ys.indexOf(s.y);
      // las parejas se abren a los lados; las ramas rectas ondulan un poco
      const dx = isTeam() ? (r % 2 ? 1 : -1) * colW * 0.21 : (s.x - baseX) * colW * 0.5;
      P[s.id] = [Math.min(W - edge, Math.max(edge, cx + dx)), lowY - r * step];   // sin salirse por los lados
    }
    caps.add(ns.reduce((m, s) => s.y > m.y ? s : m).id);   // el remate de la rama
    const m = BRANCH_META[b] || { t: b, sub: '', c: '#fff' };
    const h = el('div', 'tb-head', `<b>${m.t}</b><small>${m.sub}</small>`);
    h.style.left = cx + 'px';
    h.style.width = Math.min(colW, 210) - 8 + 'px';
    h.style.setProperty('--bc', m.c);
    tree.appendChild(h);
  });
  // núcleo (abajo, de donde salen las ramas) y corona final (abajo a la derecha)
  for (const s of list) if (!s.branch) P[s.id] = s.id === 'final' ? [W - 50, rootY + 4] : [W / 2, rootY];
  const base = list.find(s => !s.branch && s.id !== 'final');
  const basePt = base ? P[base.id] : [W / 2, rootY];
  if (!base) {   // el árbol del equipo nace de una semilla decorativa
    const seed = el('div', 'tb-seed', catIcon(isBots() ? 'bots' : 'team', '😺'));
    seed.style.left = basePt[0] + 'px';
    seed.style.top = basePt[1] + 'px';
    tree.appendChild(seed);
  }
  // troncos y ramas
  for (const s of list) {
    if (s.id === 'final') continue;
    let reqs = nodeReqs(s);
    if (!reqs.length && s.branch) reqs = [null];
    for (const r of reqs) {
      const a = r ? P[r] : basePt, b = P[s.id];
      const rs = r && list.find(x => x.id === r);
      const trunk = !rs || !rs.branch;
      const my = (a[1] + b[1]) / 2;
      const p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', trunk ? `M${a[0]},${a[1]} C${a[0]},${a[1] - 50} ${b[0]},${b[1] + 90} ${b[0]},${b[1]}` : `M${a[0]},${a[1]} C${a[0]},${my} ${b[0]},${my} ${b[0]},${b[1]}`);
      p.setAttribute('class', 'tl' + (trunk ? ' trunk' : ''));
      p.style.setProperty('--bc', branchColor(s));
      p.dataset.from = r || '';
      p.dataset.to = s.id;
      svg.appendChild(p);
    }
  }
  for (const s of list) {
    const [x, y] = P[s.id];
    const kind = s.id === 'final' ? 'crown' : !s.branch ? 'rootn' : caps.has(s.id) ? 'cap' : '';
    const n = el('button', 'tnode ' + kind, `<span class="tn-ring"><span class="tn-icon">${catIcon(s.id, s.icon)}</span><i class="tn-lock">🔒</i></span><span class="tn-lvl"></span><span class="tn-name"></span><span class="tn-desc"></span>`);
    n.dataset.kind = kind;
    n.style.left = x + 'px';
    n.style.top = y + 'px';
    n.style.setProperty('--bc', branchColor(s));
    n.addEventListener('click', () => { selectedSkill = s.id; renderSkills(); sfx('soft'); });
    n.addEventListener('dblclick', () => s.tree ? buyUpgrade(s.id) : learnSkill(s.id));
    tree.appendChild(n);
    skillNodes[s.id] = n;
  }
}
function setTreeTab(t) {
  if (t === treeTab) return;
  treeTab = t;
  selectedSkill = null;
  buildSkillTree();
  skillSig = '';
  renderSkills();
  document.querySelectorAll('.tree-tabs button').forEach(b => b.classList.toggle('active', b.dataset.tree === t));
}
window.addEventListener('resize', () => { if (skillsOpen()) { buildSkillTree(); skillSig = ''; renderSkills(); } });
// al comprar en el árbol del equipo: el nodo estalla y se dice cuánto has ganado
function treeBurst(s, g) {
  const node = skillNodes[s.id];
  if (node) { node.classList.remove('burst'); void node.offsetWidth; node.classList.add('burst'); setTimeout(() => node.classList.remove('burst'), 900); }
  const box = $('#drawer-gain');
  if (box && skillsOpen()) {
    box.innerHTML = pix(`${catIcon(s.id, s.icon)} <b>${s.name}</b> ${g ? '· ' + g : s.max > 1 ? '· nivel ' + upgLvl(s.id) : '· ¡comprada!'}`);
    box.classList.remove('show'); void box.offsetWidth; box.classList.add('show');
  }
}

let skillSig = '';
// Ficha de tu gato: lo que ya has mejorado de tu personaje
function playerSheet() {
  const row = (i, k, v) => `<div class="ps-row"><span>${i} ${k}</span><b>${v}</b></div>`;
  return `<div class="psheet">
    <div class="ps-head">${spriteImg('you')}<div><b>Tu gato</b><small>Nivel ${S.level} · rango ${playerRank()}</small></div></div>
    ${row('🏃', 'Velocidad', 'x' + fmt(playerSpeedMult(), 2))}
    ${row('🪑', 'Cada ciclo', money(cycleValue()))}
    ${row('⏱️', 'Ciclo', fmt(DESK_SECS / deskSpeed(), 2) + ' s')}
    ${row('🧹', 'Tus tareas', 'x' + fmt(taskBonus(), 2))}
    ${row('🎯', 'Críticos', Math.round(critChance() * 100) + '% · x' + critMult())}
    ${row('🔥', 'Fiebre', feverSecs() + ' s · recarga x' + fmt(feverFill() / FEVER_FILL, 2))}
    ${row('⚡', 'Racha', 'dura x' + fmt(30 / comboDecay(), 2))}
  </div>`;
}
// Qué dato cambia cada tipo de mejora: [icono, nombre, valor, formato]
const pc = v => Math.round(v * 100) + '%', secs = v => fmt(v, 1) + ' s';
const TEAM_STATS = {
  speed: ['⚡', 'Un encargo cada', () => orderSecs(), v => fmt(v, 2) + ' s'],
  teamsize: ['⚡', 'Un encargo cada', () => orderSecs(), v => fmt(v, 2) + ' s'],
  double: ['✌️', 'Encargos dobles', () => doubleChance(), pc],
  walk: ['🐾', 'Velocidad al andar', () => walkSpeed(), v => 'x' + fmt(v, 2)],
  sleep: ['😴', 'Descansan', () => restSecs(), secs],
  stamina: ['💪', 'Aguantan', () => workSecs(), secs],
  mood: ['😺', 'Ánimo', () => mood(), v => 'x' + fmt(v, 2)],
  sprint: ['🚀', 'Acelerón al volver', () => sprintPart(), v => pc(v) + ' del turno'],
  value: ['💶', 'Precio de los encargos', () => valuePerPT(), v => 'x' + fmt(v, 2)],
  gold: ['⭐', 'Encargos dorados', () => goldChance(), pc],
  hire: ['📝', 'Contratar un gato', () => workerCost(WORKERS[0]), money],
  focus: ['❓', 'Rinden con dudas', () => focusPart(), pc],
  tidy: ['📄', 'Recogen papeles', () => tidyReach() / TILE, v => v ? 'a ' + fmt(v, 1) + ' casillas' : 'no'],
  clickpct: ['🪑', 'Cada ciclo tuyo', () => cycleValue(), money],
};
// Ficha del equipo: cómo trabajan tus gatos
function teamSheet() {
  const row = (i, k, v) => `<div class="ps-row"><span>${i} ${k}</span><b>${v}</b></div>`;
  const owned = upgLevels(S, TEAM), all = TEAM.reduce((a, u) => a + u.max, 0);
  return `<div class="psheet">
    <div class="ps-head"><img class="sprite" src="${workerPic('gato')}" alt=""><div><b>Tu equipo</b><small>${fmt(totalWorkers())} gatos · ${owned} / ${all} niveles</small></div></div>
    ${row('🐱', 'Producen', money(staffPTps() * valuePerPT()) + '/s')}
    ${['speed', 'walk', 'stamina', 'sleep', 'mood', ...['double', 'gold', 'sprint'].filter(k => teamSum(k))].map(k => { const [i, n, f, v] = TEAM_STATS[k]; return row(i, n, v(f())); }).join('')}
  </div>`;
}
// Ficha de las máquinas: cuánto rato trabajan y descansan tus gatos
function botSheet() {
  const row = (i, k, v) => `<div class="ps-row"><span>${i} ${k}</span><b>${v}</b></div>`;
  return `<div class="psheet">
    <div class="ps-head">${spriteImg('camarero')}<div><b>Tus máquinas</b><small>${BOTS.filter(u => hasUpg(u.id)).length} / ${BOTS.length} compradas</small></div></div>
    ${row('💼', 'Trabajan', Math.round(workSecs()) + ' s') + row('😴', 'Descansan', Math.round(restSecs()) + ' s') + row('😺', 'Ánimo', 'x' + fmt(mood(), 2))}
    ${machineCount() < MACHINE_COST.length ? row('🛒', 'Próxima máquina', money(machineCost())) : ''}
    ${row('📄', 'Papeles', 'x' + fmt(paperAuto(), 1))}
  </div>`;
}

// de lo que puedes pagar ahora, lo que más dinero da por lo que cuesta
function bestBuy(list) {
  let best = null, bv = 0;
  const base = mps(), bag = isTeam() ? 'upgrades' : 'skills';
  for (const s of list) {
    if (nodeState(s) !== 'affordable') continue;
    const d = preview(st => { st[bag][s.id] = (+st[bag][s.id] || 0) + 1; }) - base, v = d / (s.tree ? upgradeCost(s) : s.cost);
    if (d > base * 1e-4 && v > bv) { bv = v; best = s; }
  }
  return best;
}

function renderSkills() {
  // contador del botón (siempre, aunque los árboles estén cerrados)
  let affS = 0, affT = 0, affB = 0;
  for (const s of SKILLS) if (skillState(s) === 'affordable') affS++;
  for (const u of TEAM) if (teamState(u) === 'affordable') affT++;
  for (const u of BOTS) if (teamState(u) === 'affordable') affB++;
  const bs = $('#badge-skills');
  toggle(bs, 'hidden', affS + affT + affB === 0);
  setText(bs, String(affS + affT + affB));
  toggle($('[data-tree=you]'), 'has', affS > 0);
  toggle($('[data-tree=bots]'), 'has', affB > 0);
  toggle($('[data-tree=team]'), 'has', affT > 0);
  setHTML($('#drawer-sp'), isTeam() ? `💰 <b>${money(S.money)}</b>` : `🐾 <b>${S.sp}</b> punto${S.sp === 1 ? '' : 's'} de talento`);
  if (!skillsOpen()) return;
  setHTML($('#tree-level'), `<b>NIVEL ${S.level}</b><i><u style="width:${Math.min(100, S.xp / xpNeeded(S.level) * 100).toFixed(1)}%"></u></i>`);
  const list = treeList();
  const sig = treeTab + '|' + S.sp + '|' + list.map(s => nodeState(s) + lvlOf(s.id)).join(',') + '|' + JSON.stringify(S.skills) + '|' + selectedSkill + '|' + S.office;
  if (sig === skillSig) return;
  skillSig = sig;

  const top = bestBuy(list);
  for (const s of list) {
    const n = skillNodes[s.id];
    if (!n) continue;
    const st = nodeState(s);
    const lvl = lvlOf(s.id);
    if (n.classList.contains('trow')) { renderTreeRow(n, s, st, lvl, top === s); continue; }
    const cls = 'tnode ' + n.dataset.kind + ' ' + st + (lvl > 0 ? ' owned' : '') + (selectedSkill === s.id ? ' selected' : '') + (top === s ? ' best' : '');
    if (n.className.replace(' burst', '') !== cls) n.className = cls + (n.classList.contains('burst') ? ' burst' : '');
    setText(n.querySelector('.tn-lvl'), s.tree ? (lvl >= s.max ? (s.max > 1 ? '⭐ MÁX' : '✓') : money(upgradeCost(s))) : `${lvl}/${s.max}`);
    setText(n.querySelector('.tn-name'), s.name);
    setText(n.querySelector('.tn-desc'), (s.tree && s.max > 1 ? `Nv ${lvl}/${s.max} · ` : '') + shortOf(s));
  }
  for (const p of $('#skill-lines').querySelectorAll('path')) {
    const to = list.find(x => x.id === p.dataset.to);
    const active = to.tree ? !to.after || hasUpg(to.after) : p.dataset.from ? lvlOf(p.dataset.from) > 0 : true;
    const done = active && lvlOf(p.dataset.to) > 0;
    p.setAttribute('class', p.getAttribute('class').replace(/ (active|done)/g, '') + (done ? ' done' : active ? ' active' : ''));
  }
  for (const c of $('#tree-branches').children) toggle(c, 'has', treePhone() && list.some(s => s.branch === c.dataset.branch && nodeState(s) === 'affordable'));
  // pie: ampliaciones y mejoras compradas
  const oi = S.office;
  const steps = [oi - 1, oi, oi + 1].filter(i => OFFICES[i]).map(i => `<span class="${i === oi ? 'on' : ''}">${OFFICES[i].emoji} ${OFFICES[i].name}</span>`);
  if (oi >= OFFICES.length - 2) steps.push('<span>👑 MegaCorp</span>');
  setHTML($('#tree-path'), steps.join('<i>→</i>'));
  const got = isTeam() ? upgLevels(S, list) : SKILLS.reduce((a, s) => a + sk(s.id), 0);
  const tot = isTeam() ? list.reduce((a, u) => a + u.max, 0) : SKILLS.reduce((a, s) => a + s.max, 0);
  setHTML($('#tree-mastery'), `<span>${isBots() ? 'Máquinas' : isTeam() ? 'Equipo' : 'Tu gato'}: <b>${got} / ${tot}</b> ${isTeam() ? 'niveles' : 'talentos'}</span><i><u style="width:${(got / tot * 100).toFixed(1)}%"></u></i>`);

  const d = $('#skill-detail');
  const affordable = isBots() ? affB : isTeam() ? affT : affS;
  if (!selectedSkill) {
    d.innerHTML = isTeam()
      ? pix(`<div class="ti-head">${isBots() ? 'Máquinas' : 'Tu equipo'}</div>
        ${isBots() ? botSheet() : teamSheet()}
        <p>${isBots() ? 'Hacen tareas por ti y cuidan de tus gatos. <b>Todas cuestan lo mismo</b>, y cada una que compras encarece la siguiente: tú eliges el orden.' : 'Cada mejora cambia algo de <b>todos tus gatos</b>. Compra en el orden que quieras: el primer nivel de cada una es barato.'}</p>
        ${affordable ? `<p class="sd-hint">✨ ¡Puedes comprar ${affordable}!${top ? ' 👍 = la que más te da ahora' : ''}</p>` : ''}`)
      : pix(`<div class="ti-head">Tu gato</div>
        ${playerSheet()}
        <p>Cada nivel te da <b>1 punto</b> para mejorar a tu gato.</p>
        <p class="muted">Sube por la rama que quieras.</p>
        ${affordable ? `<p class="sd-hint">✨ ¡Puedes aprender ${affordable}!${top ? ' 👍 = la que más dinero te da ahora' : ''}</p>` : ''}`);
    return;
  }
  const s = list.find(x => x.id === selectedSkill);
  if (!s) { selectedSkill = null; skillSig = ''; return; }
  if (s.tree) { renderTeamDetail(d, s); return; }
  const st = skillState(s);
  const reqNames = s.req.map(r => SKILLS.find(x => x.id === r).name).join(' y ');
  let btnTxt = 'Mejorar';
  if (st === 'maxed') btnTxt = '⭐ Nivel máximo';
  else if (st === 'locked') btnTxt = '🔒 Bloqueado';
  else if (st === 'available') btnTxt = `Te faltan ${s.cost - S.sp} punto${s.cost - S.sp > 1 ? 's' : ''}`;
  let effect = '', gain = '';
  if (st !== 'maxed') {
    const rows = skillPreviewRows(s);
    if (rows.length) effect = `<div class="sd-effects">${rows.map(r => `<div class="sd-row"><span>${r.icon} ${r.label}</span><span><s>${r.b}</s> → <b>${r.a}</b></span></div>`).join('')}</div>`;
    const g = gainText(mps(), preview(st2 => { st2.skills[s.id] = (st2.skills[s.id] || 0) + 1; }));
    if (g) gain = g;
  }
  d.innerHTML = pix(`
    <div class="ti-head">Info de talento</div>
    <div class="ti-pic" style="--bc:${branchColor(s)}">${catIcon(s.id, s.icon)}</div>
    <div class="ti-name">${s.name}</div>
    <div class="ti-lvl" style="--bc:${branchColor(s)}">(Nivel ${sk(s.id)}/${s.max})</div>
    <p class="ti-desc">${s.desc}</p>
    ${effect}
    ${st === 'locked' ? `<p class="muted ti-desc">Requiere: ${reqNames}</p>` : ''}
    ${st !== 'maxed' ? `<div class="ti-cost">${s.cost} 🐾 punto${s.cost > 1 ? 's' : ''}</div>` : ''}
    <button class="btn ti-btn" id="learn-btn" ${st !== 'affordable' ? 'disabled' : ''}>${btnTxt}</button>
    ${gain ? `<div class="ti-gain">${gain}</div>` : ''}`);
  $('#learn-btn').addEventListener('click', () => learnSkill(s.id));
}
function renderTeamDetail(d, u) {
  const st = teamState(u), cost = upgradeCost(u);
  const lvl = upgLvl(u.id);
  let btn = lvl ? 'Subir a nivel ' + (lvl + 1) : 'Comprar';
  if (st === 'maxed') btn = u.max > 1 ? '⭐ Nivel máximo' : '✅ Comprada';
  else if (st === 'locked') btn = '🔒 Bloqueada';
  else if (st === 'available') btn = `Te faltan ${money(cost - S.money)}`;
  const lock = u.after && !hasUpg(u.after) ? `Primero: ${UPGRADES.find(x => x.id === u.after).name}` : '';
  const up = s2 => { s2.upgrades[u.id] = lvl + 1; }, T = TEAM_STATS[u.type];
  const g = st !== 'maxed' ? gainText(mps(), preview(up)) : '';
  const stat = T ? `<div class="sd-effects"><div class="sd-row"><span>${T[0]} ${T[1]}</span><span>${st === 'maxed' ? `<b>${T[3](T[2]())}</b>` : `<s>${T[3](T[2]())}</s> → <b>${T[3](preview(up, T[2]))}</b>`}</span></div></div>` : '';
  d.innerHTML = pix(`
    <div class="ti-head">Info de mejora</div>
    <div class="ti-pic" style="--bc:${branchColor(u)}">${catIcon(u.id, u.icon)}</div>
    <div class="ti-name">${u.name}</div>
    <div class="ti-lvl" style="--bc:${branchColor(u)}">${(BRANCH_META[u.branch] || {}).t || ''} · ${u.max > 1 ? `nivel ${lvl} de ${u.max}` : lvl ? 'comprada' : 'máquina'}</div>
    <p class="ti-desc">${u.max > 1 ? '<small class="ti-per">Cada nivel</small>' : ''}${u.desc}</p>
    ${stat}
    ${lock ? `<p class="muted ti-desc">${lock}</p>` : ''}
    ${st !== 'maxed' ? `<div class="ti-cost">💰 ${money(cost)}</div>` : ''}
    ${st === 'available' ? `<p class="muted ti-desc">${etaText(cost)}</p>` : ''}
    <button class="btn ti-btn" id="learn-btn" ${st !== 'affordable' ? 'disabled' : ''}>${btn}</button>
    ${g ? `<div class="ti-gain">${g}</div>` : (st !== 'maxed' && UPG_HINT[u.type] ? `<div class="ti-gain">${UPG_HINT[u.type]}</div>` : '')}`);
  $('#learn-btn').addEventListener('click', () => buyUpgrade(u.id));
}

// ---------- Render: logros ----------
let achSig = -1;
function renderAchievements() {
  achSig = achCount();
  const list = $('#ach-list');
  list.innerHTML = '';
  for (const a of ACHIEVEMENTS) {
    const got = !!S.achievements[a.id];
    const c = el('div', 'ach' + (got ? ' got' : ''),
      `<span class="ach-icon">${got ? a.icon : '❔'}</span><span class="ach-name">${a.name}</span><span class="ach-desc">${a.desc}</span>`);
    list.appendChild(c);
  }
  setText($('#ach-summary'), `${achCount()} / ${ACHIEVEMENTS.length} logros · Cada logro da +${achPct()}% de producción (ahora +${achCount() * achPct()}%).`);
}

// ---------- Render: estadísticas ----------
function renderStats() {
  const rows = [
    ['Tiempo jugado', fmtTime(S.stats.playTime)],
    ['Ciclos de tu mesa', fmt(S.stats.cycles || 0)],
    ['Ciclos críticos', fmt(S.stats.crits)],
    ['Trabajo producido (unidades)', fmt(S.stats.totalPT)],
    ['Facturado en esta empresa', money(S.stats.runEarned)],
    ['Facturado en total', money(S.stats.lifetimeEarned)],
    ['Papeles recogidos', fmt(S.stats.papers || 0)],
    ['Gatos ayudados', fmt(S.stats.helps || 0)],
    ['Atascos de impresora resueltos', fmt(S.stats.jams || 0)],
    ['Muebles instalados', `${Object.keys(S.decor || {}).length} / ${DECOR.length}`],
    ['Partidas en la recreativa', fmt(S.stats.arcade || 0)],
    ['Empleados', fmt(totalWorkers())],
    ['Cada ciclo de tu mesa', money(cycleValue())],
    ['Duración del ciclo', fmt(DESK_SECS / deskSpeed(), 2) + ' s'],
    ['Probabilidad de crítico', Math.round(critChance() * 100) + '%'],
    ['Automatizaciones', `${AUTOMATIONS.filter(a => hasUpg(a.id)).length} / ${AUTOMATIONS.length}`],
    ['Empujón (por llevar mucho en esta zona)', 'x' + fmt(zoneBoost(), 2)],
    ['Multiplicador global', 'x' + fmt(globalMult())],
    ['Multiplicador de personal', 'x' + fmt(staffMult())],
    ['Multiplicador de experiencia', 'x' + fmt(xpMult())],
  ];
  const html = rows.map(([k, v]) => `<div class="srow"><span>${k}</span><b>${v}</b></div>`).join('');
  const t = $('#stats-table');
  if (t.innerHTML !== html) t.innerHTML = html;
}

// ---------- Render: cabecera y mesa ----------
function renderTop() {
  const ptps = staffPTps() + (world.deskOn ? deskPTps() : 0);   // tu mesa solo cuenta si está en marcha
  const vpt = valuePerPT();

  setText($('#money-ps'), money(ptps * vpt) + '/s');
  // objetivo cercano: la siguiente ampliación
  const nxt = OFFICES[S.office + 1];
  if (!nxt && !S.story.ended) {
    // con la oficina completa, la meta es comprar MegaCorp
    setHTML($('#goal-text'), `Meta final: 👑 MegaCorp ${money(Math.min(S.money, MEGACORP_PRICE))} / ${money(MEGACORP_PRICE)}`);
    $('#goal-fill').style.width = Math.min(100, S.money / MEGACORP_PRICE * 100).toFixed(1) + '%';
    toggle($('#goal-fill').parentNode, 'ready', S.money >= MEGACORP_PRICE);
  } else if (nxt) {
    const c = officeCost(S.office + 1), soon = (c - S.money) / Math.max(1e-9, ptps * vpt) < 60;   // a menos de un minuto, mejor ahorrar
    setHTML($('#goal-text'), S.money >= c ? `🧱 Ampliar: ${nxt.name}` : soon ? `🧱 Ahorra: amplías ${etaText(c)}` : `🧱 ${nxt.name}: ${money(S.money)} / ${money(c)}`);
    $('#goal-fill').style.width = Math.min(100, S.money / c * 100).toFixed(1) + '%';
    toggle($('#goal-fill').parentNode, 'ready', S.money >= c);
    toggle($('#goal'), 'go', S.money >= c);
    toggle($('#badge-office'), 'hidden', S.money < c);
  } else { setHTML($('#goal-text'), '🏆 ¡Oficina completa!'); $('#goal-fill').style.width = '100%'; }
  if (!nxt) { toggle($('#goal'), 'go', false); toggle($('#badge-office'), 'hidden', true); }
  setText($('#level'), String(S.level));
  setText($('#sp'), String(S.sp));
  const need = xpNeeded(S.level);
  $('#xp-fill').style.width = Math.min(100, S.xp / need * 100) + '%';
  setText($('#xp-text'), `${fmt(S.xp)} / ${fmt(need)} XP`);
  setText($('#company-name'), S.companyName);
  setHTML($('#office-name'), `🏢 Zonas ${S.office + 1}/${OFFICES.length}`);
  document.title = `${money(S.money)} · Oficina Incremental`;
}

let activeTab = 'staff';

// ---------- Desplegable del árbol de habilidades ----------
function skillsOpen() { return !$('#skills-drawer').classList.contains('hidden'); }
function toggleSkills(force, tab) {
  const switching = tab && tab !== treeTab;
  const open = force === undefined ? (switching || !skillsOpen()) : force;
  if (switching && open) setTreeTab(tab);
  if (open === skillsOpen()) return;
  $('#skills-drawer').classList.toggle('hidden', !open);
  $('#skills-btn').classList.toggle('active', open);
  sfx('soft');
  world.keys = {};
  if (open) {
    $('#floaters').innerHTML = ''; // quita los textos flotantes que estuvieran en pantalla
    document.querySelectorAll('.coin-fly').forEach(c => c.remove());
    buildSkillTree();   // ya visible: se ajusta a su tamaño
    skillSig = '';
    renderSkills();
  }
  hintSig = '';
  applyHints();
}
function renderActiveTab() {
  previewTick = previewDue();
  if (previewTick) previewAt = Date.now();
  renderWorkers();     // siempre: actualiza el contador de la pestaña
  if (activeTab === 'office') renderOffices();
  if (activeTab === 'decor') renderDecor();
  if (activeTab === 'stats') renderStats();
  if (activeTab === 'achievements' && achSig !== achCount()) renderAchievements();
  renderSkills();     // siempre: actualiza los contadores de los árboles
}

function renderAll() {
  renderWorkers(true);
  renderOffices(true);
  renderDecor(true);
  skillSig = '';
  renderSkills();
  renderAchievements();
  renderStats();
  renderTop();
  renderOfficeGrid();
}

// ---------- Eventos de la interfaz ----------
function bindUI() {
  $('#mute-btn').addEventListener('click', () => setMuted(!S.muted));
  $('#mute-top').addEventListener('click', () => setMuted(!S.muted));
  window.addEventListener('keydown', e => { if (e.key.toLowerCase() === 'm' && !world.player.seated && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) setMuted(!S.muted); });

  // panel derecho retráctil y seguimiento de misiones plegable
  const side = $('#side');
  const setSide = open => {
    toggle(side, 'closed', !open);
    localStorage.setItem('oi-side', open ? '1' : '0');
    setTimeout(fitView, 260);
  };
  setSide(localStorage.getItem('oi-side') !== '0' && innerWidth >= 700);
  $('#side-toggle').addEventListener('click', () => { setSide(side.classList.contains('closed')); sfx('soft'); });
  $('#tracker-toggle').addEventListener('click', () => { $('#tracker').classList.toggle('collapsed'); sfx('soft'); });

  // el objetivo de arriba también es un botón: amplía si te llega o te enseña la ficha
  $('#goal').addEventListener('click', () => {
    if ($('#goal').classList.contains('go')) moveOffice(S.office + 1);
    else { setSide(true); $('[data-tab=office]').click(); }
  });
  $('#skills-btn').addEventListener('click', () => toggleSkills());
  document.querySelectorAll('.tree-tabs button').forEach(b => b.addEventListener('click', () => { setTreeTab(b.dataset.tree); sfx('soft'); }));
  $('#skills-close').addEventListener('click', () => toggleSkills(false));
  $('#skills-drawer').addEventListener('click', e => { if (e.target.id === 'skills-drawer') toggleSkills(false); });

  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (side.classList.contains('closed')) setSide(true);
    activeTab = b.dataset.tab;
    document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('active', x === b));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + activeTab));
    if (activeTab === 'achievements') renderAchievements();
    $('#tab-scroll').scrollTop = 0;
    if (activeTab === 'settings') $('#name-input').value = S.companyName;
    refreshHints();
    sfx('soft');
    renderActiveTab();
  });

  $('#prompt').addEventListener('click', promptGo);

  $('#name-input').addEventListener('input', e => { S.companyName = e.target.value.trim() || 'Mi Empresa S.L.'; });
  $('#save-btn').addEventListener('click', () => save(false));
  $('#export-btn').addEventListener('click', () => {
    save();
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
    $('#save-text').value = code;
    $('#save-text').select();
    navigator.clipboard?.writeText(code).then(() => toast('📋 Código copiado al portapapeles')).catch(() => {});
  });
  $('#import-btn').addEventListener('click', () => {
    const code = $('#save-text').value.trim();
    if (!code) { toast('Pega primero un código de partida', 'warn'); return; }
    try {
      const data = JSON.parse(decodeURIComponent(escape(atob(code))));
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('save');
      S = mergeState(data);
      resetRuntime();
      save();
      renderAll();
      toast('📥 Partida importada');
    } catch (e) { toast('❌ Código no válido', 'warn'); }
  });
  $('#reset-btn').addEventListener('click', () => showMenu('confirm')); // mismo flujo que «Nueva partida»
  $('#modal-close').addEventListener('click', () => $('#modal').classList.add('hidden'));
  window.addEventListener('beforeunload', () => { if (gameStarted) save(); });
}

