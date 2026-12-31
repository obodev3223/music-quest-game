// Música de las pantallas de inicio e historia (en los niveles suena la base de audio.js). Nunca suena mientras escucha el micrófono.
// Música: Nathan David McWilliams (su licencia obliga a citarlo; el crédito sale en la pantalla de inicio).
const Music = (function () {
  const VOL = 0.7, files = {};
  let cur = null, want = '';   // cur: pista que suena; want: la última pedida (por si se cambia de pantalla mientras carga)
  const session = k => { try { if (navigator.audioSession) navigator.audioSession.type = k; } catch (e) {} };   // iOS: que suene aunque el iPad esté en silencio
  function preload(src) { if (mixMode !== 'off' && !files[src]) files[src] = fetch(src).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null); }
  function fade(to, secs) { const g0 = cur.gain.gain, t0 = actx.currentTime; g0.cancelScheduledValues(t0); g0.setValueAtTime(cur.vol, t0); g0.linearRampToValueAtTime(to * VOL, t0 + secs); cur.vol = to * VOL; }
  async function play(src) {   // hay que llamarla desde un toque del usuario
    if (mixMode === 'off' || want === src) return;
    stop(1); want = src; session('playback'); ensureAudio(); preload(src);
    try {
      const raw = await files[src]; delete files[src]; if (!raw) return;
      const buf = await new Promise((ok, no) => actx.decodeAudioData(raw, ok, no));
      if (want !== src) return;   // ya se ha pasado a otra pantalla
      const gain = actx.createGain(), s = actx.createBufferSource(); gain.gain.value = 0; s.buffer = buf; s.loop = true; s.connect(gain).connect(actx.destination); s.start();
      cur = { s, gain, vol: 0 }; fade(1, 0.5);
    } catch (e) { console.warn('Sin música', e); }
  }
  function stop(secs) { want = ''; if (cur) { fade(0, secs); cur.s.stop(actx.currentTime + secs + 0.1); cur = null; } session('auto'); }   // el micrófono necesita la sesión normal
  return { preload, play, stop, level(k, secs) { if (cur) fade(k, secs || 1.5); }, playing: () => !!cur };
})();

// Personaje de una hoja de fotogramas: grid = [columnas, ancho, alto]; first/n = primer fotograma y cuántos; (x, y) = los pies.
function sheetSprite(im, grid, first, n, time, x, y, h, flip) {
  const [cols, fw, fh] = grid, f = first + Math.floor(time * 14) % n, s = h / fh;
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); g.drawImage(im, (f % cols) * fw, Math.floor(f / cols) * fh, fw, fh, -fw / 2, -fh * 0.83, fw, fh); g.restore();
}
