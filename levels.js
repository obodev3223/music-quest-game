// Definición de niveles. Notas: nombre + octava (el oboe suena como se escribe).
// tol = margen de afinación en cents (más estrecho en niveles altos)
// hold = segundos que hay que mantener la nota afinada
// perNote = aciertos por nota (llena su contenedor) · speed = píxeles/segundo · spawn = segundos entre notas
// lives = vidas: cada nota no acertada quita una; al quedarse sin vidas se pierde el nivel (0 = sin límite)
const DEFAULT_LEVELS = [
  { name: 'Sol, La, Si',            notes: ['G4', 'A4', 'B4'],                 perNote: 5, tol: 35, hold: 0.4, speed: 80,  spawn: 3.4, lives: 9 },
  { name: 'Añadimos el Do',         notes: ['A4', 'B4', 'C5'],                 perNote: 5, tol: 30, hold: 0.5, speed: 90,  spawn: 3.2, lives: 9 },
  { name: 'Sol a Re agudo',         notes: ['G4', 'A4', 'B4', 'C5', 'D5'],     perNote: 4, tol: 28, hold: 0.5, speed: 100, spawn: 3.0, lives: 8 },
  { name: 'Más afinación',          notes: ['G4', 'A4', 'B4', 'C5', 'D5'],     perNote: 5, tol: 22, hold: 0.7, speed: 105, spawn: 2.8, lives: 7 },
  { name: 'Reto: Sol a Mi agudo',   notes: ['G4', 'A4', 'B4', 'C5', 'D5', 'E5'], perNote: 4, tol: 18, hold: 0.8, speed: 115, spawn: 2.6, lives: 7 },
  // Niveles de ritmo: bpm = pulsos por minuto, figs = duraciones en pulsos (1 = negra, 2 = blanca),
  // cover = fracción mínima de la duración que hay que tocar afinada, gap = pulsos de silencio entre notas.
  { name: 'Negras y blancas',       notes: ['G4', 'A4', 'B4'],             perNote: 4, tol: 30, hold: 0, speed: 0, spawn: 0, rhythm: true, bpm: 60, figs: [1, 1, 2], cover: 0.6, gap: 0, lives: 7 },
  { name: 'Ritmo con más notas',    notes: ['A4', 'B4', 'C5', 'D5'],       perNote: 4, tol: 25, hold: 0, speed: 0, spawn: 0, rhythm: true, bpm: 72, figs: [1, 1, 2], cover: 0.65, gap: 0, lives: 6 },
];

// Niveles provisionales: ocupan la zona 1 hasta que el panel de profesor asigna una canción a ese hueco (Songs.load). reg = clave de su progreso guardado.
let LEVELS = DEFAULT_LEVELS.map((l, i) => Object.assign(JSON.parse(JSON.stringify(l)), { zone: 1, n: i + 1, reg: i }));
// Título de un nivel: «Zona 1 · Nivel 3»
const lvTitle = l => l.zone === 0 ? 'Tutorial ' + l.n : l.zone === ZONA_EXTRA ? 'Canción extra ' + l.n : 'Zona ' + l.zone + ' · Nivel ' + l.n;
let NIVELES_CFG = {};   // ajustes por hueco publicados desde el panel (songs/niveles.json, lo lee Songs.load)
const diffsOf = l => ZONAS[l.zone] ? ZONAS[l.zone].diffs : 3;

// Dificultades: 1 = base del nivel; 2 (afianzar) y 3 (dominio) son ajustes sobre la base. Las vidas no cambian.
// clouds = nubes que tapan la derecha del pentagrama (en el nivel: las de la base; en una dificultad: nubes extra)
// hits = aciertos extra por nota · speed = % más de velocidad o tempo · tol = cents menos de margen (0 = igual que la base)
const DIFF_NAMES = { 1: 'Base', 2: 'Afianzar', 3: 'Dominio' };
const DIFF_DEFAULTS = { 2: { hits: 2, speed: 15, tol: 0, clouds: 0 }, 3: { hits: 4, speed: 30, tol: 0, clouds: 0 } };
const MAX_CLOUDS = 5;
const diffOf = (l, d) => Object.assign({}, DIFF_DEFAULTS[d], l.diff && l.diff[d]);
const ZONE_WIDTH = 140, MIN_SPARE = 0.25;   // px de la zona de toque · segundos de reacción que siempre quedan además de mantener la nota
function levelFor(l, d, id) {   // id = canción concreta; sin él, la que toca (la menos tocada)
  if (l.song) {   // canción: la propia de la dificultad o la de Base, con los ajustes del panel (zonas.js)
    const s = Notas.lista(l, d).find(x => x.songId === id) || Notas.siguiente(l, d), own = Notas.propias(l, d) ? s : null, a = ajustesDe(NIVELES_CFG, l.zone, l.n, d, own, own ? l : s), orig = Songs.original(s);   // con el MP3 original ni se cambia el tempo ni se acelera
    const src = s.bpm * (orig ? 1 : a.speed / 100);
    return Object.assign({}, s, { zone: l.zone, n: l.n, tol: a.tol, cover: a.cover, lives: a.lives, clouds: a.clouds, accel: a.accel && !orig, base: a.base, srcBpm: src, bpm: Math.round(src * Songs.tempo(s)) / 100 });
  }
  if (d === 1) return l;
  const x = diffOf(l, d), f = 1 + x.speed / 100, r = Object.assign({}, l, { perNote: l.perNote + x.hits, tol: Math.max(5, l.tol - x.tol), clouds: Math.min(MAX_CLOUDS, (l.clouds || 0) + x.clouds) });
  if (l.rhythm) r.bpm = Math.round(l.bpm * f);
  else r.tempoMul = Math.max(1, Math.min(f, ZONE_WIDTH / ((l.hold + MIN_SPARE) * l.speed)));   // lectura: sube el tempo, sin pasar del punto en que no da tiempo a mantener la nota
  return r;
}
