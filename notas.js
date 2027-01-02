// Contador de aciertos por nota: la nota siguiente se abre cuando las anteriores llegan a su meta (panel de profesor, songs/notas.json).
// Las gemas llenas tienen brillo: baja al fallar o sin practicar y se recupera tocando bien, sin cerrar niveles.
// Se guarda en el perfil del alumno: notas = { "G4": 37 } (aciertos), brillo = { "G4": [85, día] } y canciones = { id: veces superada }.
const Notas = (function () {
  let cfg = {};
  const st = () => db().students[student] || {};
  const num = id => (st().notas || {})[id] || 0, meta = id => notaCfg(cfg, id).meta, llena = id => num(id) >= meta(id);
  const hoy = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };   // día local
  const brilloDe = b => { if (!b) return 100; const c = brilloCfg(cfg); return Math.max(0, Math.min(100, b[0] - c.diario * Math.max(0, hoy() - b[1] - c.dias))); };
  const brillo = id => llena(id) ? brilloDe((st().brillo || {})[id]) : 100;
  function cambia(s, id, n) { s.brillo = s.brillo || {}; s.brillo[id] = [Math.max(0, Math.min(100, brilloDe(s.brillo[id]) + n)), hoy()]; }
  function falla(id) { if (!student || !llena(id)) return; const d = db(), s = d.students[student]; cambia(s, id, -brilloCfg(cfg).fallo); saveDb(d); }
  function suma(id) {
    if (!student) return; const d = db(), s = d.students[student] = d.students[student] || { levels: {} }; s.notas = s.notas || {};
    s.notas[id] = (s.notas[id] || 0) + 1; if (s.notas[id] >= meta(id)) cambia(s, id, brilloCfg(cfg).acierto); saveDb(d);
    if (s.notas[id] === meta(id)) toasts.push({ text: '¡Gema de ' + NOTE_LABEL(id) + ' cargada para Orin!', t: 0 });
  }
  function superada(id) { if (!student || !id) return; const d = db(), s = d.students[student]; if (!s) return; s.canciones = s.canciones || {}; s.canciones[id] = (s.canciones[id] || 0) + 1; saveDb(d); }
  // Canciones de un nivel y dificultad (sin canción propia, las de Base)
  const propias = (l, d) => d > 1 && l.songs && l.songs[d] && l.songs[d].length ? l.songs[d] : null;
  const lista = (l, d) => propias(l, d) || (l.songs && l.songs[1]) || [];
  function siguiente(l, d) { const v = st().canciones || {}, a = lista(l, d); let b = a[0]; for (const s of a) if ((v[s.songId] || 0) < (v[b.songId] || 0)) b = s; return b; }   // la menos tocada: primero las nuevas
  // Notas del nivel según sus canciones, primero las que faltan por llenar
  function delNivel(l) {
    const u = new Set(l.songs ? Object.values(l.songs).flat().flatMap(s => s.notes) : l.notes), orden = ZONAS.flatMap(z => z.nuevas), pos = n => { const k = orden.indexOf(n); return k < 0 ? 99 : k; };
    return [...u].sort((a, b) => llena(a) - llena(b) || brillo(a) - brillo(b) || pos(a) - pos(b));
  }
  // Notas que faltan por llenar para abrir un nivel: las estrenadas antes que de verdad salen en canciones anteriores. Las tres del tutorial se llenan juntas, antes de la zona 1.
  function faltan(i) {
    const l = LEVELS[i]; if (!l || l.zone < 1 || l.zone === ZONA_EXTRA) return [];
    const salen = new Set(); for (let k = 0; k < i; k++) if (LEVELS[k].songs) for (const s of Object.values(LEVELS[k].songs).flat()) s.notes.forEach(n => salen.add(n));
    const antes = l.n > 1 ? notasPermitidas(l.zone, l.n - 1) : notasPermitidas(l.zone - 1, ZONAS[l.zone - 1].nuevas.length);
    return antes.filter(n => esNota(n) && salen.has(n) && !llena(n));
  }
  const txtFaltan = a => a.slice(0, 3).map(n => NOTE_LABEL(n) + ' ' + num(n) + '/' + meta(n)).join(' · ') + (a.length > 3 ? '…' : '');
  function barra(id, x, y, w, h) {   // barra con el avance de la nota hacia su meta
    const ll = llena(id), br = brillo(id), k = ll ? br / 100 : Math.min(1, num(id) / meta(id)), col = SPIRIT[kindOf(parse(id).step)][0];
    g.save(); g.fillStyle = 'rgba(10,8,38,.75)'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
    if (k > 0) { g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.clip(); g.fillStyle = col; g.globalAlpha = 0.75; g.fillRect(x, y, w * k, h); } g.restore();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold ' + (h - 3) + 'px Nunito, system-ui, sans-serif'; g.fillText(!ll ? num(id) + ' / ' + meta(id) : br >= 100 ? '✓ llena' : 'brillo ' + br + ' %', x + w / 2, y + h - 4);
  }
  function gemas(l, cx, y) {   // fila de gemas de un nivel, con su barra
    const a = delNivel(l).slice(0, 6), cw = 138, x0 = cx - a.length * cw / 2;
    glass(x0 - 10, y, a.length * cw + 20, 48, 20, { tint: 'rgba(30,24,70,.72)', flat: true });
    a.forEach((n, k) => { const x = x0 + k * cw, q = parse(n); drawGem(q.label.replace(/[♯♭]/g, ''), SPIRIT[kindOf(q.step)][0], x + 22, y + 24, 30, Math.min(1, num(n) / meta(n)), brillo(n)); txt(NOTE_LABEL(n), x + 84, y + 19, 16, 800); barra(n, x + 42, y + 25, 86, 16); });
  }
  // ---- Zurrón: las gemas de todas las notas ya descubiertas. Se abre encima del menú, de la partida (que queda en pausa) o del final ----
  const BOLSA = { x: 712, y: 12, w: 64, h: 40 };   // botón durante la partida, junto a «Menú»
  let abierta = null;
  function abrir() {
    if (!student) return; if (state === 'play') setPause(true);
    const v = new Set(Object.keys(st().notas || {})); LEVELS.forEach((l, i) => { if (l.zone !== ZONA_EXTRA && unlocked(i)) delNivel(l).forEach(n => v.add(n)); });
    const o = ZONAS.flatMap(z => z.nuevas).filter(esNota); abierta = { a: o.filter(n => v.has(n)).concat([...v].filter(n => esNota(n) && !o.includes(n))), quedan: o.filter(n => !v.has(n)).length };
  }
  function cerrar() { abierta = null; }
  function boton() { glass(BOLSA.x, BOLSA.y, BOLSA.w, BOLSA.h, 12, { flat: true, tint: 'rgba(60,50,110,.9)' }); g.font = '26px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('🎒', BOLSA.x + BOLSA.w / 2, BOLSA.y + 30); }
  function zurron() {
    const a = abierta.a, cols = Math.min(a.length > 27 ? 10 : 9, Math.max(1, a.length)), fil = Math.ceil(a.length / cols), cw = Math.min(150, 1180 / cols), ch = Math.min(150, 490 / fil), x0 = 640 - cols * cw / 2, y0 = 385 - fil * ch / 2, s = Math.min(1, ch / 150);
    g.fillStyle = 'rgba(8,6,28,.8)'; g.fillRect(0, 0, W, H); glass(30, 24, W - 60, H - 48, 34, { tint: 'rgba(38,28,78,.96)' });
    txt('🎒 El zurrón de Orin', 640, 76, 38, 800, '#ffe9b8'); const ll = a.filter(llena).length, flojas = a.filter(n => brillo(n) < 100).length; txt(ll + ' de ' + a.length + (a.length === 1 ? ' gema cargada' : ' gemas cargadas') + (flojas ? ' · ' + flojas + (flojas === 1 ? ' pierde brillo: ¡repásala!' : ' pierden brillo: ¡repásalas!') : '') + (abierta.quedan ? ' · ' + abierta.quedan + ' sonidos por descubrir' : ''), 640, 112, 20, 600, '#d8cfb8');
    a.forEach((n, i) => {
      const f = Math.floor(i / cols), enFila = f === fil - 1 ? a.length - f * cols : cols, x = x0 + (cols - enFila) * cw / 2 + (i % cols + 0.5) * cw, y = y0 + f * ch, q = parse(n);
      drawGem(q.label.replace(/[♯♭]/g, ''), SPIRIT[kindOf(q.step)][0], x, y + 48 * s, 74 * s, Math.min(1, num(n) / meta(n)), brillo(n)); txt(NOTE_LABEL(n), x, y + 108 * s, Math.round(24 * s), 800); barra(n, x - 50, y + 116 * s, 100, 18);
    });
    txt('Toca la pantalla para volver', 640, 676, 18, 600, 'rgba(255,255,255,.85)');
  }
  // La nota que más falta hace: la última estrenada sin llenar de las que salen en esta canción
  function pedida(notas) { const o = ZONAS.flatMap(z => z.nuevas), a = notas.filter(n => !llena(n)); return a.sort((x, y) => o.indexOf(y) - o.indexOf(x))[0]; }
    const apagada = notas => notas.filter(n => brillo(n) < 100).sort((a, b) => brillo(a) - brillo(b))[0];   // la gema con menos brillo
  return { brillo, falla, apagada, abrir, cerrar, boton, zurron, BOLSA, abierto: () => !!abierta, pedida, set cfg(o) { cfg = o && typeof o === 'object' ? o : {}; }, margen: id => notaCfg(cfg, id).margen, num, meta, llena, suma, superada, propias, lista, siguiente, faltan, txtFaltan, barra, gemas };
})();
