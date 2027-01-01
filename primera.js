// La primera nota: Orin y Lena saludan al alumno por su nombre, Lena le pide una nota larga (así se prueba el micrófono)
// y esa nota se convierte en una chispa que hace sonar por fin el bastón de Orin. Sale una vez, al crear el perfil.
const Primera = (function () {
  const NEED = 0.8, FLY = 1.3, BTN = { x: 690, y: 400, w: 330, h: 72 }, ALT = { x: 690, y: 490, w: 330, h: 54 }, GO = { x: 690, y: 520, w: 330, h: 72 }, SKIP = { x: 1130, y: 20, w: 126, h: 46 };
  const EAR = [895, 470], STAFF = [548, 462];   // donde nace la chispa y punta del bastón de Orin
  // hola → frase → lena → pide (botón) → oye (escucha) → vuela → chispa → fin
  let step = '', st = 0, T = 0, held = 0, midi = -1, note = '', quiet = 0, onEnd = null, asking = false;
  const clamp = x => Math.max(0, Math.min(1, x));
  const go = s => { step = s; st = 0; };
  function begin(cb) { onEnd = cb || null; state = 'first'; T = 0; held = 0; midi = -1; note = ''; quiet = 0; asking = false; go('hola'); }
  function finish() { const cb = onEnd; onEnd = null; if (cb) cb(); else toMenu(); }
  async function listen() {   // el permiso del micrófono se pide aquí, cuando el alumno ya sabe para qué es
    if (asking) return; asking = true; held = 0; quiet = 0; go('oye');
    if (!micOn) { ensureAudio(); await startMic(); }
    asking = false; if (state === 'first' && step === 'oye') st = 0;
  }
  const deaf = () => !asking && micTried && !micOn && !keys['1'];   // sin permiso o sin micrófono
  function update(dt) {
    st += dt; T += dt; Intro.tick(dt);
    if (step === 'oye' && !asking) {
      const p = keys['1'] ? { midi: 67 } : currentPitch();
      if (p && (midi < 0 || Math.abs(p.midi - midi) <= 1)) { midi = p.midi; held += dt; quiet = 0; note = NOTE_NAMES[midi % 12]; }
      else { held = Math.max(0, held - dt * 1.5); if (!held) midi = -1; quiet += dt; }
      if (held >= NEED) go('vuela');
    } else if (step === 'vuela' && st >= FLY) { SFX.clin(); go('chispa'); }
  }

  function spark(x, y, r, a) {
    const im = GEMS[note.replace('♯', '')]; g.save(); g.globalAlpha = a; const gl = g.createRadialGradient(x, y, 0, x, y, r * 2.6); gl.addColorStop(0, 'rgba(255,248,210,.95)'); gl.addColorStop(0.35, 'rgba(255,220,120,.55)'); gl.addColorStop(1, 'rgba(255,210,100,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 2.6, 0, 7); g.fill();
    if (im) { const h = r * 1.7, w = h * im.width / im.height; g.drawImage(im, x - w / 2, y - h / 2, w, h); } g.restore();
  }
  function ring() {   // aro que se llena mientras dura la nota
    const [x, y] = EAR; for (let k = 0; k < 2; k++) { const r = (T * 0.6 + k / 2) % 1; g.strokeStyle = 'rgba(127,232,204,' + (0.5 * (1 - r)).toFixed(2) + ')'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 74 + r * 60, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(30,24,70,.85)'; g.beginPath(); g.arc(x, y, 74, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = 'rgba(255,248,230,.25)'; g.beginPath(); g.arc(x, y, 74, 0, 7); g.stroke();
    if (held > 0) { g.strokeStyle = '#7fe8cc'; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, 74, -Math.PI / 2, -Math.PI / 2 + 6.283 * clamp(held / NEED)); g.stroke(); g.lineCap = 'butt'; spark(x, y, 16 + 14 * clamp(held / NEED), 1); }
    else { g.font = '56px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff8e6'; g.fillText('🎤', x, y + 20); }
    if (note && held > 0) label(note, x, y + 128, 40, '#ffe9b8');
  }
  function draw() {
    const after = step === 'chispa' || step === 'fin', lit = step === 'chispa' ? clamp(st / 1.2) : step === 'fin' ? 1 : 0;
    Intro.town(0.5 - 0.42 * lit);
    const big = step === 'lena' || step === 'pide' || step === 'oye';   // Lena se acerca cuando habla con el alumno
    Intro.orin(400, 660, 380, step === 'hola' || step === 'vuela' || after ? 'saluda' : ''); Intro.lena(big ? 215 : 190, big ? 470 : 400, big ? 270 : 200);
    portrait(1180, 610, 66, student, true); label(student.length > 12 ? student.slice(0, 11) + '…' : student, 1180, 706, 24);
    const say = (s, w, y) => Intro.bubble(s, 600, y || 330, w || 540, 640, 31);
    const lenaSay = s => Intro.bubble(s, 270, 178, 770, 292, 31);
    if (step === 'hola') say('¡' + student + '! Suena a alguien que arregla islas.');
    else if (step === 'frase') lenaSay('Lleva toda la mañana ensayando esa frase.');
    else if (step === 'lena') lenaSay('Hola, ' + student + '. Soy Lena. Orin pone los hechizos y yo, el sentido común.');
    else if (step === 'pide') { lenaSay('Toca una nota larga, la que quieras. Quiero oírte.'); Intro.pill(BTN, '¡Voy a tocar!', 32, 'rgba(52,150,130,.97)'); if (!micOn) label('Si sale un aviso del micrófono, pulsa «Permitir».', 855, 510, 22); }
    else if (step === 'oye') {
      if (deaf()) { lenaSay('No me llega ningún sonido. El micrófono está apagado: pide ayuda a un mayor.'); Intro.pill(BTN, 'Probar otra vez', 28, 'rgba(52,150,130,.97)'); Intro.pill(ALT, 'Seguir sin micrófono', 22, 'rgba(30,24,70,.85)'); }
      else { lenaSay(asking ? 'Pulsa «Permitir» para que pueda oírte.' : held > 0 ? '¡Te oigo! Sigue, sigue…' : quiet > 7 ? 'No te oigo todavía. O tocas muy bajito, o el silencio ya ha llegado hasta aquí.' : 'Te escucho…'); ring(); }
    } else if (step === 'vuela') { const k = clamp(st / FLY), e = k * k * (3 - 2 * k), at = q => [EAR[0] + (STAFF[0] - EAR[0]) * q, EAR[1] + (STAFF[1] - EAR[1]) * q - Math.sin(q * Math.PI) * 170]; for (let j = 7; j >= 0; j--) { const q = Math.max(0, e - j * 0.035), [x, y] = at(q); spark(x, y, 30 - j * 3, j ? 0.35 : 1); } }
    if (after) {
      if (step === 'chispa') { const r = clamp(st / 1.1); g.strokeStyle = 'rgba(255,226,150,' + (0.8 * (1 - r)).toFixed(2) + ')'; g.lineWidth = 14; g.beginPath(); g.arc(STAFF[0], STAFF[1], 30 + r * 900, 0, 7); g.stroke(); }
      spark(STAFF[0], STAFF[1], 24 + 3 * Math.sin(T * 5), 1); Intro.word(['¡CLIN!', 770, 455, 74, -6, '#ffe08a'], 1, step === 'fin' ? 1 : clamp(st * 4));
      if (step === 'chispa' && st > 0.7) say('¡Una chispa! ¡Ha salido una chispa de verdad!');
      if (step === 'fin') { Intro.bubble('Respira, Orin. Que quien toca es ' + student + '.', 30, 178, 480, 150, 29); Intro.pill(GO, '¡A la aventura!', 32, 'rgba(52,150,130,.97)'); }
    }
    if ((step === 'hola' || step === 'frase' || step === 'lena' || step === 'chispa') && st > 1) Intro.more(1240, 330);
    Intro.pill(SKIP, 'Saltar', 20, 'rgba(30,24,70,.78)');
  }
  const NEXT = { hola: 'frase', frase: 'lena', lena: 'pide', chispa: 'fin' };
  function tap(p) {
    if (hit(SKIP, p)) { SFX.tick(); finish(); return; }
    if (NEXT[step]) { if (st > (step === 'chispa' ? 1.2 : 0.5)) { SFX.tick(); go(NEXT[step]); } return; }
    if (step === 'pide' && hit(BTN, p)) { SFX.tick(); listen(); }
    else if (step === 'oye' && deaf()) { if (hit(BTN, p)) listen(); else if (hit(ALT, p)) finish(); }
    else if (step === 'fin' && hit(GO, p)) { SFX.tick(); finish(); }
  }
  function key(e) { if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); if (NEXT[step]) { if (st > 0.5) go(NEXT[step]); } else if (step === 'pide') listen(); else if (step === 'fin') finish(); }
  return { begin, update, draw, tap, key };
})();
