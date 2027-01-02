// Canciones: las notas y acordes se publican desde el panel de profesor (songs/*.json). El MP3 original tiene derechos de autor:
// NO se publica; se añade por canción en el panel (admin/) y se guarda solo en ese dispositivo (IndexedDB, misma web que el juego).
// Formato .json: { "name": "...", "bpm": 83.3, "audioStart": 3.92, "notes": [["B4", 4, 4], ...], "chords": [[4, "G"], ...] }
//   notes = [nota, pulso de inicio, duración en pulsos]; el pulso 0 es el primer clic de la cuenta atrás (4 pulsos),
//   audioStart = segundo del audio en el que cae ese pulso 0.
const Songs = (function () {
  const DB = 'music_quest_songs', ST = 'songs';
  const open = () => new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = (mode, fn) => open().then(db => new Promise((res, rej) => { const t = db.transaction(ST, mode), q = fn(t.objectStore(ST)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }));
  // Nombre de la canción → clave de su MP3. El panel usa la misma función (audioId en admin/index.html): si cambia una, cambiar la otra.
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cancion';
  const bufs = {};
  function levelOf(rec) {
    const j = rec.json, uniq = [...new Set(j.notes.map(n => n[0]))].sort((a, b) => parse(a).midi - parse(b).midi);
    const cnt = {}; j.notes.forEach(n => cnt[n[0]] = (cnt[n[0]] || 0) + 1);
    return { name: j.name, song: true, songId: rec.id, notes: uniq, perNote: Math.max.apply(null, Object.values(cnt)), need: cnt, tol: j.tol || 30, hold: 0, speed: 0, spawn: 0,
      hasAudio: !!(rec.audio && rec.audio.byteLength > 0), rhythm: true, bpm: j.bpm, figs: [1], cover: j.cover || 0.6, gap: 0, lives: j.lives || 6, songNotes: j.notes, chords: j.chords || null, audioStart: j.audioStart || 0 };
  }
  function validJson(j) { return j && typeof j.name === 'string' && +j.bpm > 0 && Array.isArray(j.notes) && j.notes.length > 0 && j.notes.every(n => /^[A-G][#b]?[0-9]$/.test(n[0]) && n[1] >= 0 && n[2] > 0) && new Set(j.notes.map(n => n[0])).size <= 6; }
  return {
    // Carga al arrancar: coloca cada canción publicada en su zona, nivel y dificultad, y les une el MP3 guardado en este dispositivo
    load() {
      // songs/index.json lo publica el panel de profesor (admin/) y se lee en cada carga. Cada entrada es "archivo.json" o { file, slots, hidden };
      // slots = huecos "zona.nivel.dificultad" (zonas.js). Sin slots, la canción sale al final del mapa. Las ocultas no se cargan.
      const cfg = fetch('songs/niveles.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).then(o => { NIVELES_CFG = o && typeof o === 'object' ? o : {}; }).catch(() => {});
      const notas = fetch('songs/notas.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).then(o => { Notas.cfg = o; }).catch(() => {});
      const web = fetch('songs/index.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(list => (Array.isArray(list) ? list : list.songs || []).map(e => typeof e === 'string' ? { file: e } : e).filter(e => e && e.file && !e.hidden))
        .then(ents => Promise.all(ents.map(e => fetch('songs/' + e.file, { cache: 'no-cache' }).then(r => r.json()).then(j => ({ e, j })).catch(() => null))))
        .then(items => {
          const at = {}, extra = [];
          for (const it of items) {
            if (!it || !validJson(it.j)) continue;
            const l = levelOf({ id: slug(it.j.name), json: it.j, audio: null }), slots = (it.e.slots || []).filter(huecoValido);
            for (const s of slots) { at[s] = at[s] || []; if (!at[s].some(x => x.songId === l.songId)) at[s].push(l); }
            if (!slots.length && !extra.some(x => x.songId === l.songId)) extra.push(l);
          }
          const out = [];
          ZONAS.forEach((zn, z) => zn.nuevas.forEach((_, k) => {   // un nivel existe si tiene alguna canción Base (o nivel provisional)
            const n = k + 1, h = d => at[z + '.' + n + '.' + d] || [], prov = LEVELS.find(l => l.reg !== undefined && l.zone === z && l.n === n);
            if (h(1).length) { const songs = {}; for (let d = 1; d <= zn.diffs; d++) songs[d] = h(d); out.push(Object.assign({}, songs[1][0], { zone: z, n, songs })); }   // cada hueco puede tener varias canciones: van saliendo por turno (notas.js)
            else if (prov) out.push(prov);
          }));
          extra.forEach((l, k) => out.push(Object.assign({}, l, { zone: ZONA_EXTRA, n: k + 1, songs: { 1: [l] } })));
          LEVELS.splice(0, LEVELS.length, ...out);
          if (state === 'splash' || state === 'menu') Menu.focus();   // la lista ha cambiado: volver a señalar el primer nivel sin superar
        }).catch(() => {});
      return Promise.all([web, cfg, notas]).then(() => tx('readonly', s => s.getAll())).then(all => {
        const has = new Set((all || []).filter(r => r.audio && r.audio.byteLength).map(r => r.id));
        for (const l of LEVELS) for (const x of Object.values(l.songs || {}).flat()) if (x.song && has.has(x.songId)) x.hasAudio = true;
      }).catch(() => {});
    },
    buffer(id) { return bufs[id] ? Promise.resolve(bufs[id]) : tx('readonly', s => s.get(id)).then(r => { if (!r) throw 0; return ensureAudio().decodeAudioData(r.audio.slice(0)); }).then(b => bufs[id] = b); },
    // Música: 'juego' = base y armonía del propio juego siguiendo las notas (por defecto); 'original' = el MP3 añadido en el panel
    original(l) { try { return !!l.hasAudio && localStorage.getItem('mq_song_mode') === 'original'; } catch (e) { return false; } },
    toggleMode() { try { localStorage.setItem('mq_song_mode', localStorage.getItem('mq_song_mode') === 'original' ? 'juego' : 'original'); } catch (e) {} },
    // Tempo (% del original) para la base del juego; con el mp3 original siempre 100 (cambiar la velocidad del audio cambiaría el tono)
    tempo(l) { if (this.original(l)) return 100; try { return +localStorage.getItem('mq_song_tempo_' + l.songId) || 100; } catch (e) { return 100; } },
    setTempo(l, v) { try { localStorage.setItem('mq_song_tempo_' + l.songId, String(Math.max(40, Math.min(130, v)))); } catch (e) {} },
    adj(id) { try { return +localStorage.getItem('mq_song_adj_' + id) || 0; } catch (e) { return 0; } },   // segundos; + = la música suena más tarde
    setAdj(id, v) { try { localStorage.setItem('mq_song_adj_' + id, String(Math.round(v * 100) / 100)); } catch (e) {} },
  };
})();
