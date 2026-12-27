/* ============================================================
   DATOS DEL JUEGO: gatos, zonas de la oficina, mejoras, habilidades y logros
   ============================================================ */

// ---------- Gatos ----------
// Todos los gatos hacen el mismo trabajo y mejoran a la vez (árboles y ampliaciones).
// Lo único que cambia de uno a otro es su aspecto, que sale al azar (catLook, en sprites.js).
// base: € por segundo de cada gato · cost: lo que cuesta el primero · growth: cuánto se encarece el siguiente
const WORKERS = [
  { id: 'gato', color: '#4cc268', name: 'Gato', emoji: '🐱', base: 0.6, cost: 15, growth: 2.5, minOffice: 0, desc: 'Trabaja solo y factura cada segundo.' },
];

// ---------- Zonas de la oficina ----------
// Toda la partida pasa en la misma sala. S.office es la última zona abierta; cada ampliación abre la siguiente.
// cap: gatos que caben en total · boost: cuántas veces más produce cada gato al abrirla · adds: lo que se ve de nuevo
const OFFICES = [
  { name: 'Garaje',            emoji: '🏚️', cap: 3,  boost: 1,  cost: 0,     desc: 'Aquí empieza todo.', adds: '' },
  { name: 'Sala de trabajo',   emoji: '🖥️', cap: 6,  boost: 8,  cost: 2.2e3,  desc: 'Más mesas para más gatos.',
    adds: 'Una sala amplia con archivador' },
  { name: 'Zona de descanso',  emoji: '🛋️', cap: 9,  boost: 10, cost: 5e4, desc: 'Más sitio para echar una cabezada.',
    adds: '<b>3 pufs</b> para descansar' },
  { name: 'Cocina',            emoji: '🍳', cap: 12, boost: 5,  cost: 6e6,   desc: 'Cuencos llenos todo el día.',
    adds: '<b>2 cuencos</b> de comida' },
  { name: 'Comedor',           emoji: '🍣', cap: 16, boost: 3,  cost: 2.5e9,   desc: 'Una mesa larga para toda la manada.',
    adds: 'Una mesa para que coman <b>4 gatos</b>' },
  { name: 'Sala de siestas',   emoji: '🛏️', cap: 20, boost: 3,  cost: 5e11, desc: 'Camas blanditas y poca luz.',
    adds: '<b>4 camas</b> para la siesta' },
  { name: 'Taller de robots',  emoji: '🔧', cap: 24, boost: 3,  cost: 1.2e14, desc: 'Donde nacen tus máquinas.',
    adds: 'El banco donde se montan los robots' },
  { name: 'Jardín interior',   emoji: '🌳', cap: 30, boost: 2,  cost: 2.5e15, desc: 'Un rascador gigante. La oficina está completa.',
    adds: 'Un <b>rascador gigante</b> para descansar' },
];

// La meta del juego, con la oficina completa: comprar la empresa que te despidió
const MEGACORP_PRICE = 2.5e16;

// ---------- Mejoras ----------
// Las mejoras de los gatos están en el árbol de tu equipo y mejoran a todos a la vez
const UPGRADES = [];


// ---------- Máquinas ----------
// Tercer árbol. Todas están a la venta desde el principio y TODAS CUESTAN LO MISMO: cada una que compras encarece
// la siguiente (MACHINE_COST), así que tú decides qué automatizar antes. Las piezas (after) mejoran una máquina concreta.
// machine: es una máquina · cost: en las máquinas, lo que cuesta su nivel 2; en las piezas, el primer nivel
// key: tarea que hacen por ti y que se puede apagar en el panel de gatos
// work: cuánto más aguantan los gatos sin cansarse · rest: cuánto duran los descansos · speed: cuánto más rápido trabajan
// (todos estos efectos son por nivel) · max: niveles · grow: cuánto se encarece cada nivel
// paper: valor de los papeles que recogen las máquinas · desk: velocidad del robot de tu mesa
const MACHINE_COST = [400, 5e3, 4e4, 2.5e5, 1.5e6, 8e6, 6e7, 5e8, 4e9, 3e10, 3e11, 3e12];
const BOT_GROW = 120;
const BOT_BRANCHES = ['🧹 Limpieza', '🧑‍💼 Gestión', '☕ Energía', '🍣 Descansos'];
const BOTS = [
  { id: 'a_papers', branch: 0, machine: true, key: 'papers', label: 'Recoger papeles', name: 'Gato aspiradora', icon: '🧹', short: 'Recoge los papeles',
    desc: 'Recoge sola los papeles del suelo.', relief: 'Ya no tienes que recoger papeles' },
  { id: 'm_vac2', branch: 0, after: 'a_papers', name: 'Depósito grande', icon: '🧺', cost: 5000, max: 5, paper: 1.2, short: 'Papeles +20%',
    desc: 'La aspiradora corre <b>más</b> y sus papeles valen un <b>20% más</b>.' },
  { id: 'a_print', branch: 0, machine: true, key: 'print', label: 'Arreglar impresora', name: 'Zarpa mecánica', icon: '🦾', short: 'Arregla la impresora',
    desc: 'Arregla sola la impresora cuando se atasca.', relief: 'La impresora se arregla sola' },
  { id: 'a_drone', branch: 0, after: 'a_papers', machine: true, name: 'Dron triturador', icon: '🛸', cost: 1e6, max: 5, paper: 1.2, short: 'Papeles +20%',
    desc: 'Lleva los papeles a la trituradora: valen un <b>20% más</b>.' },
  { id: 'm_drone2', branch: 0, after: 'a_drone', name: 'Turbohélices', icon: '🌀', cost: 3e6, max: 5, paper: 1.2, short: 'Papeles +20%',
    desc: 'El dron vuela más rápido: los papeles valen un <b>20% más</b>.' },

  { id: 'a_hire', branch: 1, machine: true, key: 'hire', label: 'Contratar', name: 'Jefa de personal', icon: '🧑‍💼', short: 'Contrata por ti',
    desc: 'Contrata gatos sola cuando hay mesas libres.', relief: 'Las mesas se llenan solas' },
  { id: 'm_hire2', branch: 1, after: 'a_hire', name: 'Bolsa de empleo', icon: '📋', cost: 3e5, max: 5, hire: 0.8, short: 'Contratar −20%',
    desc: 'Contratar gatos cuesta un <b>20% menos</b>.' },
  { id: 'a_type', branch: 1, machine: true, key: 'type', label: 'Tu mesa', name: 'Robot oficinista', icon: '⌨️', short: 'Trabaja en tu mesa',
    desc: 'Trabaja en tu mesa aunque no estés, un <b>50% más rápido</b>.', relief: 'Tu mesa ya trabaja sin ti' },
  { id: 'm_type2', branch: 1, after: 'a_type', name: 'Teclado turbo', icon: '🎹', cost: 3e4, max: 5, desk: 1.1, short: 'Tu mesa +10%',
    desc: 'Tu mesa va un <b>10% más rápida</b>.' },
  { id: 'a_upg', branch: 1, machine: true, key: 'upg', label: 'Comprar mejoras', name: 'Gestor de compras', icon: '🛒', short: 'Compra mejoras por ti',
    desc: 'Compra solo las mejoras baratas del árbol de tu equipo.', relief: 'Las mejoras se compran solas' },

  { id: 'a_help', branch: 2, machine: true, key: 'help', label: 'Resolver dudas', name: 'Gato supervisor', icon: '👓', short: 'Resuelve los «?»',
    desc: 'Ayuda a los gatos con <b>«?»</b> y te trae café.', relief: 'Las dudas se resuelven solas' },
  { id: 'a_cart', branch: 2, machine: true, name: 'Carrito de café', icon: '☕', cost: 2e5, max: 5, work: 1.1, short: 'Aguantan +10%',
    desc: 'Lleva café a las mesas: tus gatos aguantan un <b>10% más</b> sin cansarse.' },
  { id: 'm_cart2', branch: 2, after: 'a_cart', name: 'Café doble', icon: '🫘', cost: 1e5, max: 5, work: 1.1, short: 'Aguantan +10%',
    desc: 'Tus gatos aguantan un <b>10% más</b> sin cansarse.' },
  { id: 'a_massage', branch: 2, machine: true, name: 'Robot masajista', icon: '💆', cost: 2e7, max: 5, speed: 1.1, short: 'Rapidez +10%',
    desc: 'Da masajes en la mesa: trabajan un <b>10% más rápido</b>.' },
  { id: 'm_massage2', branch: 2, after: 'a_massage', name: 'Aceite de hierba gatera', icon: '🌿', cost: 6e7, max: 5, speed: 1.1, short: 'Rapidez +10%',
    desc: 'Masajes aún mejores: trabajan un <b>10% más rápido</b>.' },

  { id: 'a_waiter', branch: 3, machine: true, name: 'Robot camarero', icon: '🍽️', cost: 5e5, max: 5, rest: 0.93, short: 'Descansos −7%',
    desc: 'Lleva pescado a los gatos con hambre. Los descansos duran un <b>7% menos</b>.' },
  { id: 'a_sushi', branch: 3, machine: true, name: 'Cinta de sushi', icon: '🍣', cost: 1.5e6, max: 5, rest: 0.93, short: 'Descansos −7%',
    desc: 'Comen sin hacer cola: los descansos duran un <b>7% menos</b>.' },
  { id: 'm_waiter2', branch: 3, after: 'a_waiter', name: 'Patines', icon: '🛼', cost: 1e6, max: 5, rest: 0.93, short: 'Descansos −7%',
    desc: 'El camarero corre más: los descansos duran un <b>7% menos</b>.' },
  { id: 'a_beds', branch: 3, machine: true, name: 'Camas calientes', icon: '🔥', cost: 5e6, max: 5, rest: 0.9, short: 'Descansos −10%',
    desc: 'Se duermen al momento: los descansos duran un <b>10% menos</b>.' },
  { id: 'm_beds2', branch: 3, after: 'a_beds', name: 'Mantas de lana', icon: '🧶', cost: 2e7, max: 5, speed: 1.1, short: 'Rapidez +10%',
    desc: 'Se despiertan como nuevos: trabajan un <b>10% más rápido</b>.' },
];
// tareas que se hacen solas (tienen interruptor en el panel)
const AUTOMATIONS = BOTS.filter(b => b.key);
// ---------- Árbol de tu equipo (se compra con dinero) ----------
// Cuatro ramas. Todas las mejoras están a la venta desde el principio: el primer nivel es barato y cada nivel
// cuesta mucho más que el anterior (GROW), así que conviene repartir o apostar por lo que prefieras.
// Cada una cambia algo distinto de cómo trabajan tus gatos. type: qué cambia · value: lo que aporta CADA nivel
//   speed: rapidez al trabajar · double: encargos dobles · walk: rapidez al andar · sleep: lo que dura el descanso
//   stamina: lo que aguantan · mood: ánimo · sprint: acelerón al volver · value: precio de los encargos
//   gold: encargos dorados · hire: precio de contratar · focus: trabajan con dudas · tidy: recogen papeles
//   teamsize: compañerismo · clickpct: ayudan a tu mesa
const TEAM_BRANCHES = ['⚡ Trabajo', '🐾 Energía felina', '📣 Encargos', '🤝 Equipo'];
const GOLD_PAY = 20;          // un encargo dorado paga 20 veces más
const LEVELS = 5, GROW = 500;   // niveles de cada mejora y cuánto se encarece en cada uno
const TEAM = [
  // Trabajo: cuánto tardan en cada encargo
  { id: 'g_wifi', branch: 0, name: 'Wifi decente', icon: '📶', cost: 60, type: 'speed', value: 1.17, desc: 'Tus gatos trabajan un <b>17% más rápido</b>.' },
  { id: 't_formacion', branch: 0, name: 'Formación continua', icon: '📚', cost: 300, type: 'speed', value: 1.17, desc: 'Aprenden atajos: trabajan un <b>17% más rápido</b>.' },
  { id: 't_rascador', branch: 0, name: 'Uñas afiladas', icon: '🪵', cost: 1400, type: 'speed', value: 1.17, desc: 'Teclean mejor: trabajan un <b>17% más rápido</b>.' },
  { id: 't_becas', branch: 0, name: 'Programa de becas', icon: '🎓', cost: 6500, type: 'speed', value: 1.17, desc: 'Gatos expertos: trabajan un <b>17% más rápido</b>.' },
  { id: 't_leyenda', branch: 0, name: 'Leyendas felinas', icon: '🌟', cost: 2.5e4, type: 'double', value: 0.1, desc: '<b>+10%</b> de probabilidad de entregar <b>dos encargos</b> a la vez.' },
  // Energía: andar, descansar y volver con ganas
  { id: 't_cascabel', branch: 1, name: 'Cascabel ligero', icon: '🔔', cost: 130, type: 'walk', value: 1.15, desc: 'Tus gatos caminan un <b>15% más rápido</b> y vuelven antes a su mesa.' },
  { id: 't_cojin', branch: 1, name: 'Cojín térmico', icon: '🛏️', cost: 450, type: 'sleep', value: 0.88, desc: 'Descansan un <b>12% menos</b> y vuelven con más <b>ánimo</b>.' },
  { id: 't_atun', branch: 1, name: 'Latas de atún premium', icon: '🐟', cost: 2000, type: 'stamina', value: 1.15, desc: 'Aguantan un <b>15% más</b> sin cansarse y con más <b>ánimo</b>.' },
  { id: 'g_futbolin', branch: 1, name: 'Torre rascadora', icon: '🗼', cost: 9000, type: 'mood', value: 1.12, desc: 'Juegan al descansar: su <b>ánimo</b> sube un <b>12%</b> y rinden más.' },
  { id: 'g_plantas', branch: 1, name: 'Hierba gatera', icon: '🪴', cost: 3.5e4, type: 'sprint', value: 0.1, desc: 'Al volver de descansar trabajan <b>el doble de rápido</b> durante un <b>10%</b> de su turno.' },
  // Encargos: lo que te pagan por cada uno (los de tus gatos y los tuyos)
  { id: 'v_tarjetas', branch: 2, name: 'Tarjetas de visita', icon: '📇', cost: 90, type: 'value', value: 1.35, desc: 'Cada encargo se paga un <b>35% más</b>. También los tuyos.' },
  { id: 'v_web', branch: 2, name: 'Página web', icon: '🌐', cost: 900, type: 'value', value: 1.35, desc: 'Llegan clientes mejores: los encargos se pagan un <b>35% más</b>.' },
  { id: 'v_redes', branch: 2, name: 'Vídeo viral', icon: '📱', cost: 4500, type: 'gold', value: 0.01, desc: '<b>+1%</b> de encargos <b>dorados</b>, que pagan <b>x20</b>.' },
  { id: 'v_tv', branch: 2, name: 'Anuncio en televisión', icon: '📺', cost: 1.8e4, type: 'value', value: 1.35, desc: 'Te conoce todo el mundo: los encargos se pagan un <b>35% más</b>.' },
  { id: 't_monopolio', branch: 2, name: 'Monopolio', icon: '👑', cost: 7e4, type: 'value', value: 1.35, desc: 'Tú pones el precio: los encargos se pagan un <b>35% más</b>.' },
  // Equipo: contratar, ayudarse y echarte una mano
  { id: 't_entrevistas', branch: 3, name: 'Entrevistas eficaces', icon: '🤝', cost: 200, type: 'hire', value: 0.93, desc: 'Contratar gatos cuesta un <b>7% menos</b>.' },
  { id: 't_cultura', branch: 3, name: 'Gatos espabilados', icon: '💜', cost: 650, type: 'focus', value: 0.2, desc: 'Con <b>«?»</b> o con hambre siguen trabajando al <b>20%</b> en vez de pararse.' },
  { id: 't_fengshui', branch: 3, name: 'Orden y armonía', icon: '☯️', cost: 3000, type: 'tidy', value: 1, desc: 'Al caminar recogen los papeles que tengan cerca. Cada nivel, <b>desde más lejos</b>.' },
  { id: 't_teambuild', branch: 3, name: 'Team building', icon: '🧗', cost: 1.3e4, type: 'teamsize', value: 0.01, desc: 'Trabajan un <b>1% más rápido</b> por cada gato que tengas.' },
  { id: 'g_comedor', branch: 3, name: 'Menú de equipo', icon: '🍱', cost: 5e4, type: 'clickpct', value: 0.02, desc: 'Te echan una pata: tu mesa gana además un <b>8%</b> de lo que producen tus gatos.' },
];
// coloca cada rama en su columna, en orden, y las junta en UPGRADES
function layTree(list, names, tab) {
  const last = {}, row = {};
  for (const u of list) {
    const k = u.branch, prev = last[k];
    row[k] = (row[k] || 0) + 1;
    last[k] = u;
    Object.assign(u, {
      tree: true, tab, max: u.max || (tab === 'team' ? LEVELS : 1), grow: tab === 'team' ? GROW : BOT_GROW, x: k * 1.8 + 0.5, y: row[k], branch: names[k],
      prev: prev ? prev.id : null,   // solo para dibujar la rama; lo único que hace falta tener es «after»
    });
    if (tab === 'bots') u.type = u.key ? 'auto' : 'bot';
    UPGRADES.push(u);
  }
}
const upgLevels = (s, list = UPGRADES) => list.reduce((n, u) => n + (+s.upgrades[u.id] || 0), 0);
layTree(TEAM, TEAM_BRANCHES, 'team');
layTree(BOTS, BOT_BRANCHES, 'bots');

// ---------- Árbol de habilidades ----------
// x, y: posición en la rejilla del árbol · req: habilidades previas (basta nivel 1)
const SKILLS = [
  { id: 'root', name: 'Gato emprendedor',  icon: '🚀', x: 4, y: 0, max: 1, cost: 1, req: [],
    desc: 'Tu mesa gana <b>x2</b>.' },
  // Rama: zarpas (tu mesa)
  { id: 'a1', name: 'Mecanografía',        icon: '⌨️', x: 1,   y: 1.3, max: 5, cost: 1, req: ['root'], branch: '🐾 Zarpas',
    desc: 'Tu mesa gana más en cada ciclo. El primer nivel lo <b>dobla</b>.' },
  { id: 'a2', name: 'Cojín ergonómico',    icon: '🪑', x: 0.5, y: 2.3, max: 1, cost: 2, req: ['a1'], branch: '🐾 Zarpas',
    desc: 'Tu mesa gana <b>x2</b> y va un <b>30% más rápida</b>.' },
  { id: 'a6', name: 'Acelerón felino',     icon: '⚡', x: 1.5, y: 2.3, max: 3, cost: 2, req: ['a1'], branch: '🐾 Zarpas',
    desc: 'El acelerón dura <b>1 s más</b> y se recarga <b>1 s antes</b>.' },
  { id: 'a3', name: 'Delegar con cabeza',  icon: '🧭', x: 0.5, y: 3.3, max: 3, cost: 3, req: ['a2'], branch: '🐾 Zarpas',
    desc: 'Tu mesa gana además un <b>2,5%</b> de lo que producen tus gatos.' },
  { id: 'a4', name: 'Estado de flow',      icon: '🌊', x: 1.5, y: 3.3, max: 3, cost: 3, req: ['a6'], branch: '🐾 Zarpas',
    desc: '<b>+4%</b> de probabilidad de ciclo crítico (gana x5).' },
  { id: 'a5', name: 'Adicto al trabajo',   icon: '🔥', x: 1,   y: 4.3, max: 1, cost: 4, req: ['a3', 'a4'], branch: '🐾 Zarpas',
    desc: 'Tu mesa gana <b>x2</b>, va un <b>50% más rápida</b> y los críticos ganan <b>x8</b>.' },
  // Rama: patas (agilidad)
  { id: 'e1', name: 'Patas ligeras',       icon: '🐾', x: 4,   y: 1.3, max: 5, cost: 1, req: ['root'], branch: '🏃 Patas',
    desc: 'Caminas un <b>15% más rápido</b>.' },
  { id: 'e2', name: 'Ronroneo contagioso', icon: '😽', x: 3.5, y: 2.3, max: 1, cost: 2, req: ['e1'], branch: '🏃 Patas',
    desc: 'Ayudas y das de comer a los gatos <b>solo con pasar a su lado</b>.' },
  { id: 'e6', name: 'Zarpa imán',          icon: '🧲', x: 4.5, y: 2.3, max: 2, cost: 2, req: ['e1'], branch: '🏃 Patas',
    desc: 'Recoges los papeles <b>desde más lejos</b>.' },
  { id: 'e3', name: 'Cafeína felina',      icon: '☕', x: 3.5, y: 3.3, max: 2, cost: 3, req: ['e2'], branch: '🏃 Patas',
    desc: 'El café dura un <b>50% más</b>.' },
  { id: 'e4', name: 'Siete vidas',         icon: '🍀', x: 4.5, y: 3.3, max: 2, cost: 3, req: ['e6'], branch: '🏃 Patas',
    desc: 'Tu racha dura un <b>50% más</b>.' },
  { id: 'e5', name: 'Gato ninja',          icon: '🥷', x: 4,   y: 4.3, max: 1, cost: 4, req: ['e3', 'e4'], branch: '🏃 Patas',
    desc: 'Caminas <b>el doble de rápido</b> y la fiebre llega un <b>25% antes</b>.' },
  // Rama: mente (experiencia y fiebre)
  { id: 'd1', name: 'Aprendizaje rápido',  icon: '🧠', x: 7,   y: 1.3, max: 5, cost: 1, req: ['root'], branch: '🧠 Mente',
    desc: 'Ganas un <b>20% más</b> de experiencia.' },
  { id: 'd2', name: 'Concentración',       icon: '🧘', x: 6.5, y: 2.3, max: 3, cost: 2, req: ['d1'], branch: '🧠 Mente',
    desc: 'La fiebre llega un <b>50% antes</b>.' },
  { id: 'd6', name: 'Manitas',             icon: '🛠️', x: 7.5, y: 2.3, max: 3, cost: 2, req: ['d1'], branch: '🧠 Mente',
    desc: 'Las tareas que haces tú pagan un <b>30% más</b>.' },
  { id: 'd3', name: 'Siesta productiva',   icon: '😴', x: 6.5, y: 3.3, max: 2, cost: 3, req: ['d2'], branch: '🧠 Mente',
    desc: 'La fiebre dura <b>3 s más</b>.' },
  { id: 'd4', name: 'Piloto automático',   icon: '⚙️', x: 7.5, y: 3.3, max: 5, cost: 3, req: ['d6'], branch: '🧠 Mente',
    desc: 'Tu mesa va un <b>10% más rápida</b>.' },
  { id: 'd5', name: 'Sabiduría',           icon: '🦉', x: 7,   y: 4.3, max: 1, cost: 4, req: ['d3', 'd4'], branch: '🧠 Mente',
    desc: 'Ganas <b>x2</b> de experiencia y un punto extra cada 5 niveles.' },
  { id: 'final', name: 'CEO legendario',   icon: '🏆', x: 4, y: 5.3, max: 1, cost: 6, req: ['a5', 'e5', 'd5'],
    desc: 'Tú y tus gatos producís <b>x2</b>.' },
];
// coste de las habilidades que ya no existen (se devuelven los puntos al cargar partidas antiguas)
const OLD_SKILL_COST = { b1: 1, b2: 2, b3: 3, b4: 4, b5: 8, c1: 1, c2: 2, c3: 3, c4: 3, c5: 8 };

// ---------- Logros ----------
const ACHIEVEMENTS = [
  { id: 'click1',   icon: '👆', name: 'Manos a la obra',      desc: 'Completa tu primer ciclo.',      check: s => s.stats.cycles >= 1 },
  { id: 'click100', icon: '✋', name: 'Currante',             desc: 'Completa 50 ciclos en tu mesa.', check: s => s.stats.cycles >= 50 },
  { id: 'click1k',  icon: '🦾', name: 'Tendinitis',           desc: 'Completa 300 ciclos.',           check: s => s.stats.cycles >= 300 },
  { id: 'click5k',  icon: '🤖', name: 'Máquina felina',       desc: 'Completa 1.500 ciclos.',         check: s => s.stats.cycles >= 1500 },
  { id: 'hire1',    icon: '🤝', name: 'Ya no estás solo',      desc: 'Contrata a tu primer gato.', check: s => totalWorkersOf(s) >= 1 },
  { id: 'hire10',   icon: '👥', name: 'Camada',                desc: 'Contrata 5 gatos.',               check: s => totalWorkersOf(s) >= 5 },
  { id: 'hire50',   icon: '🏟️', name: 'Colonia felina',        desc: 'Contrata 10 gatos.',              check: s => totalWorkersOf(s) >= 10 },
  { id: 'hire200',  icon: '🏭', name: 'Gatoempresa',           desc: 'Contrata 20 gatos.',              check: s => totalWorkersOf(s) >= 20 },
  { id: 'hire1k',   icon: '🌐', name: 'Multinacional felina',  desc: 'Contrata 30 gatos.',              check: s => totalWorkersOf(s) >= 30 },
  { id: 'earn100',  icon: '🪙', name: 'Primeros ingresos',     desc: 'Factura 100 € en total.',        check: s => s.stats.lifetimeEarned >= 100 },
  { id: 'earn10k',  icon: '💵', name: 'Negocio rentable',      desc: 'Factura 10.000 €.',              check: s => s.stats.lifetimeEarned >= 1e4 },
  { id: 'earn1m',   icon: '💰', name: 'Millonario',            desc: 'Factura 1 millón de €.',         check: s => s.stats.lifetimeEarned >= 1e6 },
  { id: 'earn1b',   icon: '🏦', name: 'Mil millones',          desc: 'Factura 1.000 millones de €.',   check: s => s.stats.lifetimeEarned >= 1e9 },
  { id: 'earn1t',   icon: '🪐', name: 'Billonario',            desc: 'Factura 1 billón de €.',         check: s => s.stats.lifetimeEarned >= 1e12 },
  { id: 'office1',  icon: '🧱', name: 'Tirando paredes',       desc: 'Amplía la oficina por primera vez.',   check: s => s.office >= 1 },
  { id: 'office3',  icon: '🍳', name: 'Cocina propia',         desc: 'Abre la Cocina.', check: s => s.office >= 3 },
  { id: 'office6',  icon: '🔧', name: 'Taller abierto',        desc: 'Abre el Taller de robots.',       check: s => s.office >= 6 },
  { id: 'lvl5',     icon: '⭐', name: 'Aprendiz',              desc: 'Alcanza el nivel 5.',            check: s => s.level >= 5 },
  { id: 'lvl15',    icon: '🌟', name: 'Profesional',           desc: 'Alcanza el nivel 15.',           check: s => s.level >= 15 },
  { id: 'lvl30',    icon: '💫', name: 'Experto',               desc: 'Alcanza el nivel 30.',           check: s => s.level >= 30 },
  { id: 'lvl60',    icon: '🌠', name: 'Gurú',                  desc: 'Alcanza el nivel 60.',           check: s => s.level >= 60 },
  { id: 'skill1',   icon: '🌱', name: 'Primera habilidad',     desc: 'Aprende una habilidad.',         check: s => skillCountOf(s) >= 1 },
  { id: 'skill15',  icon: '🌿', name: 'Crecimiento personal',  desc: 'Invierte 15 niveles de habilidad.', check: s => skillCountOf(s) >= 15 },
  { id: 'skillall', icon: '🌳', name: 'Árbol completo',        desc: 'Aprende el CEO legendario.',     check: s => (s.skills.final || 0) >= 1 },
  { id: 'upg10',    icon: '🛠️', name: 'Bien equipado',         desc: 'Compra 25 niveles de mejoras.',  check: s => upgLevels(s) >= 25 },
  { id: 'upg30',    icon: '🧰', name: 'Lo último de lo último', desc: 'Compra 100 niveles de mejoras.', check: s => upgLevels(s) >= 100 },
  { id: 'story',    icon: '🎬', name: 'Desde el garaje',       desc: 'Completa la historia.',          check: s => s.story && s.story.ended },
  { id: 'paper50',  icon: '📄', name: 'Ordenado',              desc: 'Recoge 50 papeles del suelo.',   check: s => (s.stats.papers || 0) >= 50 },
  { id: 'jam10',    icon: '🖨️', name: 'Domador de impresoras', desc: 'Desatasca la impresora 10 veces.', check: s => (s.stats.jams || 0) >= 10 },
  { id: 'auto7',    icon: '🤖', name: 'Todo en marcha',        desc: 'Que las máquinas hagan todas tus tareas.', check: s => AUTOMATIONS.every(a => s.upgrades[a.id]) },
  { id: 'botsall',  icon: '🦾', name: 'Fábrica felina',        desc: 'Compra todas las máquinas.', check: s => BOTS.every(a => s.upgrades[a.id]) },
  { id: 'feed10',   icon: '🐟', name: 'Hora de comer',         desc: 'Da de comer a 10 gatos cansados.', check: s => (s.stats.fed || 0) >= 10 },
  { id: 'help25',   icon: '🫶', name: 'Buen líder',            desc: 'Ayuda 25 veces a tus gatos.',    check: s => (s.stats.helps || 0) >= 25 },
];

// Ayudantes que usan los datos (definidos aquí porque las condiciones los necesitan)
function totalWorkersOf(s) {
  let n = 0;
  const h = s.hired || s.workers;           // gatos contratados en esta partida
  for (const k in h) n += h[k];
  return n;
}
function skillCountOf(s) {
  let n = 0;
  for (const k in s.skills) n += s.skills[k];
  return n;
}


