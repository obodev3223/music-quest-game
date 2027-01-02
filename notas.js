// Contador de aciertos por nota: la nota siguiente se abre cuando las anteriores llegan a su meta (panel de profesor, songs/notas.json).
// Se guarda en el perfil del alumno: notas = { "G4": 37 } (aciertos) y canciones = { id: veces superada }.
const Notas = (function () {
  let cfg = {};
  const st = () => db().students[student] || {};
  const num = id => (st().notas || {})[id] || 0, meta = id => notaCfg(cfg, id).meta, llena = id => num(id) >= meta(id);
  function suma(id) {
    if (!student) return; const d = db(), s = d.students[student] = d.students[student] || { levels: {} }; s.notas = s.notas || {};
    s.notas[id] = (s.notas[id] || 0) + 1; saveDb(d);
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
    return [...u].sort((a, b) => llena(a) - llena(b) || pos(a) - pos(b));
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
    const k = Math.min(1, num(id) / meta(id)), col = SPIRIT[kindOf(parse(id).step)][0];
    g.save(); g.fillStyle = 'rgba(10,8,38,.75)'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
    if (k > 0) { g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.clip(); g.fillStyle = col; g.globalAlpha = 0.75; g.fillRect(x, y, w * k, h); } g.restore();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold ' + (h - 3) + 'px Nunito, system-ui, sans-serif'; g.fillText(k >= 1 ? '✓ llena' : num(id) + ' / ' + meta(id), x + w / 2, y + h - 4);
  }
  function gemas(l, cx, y) {   // fila de gemas de un nivel, con su barra
    const a = delNivel(l).slice(0, 6), cw = 138, x0 = cx - a.length * cw / 2;
    glass(x0 - 10, y, a.length * cw + 20, 48, 20, { tint: 'rgba(30,24,70,.72)', flat: true });
    a.forEach((n, k) => { const x = x0 + k * cw, q = parse(n); drawGem(q.label.replace(/[♯♭]/g, ''), SPIRIT[kindOf(q.step)][0], x + 22, y + 24, 30, Math.min(1, num(n) / meta(n))); txt(NOTE_LABEL(n), x + 84, y + 19, 16, 800); barra(n, x + 42, y + 25, 86, 16); });
  }
  // La nota que más falta hace: la última estrenada sin llenar de las que salen en esta canción
  function pedida(notas) { const o = ZONAS.flatMap(z => z.nuevas), a = notas.filter(n => !llena(n)); return a.sort((x, y) => o.indexOf(y) - o.indexOf(x))[0]; }
  return { pedida, set cfg(o) { cfg = o && typeof o === 'object' ? o : {}; }, margen: id => notaCfg(cfg, id).margen, num, meta, llena, suma, superada, propias, lista, siguiente, faltan, txtFaltan, barra, gemas };
})();
