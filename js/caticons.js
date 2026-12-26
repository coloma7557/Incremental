'use strict';
/* ============================================================
   ICONOS GATUNOS de los dos árboles: un dibujo SVG por mejora
   Lienzo de 48×48. CAT_ICONS[id de la mejora] = contenido del SVG.
   ============================================================ */
const CI_LINE = '#2a1f3d';
// pelajes: [base, sombra/manchas, ojos]
const CI_FUR = {
  you:   ['#f79b45', '#d2691e', '#2a1f3d'], grey: ['#9a9db8', '#6f7392', '#2a1f3d'], black: ['#544d75', '#3a3456', '#ffd23f'],
  white: ['#fff5e8', '#f0c9a8', '#2a1f3d'], cream: ['#f3dcb8', '#8a6450', '#2f7fd0'], brown: ['#b87c4e', '#8a5632', '#2a1f3d'],
  robot: ['#cfd6ea', '#97a1c2', '#22d3ee'], gold: ['#ffd65c', '#e09a1c', '#2a1f3d'],
};
const ciP = (d, fill = 'none', w = 1.8, line = CI_LINE) => `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}"/>`;
const ciE = (x, y, rx, ry, fill, w = 1.8, line = CI_LINE) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${w ? ` stroke="${line}" stroke-width="${w}"` : ''}/>`;
const ciR = (x, y, w, h, r, fill, sw = 1.8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${sw ? ` stroke="${CI_LINE}" stroke-width="${sw}"` : ''}/>`;
const ciT = (x, y, s, txt, fill) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="900" font-family="Nunito,Arial,sans-serif" text-anchor="middle" fill="${fill}" stroke="${CI_LINE}" stroke-width="2.4" paint-order="stroke">${txt}</text>`;
const ciG = (tf, inner) => `<g transform="${tf}">${inner}</g>`;
const ciHeart = (x, y, s, fill = '#ff5c8a') => ciG(`translate(${x} ${y}) scale(${s})`, ciP('M0 4C-7-1-4-7 0-3.4 4-7 7-1 0 4Z', fill, 1.4));
const ciBolt = (x, y, s) => ciG(`translate(${x} ${y}) scale(${s})`, ciP('M2-9-6 2H-1L-3 9 6-3H1Z', '#ffe14d', 1.6));
const ciStar = (x, y, s, fill = '#ffe27a') => ciG(`translate(${x} ${y}) scale(${s})`, ciP('M0-6 1.8-2 6-1.6 2.8 1.4 3.8 6 0 3.6-3.8 6-2.8 1.4-6-1.6-1.8-2Z', fill, 1.4));
const ciFish = (x, y, s, fill = '#5fc3f0') => ciG(`translate(${x} ${y}) scale(${s})`, ciP('M-8 0C-4-6 3-5 6 0 3 5-4 6-8 0ZM5 0 11-4.5V4.5Z', fill, 1.6) + ciE(-4, -1, 0.9, 0.9, CI_LINE, 0));
// almohadilla (huella) y zarpa con dedos
const ciPrint = (x, y, s, fill) => ciG(`translate(${x} ${y}) scale(${s})`, ciP('M0 0C5 0 8 5 6 8 4 11 2 9 0 9S-4 11-6 8C-8 5-5 0 0 0Z', fill, 1.6) +
  ciE(-8, -1, 2.4, 3.2, fill, 1.6) + ciE(-3.2, -5.5, 2.5, 3.4, fill, 1.6) + ciE(3.2, -5.5, 2.5, 3.4, fill, 1.6) + ciE(8, -1, 2.4, 3.2, fill, 1.6));
const ciPaw = (x, y, s, fur) => ciG(`translate(${x} ${y}) scale(${s})`, ciP('M-5-4C-5-8 5-8 5-4V2C5 6-5 6-5 2Z', CI_FUR[fur][0]) + ciP('M-1.7 1.5V4M1.7 1.5V4', 'none', 1.3));
// cabeza de gato · x,y: centro · s: escala (1 = 24 de ancho) · eyes: open|happy|sleep|wide|angry|star|none
function ciCat(x, y, s = 1, fur = 'you', eyes = 'open', extra = '') {
  const [a, b, eye] = CI_FUR[fur];
  const light = fur === 'black' ? '#8d84b8' : '#fff';
  const ey = {
    open: ciE(-4.6, 0, 1.7, 2.3, eye, 0) + ciE(4.6, 0, 1.7, 2.3, eye, 0) + ciE(-4, -0.9, 0.6, 0.7, '#fff', 0) + ciE(5.2, -0.9, 0.6, 0.7, '#fff', 0),
    happy: ciP('M-7 .8Q-4.6-3-2.2 .8M2.2 .8Q4.6-3 7 .8', 'none', 1.7, eye),
    sleep: ciP('M-7-.6Q-4.6 2-2.2-.6M2.2-.6Q4.6 2 7-.6', 'none', 1.7, eye),
    wide: ciE(-4.6, -0.3, 3, 3.3, '#fff', 1.2) + ciE(4.6, -0.3, 3, 3.3, '#fff', 1.2) + ciE(-4.6, -0.3, 1.1, 1.3, CI_LINE, 0) + ciE(4.6, -0.3, 1.1, 1.3, CI_LINE, 0),
    angry: ciP('M-7.5-3-2.5-.8M7.5-3 2.5-.8', 'none', 1.7, eye) + ciE(-4.5, 1, 1.5, 1.6, eye, 0) + ciE(4.5, 1, 1.5, 1.6, eye, 0),
    star: ciStar(-4.8, 0, 0.52) + ciStar(4.8, 0, 0.52),
    none: '',
  }[eyes];
  return ciG(`translate(${x} ${y}) scale(${s})`,
    ciP('M-11-1-10.5-12.5-3-8ZM11-1 10.5-12.5 3-8Z', a) + ciP('M-9-5-8.8-9.6-5.5-7.5ZM9-5 8.8-9.6 5.5-7.5Z', '#ff9fb6', 0) +
    ciE(0, 0, 12, 9.6, a) + (fur === 'robot' ? '' : ciP('M0-9V-5.5M-3.2-8.5-2.5-5.8M3.2-8.5 2.5-5.8', 'none', 1.5, b)) +
    (fur === 'cream' ? ciE(0, 3, 6.5, 5, b, 0) : ciE(0, 4.2, 5, 3.6, light, 0)) + ey +
    ciP('M-1.3 2.6H1.3L0 4Z', '#ff7a9a', 0.8) + ciP('M0 4V5M-2.6 5Q-1.3 6.8 0 5 1.3 6.8 2.6 5', 'none', 1.2) +
    ciP('M-9 3.5-14 2.5M-9 5-13.5 6.2M9 3.5 14 2.5M9 5 13.5 6.2', 'none', 0.9) + extra);
}
// gato enroscado durmiendo
const ciCurl = (x, y, s, fur) => ciG(`translate(${x} ${y}) scale(${s})`, ciP('M-15 5C-16-9 14-13 15 3 15 10-14 11-15 5Z', CI_FUR[fur][0]) +
  ciP('M3-7.5 4-4M7.5-6.5 7.5-3M11-4 10-1', 'none', 1.5, CI_FUR[fur][1]) + ciP('M15 3C16 11-2 11-5 7', 'none', 5.4) + ciP('M15 3C16 11-2 11-5 7', 'none', 2.6, CI_FUR[fur][1]) + ciCat(-7, 0, 0.72, fur, 'sleep'));
const ciKeys = (y, col = '#e8ebf7') => ciR(5, y, 38, 11, 3, col) + [0, 1, 2, 3, 4, 5].map(i => ciR(8 + i * 5.6, y + 2.3, 4, 2.8, 0.8, '#8b95ba', 0)).join('') + ciR(14, y + 6.4, 20, 2.4, 0.8, '#8b95ba', 0);
const ciBook = (x, y, w, col) => ciR(x, y, w, 6, 1.5, col) + ciR(x + 3, y + 1.9, w - 4.5, 2.2, 0.5, '#fff8e6', 0);
const ciGear = (x, y, r, fill) => ciG(`translate(${x} ${y})`, [0, 45, 90, 135].map(a => `<rect x="-3" y="${-r - 3}" width="6" height="${2 * r + 6}" rx="1.5" fill="${fill}" stroke="${CI_LINE}" stroke-width="1.8" transform="rotate(${a})"/>`).join('') + ciE(0, 0, r, r, fill));
const ciHatGrad = (x, y, s) => ciG(`translate(${x} ${y}) scale(${s})`, ciP('M-7 0V5Q0 9 7 5V0Z', '#3b4a9c') + ciP('M0-6 15 0 0 6-15 0Z', '#4f63d0') + ciP('M0 0 11 2V8', 'none', 1.5, '#ffd23f') + ciE(11, 9, 1.7, 2.3, '#ffd23f', 1));
const CI_GLASSES = ciE(-4.7, 0, 3.9, 3.9, 'none', 1.3) + ciE(4.7, 0, 3.9, 3.9, 'none', 1.3) + ciP('M-.8-.4H.8', 'none', 1.3);
const CI_TONGUE = ciP('M1 6.2Q4 10 4.5 6', '#ff7a9a', 1);

const CAT_ICONS = {
  // ---------- Tu gato ----------
  root: ciP('M16 33 8 42 18 40ZM32 33 40 42 30 40Z', '#ff5c6e') + ciP('M19 40Q24 53 29 40Z', '#ffb020') + ciP('M24 1C37 11 36 29 31 40H17C12 29 11 11 24 1Z', '#f2f4ff') + ciP('M24 1C29 5 32 9 33 13H15C16 9 19 5 24 1Z', '#ff5c6e') + ciE(24, 25, 10.5, 10.5, '#8fdcff') + ciCat(24, 27, 0.72, 'you', 'happy'),
  a1: ciCat(24, 17, 1.12) + ciKeys(33) + ciPaw(14, 34, 1, 'you') + ciPaw(34, 34, 1, 'you'),
  a2: ciP('M4 34Q2 45 11 44H37Q46 45 44 34 45 29 36 31H12Q3 29 4 34Z', '#8b5cf6') + ciP('M10 38H38', 'none', 1.5, '#c4a6ff') + ciP('M9 32C8 20 40 20 39 32 39 36 9 36 9 32Z', '#f79b45') + ciCat(24, 20, 1.08, 'you', 'happy'),
  a3: ciP('M24 22V28M24 28H11V33M24 28H37V33M24 28V33', 'none', 2.4, '#ffe27a') + ciCat(24, 14, 0.95) + ciCat(9.5, 38, 0.58, 'grey', 'happy') + ciCat(24, 38, 0.58, 'black') + ciCat(38.5, 38, 0.58, 'white', 'happy'),
  a4: ciCat(25, 18, 1.08, 'you', 'sleep') + ciPaw(18, 30, 0.75, 'you') + ciPaw(32, 30, 0.75, 'you') + ciP('M1 32Q24 38 47 28 45 38 26 40 8 41 1 32Z', '#ffd23f') + ciP('M8 35.5Q26 38.5 42 32.5', 'none', 1.6, '#ff5c6e') + ciP('M2 46V37C7 30 12 34 11 38 17 32 23 34 23 39 29 33 35 34 35 39 39 34 44 35 46 38V46Z', '#38b6f2') + ciP('M7 41Q11 38 14 41M25 42Q29 39 32 42', 'none', 1.7, '#d6f4ff'),
  a5: ciP('M24 1C29 8 35 9 35 15 38 14 39 11 39 9 47 19 47 45 24 46 1 45 1 19 9 9 9 11 10 14 13 15 13 9 19 8 24 1Z', '#ff6a2b') + ciP('M24 11C31 19 40 20 38 33 36 45 12 45 10 33 8 20 17 19 24 11Z', '#ffc233', 0) + ciCat(24, 31, 1.1, 'you', 'angry'),
  e1: ciP('M3 16H13M1 25H11M4 34H13', 'none', 3, '#a5f3ff') + ciG('rotate(14 29 27)', ciPrint(29, 25, 1.75, '#ffb7c8')),
  e2: ciCat(22, 27, 1.25, 'you', 'happy') + ciHeart(40, 11, 1.35) + ciHeart(7, 9, 0.9, '#ff9ac0') + ciP('M39 24Q42 27 39 31M43 21Q48 27 43 34', 'none', 2, '#ff9ac0'),
  e3: ciCat(22, 18, 1.08, 'you', 'wide') + ciP('M36 28C48 26 47 41 35 39', 'none', 6) + ciP('M36 28C48 26 47 41 35 39', 'none', 2.8, '#fff') + ciP('M6 25H38V38Q38 46 30 46H14Q6 46 6 38Z', '#fff') + ciR(8, 27, 28, 3, 1.5, '#7a4a2a', 0) + ciPrint(22, 36, 0.72, '#ff8a4c') + ciP('M39 19Q36 16 39 13T39 7M44 21Q41 18 44 15T44 9', 'none', 1.8, '#fff'),
  e4: ciP('M12 7C12 2 36 2 36 7S12 12 12 7Z', 'none', 5) + ciP('M12 7C12 2 36 2 36 7S12 12 12 7Z', 'none', 2.4, '#ffe27a') + ciCat(22, 27, 1.15) + ciE(37, 37, 9, 9, '#3fce72') + ciT(37, 42, 14, '7', '#fff'),
  e5: ciCat(23, 25, 1.3, 'black', 'none', ciP('M-12-4Q0-7 12-4L12 3Q0 0-12 3Z', '#f3dcb8', 1.2) + ciP('M-7.5-3-2.5-1M7.5-3 2.5-1', 'none', 1.6) + ciE(-4.5, 0.3, 1.3, 1.4, CI_LINE, 0) + ciE(4.5, 0.3, 1.3, 1.4, CI_LINE, 0) + ciP('M-11.5 3Q0 0 11.5 3 9 9.6 0 9.6S-9 9-11.5 3Z', '#3a3456', 0) + ciP('M-11.5-4Q0-9 11.5-4L11-6.5Q0-11.5-11-6.5Z', '#ff4f6a', 1)) + ciP('M38 32 40 38 47 40 41 42 38 48 36 42 30 40 36 38Z', '#dfe5f5') + ciE(38, 40, 1.5, 1.5, CI_LINE, 0),
  d1: ciCat(24, 17, 1.15, 'you', 'open', CI_GLASSES) + ciP('M24 34Q14 28 4 31V44Q14 41 24 46 34 41 44 44V31Q34 28 24 34Z', '#c084fc') + ciP('M24 33Q15 28 7 30V40Q15 38 24 43 33 38 41 40V30Q33 28 24 33Z', '#fff8e6', 1.2) + ciP('M24 33V43M11 33.5Q16 33 20 35M37 33.5Q32 33 28 35M11 36.7Q16 36 20 38M37 36.7Q32 36 28 38', 'none', 1.2, '#a58ad0'),
  d2: ciP('M8 18 9 4 20 12ZM40 18 39 4 28 12Z', '#c9b5ff') + ciR(5, 11, 38, 34, 7, '#a98cf0') + ciR(9, 12.5, 30, 26, 5, '#f4efff', 1.3) + ciBolt(24, 25.5, 1.3) + ciPaw(37, 40, 1.05, 'you'),
  d3: ciP('M38 3A9 9 0 1 0 46 16 8 8 0 0 1 38 3Z', '#ffe27a') + ciCurl(22, 33, 1.2, 'you') + ciT(12, 15, 11, 'Z', '#d9c8ff') + ciT(22, 9, 8, 'z', '#d9c8ff'),
  d4: ciP('M12 17 9 1 22 9ZM36 17 39 1 26 9Z', '#b9c3de') + ciGear(24, 25, 15, '#b9c3de') + ciE(24, 25, 11, 10.5, '#e9edfa', 1.4) + ciE(19.5, 23.5, 2, 2.5, '#22b8d8', 0) + ciE(28.5, 23.5, 2, 2.5, '#22b8d8', 0) + ciP('M22.5 27H25.5L24 28.6Z', '#ff7a9a', 0.8) + ciP('M20.5 30Q22.2 32 24 30 25.8 32 27.5 30', 'none', 1.3),
  d5: ciCat(24, 28, 1.18) + ciP('M12 35Q24 32 36 35 36 43 24 48 12 43 12 35Z', '#f4f4ff') + ciP('M18 37Q24 34 30 37M24 40V44M19.5 39 21 42M28.5 39 27 42', 'none', 1.2, '#a9aed0') + ciP('M8 20Q24 26 40 20L33 17Q31 7 36 1 20 1 15 17Z', '#6a4fe0') + ciStar(24, 12.5, 0.75) + ciP('M15.5 17.5Q24 20.5 32.5 17.5', 'none', 2.2, '#ffd23f'),
  final: ciP('M8 47Q9 36 24 36T40 47Z', '#33407e') + ciP('M18 37 24 42 30 37 28 47H20Z', '#fff', 1.2) + ciP('M22.5 41H25.5L27 47H21Z', '#ff4f6a', 1.2) + ciCat(24, 26, 1.25, 'you', 'happy') + ciP('M11 14 8 2 17 8 24 0 31 8 40 2 37 14Q24 18 11 14Z', '#ffd23f') + ciE(24, 11, 2.2, 2.2, '#ff4f6a', 1) + ciE(15.5, 11, 1.5, 1.5, '#38b6f2', 0.8) + ciE(32.5, 11, 1.5, 1.5, '#38b6f2', 0.8),
  // ---------- Cuidados ----------
  t_cascabel: ciCat(24, 18, 1.25, 'white', 'happy') + ciP('M9 27Q24 36 39 27L39 32Q24 41 9 32Z', '#ff4f6a') + ciE(24, 38, 7.5, 7.5, '#ffd23f') + ciP('M17 37H31M24 41V45', 'none', 1.7) + ciE(24, 40.5, 1.8, 1.5, CI_LINE, 0),
  t_rascador: ciR(5, 40, 28, 6, 2, '#ff9fc4') + ciR(12, 6, 14, 35, 2.5, '#e2b27a') + ciP('M12 25 26 22M12 31 26 28M12 37 26 34', 'none', 1.6, '#b57c40') + ciP('M16 10 14.5 21M20 10 18.5 21M24 10 22.5 21', 'none', 1.8, '#6b4020') + ciR(8, 2, 22, 6, 2, '#ff9fc4') + ciCat(36, 32, 0.95, 'grey', 'happy') + ciP('M44 21 28 16Q21 16 22 21 23 25 28 25L36 26Z', '#9a9db8') + ciP('M26 17.5 27 21M29.5 17.5 30.5 21.5', 'none', 1.3),
  t_cojin: ciP('M13 14Q9 10 13 6T13 0M24 13Q20 9 24 5T24-1M35 14Q31 10 35 6T35 0', 'none', 2.4, '#ff8a4c') + ciP('M3 38Q1 47 10 46H38Q47 47 45 38 45 32 36 34H12Q3 32 3 38Z', '#ff5c6e') + ciP('M9 41H39', 'none', 1.5, '#ffb3bd') + ciCurl(24, 28, 1.1, 'grey'),
  t_atun: ciCat(24, 16, 1.15, 'grey', 'star', CI_TONGUE) + ciP('M4 29V40C4 48 44 48 44 40V29Z', '#e4e9f6') + ciP('M4 33C6 38 42 38 44 33V39C42 46 6 46 4 39Z', '#3d8bff', 0) + ciE(24, 30, 20, 4, '#ffb199') + ciFish(23, 40, 0.75, '#fff'),
  t_leyenda: ciP('M9 27Q2 38 5 47H43Q46 38 39 27Z', '#ff4f6a') + ciP('M14 47Q14 35 24 35T34 47Z', '#fff5e8') + ciStar(24, 41, 0.85) + ciCat(24, 23, 1.25, 'white', 'none', ciP('M-11.5-4Q0-1 11.5-4L10.5 2Q5 5 0 0-5 5-10.5 2Z', '#3d6bff', 1.2) + ciE(-5, -0.4, 2.2, 1.8, '#fff', 0) + ciE(5, -0.4, 2.2, 1.8, '#fff', 0) + ciE(-4.6, -0.4, 0.9, 1.2, CI_LINE, 0) + ciE(5.4, -0.4, 0.9, 1.2, CI_LINE, 0)) + ciStar(24, 5.5, 0.85),
  // ---------- Formación ----------
  t_entrevistas: ciCat(12, 13, 0.8, 'grey', 'happy') + ciCat(36, 13, 0.8, 'you', 'happy') + ciP('M0 28 19 28Q27 29 26 35 25 40 18 39L0 41Z', '#9a9db8') + ciP('M48 28 30 28Q20 27 20 34 20 40 28 40L48 41Z', '#f79b45') + ciP('M23 31V36M27 31V36', 'none', 1.4) + ciR(0, 27, 6, 15, 1, '#3d6bff') + ciR(42, 27, 6, 15, 1, '#2fae62'),
  t_formacion: ciBook(5, 40, 38, '#ff5c6e') + ciBook(9, 34, 32, '#3fce72') + ciBook(6, 28, 34, '#3d8bff') + ciCat(24, 17, 1.15, 'brown', 'open', CI_GLASSES),
  t_becas: ciCat(24, 29, 1.35, 'cream') + ciHatGrad(24, 12, 1.25),
  t_teambuild: ciCat(13, 36, 0.92, 'grey') + ciCat(35, 36, 0.92, 'white') + ciCat(24, 18, 0.92, 'you', 'happy') + ciP('M24 9V1', 'none') + ciP('M24 1 34 3.5 24 6Z', '#ff4f6a', 1.4),
  a6: ciCat(22, 27, 1.35, 'you', 'star') + ciP('M4 40 1 45M22 43V48M40 40 43 45', 'none', 1.8, '#ffd23f') + ciP('M36 2 24 18H32L27 31 45 13H36L41 2Z', '#ffe14d', 2),
  e6: ciP('M8 4V20A16 16 0 0 0 40 20V4H30V20A6 6 0 0 1 18 20V4Z', '#ff4f6a', 2) + ciP('M8 4H18V11H8ZM30 4H40V11H30Z', '#eef1fb', 1.6) + ciPrint(24, 28.5, 0.42, '#fff') + ciG('rotate(-12 11 42)', ciR(6, 37, 9, 10, 1, '#fff', 1.4) + ciP('M8 41H13M8 44H12', 'none', 1.1, '#9aa8d0')) + ciG('rotate(14 37 42)', ciR(33, 37, 9, 10, 1, '#fff', 1.4) + ciP('M35 41H40M35 44H39', 'none', 1.1, '#9aa8d0')) + ciP('M16 36 19 33M32 36 29 33', 'none', 1.6, '#7fe9ff'),
  d6: ciP('M8 46 24 22', 'none', 7) + ciP('M8 46 24 22', 'none', 3.6, '#c99648') + ciP('M20 8Q27 3 33 8L42 14 38 20 30 16 26 26 18 21Z', '#cfd6ea', 1.8) + ciPaw(16, 35, 1.05, 'you') + ciG('rotate(8 35 38)', ciPrint(35, 36, 0.8, '#c084fc')) + ciStar(41, 25, 0.8),
  t_cultura: ciP('M7 15 6 2 18 8ZM41 15 42 2 30 8Z', '#b06af5') + ciP('M24 46C-6 26 5 2 24 13 43 2 54 26 24 46Z', '#b06af5') + ciP('M9 17Q10 11 15 11', 'none', 2.4, '#e3c4ff') + ciP('M13 24Q16 19.5 19 24M29 24Q32 19.5 35 24', 'none', 2.2) + ciP('M22 27H26L24 29.2Z', '#ff9fb6', 1) + ciP('M20 31Q22 34 24 31 26 34 28 31', 'none', 1.7) + ciP('M12 28 5 27M12 31 6 33M36 28 43 27M36 31 42 33', 'none', 1.2),
  // ---------- Clientes ----------
  v_tarjetas: ciG('rotate(-9 24 26)', ciR(8, 8, 36, 25, 3, '#ffd98a')) + ciR(3, 15, 41, 27, 3, '#fff') + ciR(4.2, 16.2, 16, 24.6, 2, '#ffcf87', 0) + ciCat(12.5, 30, 0.58, 'you', 'happy') + ciP('M24 23H40', 'none', 2.8, '#4a4470') + ciP('M24 28.5H38M24 33H32', 'none', 1.8, '#a9aed0') + ciPrint(37, 34.5, 0.42, '#ff8a4c'),
  v_web: ciP('M9 17 7 2 21 8ZM39 17 41 2 27 8Z', '#38b6f2') + ciE(24, 26, 19, 18.5, '#38b6f2') + ciP('M9 17Q17 14 19 20T10 31Q6 25 9 17ZM30 9Q39 12 41 20 35 24 31 19T30 9ZM19 43Q22 36 30 38L31 43Q25 45 19 43Z', '#4cc878', 1) + ciE(17, 25, 2.3, 3, CI_LINE, 0) + ciE(31, 25, 2.3, 3, CI_LINE, 0) + ciE(17.8, 23.9, 0.8, 0.9, '#fff', 0) + ciE(31.8, 23.9, 0.8, 0.9, '#fff', 0) + ciP('M22.3 29H25.7L24 31Z', '#ff9fb6', 1) + ciP('M20.5 33Q22.2 35.2 24 33 25.8 35.2 27.5 33', 'none', 1.5),
  v_redes: ciR(10, 1, 27, 46, 5, '#3a3456') + ciR(13, 6, 21, 34, 2, '#ffc4dc', 1) + ciCat(23.5, 28, 0.78, 'white', 'happy') + ciE(23.5, 43.5, 1.8, 1.4, '#8d84b8', 0) + ciP('M29 4H44Q47 4 47 7V14Q47 17 44 17H38L33 21V17H29Q26 17 26 14V7Q26 4 29 4Z', '#ff4f6a') + ciHeart(36.5, 11.5, 0.85, '#fff'),
  v_tv: ciP('M12 13 9 1 21 10ZM36 13 39 1 27 10Z', '#e08a3c') + ciP('M13 43 10 48M35 43 38 48', 'none', 3) + ciR(2, 10, 44, 34, 5, '#e08a3c') + ciR(6, 14, 29, 26, 5, '#a5ecff') + ciCat(20.5, 29, 0.98, 'black') + ciE(40.5, 19, 2.4, 2.4, '#ffe27a', 1.3) + ciE(40.5, 27, 2.4, 2.4, '#ffe27a', 1.3) + ciP('M38.5 33.5H42.5M38.5 36.5H42.5', 'none', 1.3),
  t_monopolio: ciCat(24, 31, 1.3, 'grey', 'open', ciE(4.7, 0, 4.2, 4.2, 'rgba(255,255,255,.3)', 1.5, '#ffd23f') + ciP('M8.5 2 10.5 8', 'none', 1.2, '#ffd23f') + ciP('M0 5Q-3 3-5 5.5-7 7.5-9 5.5-7 10.5-2.5 8.5L0 6.5 2.5 8.5Q7 10.5 9 5.5 7 7.5 5 5.5 3 3 0 5Z', '#fff', 1)) + ciP('M14 18V2Q24-1 34 2V18Z', '#3a3456') + ciP('M14 13Q24 16 34 13V17Q24 20 14 17Z', '#ff4f6a', 1) + ciP('M7 18Q24 24 41 18 42 22 24 23 6 22 7 18Z', '#3a3456'),
  // ---------- Oficina ----------
  g_wifi: ciP('M9 14Q24 0 39 14', 'none', 6.5) + ciP('M9 14Q24 0 39 14', 'none', 3.2, '#5fe3ff') + ciP('M15.5 19Q24 11 32.5 19', 'none', 6.5) + ciP('M15.5 19Q24 11 32.5 19', 'none', 3.2, '#5fe3ff') + ciCat(24, 34, 1.25, 'cream', 'happy'),
  g_plantas: ciCat(24, 18, 1.18, 'black', 'star') + ciP('M24 37C10 37 4 30 3 21 15 21 23 28 24 37ZM24 37C38 37 44 30 45 21 33 21 25 28 24 37Z', '#3fce72') + ciP('M8 25Q18 28 23 35M40 25Q30 28 25 35', 'none', 1.4, '#1f8a48') + ciP('M12 34H36L33 47H15Z', '#ff8a4c') + ciR(10, 32, 28, 5, 1.5, '#ffa872') + ciPrint(24, 41.5, 0.45, '#fff'),
  t_fengshui: ciP('M8 18 5 3 20 8Z', '#fff5e8') + ciP('M40 18 43 3 28 8Z', '#4a4466') + ciE(24, 27, 19, 18.5, '#4a4466') + ciP('M24 8.5A18.5 18.5 0 0 0 24 45.5 9.25 9.25 0 0 0 24 27 9.25 9.25 0 0 1 24 8.5Z', '#fff5e8', 1.2) + ciPrint(24, 16.5, 0.55, '#fff5e8') + ciPrint(24, 34.5, 0.55, '#4a4466') + ciP('M9.5 28Q12 24.5 14.5 28', 'none', 1.9) + ciP('M34 28Q36.5 24.5 39 28', 'none', 1.9, '#ffd23f'),
  g_futbolin: ciR(21, 18, 7, 26, 1, '#e2b27a') + ciP('M21 24 28 22M21 29 28 27M21 34 28 32M21 39 28 37', 'none', 1.3, '#a8703a') + ciR(5, 42, 38, 5, 2, '#22b8d8') + ciR(3, 30, 20, 4.5, 2, '#22b8d8') + ciR(12, 18, 32, 5, 2, '#22b8d8') + ciCat(28, 10, 0.82, 'you', 'happy') + ciCat(11.5, 25, 0.6, 'grey') + ciP('M39 23V31', 'none', 1.3) + ciE(39, 33.5, 3, 3, '#ff4f6a', 1.5),
  g_comedor: ciCat(24, 15, 1.15, 'brown', 'star', CI_TONGUE) + ciP('M8 32C9 27 17 29 18 30 20 26 28 26 30 30 33 28 40 28 40 32Z', '#b87333') + ciE(16, 30.5, 1.5, 1, '#e6a35c', 0) + ciE(25, 29.5, 1.5, 1, '#e6a35c', 0) + ciE(33, 30.5, 1.5, 1, '#e6a35c', 0) + ciP('M4 32H44L39 46H9Z', '#ff5c6e') + ciFish(23, 39, 0.95, '#fff'),
  // ---------- Automático ----------
  a_papers: ciP('M37 30Q46 22 41 12', 'none', 4.2) + ciP('M37 30Q46 22 41 12', 'none', 1.8, '#cdbcf6') + ciE(41, 11, 2.6, 2.6, '#4ade80', 1.4) + ciP('M8 26 9 10 20 20ZM38 26 37 10 26 20Z', '#b9a4ec') + ciP('M3 30V35C3 45 43 45 43 35V30Z', '#7f6bc4') + ciE(23, 29.5, 20, 10, '#cdbcf6') + ciR(11, 26, 24, 9, 4.5, '#2a2145', 1.2) + ciE(17.5, 30.5, 2, 2.8, '#5ff0ff', 0) + ciE(28.5, 30.5, 2, 2.8, '#5ff0ff', 0) + ciG('rotate(-14 10 7)', ciR(5, 1, 9, 11, 1, '#fff', 1.4) + ciP('M7 5H12M7 8H11', 'none', 1.1, '#9aa8d0')) + ciP('M16 13Q20 14 21 17', 'none', 1.5, '#7fe9ff'),
  a_print: ciP('M13 14 10 3 18 7 23 2 27 8 35 4 33 14Z', '#fff', 1.6) + ciR(3, 13, 36, 20, 5, '#e9ebf5') + ciR(8, 23, 26, 5, 2, '#3b3557', 0) + ciR(9, 25, 24, 15, 2, '#fff', 1.6) + ciPrint(21, 31, 0.6, '#ffb7c9') + ciE(33, 18, 2, 2, '#4ade80', 1) + ciP('M45 46V24L38 9 26 11', 'none', 6) + ciP('M45 46V24L38 9 26 11', 'none', 3, '#b9c3df') + ciE(38, 9.5, 2.6, 2.6, '#ffd23f', 1.4) + ciPaw(24, 14, 0.95, 'robot'),
  a_help: ciCat(19, 19, 1.2, 'black', 'happy', ciE(-4.7, 0, 3.9, 3.5, 'none', 1.3, '#ffd23f') + ciE(4.7, 0, 3.9, 3.5, 'none', 1.3, '#ffd23f') + ciP('M-.8-.4H.8', 'none', 1.3, '#ffd23f')) + ciP('M6 46Q7 35 19 35T32 46Z', '#4a4466') + ciP('M16 35 19 39 22 35 20.6 45H17.4Z', '#ff8a1f', 1.2) + ciP('M26 39H46L44 43H28Z', '#cfd6ea') + ciR(30, 27, 11, 12, 2.5, '#fff') + ciP('M41 30Q46 30 45 33.5T41 36', 'none', 1.8) + ciR(32, 28.5, 7, 2.4, 1, '#7a4a2a', 0) + ciP('M33 23Q31 20 33 17M38 23Q36 20 38 17', 'none', 1.6, '#cfc8ea') + ciHeart(42, 11, 0.8),

  a_hire: ciP('M8 47Q9 37 22 37T36 47Z', '#c84f8a') + ciP('M17 38 22 43 27 38', '#fff', 1.3) + ciE(22, 6, 5, 4.5, '#8a5632') + ciCat(22, 24, 1.25, 'white', 'open', ciP('M-10-5Q-7-10.5 0-10.5T10-5Q5-8 0-7-5-8-10-5Z', '#8a5632', 1.3) + ciE(-4.7, 0, 3.9, 3.5, 'none', 1.4, '#c0265f') + ciE(4.7, 0, 3.9, 3.5, 'none', 1.4, '#c0265f') + ciP('M-.8-.4H.8', 'none', 1.4, '#c0265f')) + ciG('rotate(10 39 36)', ciR(31, 27, 15, 19, 2, '#e2b27a') + ciR(33, 30, 11, 14, 1, '#fff', 0) + ciR(35, 25, 7, 4, 1, '#9aa3c0', 1.3) + ciPrint(38.5, 35, 0.38, '#ff8a4c') + ciP('M35 41H42', 'none', 1.2, '#9aa3c0')),
  a_type: ciP('M24 8V3', 'none', 2) + ciE(24, 3, 2.4, 2.4, '#ff4f6a', 1.4) + ciCat(24, 18, 1.12, 'robot', 'none', ciR(-9, -4, 18, 7, 3, '#2a2f55', 1.2) + ciE(-4.5, -0.5, 1.7, 2, '#4df0ff', 0) + ciE(4.5, -0.5, 1.7, 2, '#4df0ff', 0)) + ciKeys(33, '#d9c8ff') + ciPaw(13, 34, 1, 'robot') + ciPaw(35, 34, 1, 'robot'),
  a_upg: ciCat(27, 14, 1.05, 'black') + ciP('M2 11H9L15 36H40', 'none', 5) + ciP('M2 11H9L15 36H40', 'none', 2.4, '#dfe5f5') + ciP('M11 22H45L41 34H14Z', '#c084fc') + ciP('M19 22 20.5 34M27 22V34M36 22 34.5 34M12.5 28H43', 'none', 1.3, '#f1e2ff') + ciE(18, 42, 3.8, 3.8, '#4a4466') + ciE(37, 42, 3.8, 3.8, '#4a4466') + ciE(18, 42, 1.2, 1.2, '#fff', 0) + ciE(37, 42, 1.2, 1.2, '#fff', 0) + ciPaw(19, 23, 0.65, 'black') + ciPaw(35, 23, 0.65, 'black'),
  m_vac2: ciP('M8 16 5 3 18 11ZM40 16 43 3 30 11Z', '#b9a4ec') + ciP('M6 15H42L38 46H10Z', '#7f6bc4') + ciG('rotate(-12 17 12)', ciR(11, 3, 12, 15, 1, '#fff', 1.5)) + ciG('rotate(14 31 11)', ciR(25, 2, 12, 15, 1, '#fff', 1.5)) + ciR(4, 14, 40, 7, 3, '#cdbcf6') + ciR(13, 26, 22, 9, 4.5, '#2a2145', 1.2) + ciE(19, 30.5, 2, 2.8, '#5ff0ff', 0) + ciE(29, 30.5, 2, 2.8, '#5ff0ff', 0) + ciT(24, 45, 8, 'x2', '#ffe27a'),
  a_drone: ciP('M12 13 5 8M36 13 43 8', 'none', 2.4) + ciE(7, 7, 8, 2.4, '#bfe9ff', 1.3) + ciE(41, 7, 8, 2.4, '#bfe9ff', 1.3) + ciP('M12 14 11 4 20 9ZM36 14 37 4 28 9Z', '#ffc53d') + ciE(24, 18, 14, 10, '#ffd76a') + ciR(14, 14, 20, 8, 4, '#2a2145', 1.2) + ciE(19.5, 18, 1.8, 2.5, '#5ff0ff', 0) + ciE(28.5, 18, 1.8, 2.5, '#5ff0ff', 0) + ciP('M18 27V32M30 27V32', 'none', 2.2) + ciR(14, 31, 20, 15, 1.5, '#fff') + ciP('M18 36H30M18 40H26', 'none', 1.5, '#9aa8d0'),
  m_drone2: ciP('M8 38 24 24M40 38 24 24', 'none', 3) + ciP('M24 22C14 16 12 4 22 3 29 6 27 16 24 22Z', '#8fdcff') + ciP('M26 25C37 20 48 25 45 34 38 39 30 32 26 25Z', '#8fdcff') + ciP('M22 26C17 37 6 41 3 33 5 25 14 24 22 26Z', '#8fdcff') + ciCat(24, 25, 0.72, 'gold', 'wide') + ciP('M36 7Q44 11 45 18M3 22Q3 14 8 10', 'none', 1.8, '#5fe3ff'),
  m_type2: ciKeys(33, '#ffb3d1') + ciCat(20, 18, 1.1, 'robot', 'none', ciR(-9, -4, 18, 7, 3, '#2a2f55', 1.2) + ciE(-4.5, -0.5, 1.7, 2, '#ff5c8a', 0) + ciE(4.5, -0.5, 1.7, 2, '#ff5c8a', 0)) + ciPaw(12, 34, 1, 'robot') + ciPaw(30, 34, 1, 'robot') + ciBolt(40, 17, 1.35),
  m_hire2: ciR(6, 5, 36, 41, 4, '#c99648') + ciR(10, 10, 28, 32, 2, '#fff8e6', 1.4) + ciR(16, 2, 16, 7, 3, '#cfd6ea') + ciCat(18, 19, 0.5, 'white', 'happy') + ciCat(18, 29, 0.5, 'black', 'happy') + ciP('M27 18H34M27 28H34', 'none', 2, '#a9aed0') + ciP('M13 37 16 40 21 34', 'none', 2.6, '#2ec866') + ciT(33, 42, 10, '−60%', '#7dffb0'),
  a_cart: ciE(12, 43, 4, 4, '#4a4466') + ciE(33, 43, 4, 4, '#4a4466') + ciR(4, 28, 38, 13, 4, '#e07a5f') + ciP('M8 33H38', 'none', 2, '#ffc9b0') + ciCat(17, 18, 1, 'black', 'happy') + ciR(29, 14, 13, 14, 2.5, '#fff') + ciP('M42 17Q47 18 46 21.5T42 25', 'none', 2) + ciR(31, 16, 9, 3, 1, '#7a4a2a', 0) + ciP('M33 11Q31 8 33 4M38 11Q36 8 38 4', 'none', 1.8, '#dcd6ff'),
  m_cart2: ciP('M7 14H37V32Q37 44 25 44H19Q7 44 7 32Z', '#fff') + ciP('M37 19Q46 19 45 27T36 34', 'none', 5) + ciP('M37 19Q46 19 45 27T36 34', 'none', 2, '#fff') + ciE(22, 14, 15, 4.5, '#7a4a2a') + ciCat(22, 30, 0.85, 'brown', 'star') + ciP('M16 7Q14 4 16 0M24 7Q22 4 24 0', 'none', 1.8, '#dcd6ff') + ciBolt(40, 8, 0.9),
  a_massage: ciCurl(23, 33, 1.25, 'cream') + ciPaw(16, 18, 1.35, 'robot') + ciPaw(33, 18, 1.35, 'robot') + ciP('M16 11V3M33 11V3', 'none', 5.5) + ciP('M16 12V2M33 12V2', 'none', 2.6, '#cfd6ea') + ciHeart(24.5, 8, 0.8) + ciHeart(43, 25, 0.6),
  m_massage2: ciR(17, 2, 14, 9, 2, '#c99648') + ciP('M18 11H30V16Q40 19 40 29V42Q40 46 36 46H12Q8 46 8 42V29Q8 19 18 16Z', '#9ee6b0') + ciP('M9 30H39V42Q39 45 36 45H12Q9 45 9 42Z', '#4cc878', 0) + ciR(12, 24, 24, 16, 3, '#fff8e6', 1.4) + ciP('M24 37C16 36 15 30 16 27 21 27 24 31 24 37ZM24 37C32 36 33 30 32 27 27 27 24 31 24 37Z', '#3fce72', 1.3) + ciStar(41, 12, 0.9),
  a_waiter: ciCat(18, 18, 1.15, 'robot', 'none', ciR(-9, -4, 18, 7, 3, '#2a2f55', 1.2) + ciE(-4.5, -0.5, 1.7, 2, '#4df0ff', 0) + ciE(4.5, -0.5, 1.7, 2, '#4df0ff', 0)) + ciP('M4 46Q5 34 18 34T32 46Z', '#3a3456') + ciP('M12 33 18 36 12 39ZM24 33 18 36 24 39Z', '#ff5c6e', 1.4) + ciE(36, 33, 11, 3, '#dfe5f5') + ciFish(35, 26, 0.95) + ciPaw(36, 38, 0.8, 'robot'),
  a_sushi: ciR(1, 29, 46, 13, 6, '#4a4466') + ciP('M6 42V46M42 42V46', 'none', 3) + ciP('M7 36H41', 'none', 1.6, '#8d84b8') + ciE(13, 31, 9, 3.4, '#fff') + ciE(35, 31, 9, 3.4, '#ffd9e6') + ciR(7, 23, 12, 7, 2.5, '#fffaf0') + ciR(6, 19, 14, 6, 3, '#ff8a5c') + ciP('M10 20 11 24M15 20 16 24', 'none', 1.2, '#ffd0b5') + ciE(35, 25, 7, 5.5, '#2f4a3c') + ciE(35, 23.6, 5.5, 3.2, '#fffaf0', 1.2) + ciE(35, 23.4, 2, 1.4, '#ff5c6e', 0) + ciCat(24, 9.5, 0.75, 'you', 'star', CI_TONGUE),
  m_waiter2: ciP('M9 4H26V22Q42 22 43 33H9Z', '#ff5c8a') + ciP('M9 9H26', 'none', 2.4, '#fff') + ciP('M27 24 31 20M32 26 36 22', 'none', 1.8, '#fff') + ciR(7, 32, 38, 5, 2, '#fff') + ciE(14, 42, 4.6, 4.6, '#ffd23f') + ciE(26, 42, 4.6, 4.6, '#ffd23f') + ciE(38, 42, 4.6, 4.6, '#ffd23f') + ciPrint(17, 17, 0.6, '#fff') + ciP('M1 14H6M0 21H5M1 28H5', 'none', 2, '#8fdcff'),
  a_beds: ciP('M2 30Q2 22 10 22H38Q46 22 46 30V42Q46 45 43 45H5Q2 45 2 42Z', '#f08a4b') + ciCurl(24, 25, 1.18, 'grey') + ciP('M4 36Q24 30 44 36V44H4Z', '#ffb27a') + ciP('M12 10Q9 7 12 3M24 9Q21 6 24 2M36 10Q33 7 36 3', 'none', 2.4, '#ff6b4a'),
  m_beds2: ciE(24, 28, 17, 17, '#ff8fb8') + ciP('M9 22Q22 14 39 21M7 30Q24 20 41 30M11 38Q24 28 37 39M16 13Q12 28 17 43M28 12Q38 24 32 43', 'none', 1.7, '#d9568a') + ciP('M37 39Q46 40 45 46', 'none', 2.6, '#d9568a') + ciCat(24, 27, 0.8, 'white', 'sleep') + ciT(41, 14, 10, 'z', '#dcd6ff') + ciT(34, 7, 7, 'z', '#dcd6ff'),
  bots: ciP('M24 9V3', 'none', 2.2) + ciE(24, 3, 2.6, 2.6, '#ffd23f', 1.4) + ciCat(24, 27, 1.5, 'robot', 'none', ciR(-9, -4, 18, 7, 3, '#2a2f55', 1.2) + ciE(-4.5, -0.5, 1.7, 2, '#4df0ff', 0) + ciE(4.5, -0.5, 1.7, 2, '#4df0ff', 0)),
  // semilla del árbol del equipo
  team: ciCat(24, 27, 1.5, 'gold', 'happy'),
};
// Icono de una mejora como SVG; si faltara el dibujo, su emoji
const catIcon = (id, fallback = '') => CAT_ICONS[id]
  ? `<svg class="cat-ico" viewBox="-1 -2 50 51" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${CAT_ICONS[id]}</svg>` : fallback;
