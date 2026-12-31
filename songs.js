// (Código de clase / paquete cifrado: dormido, sin botón; ver tools/pack-songs.js. Jose prefiere importar en local, sin códigos.)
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
    return { name: j.name, song: true, songId: rec.id, notes: uniq, perNote: Math.max.apply(null, Object.values(cnt)), need: cnt, tol: j.tol || 30, hold: 0, speed: 0, spawn: 0,
      hasAudio: !!(rec.audio && rec.audio.byteLength > 0), rhythm: true, bpm: j.bpm, figs: [1], cover: j.cover || 0.6, gap: 0, lives: j.lives || 6, songNotes: j.notes, chords: j.chords || null, audioStart: j.audioStart || 0 };
  }
  function validJson(j) { return j && typeof j.name === 'string' && +j.bpm > 0 && Array.isArray(j.notes) && j.notes.length > 0 && j.notes.every(n => /^[A-G][#b]?[0-9]$/.test(n[0]) && n[1] >= 0 && n[2] > 0) && new Set(j.notes.map(n => n[0])).size <= 6; }
  const ITER = 600000, norm = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, ''), CODE_KEY = 'mq_class_code';
  // Paquete cifrado songs/pack.enc: 'MQP1' + sal(16) + iv(12) + AES-GCM( u32 cabecera + cabecera JSON + audios ). Sin el código no se abre.
  async function decryptPack(buf, code) {
    const u = new Uint8Array(buf); if (String.fromCharCode(...u.slice(0, 4)) !== 'MQP1') throw new Error('Paquete de canciones no válido.');
    const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(norm(code)), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: u.slice(4, 20), iterations: ITER, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    let plain; try { plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(20, 32) }, key, u.slice(32))); } catch (e) { throw new Error('Código incorrecto.'); }
    const hl = new DataView(plain.buffer).getUint32(0), head = JSON.parse(new TextDecoder().decode(plain.slice(4, 4 + hl)));
    let o = 4 + hl; return head.songs.map(s => { const audio = plain.slice(o, o + s.size).buffer; o += s.size; return { id: slug(s.json.name), json: s.json, audio, mime: s.mime }; });
  }
  async function store(recs) {
    for (const rec of recs) {
      const old = await tx('readonly', s => s.get(rec.id));   // el paquete de clase no trae el mp3: si este dispositivo ya lo tiene (importado), se conserva
      if (old && old.audio && old.audio.byteLength && !(rec.audio && rec.audio.byteLength)) { rec.audio = old.audio; rec.mime = old.mime; }
      await tx('readwrite', s => s.put(rec)); delete bufs[rec.id]; const l = levelOf(rec), k = LEVELS.findIndex(x => x.songId === rec.id); if (k >= 0) LEVELS[k] = l; else LEVELS.push(l); }
    return recs.length;
  }
  const fetchPack = () => fetch('songs/pack.enc', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('No hay canciones publicadas.'); return r.arrayBuffer(); });
  return {
    // Código de clase: descarga el paquete cifrado, lo abre con el código y guarda las canciones en este dispositivo
    unlock(code) { return fetchPack().then(b => decryptPack(b, code)).then(store).then(n => { try { localStorage.setItem(CODE_KEY, norm(code)); } catch (e) {} return n; }); },
    // Olvida el código y borra las canciones de este dispositivo
    async forget() { try { localStorage.removeItem(CODE_KEY); } catch (e) {} for (const l of LEVELS.filter(l => l.song)) await tx('readwrite', s => s.delete(l.songId)); for (let i = LEVELS.length - 1; i >= 0; i--) if (LEVELS[i].song) LEVELS.splice(i, 1); },
    hasCode() { try { return !!localStorage.getItem(CODE_KEY); } catch (e) { return false; } },
    // Carga al arrancar: añade las canciones guardadas al final de LEVELS
    load() {
      // 1) canciones de la web (songs/index.json: notas y acordes, sin audio)  2) canciones/audio importados en este dispositivo (el mp3 original solo existe aquí)
      // songs/index.json lo publica el panel de profesor (admin/): lista ordenada (el orden = nivel); cada entrada es "archivo.json" o { file, hidden }. Se lee en cada carga.
      // Cada entrada puede llevar { level }: posición (desde 1) entre todos los niveles, la fija el panel de profesor. Las ocultas reservan su hueco y no se muestran.
      const web = fetch('songs/index.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(list => (Array.isArray(list) ? list : list.songs || []).map(e => typeof e === 'string' ? { file: e } : e).filter(e => e && e.file))
        .then(ents => Promise.all(ents.map(e => e.hidden ? null : fetch('songs/' + e.file, { cache: 'no-cache' }).then(r => r.json()).catch(() => null))).then(js => ents.map((e, k) => ({ e, j: js[k], k }))))
        .then(items => {
          const HOLE = {}, add = [];
          for (const { e, j, k } of items) {
            if (e.hidden) add.push({ lv: +e.level || 1e9, k, l: HOLE });
            else if (j && validJson(j)) { const rec = { id: slug(j.name), json: j, audio: null }; if (!LEVELS.some(l => l.songId === rec.id)) add.push({ lv: +e.level || 1e9, k, l: levelOf(rec) }); }
          }
          add.sort((x, y) => x.lv - y.lv || x.k - y.k);
          for (const x of add) LEVELS.splice(Math.min(Math.max(x.lv - 1, 0), LEVELS.length), 0, x.l);
          for (let i = LEVELS.length - 1; i >= 0; i--) if (LEVELS[i] === HOLE) LEVELS.splice(i, 1);
        }).catch(() => {});
      const cached = web.then(() => tx('readonly', s => s.getAll())).then(all => { for (const r of all || []) { const k = LEVELS.findIndex(l => l.songId === r.id); if (k < 0) LEVELS.push(levelOf(r)); else if (r.audio && r.audio.byteLength) LEVELS[k] = levelOf(r); } return (all || []).length; }).catch(() => 0);
      let code = null; try { code = localStorage.getItem(CODE_KEY); } catch (e) {}
      return cached.then(n => code ? fetchPack().then(b => decryptPack(b, code)).then(store).catch(() => n) : n);   // con código guardado, se actualizan solas
    },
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
    // Música: 'juego' = base y armonía del propio juego siguiendo las notas (por defecto); 'original' = el audio importado
    original(l) { try { return !!l.hasAudio && localStorage.getItem('mq_song_mode') === 'original'; } catch (e) { return false; } },
    toggleMode() { try { localStorage.setItem('mq_song_mode', localStorage.getItem('mq_song_mode') === 'original' ? 'juego' : 'original'); } catch (e) {} },
    // Tempo (% del original) para la base del juego; con el mp3 original siempre 100 (cambiar la velocidad del audio cambiaría el tono)
    tempo(l) { if (this.original(l)) return 100; try { return +localStorage.getItem('mq_song_tempo_' + l.songId) || 100; } catch (e) { return 100; } },
    setTempo(l, v) { try { localStorage.setItem('mq_song_tempo_' + l.songId, String(Math.max(40, Math.min(130, v)))); } catch (e) {} },
    adj(id) { try { return +localStorage.getItem('mq_song_adj_' + id) || 0; } catch (e) { return 0; } },   // segundos; + = la música suena más tarde
    setAdj(id, v) { try { localStorage.setItem('mq_song_adj_' + id, String(Math.round(v * 100) / 100)); } catch (e) {} },
  };
})();
