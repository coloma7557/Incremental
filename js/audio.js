/* ============================================================
   SONIDO SINTETIZADO (Web Audio API) — sin archivos de audio.
   Todo se genera con osciladores, envolventes y un poco de ruido.
   ============================================================ */
'use strict';

let actx = null, master = null, noiseBuf = null;
function audio() {
  if (S.muted) return null;
  try {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      master = actx.createDynamicsCompressor();     // evita saturar cuando suenan muchas cosas a la vez
      const vol = actx.createGain(); vol.gain.value = 0.9;
      master.connect(vol); vol.connect(actx.destination);
      noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.25, actx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  } catch (e) { return null; }
}

// una nota con envolvente (ataque corto y caída exponencial)
function tone(f, t, dur, { type = 'triangle', vol = 0.06, slide = 0, attack = 0.004 } = {}) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}
// golpecito de ruido filtrado (la tecla, el papel…)
function noiseTick(t, dur, freq, vol = 0.05) {
  const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf;
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t); s.stop(t + dur + 0.02);
}
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);   // número MIDI -> Hz

const SOUNDS = {
  // tecla suave: el tono sube con la racha (o.pitch = 0..1)
  type(t, o) {
    const p = o.pitch || 0;
    noiseTick(t, 0.03, 2200 + p * 1800, 0.035);
    tone(NOTE(72 + Math.round(p * 19)), t, 0.07, { type: 'sine', vol: 0.045 });
  },
  soft(t) { noiseTick(t, 0.025, 1800, 0.025); },
  coin(t) { tone(NOTE(83), t, 0.07, { type: 'square', vol: 0.03 }); tone(NOTE(88), t + 0.06, 0.22, { type: 'square', vol: 0.03 }); tone(NOTE(100), t + 0.06, 0.18, { type: 'sine', vol: 0.03 }); },
  buy(t) { SOUNDS.coin(t); tone(NOTE(76), t, 0.12, { vol: 0.05 }); tone(NOTE(79), t + 0.05, 0.12, { vol: 0.05 }); },
  crit(t) {
    SOUNDS.coin(t);
    for (let i = 0; i < 4; i++) tone(NOTE(96 + i * 3), t + 0.03 * i, 0.12, { type: 'sine', vol: 0.035 });
    tone(NOTE(48), t, 0.18, { type: 'sine', vol: 0.09, slide: 0.5 });
  },
  // fanfarria: arpegio mayor y acorde final
  level(t) {
    [60, 64, 67, 72].forEach((n, i) => tone(NOTE(n + 12), t + i * 0.08, 0.16, { type: 'square', vol: 0.03 }));
    [72, 76, 79].forEach(n => tone(NOTE(n + 12), t + 0.32, 0.5, { type: 'triangle', vol: 0.04 }));
  },
  fever(t) {
    [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(NOTE(n + 7), t + i * 0.05, 0.14, { type: 'sawtooth', vol: 0.022 }));
    [72, 76, 79, 84].forEach(n => tone(NOTE(n + 7), t + 0.36, 0.7, { type: 'square', vol: 0.025 }));
    tone(NOTE(36), t + 0.36, 0.6, { type: 'sine', vol: 0.1 });
  },
  event(t) { [84, 88, 91].forEach((n, i) => tone(NOTE(n), t + i * 0.07, 0.1, { type: 'sine', vol: 0.05 })); },
  jam(t) { for (let i = 0; i < 4; i++) { noiseTick(t + i * 0.09, 0.06, 700 + i * 90, 0.06); tone(150 - i * 12, t + i * 0.09, 0.07, { type: 'square', vol: 0.03 }); } },
  paper(t) { noiseTick(t, 0.05, 3000, 0.05); noiseTick(t + 0.05, 0.05, 4200, 0.04); },
  talk(t) { tone(260 + Math.random() * 140, t, 0.03, { type: 'square', vol: 0.02 }); },
  door(t) { tone(220, t, 0.08, { vol: 0.06 }); tone(180, t + 0.07, 0.1, { vol: 0.06 }); },
  miss(t) { tone(NOTE(64), t, 0.15, { vol: 0.05, slide: 0.7 }); tone(NOTE(59), t + 0.12, 0.25, { vol: 0.05, slide: 0.7 }); },
  end(t) { [72, 76, 79, 84, 79, 84].forEach((n, i) => tone(NOTE(n), t + i * 0.12, i === 5 ? 0.5 : 0.14, { type: 'square', vol: 0.03 })); },
};

function sfx(name, opts = {}) {
  if (!audio() || !SOUNDS[name]) return;
  try { SOUNDS[name](actx.currentTime + 0.005, opts); } catch (e) { /* nada */ }
}

// botón de silencio (arriba a la derecha, en Ajustes y en el menú)
function setMuted(m, quiet) {
  S.muted = m;
  const top = document.getElementById('mute-top');
  if (top) { top.textContent = m ? '🔇' : '🔊'; top.classList.toggle('off', m); }
  const b = document.getElementById('mute-btn');
  if (b) b.textContent = m ? '🔇 Sonido: no' : '🔊 Sonido: sí';
  const mb = document.getElementById('m-sound');
  if (mb) mb.textContent = m ? '🔇 Sonido: no' : '🔊 Sonido: sí';
  if (!m && !quiet) sfx('coin');
}
