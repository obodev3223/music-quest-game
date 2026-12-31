// Canciones importadas por el usuario (p. ej. ejercicios del libro con su audio).
// Material con derechos de autor: NO se publica en el repo ni en la web. Se importa desde el dispositivo
// (archivo .json con las notas + archivo de audio) y se guarda solo en este navegador (IndexedDB).
// Formato .json: { "name": "...", "audio": "archivo.mp3", "bpm": 83.3, "audioStart": 3.92, "notes": [["B4", 4, 4], ...] }
//   notes = [nota, pulso de inicio, duración en pulsos]; el pulso 0 es el primer clic de la cuenta atrás (4 pulsos),
//   audioStart = segundo del audio en el que cae ese pulso 0.
const Songs = (function () {
  const DB = 'music_quest_songs', ST = 'songs';
  const open = () => new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = (mode, fn) => open().then(db => new Promise((res, rej) => { const t = db.transaction(ST, mode), q = fn(t.objectStore(ST)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }));
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cancion';
  const bufs = {};
  function levelOf(rec) {
    const j = rec.json, uniq = [...new Set(j.notes.map(n => n[0]))].sort((a, b) => parse(a).midi - parse(b).midi);
    const cnt = {}; j.notes.forEach(n => cnt[n[0]] = (cnt[n[0]] || 0) + 1);
    return { name: j.name, song: true, songId: rec.id, notes: uniq, perNote: Math.max.apply(null, Object.values(cnt)), tol: j.tol || 30, hold: 0, speed: 0, spawn: 0,
      rhythm: true, bpm: j.bpm, figs: [1], cover: j.cover || 0.6, gap: 0, lives: j.lives || 6, songNotes: j.notes, audioStart: j.audioStart || 0 };
  }
  function validJson(j) { return j && typeof j.name === 'string' && +j.bpm > 0 && Array.isArray(j.notes) && j.notes.length > 0 && j.notes.every(n => /^[A-G][#b]?[0-9]$/.test(n[0]) && n[1] >= 0 && n[2] > 0) && new Set(j.notes.map(n => n[0])).size <= 6; }
  return {
    // Carga al arrancar: añade las canciones guardadas al final de LEVELS
    load() { return tx('readonly', s => s.getAll()).then(all => { for (const r of all || []) if (!LEVELS.some(l => l.songId === r.id)) LEVELS.push(levelOf(r)); return all.length; }).catch(() => 0); },
    // Importa un .json y su audio (varios archivos a la vez)
    async importFiles(files) {
      files = [...files]; const js = files.filter(f => /\.json$/i.test(f.name)), au = files.filter(f => !/\.json$/i.test(f.name));
      if (!js.length) throw new Error('Falta el archivo .json con las notas.');
      let n = 0;
      for (const f of js) {
        const j = JSON.parse(await f.text()); if (!validJson(j)) throw new Error('El .json no es válido: ' + f.name);
        const a = au.find(x => x.name === j.audio) || (au.length === 1 && js.length === 1 ? au[0] : null);
        if (!a) throw new Error('Falta el audio «' + j.audio + '».');
        const rec = { id: slug(j.name), json: j, audio: await a.arrayBuffer(), mime: a.type };
        await tx('readwrite', s => s.put(rec)); delete bufs[rec.id];
        const l = levelOf(rec), k = LEVELS.findIndex(x => x.songId === rec.id); if (k >= 0) LEVELS[k] = l; else LEVELS.push(l); n++;
      }
      return n;
    },
    remove(id) { return tx('readwrite', s => s.delete(id)).then(() => { const k = LEVELS.findIndex(l => l.songId === id); if (k >= 0) LEVELS.splice(k, 1); }); },
    buffer(id) { return bufs[id] ? Promise.resolve(bufs[id]) : tx('readonly', s => s.get(id)).then(r => { if (!r) throw 0; return ensureAudio().decodeAudioData(r.audio.slice(0)); }).then(b => bufs[id] = b); },
    adj(id) { try { return +localStorage.getItem('mq_song_adj_' + id) || 0; } catch (e) { return 0; } },   // segundos; + = la música suena más tarde
    setAdj(id, v) { try { localStorage.setItem('mq_song_adj_' + id, String(Math.round(v * 100) / 100)); } catch (e) {} },
  };
})();
