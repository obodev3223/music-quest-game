// Sonido de la vista previa: música por zonas (compuesta en el momento), efectos y voces. Todo provisional.
// Aquí no escucha el micrófono, así que los efectos pueden usar cualquier altura (al contrario que sfx.js).
const Son = (function () {
  let ac = null, out, mus, fx, amb, rev, on = true, buf = {};
  const now = () => ac.currentTime, ok = () => ac && on;
  function start() {   // desde un toque: iOS no deja sonar antes
    if (ac) { ac.resume(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ac = new (window.AudioContext || window.webkitAudioContext)();
    build(ac); setInterval(tick, 60);
    for (const k of ['nieve', 'cristal', 'yunque', 'campana', 'hoja', 'puerta', 'rocas', 'paso'])
      fetch('../assets/preview/' + k + '.m4a').then(r => r.ok ? r.arrayBuffer() : null).then(b => b && ac.decodeAudioData(b, d => { buf[k] = d; }, () => {})).catch(() => {});
  }
  function build(c) {
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(c.destination);
    out = c.createGain(); out.gain.value = 1.5; out.connect(lim);
    const g = v => { const n = c.createGain(); n.gain.value = v; n.connect(out); return n; };
    mus = g(0.55); fx = g(0.8); amb = g(0.5);
    const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
    rev = c.createConvolver(); rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.32; rev.connect(rg).connect(out);
  }

  /* ---------- piezas básicas ---------- */
  function env(t, dur, vol, att) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + (att || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); return g; }
  function tone(t, f, f2, dur, vol, type, to, att) {
    const o = ac.createOscillator(), g = env(t, dur, vol, att); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2 && f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    o.connect(g).connect(to || fx); o.start(t); o.stop(t + dur + 0.03); return o;
  }
  let nb = null;
  function noiseSrc() { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; return s; }
  function noise(t, dur, vol, type, f, f2, q, att, to) {
    const s = noiseSrc(), b = ac.createBiquadFilter(), g = env(t, dur, vol, att); b.type = type; b.Q.value = q || 0.8; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur);
    s.connect(b).connect(g).connect(to || fx); s.start(t, Math.random() * 2); s.stop(t + dur + 0.03);
  }
  function file(k, t, vol, rate) { if (!buf[k]) return false; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[k]; s.playbackRate.value = rate || 1; g.gain.value = vol; s.connect(g); g.connect(fx); g.connect(rev); s.start(t); return true; }
  // voz con dos formantes: sirve para risas, gallo, mono…
  function voz(t, f, f2, dur, vol, a, b, type) {
    const o = ac.createOscillator(), g = env(t, dur, vol, 0.02); o.type = type || 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    for (const [fr, v] of [[a, 1], [b, 0.6]]) { const q = ac.createBiquadFilter(), k = ac.createGain(); q.type = 'bandpass'; q.frequency.value = fr; q.Q.value = 5; k.gain.value = v * 2.4; o.connect(q).connect(k).connect(g); }
    g.connect(fx); g.connect(rev); o.start(t); o.stop(t + dur + 0.03); return o;
  }
  const rnd = (a, b) => a + Math.random() * (b - a), veces = (n, f) => { for (let i = 0; i < n; i++) f(i); };

  /* ---------- efectos ---------- */
  function gallo(t, n) {   // n: cuántas sílabas del «quiquiriquí» suenan
    const s = [[0, 520, 560, 0.13], [0.17, 560, 600, 0.13], [0.34, 600, 680, 0.12], [0.5, 760, 620, 0.85]];
    s.slice(0, n).forEach(([d, a, b, l]) => { const o = voz(t + d, a, b, l, 0.3, 1100, 2300); if (l > 0.5) { const v = ac.createOscillator(), g = ac.createGain(); v.frequency.value = 9; g.gain.value = 22; v.connect(g).connect(o.frequency); v.start(t + d); v.stop(t + d + l); } });
  }
  function risa(t, p, n, vol) { veces(n, i => { const x = t + i * rnd(0.13, 0.17), f = p * (1.15 - i * 0.05); noise(x, 0.05, vol * 0.25, 'bandpass', 1800, 0, 1); voz(x + 0.02, f * 1.12, f * 0.85, 0.11, vol, 820, 1350); }); }
  function trueno(t, k) { noise(t, 0.35 * k + 0.1, 0.5 * k, 'highpass', 1800, 500, 0.5, 0.003); noise(t + 0.03, 1.2 + 1.8 * k, 0.9 * k, 'lowpass', 420, 60, 0.7, 0.03); tone(t + 0.05, 75, 32, 1.4 + k, 0.5 * k, 'sine', fx, 0.03); }
  const FX = {
    gota(t) { tone(t, 750, 1700, 0.09, 0.3); tone(t + 0.1, 1100, 1900, 0.06, 0.1, 'sine', rev); },
    chof(t) { noise(t, 0.4, 0.5, 'bandpass', 900, 300, 0.7, 0.01); veces(5, i => tone(t + 0.08 + i * 0.05, rnd(500, 900), rnd(1200, 1900), 0.07, 0.12)); },
    agua(t) { veces(9, i => tone(t + i * 0.13, rnd(320, 620), rnd(700, 1100), 0.12, 0.16)); noise(t, 1.3, 0.1, 'bandpass', 900, 1200, 0.8, 0.2); },
    cascada(t) { noise(t, 2.4, 0.6, 'lowpass', 400, 3500, 0.5, 0.7); noise(t + 0.3, 2.4, 0.25, 'highpass', 2500, 1200, 0.5, 0.6); },
    viento(t) { noise(t, 1.8, 0.45, 'bandpass', 350, 1100, 2.5, 0.6); noise(t + 0.9, 1.6, 0.3, 'bandpass', 1100, 400, 2.5, 0.5); },
    soplo(t) { noise(t, 0.9, 0.2, 'bandpass', 700, 1300, 1.5, 0.3); },
    vendaval(t) { noise(t, 3.2, 0.8, 'bandpass', 250, 1500, 2, 0.7); noise(t + 0.4, 2.6, 0.35, 'highpass', 1500, 3500, 0.7, 0.8); tone(t + 0.3, 500, 1150, 2, 0.07, 'sine', fx, 0.5); },
    hojas(t) { veces(46, () => noise(t + Math.pow(Math.random(), 0.8) * 1.8, 0.05, rnd(0.08, 0.25), 'bandpass', rnd(1500, 4200), 0, 1.4, 0.003)); },
    tela(t) { veces(5, i => noise(t + i * 0.14, 0.1, 0.25, 'bandpass', 600, 300, 1.2, 0.01)); },
    brrr(t) { veces(8, i => tone(t + i * 0.06, 105, 92, 0.05, 0.25, 'triangle')); },
    rumor(t) { noise(t, 2, 0.7, 'lowpass', 90, 180, 1, 0.5); tone(t, 48, 62, 1.9, 0.4, 'sine', fx, 0.5); },
    pom(t) { tone(t, 120, 38, 0.35, 0.8); noise(t, 0.15, 0.4, 'lowpass', 500, 120, 0.7, 0.003); },
    abeja(t) { veces(3, i => { const o = tone(t + i * 0.45, 185, 215, 0.42, 0.09, 'sawtooth', fx, 0.08); o.frequency.linearRampToValueAtTime(175, t + i * 0.45 + 0.4); }); },
    raton(t) { veces(4, i => tone(t + i * 0.14, 2300, 3300, 0.07, 0.12, 'sine')); },
    murci(t) { veces(8, i => tone(t + i * 0.1, rnd(3200, 4200), rnd(2400, 3000), 0.06, 0.07)); veces(8, i => noise(t + i * 0.12, 0.05, 0.1, 'bandpass', 900, 500, 1)); },
    jabali(t) { for (let i = 0; i < 2; i++) { const x = t + i * 0.4, o = voz(x, 95, 62, 0.42, 0.9, 420, 900); const l = ac.createOscillator(), g = ac.createGain(); l.type = 'square'; l.frequency.value = 27; g.gain.value = 20; l.connect(g).connect(o.frequency); l.start(x); l.stop(x + 0.42); } noise(t, 0.7, 0.2, 'lowpass', 700, 300); },
    mono(t) { veces(3, i => voz(t + i * 0.22, 290, 430, 0.15, 0.4, 500, 950)); veces(3, i => voz(t + 0.75 + i * 0.16, 560, 760, 0.12, 0.45, 950, 1500)); },
    pajaro(t) { veces(2, j => veces(3, i => tone(t + j * 0.5 + i * 0.1, 2600 + i * 250, 3500, 0.07, 0.13))); },
    piofuerte(t) { voz(t, 700, 1350, 0.35, 0.7, 1300, 2600); tone(t, 1400, 2700, 0.33, 0.2, 'sine', rev); },
    bu(t) { voz(t, 270, 190, 0.45, 0.4, 340, 800, 'triangle'); tone(t, 270, 185, 0.5, 0.18, 'sine', rev, 0.04); },
    buho(t) { tone(t, 400, 370, 0.25, 0.25, 'sine', fx, 0.05); tone(t + 0.38, 410, 340, 0.8, 0.3, 'sine', rev, 0.09); tone(t + 0.38, 410, 340, 0.8, 0.2, 'sine', fx, 0.09); },
    chispa(t) { noise(t, 0.12, 0.35, 'highpass', 4500, 0, 0.7, 0.002); veces(6, i => tone(t + 0.05 + i * 0.04, rnd(2400, 4800), 0, 0.05, 0.06)); },
    brasas(t) { veces(16, () => noise(t + Math.random() * 1.3, 0.025, rnd(0.1, 0.35), 'bandpass', rnd(900, 3000), 0, 2, 0.002)); },
    llama(t) { noise(t, 1.1, 0.7, 'bandpass', 250, 900, 0.8, 0.15); noise(t + 0.15, 0.9, 0.2, 'highpass', 2500, 900, 0.7, 0.15); },
    clin(t, big) { file('campana', t, big ? 0.5 : 0.25, 1.6); [1568, 2093, 3136, 4186].forEach((f, i) => { tone(t + i * 0.05, f, 0, big ? 2.6 : 1.2, 0.16 / (1 + i * 0.5), 'sine', fx, 0.003); tone(t + i * 0.05, f, 0, big ? 2.6 : 1.2, 0.12 / (1 + i * 0.5), 'sine', rev, 0.003); }); },
    clan(t) { file('yunque', t, 0.6) || tone(t, 620, 600, 0.6, 0.25, 'square'); tone(t, 1240, 1230, 0.7, 0.08); },
    volcan(t) { noise(t, 3, 1, 'lowpass', 120, 700, 0.7, 0.25); tone(t, 60, 34, 2.6, 0.7, 'sine', fx, 0.1); veces(24, () => noise(t + 0.5 + Math.random() * 2.2, 0.05, 0.2, 'highpass', rnd(2500, 6000), 0, 0.8, 0.002)); },
    granizo(t) { veces(12, i => { const x = t + i * 0.11 + Math.random() * 0.05; tone(x, rnd(650, 900), 420, 0.05, 0.3, 'triangle'); }); },
    lejos(t) { noise(t + 0.2, 2.2, 0.4, 'lowpass', 130, 55, 0.8, 0.5); },
    zas(t) { trueno(t, 0.8); },
    truenazo(t) { trueno(t, 1.1); trueno(t + 0.5, 0.7); },
    clonc(t) { file('cristal', t, 0.5, 0.9) || tone(t, 1900, 1800, 0.25, 0.2, 'triangle'); tone(t, 170, 90, 0.16, 0.5); },
    jiji(t) { risa(t, 430, 3, 0.25); },
    jaja(t) { risa(t, 250, 6, 0.4); },
    todos(t) { [[250, 0], [330, 0.1], [180, 0.05], [420, 0.25], [290, 0.35]].forEach(([p, d]) => risa(t + d, p, 8, 0.24)); },
    pasos(t) { veces(4, i => file('paso', t + i * 0.24, 0.5, rnd(0.95, 1.1)) || noise(t + i * 0.24, 0.07, 0.3, 'lowpass', 500, 150)); },
    nieve(t) { veces(4, i => file('nieve', t + i * 0.34, 0.8, rnd(0.9, 1.1)) || noise(t + i * 0.34, 0.14, 0.3, 'highpass', 1800)); },
    derrumbe(t) { veces(5, i => file('rocas', t + i * 0.16, 0.6, rnd(0.6, 0.9))); noise(t, 2.4, 1, 'lowpass', 700, 90, 0.7, 0.02); tone(t, 80, 30, 1.8, 0.6, 'sine', fx, 0.02); },
    mevoy(t) { [0, 0.55, 1.05].forEach((d, i) => { const v = 0.35 / (1 + i * 1.3); voz(t + d, 330, 350, 0.13, v, 450, 1900); voz(t + d + 0.16, 380, 300, 0.26, v, 520, 1000); }); },
    eco(t) { [0, 0.5, 0.95].forEach((d, i) => veces(3, j => voz(t + d + j * 0.12, 300 - j * 20, 280 - j * 20, 0.11, 0.25 / (1 + i), 600, 1500))); },
    hola(t) { voz(t, 320, 360, 0.16, 0.4, 480, 900); voz(t + 0.18, 400, 300, 0.24, 0.4, 820, 1300); },
    ronquido(t) { noise(t, 0.9, 0.16, 'lowpass', 200, 420, 3, 0.4); tone(t + 1, 900, 500, 0.4, 0.06, 'sine', fx, 0.1); },
    guau(t) { veces(2, i => voz(t + i * 0.25, 330, 210, 0.13, 0.4, 700, 1200)); },
    miau(t) { voz(t, 520, 640, 0.2, 0.2, 900, 1900); voz(t + 0.18, 640, 380, 0.35, 0.2, 800, 1500); },
    gente(t) { veces(10, i => voz(t + i * 0.13, rnd(150, 300), rnd(150, 300), 0.1, 0.12, rnd(450, 800), rnd(1000, 1900))); },
    /* de la acción, no escritos en pantalla */
    marca(t) { [233, 349, 466, 554].forEach((f, i) => tone(t + i * 0.13, f, f * 0.995, 1.8, 0.1, 'triangle', rev, 0.05)); },
    mapa(t) { [0, 2, 4, 7, 9, 12, 14, 16].forEach((n, i) => pluck(t + i * 0.06, 392 * Math.pow(2, n / 12), 0.9, 0.14, fx)); },
    hoja(t) { file('hoja', t, 0.7) || noise(t, 0.25, 0.25, 'bandpass', 2500, 900, 0.8); },
    puerta(t) { file('puerta', t, 0.8) || tone(t, 200, 320, 0.7, 0.1, 'sawtooth'); },
    color(t) { veces(12, i => tone(t + i * 0.07, 523 * Math.pow(2, [0, 4, 7, 11, 12, 16, 19, 23, 24, 28, 31, 36][i] / 12), 0, 0.9, 0.07, 'sine', rev, 0.02)); noise(t, 1.4, 0.06, 'highpass', 3000, 8000, 0.7, 0.5); },
    apaga(t) { tone(t, 420, 90, 1.6, 0.16, 'triangle', rev, 0.1); noise(t, 1.8, 0.14, 'lowpass', 1500, 120, 0.7, 0.1); },
    sube(t) { tone(t, 180, 620, 0.5, 0.16, 'triangle'); },
    clic(t) { tone(t, 660, 880, 0.05, 0.06, 'triangle'); },
    cae(t) { tone(t, 1100, 220, 0.6, 0.1, 'sine'); },
    nota(t) { const o = tone(t, 392, 0, 2.2, 0.16, 'sawtooth', rev, 0.15); tone(t, 392, 0, 2.2, 0.12, 'triangle', fx, 0.12); },
  };
  // de lo que se lee en la pantalla al efecto que suena
  const LEE = [[/quiqui+ri+qui/, (t) => gallo(t, 4)], [/quiquiri/, t => gallo(t, 3)], [/quiqui/, t => gallo(t, 2)], [/^qui/, t => gallo(t, 1)], [/plic/, 'gota'], [/chof/, 'chof'], [/glu/, 'agua'], [/fr+s+h*|cascada|fs+/, 'cascada'], [/^hola|^o$|^la$/, 'hola'], [/zz+$|^z+$/, 'ronquido'],
    [/^f+$/, 'soplo'], [/fiuuuu/, 'vendaval'], [/fiuf|fiu/, 'viento'], [/plas/, 'hojas'], [/^brrr$/, 'brrr'], [/flap/, 'tela'], [/gr+um/, 'rumor'], [/^pom$/, 'pom'], [/bzz/, 'abeja'], [/iiic/, 'raton'], [/iiii/, 'murci'], [/groink/, 'jabali'], [/uhuh/, 'mono'], [/piopio/, 'pajaro'], [/^pio$/, 'piofuerte'], [/^uuuh$/, 'buho'], [/^(bu)+$/, 'bu'],
    [/chas/, 'chispa'], [/cric/, 'brasas'], [/fuu/, 'llama'], [/bruu+m/, 'volcan'], [/clin|^cl$|^in$/, 'clin'], [/clan/, 'clan'], [/toc/, 'granizo'], [/^zas$/, 'zas'], [/brrroo/, 'truenazo'], [/brrrum/, 'lejos'], [/clonc/, 'clonc'], [/jajaja/, 'todos'], [/^(ja)+$|jojo/, 'jaja'], [/^(ji)+$|jijija/, 'jiji'], [/tap/, 'pasos'], [/cruic/, 'nieve'], [/catac/, 'derrumbe'], [/mevoy/, 'mevoy'], [/entonces|^oso$/, 'eco'], [/guau/, 'guau'], [/miau/, 'miau'], [/blabla|buenosdias/, 'gente']];
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
  function lee(s) { const k = norm(s); const e = LEE.find(([re]) => re.test(k)); return e ? e[1] : null; }
  function play(k, d) { if (!ok() || !k) return; const t = now() + 0.02 + (d || 0); if (typeof k === 'function') k(t); else if (FX[k]) FX[k](t); }

  /* ---------- voces: un tic por cada par de letras ---------- */
  const VOZ = { ORIN: [205, 'triangle'], LENA: [430, 'triangle'], GLUP: [300, 'sine'], MOLE: [85, 'square'], DIRECTOR: [120, 'sawtooth'], 'BÚHO': [150, 'sine'], BU: [250, 'sine'], 'TIZÓN': [240, 'sawtooth'], 'GUIÑO': [105, 'triangle'], 'TÉMPANO': [330, 'square'], ECO: [165, 'square'], VAEL: [175, 'triangle'], VECINA: [310, 'triangle'] };
  function habla(quien, letra, flojo) {
    if (!ok()) return; const v = VOZ[quien] || [230, 'triangle'], f = v[0] * (1 + ((letra.charCodeAt(0) * 7) % 9 - 4) * 0.035), t = now();
    const o = ac.createOscillator(), g = env(t, 0.07, flojo ? 0.035 : 0.09, 0.006), b = ac.createBiquadFilter(); o.type = v[1]; o.frequency.setValueAtTime(f * 1.06, t); o.frequency.exponentialRampToValueAtTime(f * 0.94, t + 0.07); b.type = 'lowpass'; b.frequency.value = 1400; o.connect(b).connect(g).connect(fx); o.start(t); o.stop(t + 0.09);
  }

  /* ---------- música ---------- */
  function pluck(t, f, dur, vol, to, type) { const o = tone(t, f, 0, dur, vol, type || 'triangle', to || mus, 0.005); tone(t, f * 2, 0, dur * 0.5, vol * 0.25, 'sine', to || mus, 0.004); return o; }
  // grados de la escala; base = nota más grave; ac = acordes por compás; mel = melodía (grado o null por corchea, dos compases que se repiten con variación)
  const MAY = [0, 2, 4, 5, 7, 9, 11], MEN = [0, 2, 3, 5, 7, 8, 10], LID = [0, 2, 4, 6, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10];
  const T = {
    aguas: { bpm: 88, base: 50, esc: LID, ac: [0, 4, 5, 3], arp: [0, 2, 4, 7, 4, 2, 4, 2], mel: [4, null, 5, 4, 2, null, null, null, 1, null, 2, 4, 2, null, null, null], tim: 'sine' },
    viento: { bpm: 96, base: 43, esc: MAY, ac: [0, 3, 5, 4], arp: [0, null, 4, null, 2, null, 4, null], mel: [4, null, null, 5, 7, null, 5, 4, 2, null, null, null, 4, null, null, null], tim: 'sine' },
    fuego: { bpm: 104, base: 40, esc: MEN, ac: [0, 0, 5, 6], arp: [0, 0, 4, 0, 2, 0, 4, 2], mel: [7, null, 6, null, 4, null, null, 4, 5, null, 4, null, 2, null, null, null], tim: 'sawtooth', perc: 1 },
    tormenta: { bpm: 76, base: 36, esc: MEN, ac: [0, 5, 3, 4], arp: [0, null, null, 4, null, null, 2, null], mel: [2, null, null, null, 1, null, 0, null, 4, null, null, null, null, null, null, null], tim: 'triangle', perc: 1 },
    risas: { bpm: 126, base: 41, esc: MAY, ac: [0, 4, 1, 4], arp: [0, null, 4, 2, 0, null, 4, null], mel: [4, 4, 5, null, 2, null, 4, null, 1, 1, 2, null, 0, null, null, null], tim: 'triangle', perc: 1, corto: 1 },
    cuevas: { bpm: 66, base: 47, esc: DOR, ac: [0, 3, 0, 6], arp: [7, null, null, 4, null, null, 9, null], mel: [4, null, null, null, 2, null, null, null, 3, null, null, null, 0, null, null, null], tim: 'sine' },
    montes: { bpm: 72, base: 38, esc: MEN, ac: [0, 5, 2, 6], arp: [0, null, 4, null, 7, null, 4, null], mel: [7, null, null, null, 6, null, 4, null, 5, null, null, null, 4, null, null, null], tim: 'sine' },
    final: { bpm: 92, base: 38, esc: MAY, ac: [0, 4, 5, 3], arp: [0, 2, 4, 7, 9, 7, 4, 2], mel: [7, null, 8, 9, 7, null, 4, null, 5, null, 4, 2, 4, null, null, null], tim: 'triangle', perc: 1 },
  };
  let cur = null, cap = 0, jefe = false, paso = 0, prox = 0, melo = false;
  const hz = (e, gr) => { const n = e.esc.length, o = Math.floor(gr / n); return 440 * Math.pow(2, (e.base + e.esc[((gr % n) + n) % n] + 12 * o - 69) / 12); };
  function tick() {   // programa las corcheas del próximo cuarto de segundo
    if (!ok() || !cur) return; const e = T[cur]; if (!e) return; if (prox < now()) prox = now() + 0.08;
    const c8 = 30 / (e.bpm * (jefe ? 1.15 : 1));
    while (prox < now() + 0.25) {
      const i = paso % 8, bar = Math.floor(paso / 8), ch = e.ac[bar % e.ac.length], t = prox;
      if (i === 0) [0, 2, 4].forEach((d, k) => { const f = hz(e, ch + d + 7); tone(t, f, 0, c8 * 8.6, 0.035, 'triangle', mus, c8 * 2); tone(t, f * 1.004, 0, c8 * 8.6, 0.03, 'sine', rev, c8 * 2.5); });
      if (cap > 0.3 && e.arp[i] !== null) pluck(t, hz(e, ch + e.arp[i] + 14), e.corto ? 0.18 : 0.55, 0.07 * cap, mus, e.corto ? 'triangle' : 'sine');
      if (cap > 0.15 && (i === 0 || (i === 4 && (e.perc || cap > 0.7)))) tone(t, hz(e, ch), 0, c8 * (e.corto ? 1.2 : 3.4), 0.16, 'triangle', mus, 0.015);
      if (cap > 0.55 || melo) { const m = e.mel[paso % 16], alt = bar % 8 > 5 ? 1 : 0; if (m !== null && m !== undefined && bar % 8 !== 7) { const f = hz(e, m + alt + 14 + (ch % 2 ? 0 : 0)); tone(t, f, 0, c8 * 2.2, melo ? 0.12 : 0.07, e.tim, mus, 0.03); tone(t, f, 0, c8 * 2.4, 0.05, 'sine', rev, 0.03); } }
      if (jefe || (e.perc && cap > 0.4)) { if (i % 4 === 0) tone(t, 105, 42, 0.18, jefe ? 0.35 : 0.2, 'sine', mus, 0.003); if (i % 2 === 1) noise(t, 0.04, jefe ? 0.06 : 0.035, 'highpass', 6500, 0, 0.7, 0.002, mus); if (jefe && i === 6) tone(t, 140, 60, 0.12, 0.22, 'sine', mus, 0.003); }
      prox += c8; paso++;
    }
  }
  // las tres músicas grabadas (Nathan David McWilliams, ver créditos)
  const PISTA = { portada: '../assets/splash/musica.m4a', historia: '../assets/historia/musica.m4a', bosque: '../assets/preview/bosque.m4a' }, dec = {};
  let pista = null, pide = '';
  async function grabada(k) {
    if (pide === k) return; pide = k; if (pista) { const p = pista; pista = null; p.g.gain.setTargetAtTime(0, now(), 0.4); p.s.stop(now() + 2); } if (!k) return;
    try { const b = dec.k === k ? dec.b : await fetch(PISTA[k]).then(r => r.arrayBuffer()).then(a => new Promise((y, n) => ac.decodeAudioData(a, y, n))); dec.k = k; dec.b = b; if (pide !== k) return;
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(mus); s.start(); g.gain.setTargetAtTime(nivelP, now(), 0.5); pista = { s, g };
    } catch (e) { if (pide === k) pide = ''; }
  }
  let nivelP = 1;
  function musica(k, o) {   // o: cap = cuánto sonido ha vuelto (0-1), jefe, nivel
    if (!ac) return; o = o || {}; cap = o.cap === undefined ? 1 : o.cap; jefe = !!o.jefe; melo = !!o.melo; nivelP = o.nivel === undefined ? 1 : o.nivel;
    if (PISTA[k]) { cur = null; grabada(k); if (pista) pista.g.gain.setTargetAtTime(nivelP, now(), 0.8); }
    else { grabada(''); if (cur !== k) { cur = k; paso = 0; prox = 0; } }
  }
  // la canción silbada de los tres amigos; entera = con el final que le falta al principio
  const SILBO = [[0, 1], [4, 1], [7, 2], [9, 1], [7, 1], [4, 2], [2, 1], [4, 1], [0, 3]];
  function silbo(entera, d) { if (!ok()) return; let t = now() + 0.2 + (d || 0); SILBO.slice(0, entera ? 9 : 6).forEach(([n, l]) => { const f = 784 * Math.pow(2, n / 12), q = l * 0.27; const o = tone(t, f * 0.98, f, q * 1.15, 0.13, 'sine', fx, 0.05); tone(t, f, 0, q * 1.3, 0.08, 'sine', rev, 0.05); noise(t, q, 0.02, 'bandpass', f, 0, 12, 0.05); t += q; }); }

  /* ---------- ambiente continuo ---------- */
  const AMB = { lluvia: ['highpass', 1400, 0.16], rio: ['lowpass', 900, 0.3], cascada: ['lowpass', 1800, 0.4], viento: ['bandpass', 480, 0.4], hoguera: ['lowpass', 260, 0.35], cueva: ['lowpass', 160, 0.4], noche: null, pajaros: null };
  let am = null, amk = '', gotea = 0;
  function ambiente(k) {
    if (!ac || amk === k) return; amk = k; if (am) { am.g.gain.setTargetAtTime(0, now(), 0.4); am.s.stop(now() + 2); am = null; } const a = AMB[k]; clearInterval(gotea); if (!k) return;
    if (a) { const s = noiseSrc(), b = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); b.type = a[0]; b.frequency.value = a[1]; g.gain.value = 0; g.gain.setTargetAtTime(a[2], now(), 0.8); l.frequency.value = 0.17; lg.gain.value = a[1] * (k === 'viento' ? 0.5 : 0.1); l.connect(lg).connect(b.frequency); l.start(); s.connect(b).connect(g).connect(amb); s.start(); am = { s, g }; }
    gotea = setInterval(() => { if (!ok() || ac.state !== 'running') return; const t = now();
      if (k === 'hoguera') veces(3, () => noise(t + Math.random(), 0.02, rnd(0.05, 0.2), 'bandpass', rnd(900, 2800), 0, 2, 0.002, amb));
      if (k === 'cueva' && Math.random() < 0.35) tone(t, 900, 1600, 0.07, 0.12, 'sine', rev);
      if (k === 'noche') veces(4, i => tone(t + i * 0.07, 4100, 4150, 0.035, 0.035, 'sine', amb));
      if (k === 'pajaros' && Math.random() < 0.6) veces(3, i => tone(t + i * 0.11, rnd(2400, 3200), rnd(3200, 3900), 0.07, 0.06, 'sine', rev)); }, 900);
  }
  function calla() { musica(''); ambiente(''); }
  return { start, play, lee, norm, habla, musica, silbo, ambiente, calla, get on() { return on; }, set on(v) { on = v; if (ac) out.gain.setTargetAtTime(v ? 1.5 : 0, now(), 0.05); }, _ctx: () => ac, get _sal() { return out; }, FX };
})();
