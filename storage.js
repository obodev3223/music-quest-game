// Datos guardados en el dispositivo: pasa a los nombres actuales (music_quest_*) lo que guardaron versiones anteriores.
// Se carga antes que el resto. Es el único sitio donde quedan nombres antiguos: sin esto los alumnos perderían progreso y ajustes.
// Solo copia (lo antiguo se deja como copia de seguridad) y nunca pisa un dato nuevo.
(function () {
  const OLD = 'hungry_oboe_', NEW = 'music_quest_';
  const AVATAR = { duck: 'violeta', frog: 'verdeagua', fox: 'rojo', panda: 'ambar', tiger: 'verde', owl: 'azul', octo: 'rosa', unicorn: 'naranja', rabbit: 'marron', monkey: 'gris', penguin: 'lima', turtle: 'morado' };
  try {
    for (const k of ['v1', 'levels_v1', 'mix', 'sync_ms', 'unlock', 'a4', 'keysound', 'harm', 'sfx']) {
      const v = localStorage.getItem(OLD + k);
      if (v !== null && localStorage.getItem(NEW + k) === null) localStorage.setItem(NEW + k, v);
    }
    const d = JSON.parse(localStorage.getItem(NEW + 'v1')); let changed = false;
    for (const s of Object.values((d && d.students) || {})) if (AVATAR[s.avatar]) { s.avatar = AVATAR[s.avatar]; changed = true; }
    if (changed) localStorage.setItem(NEW + 'v1', JSON.stringify(d));
  } catch (e) { console.warn('No se pudieron pasar los datos guardados', e); }
})();
