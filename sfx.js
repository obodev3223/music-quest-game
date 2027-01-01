// Efectos de sonido. Para que el micrófono no los confunda con notas del oboe solo usan ruido filtrado (sin altura)
// y tonos graves por debajo de 190 Hz, que el detector ignora. (Un tono agudo puro sí lo detectaría como una nota
// una o dos octavas más grave, por eso no se usan campanillas.) Cortos y suaves.
let sfxOn = (function () { try { return localStorage.getItem('music_quest_sfx') !== '0'; } catch (e) { return true; } })();
function setSfx(on) { sfxOn = on; try { localStorage.setItem('music_quest_sfx', on ? '1' : '0'); } catch (e) {} }
const SFX = (function () {
  const ok = () => sfxOn && actx && actx.state === 'running';
  function beep(time, f, dur, vol, type, f2) {
    const o = actx.createOscillator(), gn = actx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, time);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, time + dur);
    gn.gain.setValueAtTime(0.0001, time); gn.gain.exponentialRampToValueAtTime(vol, time + 0.006); gn.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(gn).connect(actx.destination); o.start(time); o.stop(time + dur + 0.02); return o;
  }
  function noise(time, dur, vol, type, freq, q) {
    const buf = actx.createBuffer(1, Math.ceil(actx.sampleRate * dur), actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) { const k = i / d.length; d[i] = (Math.random() * 2 - 1) * (1 - k); }
    const s = actx.createBufferSource(), f = actx.createBiquadFilter(), gn = actx.createGain();
    f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7; gn.gain.value = vol; s.buffer = buf; s.connect(f).connect(gn).connect(actx.destination); s.start(time);
  }
  const T = () => actx.currentTime + 0.01;
  return {
    hit() { if (!ok()) return; const t = T(); noise(t, 0.05, 0.16, 'highpass', 5000); noise(t + 0.07, 0.07, 0.13, 'highpass', 6500); beep(t, 110, 0.14, 0.22, 'sine', 170); },
    perfect() { if (!ok()) return; const t = T(); for (let i = 0; i < 5; i++) noise(t + i * 0.05, 0.08, 0.11, 'highpass', 4500 + i * 900); beep(t, 98, 0.3, 0.25, 'sine', 180); },
    combo() { if (!ok()) return; const t = T(); noise(t, 0.35, 0.14, 'highpass', 2500); for (let i = 0; i < 4; i++) noise(t + 0.15 + i * 0.06, 0.07, 0.1, 'highpass', 6000 + i * 700); beep(t, 82, 0.35, 0.3, 'sine', 165); },
    miss() { if (!ok()) return; beep(T(), 220, 0.24, 0.22, 'triangle', 125); },   // nota fallada: tono suave que cae
    warn() { if (!ok()) return; const t = T(); beep(t, 120, 0.12, 0.2, 'triangle'); beep(t + 0.14, 110, 0.14, 0.2, 'triangle'); },
    fly() { if (!ok()) return; noise(T(), 0.45, 0.07, 'bandpass', 3000, 1.2); },
    gem() { if (!ok()) return; const t = T(); beep(t, 1180, 0.16, 0.07, 'sine'); beep(t + 0.05, 1760, 0.22, 0.05, 'sine'); },   // la energía llega a su gema
    clin() { if (!ok()) return; const t = T(); [1568, 2093, 3136].forEach((f, i) => beep(t + i * 0.09, f, 1.1, 0.14, 'sine')); },   // la primera chispa de Orin (en esa escena ya no se escucha al micrófono)
    win() { if (!ok()) return; const t = T(); [98, 123.5, 146.8, 185].forEach((f, i) => beep(t + i * 0.13, f, i === 3 ? 0.7 : 0.2, 0.3, 'triangle')); for (let i = 0; i < 8; i++) noise(t + 0.4 + i * 0.07, 0.1, 0.08, 'highpass', 5000 + (i % 4) * 800); },
    lose() { if (!ok()) return; const t = T(); beep(t, 180, 0.35, 0.25, 'triangle', 160); beep(t + 0.38, 160, 0.35, 0.25, 'triangle', 140); beep(t + 0.76, 140, 0.7, 0.25, 'triangle', 90); },
    tick() { if (!ok()) return; noise(T(), 0.035, 0.15, 'highpass', 4500); },
  };
})();
