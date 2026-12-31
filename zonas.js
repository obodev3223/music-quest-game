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
