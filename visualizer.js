// Visualizador de sonido: onda en vivo, nota detectada, desviación en cents respecto a A4 y nivel de volumen.
// Reutiliza el micrófono (analyser) y la detección de altura del juego (currentPitch, A4).
const NOTE_NAMES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
const Viz = (function () {
  let vbuf = null, rms = 0, shown = null, shownT = 0, needle = 0, now = 0;
  const HOLD = 0.35;   // segundos que se mantiene la última nota tras dejar de sonar
  function sample(dt) {
    now += dt; rms = 0;
    if (!micOn) return;
    if (!vbuf) vbuf = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(vbuf);
    let s = 0; for (let i = 0; i < vbuf.length; i++) s += vbuf[i] * vbuf[i];
    rms = Math.sqrt(s / vbuf.length);
    const p = currentPitch();
    if (p) { shown = { midi: p.midi, cents: p.cents, hz: A4 * Math.pow(2, (p.midi - 69 + p.cents / 100) / 12) }; shownT = now; }
    else if (shown && now - shownT > HOLD) shown = null;
    const target = shown ? Math.max(-50, Math.min(50, shown.cents)) : 0;
    needle += (target - needle) * Math.min(1, dt * 12);
  }
  const noteName = m => NOTE_NAMES[m % 12] + (Math.floor(m / 12) - 1);
  function wave(x, y, w, h) {
    g.fillStyle = 'rgba(8,14,30,.7)'; g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
    if (!micOn || !vbuf) return;
    // sincroniza en un cruce por cero ascendente para que la onda no tiemble
    let st = 0; const lim = vbuf.length - 1024;
    for (let i = 1; i < lim; i++) if (vbuf[i - 1] < 0 && vbuf[i] >= 0) { st = i; break; }
    let pk = 0.02; for (let i = 0; i < 1024; i++) pk = Math.max(pk, Math.abs(vbuf[st + i]));
    const k = (h / 2 - 6) / pk;
    g.strokeStyle = rms < 0.01 ? '#78909c' : '#69f0ae'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i < 1024; i++) { const px = x + 6 + i * (w - 12) / 1023, py = y + h / 2 - vbuf[st + i] * k; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke();
  }
  function meter(x, y, w, h, tol) {   // barra de afinación −50…+50 cents
    g.fillStyle = 'rgba(8,14,30,.7)'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
    const cx = x + w / 2, u = w / 100;
    g.fillStyle = 'rgba(105,240,174,.35)'; g.fillRect(cx - tol * u, y + 3, 2 * tol * u, h - 6);
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, y); g.lineTo(cx, y + h); g.stroke();
    if (!shown) return;
    const c = Math.abs(shown.cents), col = c <= tol ? '#69f0ae' : c <= tol * 2 ? '#ffca28' : '#ff5252';
    g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 10; g.beginPath(); g.arc(cx + needle * u, y + h / 2, h / 2 - 2, 0, 7); g.fill(); g.shadowBlur = 0;
  }
  function status() { return !micOn ? (micTried ? 'Micrófono no disponible' : 'Toca la pantalla para activar el micrófono') : rms < 0.01 ? 'Muy bajo: no se oye nada' : ''; }
  // Tira compacta durante el juego
  function strip(x, y, w, h, tol) {
    wave(x, y, w * 0.4, h);
    const mx = x + w * 0.42, mw = w * 0.58;
    g.fillStyle = 'rgba(8,14,30,.7)'; g.beginPath(); g.roundRect(mx, y, mw, h, 12); g.fill();
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = 'bold 34px Nunito, system-ui, sans-serif';
    g.fillText(shown ? noteName(shown.midi) : '—', mx + 16, y + 38);
    if (shown) { g.font = '16px Nunito, system-ui, sans-serif'; g.fillStyle = '#cfd8dc'; g.fillText(Math.round(shown.hz) + ' Hz', mx + 16, y + h - 7); }
    meter(mx + 150, y + 12, mw - 300, 26, tol);
    g.textAlign = 'center'; g.font = '20px Nunito, system-ui, sans-serif'; g.fillStyle = '#e0e0e0';
    const s = status();
    g.fillText(s || (shown ? (shown.cents > 0 ? '+' : '') + Math.round(shown.cents) + ' cents' + (Math.abs(shown.cents) <= tol ? ' ✓' : shown.cents > 0 ? ' · alto ↓' : ' · bajo ↑') : 'Escuchando…'), mx + mw / 2, y + h - 12);
    g.textAlign = 'right'; g.fillStyle = '#9fb0b8'; g.font = '16px Nunito, system-ui, sans-serif'; g.fillText('La = ' + A4 + ' Hz', mx + mw - 14, y + 24);
  }

  // Visor mágico de Lena: un cristal con el nombre de la nota y un arco de afinación, unido a un hilo de energía que vibra con el sonido
  function orb(x, y, w, tol) {
    const cx = x + 56, cy = y + 38, R = 40, loud = Math.min(1, Math.sqrt(rms) * 2.4), has = !!shown && micOn;
    const c = has ? Math.abs(shown.cents) : 99, col = !has ? '#9fb0d0' : c <= tol ? '#7fe8cc' : c <= tol * 2 ? '#ffd87a' : '#ff8a80';
    // cápsula de fondo con borde dorado tenue, para que el visor se lea sobre cualquier escenario
    g.save(); const cg = g.createLinearGradient(0, y - 4, 0, y + 80); cg.addColorStop(0, 'rgba(36,28,86,.7)'); cg.addColorStop(1, 'rgba(20,16,56,.55)'); g.fillStyle = cg; g.beginPath(); g.roundRect(x - 10, y - 4, w + 20, 84, 42); g.fill(); g.strokeStyle = has ? col + '88' : 'rgba(224,189,98,.35)'; g.lineWidth = 2; g.stroke(); g.restore();
    // hilo de energía (onda en vivo) que sale del cristal
    const x0 = cx + R + 10, x1 = x + w, mid = cy;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    g.globalAlpha = 0.18 + 0.3 * loud; g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, mid); g.lineTo(x1, mid); g.stroke(); g.globalAlpha = 1;
    if (micOn && vbuf && rms > 0.006) {
      let st = 0; const lim = vbuf.length - 1100; for (let i = 1; i < lim; i++) if (vbuf[i - 1] < 0 && vbuf[i] >= 0) { st = i; break; }
      let pk = 0.02; for (let i = 0; i < 1024; i++) pk = Math.max(pk, Math.abs(vbuf[st + i]));
      const amp = 12 + 30 * loud, path = () => { g.beginPath(); for (let i = 0; i < 1024; i += 2) { const k = i / 1023, env = Math.sin(Math.PI * Math.min(1, k * 1.0)) * (0.35 + 0.65 * Math.min(1, k * 6)), px = x0 + k * (x1 - x0), py = mid - (vbuf[st + i] / pk) * amp * env; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); };
      g.shadowColor = col; g.shadowBlur = 18; g.strokeStyle = col; g.globalAlpha = 0.45; g.lineWidth = 7; path(); g.globalAlpha = 1; g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = 2; path();
    } else { g.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 6; k++) { const px = x0 + ((now * 40 + k * 130) % (x1 - x0)); g.globalAlpha = 0.25 + 0.25 * Math.sin(now * 3 + k); g.beginPath(); g.arc(px, mid + Math.sin(now * 2 + k) * 4, 2, 0, 7); g.fill(); } g.globalAlpha = 1; }
    g.restore();
    // cristal
    g.save(); const gl = g.createRadialGradient(cx, cy, 4, cx, cy, R * (1.5 + loud * 0.5)); gl.addColorStop(0, col + (has ? 'aa' : '44')); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, R * (1.5 + loud * 0.5), 0, 7); g.fill();
    const body = g.createRadialGradient(cx - 10, cy - 12, 3, cx, cy, R); body.addColorStop(0, 'rgba(255,255,255,.35)'); body.addColorStop(0.5, 'rgba(46,34,110,.92)'); body.addColorStop(1, 'rgba(24,18,70,.97)');
    g.fillStyle = body; g.beginPath(); g.arc(cx, cy, R - 5, 0, 7); g.fill(); g.strokeStyle = 'rgba(224,189,98,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R - 5, 0, 7); g.stroke();
    // arco de afinación −50…+50 y zona buena
    const a0 = Math.PI * 1.15, a1 = Math.PI * 1.85, ang = v => a0 + (v + 50) / 100 * (a1 - a0);
    g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(cx, cy, R + 2, a0, a1); g.stroke();
    g.strokeStyle = 'rgba(127,232,204,.65)'; g.beginPath(); g.arc(cx, cy, R + 2, ang(-tol), ang(tol)); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + Math.cos(ang(0)) * (R - 2), cy + Math.sin(ang(0)) * (R - 2)); g.lineTo(cx + Math.cos(ang(0)) * (R + 9), cy + Math.sin(ang(0)) * (R + 9)); g.stroke();
    if (has) { const am = ang(needle); g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 14; g.beginPath(); g.arc(cx + Math.cos(am) * (R + 2), cy + Math.sin(am) * (R + 2), 7, 0, 7); g.fill(); g.shadowBlur = 0; }
    g.textAlign = 'center'; g.fillStyle = has ? '#fff' : '#9fb0d0'; g.font = '800 ' + (has && shown.midi % 12 === 1 || has && NOTE_NAMES[shown.midi % 12].length > 2 ? 24 : 30) + 'px Nunito, system-ui, sans-serif';
    g.fillText(has ? NOTE_NAMES[shown.midi % 12] : '♪', cx, cy + 8); g.restore();
    // texto: cents y estado
    g.save(); g.textAlign = 'left'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6;
    const s = status();
    g.font = '800 20px Nunito, system-ui, sans-serif'; g.fillStyle = has ? col : '#c8c2b0';
    g.fillText(s || (has ? (shown.cents > 0 ? '+' : '') + Math.round(shown.cents) + ' cents' + (c <= tol ? ' ✓ ¡afinada!' : shown.cents > 0 ? ' · un poco alta ↓' : ' · un poco baja ↑') : 'Lena escucha…'), x0 + 8, y + 12);
    g.textAlign = 'right'; g.font = '15px Nunito, system-ui, sans-serif'; g.fillStyle = '#b8b0d8'; g.fillText('La = ' + A4 + ' Hz', x1, y + 76); g.restore();
  }
  // Pantalla completa para depurar
  function full(tol) {
    g.fillStyle = '#fff'; g.font = 'bold 40px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('🎙 Visor de sonido', W / 2, 52);
    wave(60, 90, W - 120, 220);
    g.font = 'bold 150px Nunito, system-ui, sans-serif'; g.fillStyle = shown ? '#fff' : '#78909c'; g.fillText(shown ? noteName(shown.midi) : '—', W / 2, 470);
    g.font = '34px Nunito, system-ui, sans-serif'; g.fillStyle = '#cfd8dc';
    g.fillText(shown ? Math.round(shown.hz * 10) / 10 + ' Hz · ' + (shown.cents > 0 ? '+' : '') + Math.round(shown.cents) + ' cents respecto a La = ' + A4 + ' Hz' : (status() || 'Escuchando…'), W / 2, 525);
    meter(240, 560, W - 480, 44, tol);
    g.font = '20px Nunito, system-ui, sans-serif'; g.fillStyle = '#9fb0b8'; g.textAlign = 'center';
    g.fillText('−50', 240, 636); g.fillText('0', W / 2, 636); g.fillText('+50', W - 240, 636);
    // volumen
    g.textAlign = 'left'; g.fillText('Volumen', 60, 690);
    g.fillStyle = 'rgba(8,14,30,.7)'; g.fillRect(150, 674, 400, 20);
    const v = Math.min(1, Math.sqrt(rms) * 2.2); g.fillStyle = rms < 0.01 ? '#78909c' : v > 0.95 ? '#ff5252' : '#69f0ae'; g.fillRect(150, 674, 400 * v, 20);
  }
  return { sample, strip, orb, full, current: () => shown, level: () => rms, buf: () => vbuf };
})();
