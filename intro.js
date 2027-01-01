// La historia: cuatro escenas cortas (la isla sonaba, se apaga, solo queda Aeloria, Orin no puede solo) y Orin pide ayuda al alumno.
// Se avanza tocando la pantalla. Se ve antes de crear un perfil y se puede repetir desde Opciones. Sin imágenes quedan los textos.
const Intro = (function () {
  const MUSIC = 'assets/historia/musica.m4a', MAGO = [12, 320, 288], LENA = [12, 238, 200];
  const SCENES = [
    { cap: 'Hubo un tiempo en que toda la isla sonaba.', vol: 1 },
    { cap: 'Un día, los sonidos empezaron a apagarse. Uno tras otro. Nadie supo por qué.', vol: 0.12 },
    { cap: 'Solo un pueblo sigue sonando: Aeloria, en las montañas. Pero el silencio está cada vez más cerca.', vol: 0.8 },
    { cap: 'Orin, el joven mago, ha probado todos sus hechizos. Ninguno sabe crear sonido.', say: '¡Abracadabra!… Nada. Ni un triste «clin».', vol: 0.3 },
    { ask: 1, say: '¿Hola? ¿Hay alguien ahí?', vol: 0.5 },
    { ask: 1, say: '¡Sí, tú! Mi magia no puede sola: necesita la música de verdad, la que tocas tú.', vol: 0.7 },
    { ask: 1, say: '¿Me ayudas a devolver los sonidos a la isla?', btn: '¡Sí, te ayudo!', vol: 1 }
  ];
  const ISLA = [['¡pío, pío!', 175, 95, 46, -10, '#ffe9b8'], ['fiuuu…', 650, 160, 56, 6, '#c9f7a8'], ['¡ja, ja!', 385, 430, 52, 5, '#ffc4a8'], ['¡CHOF!', 1080, 385, 62, -8, '#9fe8ff']];
  const PUEBLO = [['¡ja, ja, ja!', 440, 330, 46, -7, '#ffc4a8'], ['¡guau!', 330, 480, 40, 6, '#ffe9b8'], ['bla, bla, bla', 690, 395, 36, 4, '#c9f7a8'], ['¡kikirikí!', 575, 205, 50, -4, '#ffe08a'], ['¡miau!', 800, 505, 38, -6, '#d9c8ff'], ['¡buenos días!', 545, 505, 34, 3, '#9fe8ff']];
  const SKIP = { x: 1130, y: 20, w: 126, h: 46 }, YES = { x: 720, y: 384, w: 320, h: 72 };
  const IMG = {}, load = (k, src) => { const im = new Image(); im.onload = () => { IMG[k] = im; }; im.src = src; };
  load('aguas', 'assets/fondos/fondo_aguas.jpg'); load('aguasGris', 'assets/fondos/fondo_aguas_gris.jpg'); load('montes', 'assets/intro/intro_3_montes.jpg');
  load('pueblo', 'assets/historia/aeloria.jpg'); load('puebloGris', 'assets/historia/aeloria_gris.jpg'); load('mago', 'assets/splash/mago.png'); load('lena', 'assets/splash/lena.png');
  let i = 0, st = 0, T = 0, onEnd = null, off = null;
  const clamp = x => Math.max(0, Math.min(1, x)), pop = x => { const q = clamp(x) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };

  function begin(cb) { onEnd = cb || null; state = 'intro'; newName.style.display = 'none'; T = 0; Music.play(MUSIC); go(0); }
  function go(k) { i = k; st = 0; Music.level(SCENES[k].vol, k === 1 ? 4 : 1.5); }
  function finish() { Music.stop(1.2); const cb = onEnd; onEnd = null; if (cb) cb(); else toMenu(); }
  function next() { SFX.tick(); if (i + 1 < SCENES.length) go(i + 1); else finish(); }
  function update(dt) { st += dt; T += dt; }

  function cover(k, c0, c1, ctx) { ctx = ctx || g; const im = IMG[k]; if (im) { ctx.drawImage(im, 0, 0, W, H); return; } const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c0); gr.addColorStop(1, c1); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
  function masked(k, c0, c1, grad) {   // imagen que se funde con un degradado de transparencia (borde suave)
    if (!off) { off = document.createElement('canvas'); off.width = W; off.height = H; }
    const c = off.getContext('2d'); c.globalCompositeOperation = 'source-over'; cover(k, c0, c1, c); c.globalCompositeOperation = 'destination-in'; c.fillStyle = grad(c); c.fillRect(0, 0, W, H); g.drawImage(off, 0, 0);
  }
  function word([s, x, y, size, rot, col], a, k) {
    if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y + Math.sin(T * 2 + x) * 5); g.rotate(rot * Math.PI / 180); g.scale(k, k);
    g.font = '900 ' + size + 'px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#2a2262'; g.lineWidth = 10; g.strokeText(s, 0, 0); g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
  }
  function lines(s, maxW) { const out = []; let l = ''; for (const w of s.split(' ')) { const t2 = l ? l + ' ' + w : w; if (g.measureText(t2).width > maxW && l) { out.push(l); l = w; } else l = t2; } out.push(l); return out; }
  function caption(s) {
    g.font = '800 31px Nunito, system-ui, sans-serif'; const ls = lines(s, 960), h = 58 + ls.length * 38, y = H - 24 - h; g.save(); g.globalAlpha = clamp(st / 0.5);
    g.fillStyle = 'rgba(30,24,70,.88)'; g.strokeStyle = 'rgba(232,199,106,.6)'; g.lineWidth = 2; g.beginPath(); g.roundRect(90, y, 1100, h, 26); g.fill(); g.stroke();
    g.fillStyle = '#fff8e6'; g.textAlign = 'center'; ls.forEach((l, k) => g.fillText(l, 640, y + 45 + k * 38)); g.restore();
    if (st > 1.2) more(1160, H - 40);
  }
  function more(x, y) { g.globalAlpha = 0.6 + 0.4 * Math.sin(T * 4); g.fillStyle = '#e8c76a'; g.beginPath(); g.moveTo(x - 9, y - 12); g.lineTo(x + 9, y - 2); g.lineTo(x - 9, y + 8); g.fill(); g.globalAlpha = 1; }
  function bubble(s, x, y, w, tail, size) {   // viñeta con el pico hacia abajo, en tail (posición horizontal)
    size = size || 27; g.font = '800 ' + size + 'px Nunito, system-ui, sans-serif'; const lh = size * 1.28, ls = lines(s, w - 52), h = ls.length * lh + 34;
    g.fillStyle = '#f4efe0'; g.strokeStyle = '#4f9d84'; g.lineWidth = 4; g.beginPath(); g.roundRect(x, y - h, w, h, 22); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(tail, y - 2); g.lineTo(tail + 4, y + 28); g.lineTo(tail + 34, y - 2); g.stroke(); g.beginPath(); g.moveTo(tail + 1, y - 4); g.lineTo(tail + 5, y + 24); g.lineTo(tail + 32, y - 4); g.fill();
    g.fillStyle = '#1b2a36'; g.textAlign = 'left'; ls.forEach((l, k) => g.fillText(l, x + 26, y - h + 17 + size * 0.95 + k * lh));
  }
  function pill(b, s, size, col) { g.fillStyle = col; g.strokeStyle = '#e8c76a'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, b.h / 2); g.fill(); g.stroke(); g.fillStyle = '#fff8e6'; g.font = '800 ' + size + 'px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(s, b.x + b.w / 2, b.y + b.h / 2 + size * 0.35); }
  const orin = (x, y, h, anim, flip) => { if (IMG.mago) sheetSprite(IMG.mago, MAGO, anim === 'saluda' ? 30 : 0, anim === 'saluda' ? 18 : 12, T, x, y, h, flip); };
  const lena = (x, y, h, flip) => { if (IMG.lena) sheetSprite(IMG.lena, LENA, 0, 12, T, x, y + Math.sin(T * 2.4) * 10, h, flip); };
  const town = dark => { cover('pueblo', '#7fc6d6', '#5d8a4e'); g.fillStyle = 'rgba(16,14,44,' + dark.toFixed(3) + ')'; g.fillRect(0, 0, W, H); };
  function backdrop() { town(0.55); }   // Aeloria al anochecer: fondo de los perfiles

  function draw() {
    const sc = SCENES[i];
    if (i === 0) { cover('aguas', '#4fc3d9', '#3f8f5f'); ISLA.forEach((w, k) => { const v = st - 0.5 - k * 0.45; word(w, clamp(v * 5), pop(v / 0.35)); }); }
    else if (i === 1) {   // el gris entra por la derecha y se come los sonidos
      cover('aguas', '#4fc3d9', '#3f8f5f'); const x = 1500 - clamp(st / 4.5) * 1750;
      masked('aguasGris', '#33373c', '#22252a', c => { const gr = c.createLinearGradient(x - 90, 0, x + 90, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000'); return gr; });
      g.fillStyle = 'rgba(8,11,18,' + (0.4 * clamp(st / 4.5)).toFixed(3) + ')'; g.fillRect(0, 0, W, H);
      ISLA.forEach(w => word(w, clamp((x - w[1] + 60) / 120), 1));
    } else if (i === 2) {   // burbuja de sonido alrededor del pueblo, que se va encogiendo
      cover('puebloGris', '#26292e', '#1a1c20'); const r = 330 + 420 * Math.exp(-st * 0.7) + Math.sin(T * 2) * 6;
      masked('pueblo', '#7fc6d6', '#5d8a4e', c => { const gr = c.createRadialGradient(565, 380, r * 0.8, 565, 380, r * 1.15); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); return gr; });
      const gl = g.createRadialGradient(565, 380, r * 0.8, 565, 380, r * 1.15); gl.addColorStop(0, 'rgba(255,226,150,0)'); gl.addColorStop(0.6, 'rgba(255,226,150,.4)'); gl.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
      PUEBLO.forEach((w, k) => { const v = (st - 0.4 - k * 0.35); if (v < 0) return; const c = (v + k * 0.7) % 4.2; word(w, v < 0.35 ? clamp(v * 5) : 0.65 + 0.35 * clamp(1.8 - Math.abs(c - 2.1)), pop(v / 0.35)); });
    } else if (i === 3) { cover('montes', '#4d5064', '#2c3550'); lena(400, 430, 200); orin(670, 597, 360, 'saluda'); if (st > 0.9) bubble(sc.say, 775, 320, 390, 820); }
    else {   // Orin mira a la pantalla y se acerca
      const k = i - 4 + clamp(st / 0.8); cover('pueblo', '#7fc6d6', '#5d8a4e'); g.fillStyle = 'rgba(16,14,44,.35)'; g.fillRect(0, 0, W, H);
      const h = 330 + 45 * Math.min(2.2, k); lena(230, 420, 190); orin(470, 645 + h * 0.06, h, i === 6 ? 'saluda' : ''); bubble(sc.say, 620, 330, 520, 670, 31);
      if (sc.btn) pill(YES, sc.btn, 32, 'rgba(52,150,130,.97)'); else if (st > 1) more(1110, 312);
    }
    if (sc.cap) caption(sc.cap);
    pill(SKIP, 'Saltar', 20, 'rgba(30,24,70,.78)');
    if (st < 0.35) { g.fillStyle = 'rgba(8,8,20,' + (1 - st / 0.35).toFixed(3) + ')'; if (i < 5) g.fillRect(0, 0, W, H); }
  }
  function tap(p) { if (hit(SKIP, p)) { SFX.tick(); finish(); return; } if (SCENES[i].btn ? hit(YES, p) : st > 0.5) next(); }
  function key(e) { if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); if (st > 0.5) next(); }
  return { begin, update, draw, tap, key, backdrop, town, orin, lena, bubble, pill, word, more, tick(dt) { T += dt; }, preload() { Music.preload(MUSIC); } };
})();
