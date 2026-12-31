// Pantalla de inicio: el mundo está gris y mudo hasta que se toca la pantalla; entonces vuelve el color y arranca la música.
// (Los navegadores, y sobre todo el iPad, no dejan sonar nada antes de ese primer toque.)
// Música: Nathan David McWilliams (su licencia obliga a citarlo). Sin imágenes o sin música, la pantalla funciona igual.
const Splash = (function () {
  const DIR = 'assets/splash/', NOTES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'], VOL = 0.7, READY = 2.6;
  const BTN = { x: 440, y: 598, w: 400, h: 70 };
  const IMG = {};
  const load = (k, src) => { const im = new Image(); im.onload = () => { IMG[k] = im; }; im.src = src; };
  let T = 0, u = -1, bytes = null, src = null, gain = null, ended = false, onEnd = null;   // u: segundos desde el toque (-1 = aún en silencio)
  const clamp = x => Math.max(0, Math.min(1, x)), ease = x => 1 - Math.pow(1 - clamp(x), 3), back = x => { const q = clamp(x) - 1; return 1 + 2.2 * q * q * q + 1.2 * q * q; };
  const session = k => { try { if (navigator.audioSession) navigator.audioSession.type = k; } catch (e) {} };   // iOS: que suene aunque el iPad esté en silencio

  function begin(cb) {
    onEnd = cb; state = 'splash'; T = 0; u = -1; ended = false;
    for (const k of ['silencio', 'cielo']) load(k, DIR + k + '.jpg');
    for (const k of ['titulo', 'mago', 'lena']) load(k, DIR + k + '.png');
    for (const n of NOTES) load(n, 'assets/gemas/gema_' + n + '.png');
    if (mixMode !== 'off') bytes = fetch(DIR + 'musica.m4a').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  }
  async function music() {
    if (!bytes) return;
    try {
      const raw = await bytes; bytes = null; if (!raw) return;
      const buf = await new Promise((ok, no) => actx.decodeAudioData(raw, ok, no));
      if (ended) return;   // ya se ha pasado a la siguiente pantalla
      gain = actx.createGain(); gain.gain.setValueAtTime(0.0001, actx.currentTime); gain.gain.exponentialRampToValueAtTime(VOL, actx.currentTime + 0.4);
      src = actx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gain).connect(actx.destination); src.start();
    } catch (e) { console.warn('Sin música de inicio', e); }
  }
  function wake() { if (u >= 0) return; u = 0; session('playback'); ensureAudio(); music(); }
  function finish() {
    if (ended) return; ended = true; SFX.tick();
    if (src) { const t0 = actx.currentTime, s = src; gain.gain.cancelScheduledValues(t0); gain.gain.setValueAtTime(VOL, t0); gain.gain.linearRampToValueAtTime(0, t0 + 1.2); s.stop(t0 + 1.3); src = null; }
    session('auto');   // el micrófono necesita la sesión normal
    const cb = onEnd; onEnd = null; for (const k in IMG) delete IMG[k]; if (cb) cb();
  }
  // Se usa al levantar el dedo: en iOS solo ese gesto (no el de apoyar) permite empezar a sonar.
  function tap(p) { if (u < 0) wake(); else if (u >= READY && hit(BTN, p)) finish(); }
  function key(e) { if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); if (u < 0) wake(); else if (u >= READY) finish(); }
  function hidden(h) { if (!actx || u < 0) return; if (h) actx.suspend(); else actx.resume(); }
  function update(dt) { T += dt; if (u >= 0) u += dt; }

  function frame(im, cols, first, n, x, y, h, flip) {
    const fw = cols[1], fh = cols[2], f = first + Math.floor(T * 14) % n, s = h / fh;
    g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); g.drawImage(im, (f % cols[0]) * fw, Math.floor(f / cols[0]) * fh, fw, fh, -fw / 2, -fh * 0.83, fw, fh); g.restore();
  }
  function label(s, y, size) { g.font = '800 ' + size + 'px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8; g.fillStyle = '#fff8e6'; g.fillText(s, W / 2, y); g.restore(); }
  function title(k) {
    const im = IMG.titulo; if (!im) { label('Music Quest', 290, 110 * k); return; }
    const w = 606 * k, h = w * im.naturalHeight / im.naturalWidth; g.drawImage(im, W / 2 - w / 2, 267 - h / 2, w, h);
  }
  function gem(i) {
    const im = IMG[NOTES[i]]; if (!im) return; const v = u - 0.5 - i * 0.22, x = W / 2 + (i - 3) * 79, y = 533, h = 56 * (v > 0 ? 0.8 + 0.25 * back(v / 0.4) + 0.03 * Math.sin(T * 3 + i) : 0.8), w = h * im.naturalWidth / im.naturalHeight;
    g.globalAlpha = v > 0 ? 1 : 0.35; g.drawImage(im, x - w / 2, y - h / 2, w, h); g.globalAlpha = 1;
    if (v > 0 && v < 0.7) { const r = 20 + v * 100, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,240,190,' + (0.8 * (1 - v / 0.7)).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,240,190,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalCompositeOperation = 'source-over'; }
  }
  function fill(im, c0, c1) { if (im) { g.drawImage(im, 0, 0, W, H); return; } const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  function draw() {
    if (u < 1.7) fill(IMG.silencio, '#15171a', '#3a3d42');
    if (u < 0) { if (!IMG.silencio) title(0.94); g.globalAlpha = 0.8 + 0.2 * Math.sin(T * 3.2); label('Toca la pantalla para despertar el sonido', 643, 30); g.globalAlpha = 1; return; }
    const R = ease(u / 1.6) * 1000;
    g.save(); if (u < 1.7) { g.beginPath(); g.arc(W / 2, 620, R, 0, 7); g.clip(); }
    fill(IMG.cielo, '#454a68', '#f29a78');
    title(0.94 + 0.06 * back(u / 0.9) + 0.008 * Math.sin(T * 2)); NOTES.forEach((_, i) => gem(i));
    if (IMG.mago && u > 1.2) { const k = clamp((u - 1.2) / 2), x = 1400 - k * 280, c = [12, 320, 288]; if (k < 1) frame(IMG.mago, c, 12, 18, x, 657, 287, true); else if (u < 4.8) frame(IMG.mago, c, 30, 18, x, 657, 287, true); else frame(IMG.mago, c, 0, 12, x, 657, 287, true); }
    if (IMG.lena && u > 1.8) { const k = ease((u - 1.8) / 1.6), t2 = u > 3.4 && u < 4.7; frame(IMG.lena, [12, 238, 200], t2 ? 12 : 0, t2 ? 18 : 12, -100 + k * 267, 427 + Math.sin(T * 2.4) * 12 - (1 - k) * 130, 167, false); }
    for (let i = 0; i < 30; i++) { const k = (T * 0.09 + i * 0.137) % 1; g.globalAlpha = Math.sin(k * Math.PI) * 0.8 * clamp(u); g.fillStyle = i % 3 ? '#ffe9b0' : '#9ff0d8'; g.beginPath(); g.arc((i * 253) % W + Math.sin(T + i) * 20, H - k * H, 2 + (i % 4) * 0.7, 0, 7); g.fill(); }
    g.globalAlpha = ease((u - READY + 0.5) / 0.5);
    g.fillStyle = 'rgba(42,34,98,.94)'; g.strokeStyle = '#e8c76a'; g.lineWidth = 3; g.beginPath(); g.roundRect(BTN.x, BTN.y, BTN.w, BTN.h, BTN.h / 2); g.fill(); g.stroke();
    label(student ? 'Seguir la aventura' : 'Empezar la aventura', BTN.y + 46, 33); g.globalAlpha = 1;
    g.font = '600 14px Nunito, system-ui, sans-serif'; g.textAlign = 'left'; g.fillStyle = 'rgba(255,248,230,.75)'; g.fillText('Música: Nathan David McWilliams · Arte: CraftPix · Sonidos: Kenney', 14, H - 10);
    g.restore();
    if (u < 1.6) { g.strokeStyle = 'rgba(255,240,200,' + (0.8 * (1 - u / 1.6)).toFixed(3) + ')'; g.lineWidth = 9; g.beginPath(); g.arc(W / 2, 620, R, 0, 7); g.stroke(); }
  }
  return { begin, update, draw, tap, key, hidden, playing: () => !!src };
})();
