// Vista previa de la historia: recorre las 85 escenas del guion, con una pantalla de «Aquí va una canción» donde tocaría jugar.
// No usa el micrófono ni toca los datos del juego (solo lee el nombre y el personaje del último perfil).
(function () {
  const $ = id => document.getElementById(id), caja = $('caja'), cv = $('c'); g = cv.getContext('2d');
  const ZONAS = ['Valle de las Aguas', 'Llanura del Viento', 'Bosque', 'Colinas del Fuego', 'Sierra de la Tormenta', 'Pueblo de las Risas', 'Cuevas del Eco', 'las Montañas'];
  const FONDO = ['aguas', 'llano', 'bosque', 'fuego', 'tormenta', 'risas', 'cueva', 'nieve'], MUS = ['aguas', 'viento', 'bosque', 'fuego', 'tormenta', 'risas', 'cuevas', 'montes'];
  const JEFE = ['Glup', 'Mole', 'Bu', 'Tizón', 'Guiño', 'Témpano', 'Eco', 'Vael'];
  // notas nuevas de las canciones 1, 2, 4 y 5 de cada zona
  const NOTAS = [['Do', 'Fa sostenido', 'Re', 'Mi'], ['Re agudo', 'Fa', 'Do grave', 'Si bemol'], ['Fa (otra manera de tocarlo)', 'Do sostenido grave', 'Do sostenido agudo', 'Mi agudo'], ['Fa agudo', 'Fa sostenido agudo', 'Sol agudo', 'Sol sostenido'], ['Sol sostenido agudo', 'Mi bemol grave', 'Mi bemol agudo', 'Si grave'], ['La bemol', 'Re bemol', 'La agudo', 'Si bemol agudo'], ['Si agudo', 'Do, la más alta', 'Re sostenido agudo', 'Si bemol grave'], ['La sostenido', 'La sostenido agudo', 'Sol bemol', 'Sol bemol agudo']];
  const zonaDe = n => n < 13 ? 0 : n < 22 ? 1 : n < 31 ? 2 : n < 40 ? 3 : n < 49 ? 4 : n < 58 ? 5 : n < 67 ? 6 : n < 76 ? 7 : 8;

  /* ---------- el recorrido: escenas y canciones ---------- */
  const SEC = [];
  for (const e of GUION) {
    const z = zonaDe(e.n), m = /^Después de la canción (\d)/.exec(e.t), c = m ? +m[1] : /^Después del jefe/.test(e.t) ? 7 : /^Después de la última/.test(e.t) ? 8 : 0;
    if (c) SEC.push({ c, z, total: z ? (z === 8 ? 8 : 7) : 3 });
    SEC.push(e);
  }
  SEC.push({ fin: 1 });

  /* ---------- perfil ---------- */
  try { const d = JSON.parse(localStorage.getItem('music_quest_v1')), s = d && d.last && d.students[d.last]; if (s) { NOMBRE = d.last; if (/^[a-z_]+$/.test(s.char || '')) FILES.ana = '../assets/avatares/' + s.char + '.png'; } } catch (e) {}
  const guarda = (k, v) => { try { localStorage.setItem('music_quest_preview_' + k, v); } catch (e) {} }, lee = k => { try { return localStorage.getItem('music_quest_preview_' + k); } catch (e) { return null; } };
  if (lee('nombre')) NOMBRE = lee('nombre');

  /* ---------- carga: primero lo del principio, lo demás mientras se ve ---------- */
  const orden = Object.keys(FILES), antes = ['cielo', 'titulo', 'mago', 'lena', 'aguas', 'aguasG', 'aeloria', 'aeloriaG', 'montes', 'ana', 'escuela', 'dir', 'elf2', 'elf3']; orden.sort((a, b) => (antes.indexOf(b) >= 0) - (antes.indexOf(a) >= 0)); let hechas = 0;
  (function carga(cola) { const sig = (intento, k0) => { const k = k0 || cola.shift(); if (!k) return; const im = new Image(); im.onload = () => { I[k] = im; hechas++; listo(); sig(); }; im.onerror = () => { if ((intento || 0) < 2) setTimeout(() => sig((intento || 0) + 1, k), 700); else { console.warn('Falta la imagen', FILES[k]); hechas++; listo(); sig(); } }; im.src = FILES[k]; }; for (let i = 0; i < 6; i++) sig(); })(orden.slice());
  function listo() { const q = Math.min(1, hechas / antes.length), b = $('bEmp'); if (q < 1) b.textContent = 'Cargando… ' + Math.round(q * 100) + ' %'; else if (b.disabled) { b.disabled = false; b.textContent = 'Empezar la historia ›'; } }

  /* ---------- estado ---------- */
  let pos = -1, k = 0, letras = 0, tl = 0, fundido = 0, tiembla = 0, auto = false, avisos = [], ultimo = 0, oyeL = 0, mapaT = -1, vez = 0;
  const sec = () => SEC[pos], esEscena = () => pos >= 0 && !!sec().n, linea = () => esEscena() ? LINEAS[k] : null;
  const limpia = q => q.replace(/ \(.*\)| a la vez|,/g, '').trim(), pon = t => t.replace(/\[NOMBRE\]/g, NOMBRE);
  window.suena = s => { const f = Son.lee(s); if (f) Son.play(f); temblor(s); };
  const temblor = s => { if (/BRUU|BRRRO|CATAC|GROINK|GRRR|POM|FUUU/.test(s)) tiembla = Math.max(tiembla, /POM/.test(s) ? 7 : 13); };

  function ir(p, alFinal) {
    pos = Math.max(0, Math.min(SEC.length - 1, p)); vez++; const e = sec(); k = 0; ST = 0; fundido = 1; CUE = {}; INI = []; ANCLA = {}; HABLA = ''; ox = null; avisos = []; mapaT = -1; COL0 = null; tiembla = 0; LINEAS = [];
    $('juego').hidden = false; $('inicio').hidden = true; $('lista').hidden = true; $('bCan').hidden = !!e.n; $('bSig').hidden = $('bSalta').hidden = !e.n; $('nom').hidden = true;
    if (e.n) {
      LINEAS = e.l.map(([q, t]) => [q, pon(t)]); const a = colorDe(e.n), b = e.n > 1 && colorDe(e.n - 1); if (a && b && a[0] === b[0] && b[1] < a[1]) COL0 = b[1]; else if (e.n > 12 && a && a[1] && a[1] < 0.5) COL0 = 0;
      if (alFinal) { k = LINEAS.length - 1; for (let i = 0; i < k; i++) INI[i] = T - 20; ST = 20; }
      empieza(); guarda('escena', e.n);
    } else { $('bCan').textContent = e.fin ? 'Volver al principio' : 'Continuar la historia ›'; if (!e.fin) Son.play(t => [0, 4, 7, 12].forEach((n, i) => Son.FX.clic(t + i * 0.1)), 0); }
    musica(); $('bIndice').textContent = e.n ? 'Escena ' + e.n : 'Índice';
  }
  function empieza() {   // empieza la línea k
    INI[k] = T; letras = 0; tl = 0; oyeL = 0; const [q, t] = LINEAS[k]; HABLA = ''; $('nom').hidden = q !== '?'; $('bSig').hidden = q === '?';
    if (q === '?') { $('nomIn').value = NOMBRE === 'Ana' ? '' : NOMBRE; return; }
    if (q === '*') {   // los sonidos que nombra la acción, uno detrás de otro
      if (!/letras dentro|Encima pone|cartel|Todas dicen/.test(t)) (t.match(/«[^»]*»/g) || []).forEach((m, i) => { const f = Son.lee(m); if (f) avisos.push([T + 0.1 + i * 0.75, () => { Son.play(f); temblor(m); }]); });
      for (const [re, f, d] of EXTRA) if (re.test(t)) avisos.push([T + (d || 0.15), typeof f === 'string' ? () => Son.play(f) : f]);
      if (/Se abre el mapa/.test(t)) avisos.push([T + 1.1, () => { mapaT = T; Son.play('mapa'); }]);
    } else if (sinVineta()) { const f = Son.lee(t); if (f) Son.play(f); letras = 999; }
    musica();
  }
  const EXTRA = [[/espiral verde|marca verde|el humo dibuja/, 'marca', 0.5], [/color/, 'color', 0.8], [/El gris avanza/, 'apaga', 0.3], [/[Cc]arta baja|guarda en el sombrero|abre la de arriba|saca la carta|libreta/, 'hoja', 0.3], [/La puerta se abre/, 'puerta', 0.3], [/sale corriendo|salen corriendo|[Pp]asos de Orin|cruzan corriendo/, 'pasos', 0.2], [/salta\b|aparece de un salto/, 'sube', 0.1],
    [/Lena, sin darse cuenta, tararea/, () => Son.silbo(true), 0.4], [/silba una melodía/, () => Son.silbo(false), 0.2], [/Suena otra vez el silbido/, () => Son.silbo(true), 0.1], [/Cada vez es más grande|se enfada y crece/, 'llama', 0.2], [/Retumba|cruza el cielo en llamas/, 'rumor', 0.6], [/El trueno tapa/, 'truenazo', 0.1], [/Un rayo enorme/, 'zas', 0.5],
    [/se le escapa la risa|estallan de risa|Dentro se ríen tres|Vael se ríe|Se echa a reír|risas, aplausos/, 'todos', 0.3], [/resbala/, 'cae', 0.1], [/murciélagos cruza/, 'murci', 0.9], [/nota larga, como/, 'nota', 0.1], [/El alumno toca|toca\. Un aro/, 'nota', 0.3], [/animales|los pájaros cantan/, 'pajaro', 0.3], [/El martillo|martillo se pone/, 'clan', 1.2]];
  const sinVineta = () => { const l = LINEAS[k]; return l && l[0] !== '*' && Object.values(CUE).some(c => c.l === k); };   // se dice con una palabra grande en pantalla, sin viñeta

  function musica() {
    const e = sec(); if (!e) return;
    if (e.fin) { Son.musica('portada'); Son.ambiente(''); return; }
    if (!e.n) { Son.ambiente(''); if (!e.z) Son.musica('historia', { nivel: 0.9 }); else if (e.z === 3) Son.musica('bosque'); else Son.musica(e.z === 8 && e.c === 8 ? 'final' : MUS[e.z - 1], { cap: 1, melo: 1, jefe: e.c === 7 && e.z < 8 }); return; }
    const n = e.n, z = zonaDe(n), a = colorDe(n), c = a ? a[1] : 1, ult = [21, 30, 39, 48, 57, 66, 75].includes(n), jefe = [19, 28, 37, 46, 55, 64, 73].includes(n);
    if (n === 85) Son.musica('portada', { nivel: D(/Se hace de noche/) >= 0 && D(/QUIQUIRI/) < 0 ? 0.1 : 0.8 });
    else if (n < 13) { const baja = n === 2 || n === 8 || (n === 7 && D(/CLIN/) < 0) || (n === 12 && D(/última casa/) >= 0); Son.musica('historia', { nivel: n === 7 && D(/CLIN/) < 0 ? 0 : baja ? 0.2 : n === 4 ? 0.4 : 0.85 }); }
    else if (z === 3) Son.musica('bosque', { nivel: n === 39 ? 0.35 : 0.25 + 0.6 * c });
    else if (n === 84) { if (D(/CLIN/) >= 0) Son.musica('final', { cap: 1, melo: 1 }); else Son.musica('montes', { cap: 0.1 }); }
    else Son.musica(MUS[z - 1], { cap: ult || n === 63 || n === 83 || n === 72 ? 0.16 : Math.max(0.12, c), jefe });
    const A = { 17: 'rio', 18: 'rio', 20: 'cascada', 21: 'noche', 29: 'viento', 27: 'viento', 30: 'noche', 38: 'pajaros', 39: 'noche', 42: 'hoguera', 43: 'hoguera', 48: 'hoguera', 50: 'lluvia', 51: 'lluvia', 53: 'lluvia', 56: 'lluvia', 66: 'noche', 82: 'hoguera' };
    Son.ambiente(A[n] || (z === 7 && n > 67 ? 'cueva' : z === 8 && n > 76 && n < 84 ? 'viento' : ''));
  }

  /* ---------- avanzar ---------- */
  const entera = () => !linea() || letras >= linea()[1].length;
  function sig() { if (pos < 0) return; const e = sec(); if (!e.n) { ir(e.fin ? 0 : pos + 1); return; } if (linea()[0] === '?') { nombra(); return; } if (!entera()) { letras = 999; return; } if (k + 1 < LINEAS.length) { k++; empieza(); Son.play('clic'); } else ir(pos + 1); }
  function atras() { if (pos < 0) return; if (esEscena() && k > 0) { INI.length = k; k--; for (const c of Object.values(CUE)) if (c.l >= k) c.ya = 0; mapaT = -1; avisos = []; empieza(); } else if (pos > 0) ir(pos - 1, true); }
  function salta() { if (pos >= 0 && pos < SEC.length - 1) ir(pos + 1); }
  function nombra() { const v = $('nomIn').value.trim(); if (v) { NOMBRE = v; guarda('nombre', v); } LINEAS = sec().l.map(([q, t]) => [q, pon(t)]); $('nomIn').blur(); k++; empieza(); }
  function indice() {
    const L = $('lista'); L.textContent = ''; const h = document.createElement('header'); h.append('La historia'); const x = document.createElement('button'); x.textContent = 'Cerrar'; x.onclick = () => { L.hidden = true; }; h.append(x); L.append(h); let caj = null, z = -1;
    SEC.forEach((e, i) => { if (!e.n) return; const q = zonaDe(e.n); if (q !== z) { z = q; const t = document.createElement('h2'); t.textContent = q ? 'Zona ' + q + ': ' + ZONAS[q - 1] : 'El principio'; caj = document.createElement('div'); L.append(t, caj); } const b = document.createElement('button'); b.textContent = e.n + '. ' + titulo(e.t); if (i === pos) b.className = 'aqui'; b.onclick = () => { Son.start(); ir(i); }; caj.append(b); });
    L.hidden = false; const a = L.querySelector('.aqui'); if (a) a.scrollIntoView({ block: 'center' });
  }
  const titulo = t => { const m = /^(?:Antes|Después) de[^:(]*: (.*)/.exec(t); const s = m ? m[1] : t.replace(/^Después de la canción \d, antes del jefe/, 'Antes del jefe').replace(/^Después de la canción 7, antes de la última/, 'En la cima').replace(/^Antes de la canción 1 \(.*/, 'La llegada'); return s[0].toUpperCase() + s.slice(1); };

  /* ---------- textos ---------- */
  function lineas(s, m) { const o = []; let l = ''; for (const w of s.split(' ')) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > m && l) { o.push(l); l = w; } else l = t; } o.push(l); return o; }
  function escribe(ls, n, f) { let q = n; ls.forEach((l, i) => { if (q > 0) f(l.slice(0, q), i); q -= l.length + 1; }); }
  function leyenda(s, narra) {   // acción o narración, abajo
    g.font = (narra ? '' : 'italic ') + F(narra ? 29 : 25, narra ? 800 : 700); const z = narra ? 29 : 25, ls = lineas(s, 880), h = 34 + ls.length * z * 1.3, y = H - 18 - h; g.save(); g.globalAlpha = cl(tl * 5); g.fillStyle = 'rgba(30,24,70,.88)'; g.strokeStyle = 'rgba(232,199,106,.6)'; g.lineWidth = 2; g.beginPath(); g.roundRect(20, y, 936, h, 22); g.fill(); g.stroke();
    g.fillStyle = narra ? '#fff8e6' : '#dcd6ff'; g.textAlign = 'left'; escribe(ls, letras, (l, i) => g.fillText(l, 48, y + 17 + z * 0.95 + i * z * 1.3)); g.restore();
  }
  function vineta(q, s) {
    const may = s === s.toUpperCase() && s.length > 3, bajo = /susurr/.test(q), quien = limpia(q), a = ANCLA[quien] || ANCLA[quien.replace('VOZ DE ', '')], z = may ? 42 : bajo ? 26 : 30; g.font = F(z); const ls = lineas(s, 430), w = Math.max(...ls.map(l => g.measureText(l).width)) + 56, h = ls.length * z * 1.28 + 34, k2 = pop(tl / 0.25);
    const ax = a ? a[0] : 640, x = Math.max(20, Math.min(W - 20 - w, ax - w * 0.32)), min = x + w > 690 ? 82 : 16, y = Math.max(min, (a ? a[1] - 36 : 470) - h), tx = Math.max(x + 34, Math.min(x + w - 64, ax - 8)), yb = y + h;
    g.save(); g.translate(tx, yb); g.scale(k2, k2); g.translate(-tx, -yb); g.fillStyle = bajo ? '#e6e3f4' : '#f4efe0'; g.strokeStyle = bajo ? '#7c78a8' : '#4f9d84'; g.lineWidth = 4; if (bajo) g.setLineDash([12, 7]); g.beginPath(); g.roundRect(x, y, w, h, 22); g.fill(); g.stroke(); g.setLineDash([]);
    if (a) { g.beginPath(); g.moveTo(tx, yb - 2); g.lineTo(tx + 4, yb + 26); g.lineTo(tx + 34, yb - 2); g.stroke(); g.beginPath(); g.moveTo(tx + 1, yb - 4); g.lineTo(tx + 5, yb + 22); g.lineTo(tx + 32, yb - 4); g.fill(); } else letrero(quien, x + w / 2, y - 12, 26, 0, '#ffe08a', 1, 1);
    g.fillStyle = '#1b2a36'; g.textAlign = 'left'; g.font = F(z); escribe(ls, letras, (l, i) => g.fillText(l, x + 28, y + 17 + z * 0.95 + i * z * 1.28)); g.restore();
  }

  /* ---------- mapa: ocho islas que se van encendiendo ---------- */
  const PX = [[240, 430], [390, 300], [550, 410], [700, 270], [850, 400], [985, 250], [1100, 400], [1180, 190]], GRIS = {};
  function gris(k0) { if (!GRIS[k0]) { const im = img(k0); if (!im) return null; const c = lienzo(im.width, im.height), q = c.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(48,50,64,.86)'; q.fillRect(0, 0, c.width, c.height); GRIS[k0] = c; } return GRIS[k0]; }
  function mapa(hechas2, t) {
    g.save(); g.globalAlpha = cl(t * 2.5); const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#141335'); q.addColorStop(1, '#2b4f78'); g.fillStyle = q; g.fillRect(0, 0, W, H); sd = 99; for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.4 * Math.abs(Math.sin(T + i))) + ')'; g.beginPath(); g.arc(R() * W, R() * 420, 1 + R() * 2, 0, 7); g.fill(); }
    const pts = [[95, 300], ...PX]; g.strokeStyle = 'rgba(255,240,200,.55)'; g.lineWidth = 5; g.setLineDash([4, 14]); g.lineCap = 'round'; g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.stroke(); g.setLineDash([]);
    const ca = img('casa'); if (ca) g.drawImage(ca, 35, 230, 120, 120 * ca.height / ca.width); letrero('Aeloria', 95, 390, 24, 0, '#fff3c0', 1, 1);
    const av = suave((t - 1) / 2);
    PX.forEach(([x, y], i) => { const col = i < hechas2, sig2 = i === hechas2, im = col ? img('isla' + (i + 1)) : gris('isla' + (i + 1)), b = Math.sin(T * 1.2 + i * 1.3) * 5; if (sig2) { const l = g.createRadialGradient(x, y, 5, x, y, 130); l.addColorStop(0, 'rgba(255,226,150,' + 0.5 * av + ')'); l.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = l; g.fillRect(x - 130, y - 130, 260, 260); } if (im) { const w = 128; g.drawImage(im, x - w / 2, y - 20 + b, w, w * im.height / im.width); } letrero(String(i + 1), x, y + 26 + b, 30, 0, col || sig2 ? '#ffe08a' : '#a9a9b4', 1, 1); });
    const a = pts[hechas2], b2 = pts[Math.min(8, hechas2 + 1)], x = a[0] + (b2[0] - a[0]) * av, y = a[1] + (b2[1] - a[1]) * av - Math.sin(av * Math.PI) * 50; orin(x, y + 2, 110, 0); lena(x - 62, y - 60, 60); letrero('Zona ' + (hechas2 + 1) + ': ' + ZONAS[hechas2], 640, 130, 44, 0, '#fff3c0', cl((t - 2) * 2), 1); g.restore();
  }

  /* ---------- pantallas sin escena ---------- */
  function cancion(e) {
    const f = e.z ? FONDO[e.z - 1] : 'aeloria', a = img(f), b = img(f + 'G'); if (b) g.drawImage(b, 0, 0, W, H); if (a) { g.globalAlpha = Math.min(1, 0.2 + e.c / e.total * 0.8); g.drawImage(a, 0, 0, W, H); g.globalAlpha = 1; } noche(0.55);
    g.strokeStyle = 'rgba(255,248,230,.5)'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); for (let x = 0; x <= W; x += 40) g.lineTo(x, 392 + i * 24 + Math.sin(x * 0.006 + T * 1.3) * 12); g.stroke(); }   // pentagrama que ondea, con gemas
    const G = ['Sol', 'La', 'Si', 'Do', 'Re', 'Mi', 'Fa']; for (let i = 0; i < 8; i++) { const im = img('gema' + G[i % 7]), x = ((i * 190 - T * 95) % 1520 + 1520) % 1520 - 110, y = 440 - [1, 2, 3, 4, 0, 1, 5][i % 7] * 12 + Math.sin(x * 0.006 + T * 1.3) * 12; if (im) g.drawImage(im, x - 32, y - 32, 64, 64 * im.height / im.width); }
    letrero(e.z ? 'Zona ' + e.z + ' · ' + ZONAS[e.z - 1] : 'Tutorial · El gallo de Aeloria', 640, 130, 32, 0, '#cfe9ff', cl(ST * 3), 1); letrero('Aquí va una canción', 640, 224, 74, 0, '#ffe08a', cl(ST * 4), pop(ST / 0.45));
    const jefe = e.z && (e.z < 8 ? e.c === 7 : e.c === 8), nota = e.z ? ({ 1: 0, 2: 1, 4: 2, 5: 3 })[e.c] : undefined, t2 = !e.z ? ['Nota: Sol', 'Notas: Sol y La', 'Notas: Sol, La y Si'][e.c - 1] : jefe ? (e.z === 8 ? 'La última: a dos voces con Vael' : 'La canción del jefe: ' + JEFE[e.z - 1]) : nota !== undefined ? 'Nota nueva: ' + NOTAS[e.z - 1][nota] : 'Para repasar las notas de la zona';
    letrero('Canción ' + e.c + ' de ' + e.total + ' · ' + t2, 640, 294, 32, 0, '#fff8e6', cl(ST * 3 - 0.6), 1);
  }
  function portada() { const a = img('cielo'), t = img('titulo'); if (a) g.drawImage(a, 0, 0, W, H); if (t) { const w = 560, h = w * t.height / t.width; g.drawImage(t, 640 - w / 2, 40 + Math.sin(T) * 5, w, h); } lena(1040, 350, 190, 0, 1); orin(240, 655, 340, 0); letrero('La historia, de principio a fin', 640, 455, 36, 0, '#fff3c0', 1, 1); creditos(); }
  function final() { bg('aeloria', 1, 0.35); rayos(640, 300, 1); lena(230, 360, 190, 10); orin(360, 665, 300, 38); spr('vaelT9', 920, 668, 300, 1); letrero('Fin', 640, 250, 170, -4, '#ffe08a', 1, pop(ST / 0.5)); letrero('Aquí acaba la historia. Gracias, ' + NOMBRE + '.', 640, 350, 32, 0, '#fff8e6', cl(ST - 0.6), 1); creditos(); }
  function creditos() { g.font = '600 20px Nunito, system-ui, sans-serif'; g.textAlign = 'left'; g.fillStyle = 'rgba(255,248,230,.85)'; g.fillText('Música: Nathan David McWilliams · Arte: CraftPix · Sonidos: Kenney', 20, H - 16); }

  /* ---------- fotograma ---------- */
  function mide() { const w = innerWidth, h = innerHeight, u = Math.min(w / W, h / H), d = Math.min(2, window.devicePixelRatio || 1); caja.style.width = W * u + 'px'; caja.style.height = H * u + 'px'; caja.style.left = (w - W * u) / 2 + 'px'; caja.style.top = (h - H * u) / 2 + 'px'; caja.style.setProperty('--u', u + 'px'); ESC = Math.min(1.5, Math.max(0.6, u * d)); cv.width = Math.round(W * ESC); cv.height = Math.round(H * ESC); }
  addEventListener('resize', mide); mide();
  function paso(dt) {
    T += dt; ST += dt; tl += dt; FALTA = false; wi = 0; for (const a of avisos.filter(a => a[0] <= T)) { avisos.splice(avisos.indexOf(a), 1); a[1](); }
    g.setTransform(ESC, 0, 0, ESC, 0, 0); if (tiembla > 0.3) { g.translate(Math.sin(T * 61) * tiembla, Math.cos(T * 53) * tiembla * 0.7); tiembla *= Math.pow(0.05, dt); }
    const e = pos < 0 ? null : sec(), l = linea();
    if (l && letras < l[1].length) { const n = Math.floor(letras); letras += dt * (l[0] === '*' ? 75 : 42); if (l[0] !== '*' && l[0] !== 'NARRACIÓN' && Math.floor(letras) !== n && letras - oyeL > 2.6) { oyeL = letras; const c = l[1][Math.floor(letras)] || ' '; if (/[a-záéíóúñ]/i.test(c)) Son.habla(limpia(l[0]).replace('VOZ DE ', ''), c, /susurr/.test(l[0])); } }
    HABLA = l && !entera() && l[0] !== '*' ? limpia(l[0]).split(' y ')[0] : '';
    if (!e) portada(); else if (e.fin) final(); else if (!e.n) cancion(e); else { sd = 7 + e.n; S[e.n](); if (mapaT >= 0) mapa(zonaDe(e.n), T - mapaT); }
    g.globalAlpha = 1; g.setTransform(ESC, 0, 0, ESC, 0, 0); if (fundido > 0) { g.fillStyle = 'rgba(12,9,30,' + fundido + ')'; g.fillRect(0, 0, W, H); fundido -= dt * 2.8; }
    if (l && l[0] !== '?') { if (l[0] === '*' || l[0] === 'NARRACIÓN') leyenda(l[1], l[0] !== '*'); else if (!sinVineta()) vineta(l[0], l[1]); }
    if (FALTA && e) letrero('Cargando…', 640, 380, 40, 0, '#fff8e6', 0.9, 1);
    if (auto && e && !e.fin && $('lista').hidden) { if (!e.n ? ST > 4 : l[0] !== '?' && entera() && tl > l[1].length / (l[0] === '*' ? 75 : 42) + 1.3 + l[1].length * 0.028) sig(); }
  }
  function bucle(t) { const dt = Math.min(0.05, (t - ultimo) / 1000 || 0); ultimo = t; paso(dt); requestAnimationFrame(bucle); }

  /* ---------- botones ---------- */
  const toca = (id, f) => { $(id).onclick = e => { e.stopPropagation(); Son.start(); f(); $(id).blur(); }; };
  toca('bEmp', () => ir(0)); toca('bSeg', () => ir(SEC.findIndex(e => e.n === +lee('escena')))); toca('bSig', sig); toca('bAtras', atras); toca('bSalta', salta); toca('bCan', sig); toca('bIndice', indice);
  toca('bSon', () => { Son.on = !Son.on; $('bSon').textContent = Son.on ? 'Sonido' : 'Silencio'; }); toca('bAuto', () => { auto = !auto; $('bAuto').classList.toggle('si', auto); $('bAuto').setAttribute('aria-pressed', auto); });
  $('nom').onsubmit = e => { e.preventDefault(); nombra(); }; cv.onclick = () => { if (esEscena() && linea()[0] !== '?') { Son.start(); sig(); } };
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || pos < 0 || !$('lista').hidden) { if (e.key === 'Escape') $('lista').hidden = true; return; } if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) sig(); } else if (e.key === 'ArrowLeft') atras(); });
  document.addEventListener('visibilitychange', () => { const c = Son._ctx(); if (c) document.hidden ? c.suspend() : c.resume(); });
  const v = +lee('escena'); if (v > 1) { $('bSeg').hidden = false; $('bSeg').textContent = 'Seguir por la escena ' + v; }
  const arranca = () => requestAnimationFrame(bucle); (document.fonts ? Promise.race([document.fonts.load('900 40px Nunito'), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(arranca, arranca);
  window.__pv = { SEC, ir, sig, paso, get pos() { return pos; }, get k() { return k; }, get entera() { return entera(); }, get falta() { return FALTA; }, get cue() { return CUE; }, get ancla() { return ANCLA; }, linea, parar() { ultimo = 0; window.requestAnimationFrame = () => {}; } };   // para las pruebas
})();
