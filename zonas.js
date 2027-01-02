// Estructura del juego: zonas, niveles y notas nuevas. La usan el juego y el panel de profesor (admin/).
// Zona 0 = tutorial (una sola dificultad); zonas 1-8 con tres dificultades por nivel (1 Base, 2 Afianzar, 3 Dominio).
// nuevas = nota que se estrena en cada nivel ('' = consolidar o repasar). Las notas permitidas se acumulan de nivel en nivel.
// Hueco de una canción en songs/index.json: "zona.nivel.dificultad", p. ej. "1.3.2" = zona 1, nivel 3, Afianzar.
const ZONAS = [
  { name: 'Tutorial', nuevas: ['G4', 'A4', 'B4'], diffs: 1 },
  { name: 'Aguas', nuevas: ['C5', 'F#4', '', 'D4', 'E4', '', ''], diffs: 3 },
  { name: 'Viento', nuevas: ['D5', 'F4', '', 'C4', 'Bb4', '', ''], diffs: 3 },
  { name: 'Bosque', nuevas: ['Fa horquilla', 'C#4', '', 'C#5', 'E5', '', ''], diffs: 3 },   // Fa horquilla: otra digitación, mismo sonido y escritura que Fa
  { name: 'Fuego', nuevas: ['F5', 'F#5', '', 'G5', 'G#4', '', ''], diffs: 3 },
  { name: 'Tormenta', nuevas: ['G#5', 'Eb4', '', 'Eb5', 'B3', '', ''], diffs: 3 },
  { name: 'Risas', nuevas: ['Ab4', 'Db5', '', 'A5', 'Bb5', '', ''], diffs: 3 },
  { name: 'Cuevas', nuevas: ['B5', 'C6', '', 'D#5', 'Bb3', '', ''], diffs: 3 },
  { name: 'Montañas', nuevas: ['A#4', 'A#5', '', 'Gb4', 'Gb5', '', '', ''], diffs: 3 },
];
const ZONA_EXTRA = ZONAS.length;   // canciones publicadas sin nivel asignado: van al final del mapa
function notasPermitidas(z, n) {
  const r = []; for (let a = 0; a <= z; a++) ZONAS[a].nuevas.forEach((x, k) => { if (x && (a < z || k < n)) r.push(x); }); return r;
}
const huecoValido = s => { const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(s); return !!m && !!ZONAS[+m[1]] && +m[2] >= 1 && +m[2] <= ZONAS[+m[1]].nuevas.length && +m[3] >= 1 && +m[3] <= ZONAS[+m[1]].diffs; };

// ---- Ajustes de cada nivel y dificultad (songs/niveles.json, los publica el panel): { "1.3.2": { lives: 4, speed: 80 } }. Solo se guarda lo que se cambia. ----
// lives = vidas (0 = sin límite) · speed = % del tempo de la canción · tol = margen de afinación (± cents) · cover = parte mínima de cada nota que hay que tocar afinada
// clouds = nubes que tapan el pentagrama · accel = acelera con cada acierto · base = estilo del acompañamiento
const AJUSTES = {
  lives: { def: 6, min: 0, max: 15, step: 1 }, speed: { def: 100, min: 40, max: 130, step: 5 }, tol: { def: 30, min: 5, max: 50, step: 1 },
  cover: { def: 0.6, min: 0.3, max: 0.95, step: 0.05 }, clouds: { def: 0, min: 0, max: 5, step: 1 }, accel: { def: false }, base: { def: 'auto', opts: ['auto', 'pop', 'rock', 'latino', 'vals', 'marcha', 'suave'] },
};
function limpiaAjustes(o) {   // descarta claves o valores no válidos
  const r = {}; for (const k in AJUSTES) { const q = AJUSTES[k], v = o && o[k]; if (v === undefined || v === null || v === '') continue;
    if (q.opts) { if (q.opts.includes(v)) r[k] = v; } else if (k === 'accel') r[k] = !!v; else if (isFinite(v)) r[k] = Math.max(q.min, Math.min(q.max, +v)); }
  return r;
}
// Valores de un hueco. own = canción propia (o null), base = canción de Base. Con canción propia parte de los normales; sin ella hereda los de Base con más exigencia.
function ajustesDe(cfg, z, n, d, own, base, sinPropios) {
  const def = s => { const r = {}; for (const k in AJUSTES) r[k] = AJUSTES[k].def; return Object.assign(r, limpiaAjustes({ tol: s && s.tol, cover: s && s.cover, lives: s && s.lives })); };
  const mine = sinPropios ? {} : limpiaAjustes(cfg[z + '.' + n + '.' + d]), r2 = v => Math.round(v * 100) / 100;
  if (d === 1 || own) return Object.assign(def(own || base), mine);
  const b = ajustesDe(cfg, z, n, 1, null, base), k = d - 1;
  return Object.assign(b, { tol: Math.min(b.tol, Math.max(10, b.tol - 5 * k)), cover: Math.max(b.cover, Math.min(0.9, r2(b.cover + 0.1 * k))) }, mine);
}

// ---- Contador por nota (songs/notas.json, lo publica el panel): { "C5": { meta: 120, margen: 35 } }. Solo se guarda lo que se cambia. ----
// meta = aciertos para llenar la gema de la nota y abrir el nivel siguiente · margen = ± cents para contar un acierto «más o menos bien» (más amplio que el del nivel; ±50 es el máximo que distingue una nota de la vecina)
const NOTA_LIM = { meta: [1, 999], margen: [10, 50] }, NOTA_PARTE = 0.5;   // NOTA_PARTE = parte mínima de la nota que hay que tocar a tiempo para que cuente
const notaDef = id => ZONAS[0].nuevas.includes(id) ? { meta: 150, margen: 50 } : { meta: 100, margen: 40 };
function limpiaNota(o) { const r = {}; for (const k in NOTA_LIM) { const v = o && o[k]; if (v !== undefined && v !== null && v !== '' && isFinite(v)) r[k] = Math.round(Math.max(NOTA_LIM[k][0], Math.min(NOTA_LIM[k][1], +v))); } return r; }
const notaCfg = (cfg, id) => Object.assign(notaDef(id), limpiaNota(cfg[id]));
const esNota = x => /^[A-G][#b]?\d$/.test(x);   // «Fa horquilla» no: el micrófono no la distingue de Fa, así que no tiene contador propio

// Brillo de las gemas ya llenas (clave "brillo" de songs/notas.json), en %: baja al fallar la nota y tras días sin tocarla; sube tocándola bien. No cierra niveles.
const BRILLO = { fallo: [5, 0, 50, 'Baja por cada fallo (%)'], acierto: [5, 1, 50, 'Sube por cada acierto (%)'], dias: [7, 1, 365, 'Días sin tocarla antes de apagarse'], diario: [5, 0, 50, 'Después, baja cada día (%)'] };
function brilloCfg(cfg) { const o = cfg && cfg.brillo || {}, r = {}; for (const k in BRILLO) { const q = BRILLO[k], v = o[k]; r[k] = v === undefined || v === null || v === '' || !isFinite(v) ? q[0] : Math.round(Math.max(q[1], Math.min(q[2], +v))); } return r; }
