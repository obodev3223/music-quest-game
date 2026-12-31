// Introducción de Music Quest: cinco escenas cortas; la quinta calibra el micrófono dentro de la historia.
// El hada (Lena) habla en una viñeta; los sprites vienen de PX (PixiJS). Sin sprites, solo texto.
const Intro = (function () {
  const SCENES = [
    { bg: ['#05070a', '#0d1117'], title: 'El silencio', narr: '«Hubo un tiempo en que el mundo sonaba.»', cast: {} },
    { bg: ['#0e1a20', '#1d2e36'], title: 'Lo que queda', narr: '«Un día, el sonido empezó a desaparecer.»', cast: {}, gag: true },
    { bg: ['#16242c', '#34505a'], title: 'El último rincón', narr: '«Solo quedó un pueblo donde todo seguía sonando.»', cast: {}, bell: true },
    { bg: ['#14262e', '#3b6a68'], title: 'El mensajero', narr: '', cast: { hada: [640, 560, 150], heroe: [1020, 650, 220] }, say: '¡Por fin! ¿Eres tú? Toca algo, que quiero asegurarme.', hear: true },
    { bg: ['#14262e', '#4a7a72'], title: 'La petición', narr: '', cast: { hada: [640, 560, 150], heroe: [1020, 650, 220] }, say: 'El pueblo te necesita. Y yo, que ya no aguanto el silencio. Dame una nota larga para oírte bien.', calib: true }
  ];
  const SKIP = { x: 1090, y: 12, w: 180, h: 44 }, NEXT = { x: 1010, y: 640, w: 240, h: 56 };
  const IMG = {}; ['intro_1_isla.jpg', 'intro_3_montes.jpg', 'intro_casa.png'].forEach(f => { const im = new Image(); im.onload = () => { IMG[f] = im; }; im.src = 'assets/intro/' + f; });
  const bgImg = (f, a, dark) => { const im = IMG[f]; if (!im) return false; g.globalAlpha = a; g.drawImage(im, 0, 0, W, H); g.globalAlpha = 1; if (dark) { g.fillStyle = 'rgba(4,8,12,' + dark + ')'; g.fillRect(0, 0, W, H); } return true; };
  let i = 0, st = 0, ok = 0, peak = 0, onEnd = null, fin = 0, said = '';
  function seen() { try { const s = db().students[student]; return !!(s && s.intro); } catch (e) { return false; } }
  function mark() { if (!student) return; const d = db(), s = d.students[student] = d.students[student] || { levels: {} }; s.intro = 1; saveDb(d); }
  function begin(cb) { onEnd = cb || null; state = 'intro'; who.style.display = 'none'; try { newName.style.display = 'none'; } catch (e) {} go(0); }
  function go(k) { i = k; PX.introBg(k === 1); st = 0; ok = 0; peak = 0; fin = 0; said = ''; PX.scene(SCENES[i].cast); }
  function finish() { PX.scene(null); PX.introBg(false); mark(); const cb = onEnd; onEnd = null; if (cb) cb(); else toMenu(); }
  function next() { SFX.tick(); if (i + 1 < SCENES.length) go(i + 1); else finish(); }
  function update(dt) {
    st += dt; const sc = SCENES[i], lvl = Viz.level(), p = currentPitch();
    if (sc.hear) { if (p || lvl > 0.02) ok += dt; else ok = Math.max(0, ok - dt); if (ok > 0.5 && !fin) { fin = 1.6; said = '¡Se oye! Primer sonido en mucho tiempo…'; PX.react('hit'); } }
    if (sc.calib) {
      if (p && lvl > 0.01) { ok += dt; peak = Math.max(peak, lvl); } else ok = Math.max(0, ok - dt * 0.5);
      if (ok > 1.4 && !fin) { fin = 2.2; said = peak < 0.04 ? 'Eso fue un susurro. Otra vez, que soy un hada, no un murciélago.' : '¡Así! Te oigo perfecto.'; if (peak < 0.04) { ok = 0; fin = 0; } else { PX.react('hit'); } }
    }
    if (fin > 0 && sc.calib !== undefined) { fin -= dt; if (fin <= 0 && ok > 1.4) next(); }
    else if (fin > 0) { fin -= dt; if (fin <= 0) next(); }
  }
  function wrap(s, maxW) { const ws = s.split(' '), out = []; let l = ''; for (const w of ws) { const t2 = l ? l + ' ' + w : w; if (g.measureText(t2).width > maxW && l) { out.push(l); l = w; } else l = t2; } if (l) out.push(l); return out; }
  function btn(b, label, col) { g.fillStyle = col; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, b.h / 2); g.fill(); g.strokeStyle = 'rgba(212,179,94,.6)'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#f4efe0'; g.font = '700 22px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 8); }
  function island(a, col) {   // isla vista desde arriba, gris
    g.save(); g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.moveTo(420, 380); g.bezierCurveTo(430, 250, 600, 210, 700, 250); g.bezierCurveTo(820, 200, 900, 300, 860, 400); g.bezierCurveTo(880, 500, 760, 560, 640, 520); g.bezierCurveTo(520, 580, 400, 500, 420, 380); g.fill(); g.restore();
  }
  function draw() {
    const sc = SCENES[i], fade = Math.min(1, st / 0.8);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sc.bg[0]); gr.addColorStop(1, sc.bg[1]); if (!PX.on() || i === 0 || i === 2) { g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    g.textAlign = 'center';
    if (i === 0 && !bgImg('intro_1_isla.jpg', fade, 0.1)) island(0.5 * fade, '#3a444c');
    if (i === 1 && !(PX.on() && PX.zoneBg())) { island(0.6, '#4a5a60'); g.strokeStyle = 'rgba(160,190,200,.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(560, 330); g.bezierCurveTo(620, 360, 680, 320, 760, 380); g.stroke();
      const open = (st % 3) < 0.6; g.fillStyle = '#c9a552'; g.beginPath(); g.arc(640, 300, 22, 0, 7); g.fill(); g.fillStyle = '#e0bd62'; g.beginPath(); g.moveTo(658, 296); g.lineTo(690, open ? 282 : 296); g.lineTo(690, open ? 312 : 298); g.fill();
      if (open) { g.fillStyle = 'rgba(255,255,255,.5)'; g.font = '700 22px Nunito, system-ui, sans-serif'; g.fillText('…', 720, 300); } }
    if (i === 2) { const okBg = bgImg('intro_3_montes.jpg', fade, 0.15); if (okBg && IMG['intro_casa.png']) { const c = IMG['intro_casa.png'], gl = 0.5 + 0.2 * Math.sin(st * 2); const rg = g.createRadialGradient(640, 470, 10, 640, 470, 190); rg.addColorStop(0, 'rgba(255,205,110,' + gl + ')'); rg.addColorStop(1, 'rgba(255,205,110,0)'); g.fillStyle = rg; g.fillRect(400, 250, 480, 440); g.drawImage(c, 640 - c.width * 0.45, 560 - c.height * 0.9, c.width * 0.9, c.height * 0.9); const fg = g.createLinearGradient(0, 470, 0, 640); fg.addColorStop(0, 'rgba(190,200,205,0)'); fg.addColorStop(0.5, 'rgba(190,200,205,' + (0.16 + 0.08 * Math.sin(st)) + ')'); fg.addColorStop(1, 'rgba(190,200,205,0)'); g.fillStyle = fg; g.fillRect(0, 470, W, 170); } else for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(26,48,56,' + (0.5 + k * 0.08) + ')'; g.beginPath(); g.moveTo(0, 560); for (let x = 0; x <= W; x += 20) g.lineTo(x, 520 - k * 36 - Math.abs(Math.sin(x / 130 + k)) * 120); g.lineTo(W, 560); g.fill(); }
      if (!okBg) { g.fillStyle = '#e0bd62'; g.fillRect(620, 440, 40, 60); g.beginPath(); g.moveTo(610, 440); g.lineTo(640, 410); g.lineTo(670, 440); g.fill(); }
      const r = (st * 0.7) % 1; if (st > 0.8) { g.strokeStyle = 'rgba(224,189,98,' + (0.6 * (1 - r)).toFixed(2) + ')'; g.lineWidth = 4; g.beginPath(); g.arc(640, 450, 30 + r * 140, 0, 7); g.stroke(); }
      if (!okBg) { g.fillStyle = 'rgba(190,200,205,' + (0.15 + 0.1 * Math.sin(st)) + ')'; g.fillRect(0, 470, W, 120); } }
    g.fillStyle = '#f4efe0'; g.font = '800 28px Nunito, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText((i + 1) + '/' + SCENES.length + ' · ' + sc.title, 24, 40);
    if (sc.narr) { g.save(); g.globalAlpha = fade; g.textAlign = 'center'; g.font = 'italic 800 38px Nunito, system-ui, sans-serif'; g.fillStyle = '#f4efe0'; const ls = wrap(sc.narr, 900); ls.forEach((l, k) => g.fillText(l, 640, 140 + k * 48)); g.restore(); }
    const txt = said || sc.say;
    if (txt) {   // viñeta del hada
      g.font = '800 26px Nunito, system-ui, sans-serif'; const ls = wrap(txt, 620), h = ls.length * 34 + 30, x = 330, y = 90;
      g.fillStyle = '#f4efe0'; g.strokeStyle = '#4f9d84'; g.lineWidth = 3.5; g.beginPath(); g.roundRect(x, y, 660, h, 20); g.moveTo(560, y + h - 2); g.lineTo(600, y + h + 36); g.lineTo(620, y + h - 2); g.fill(); g.stroke();
      g.fillStyle = '#f4efe0'; g.fillRect(563, y + h - 4, 55, 6);
      g.fillStyle = '#1b2a36'; g.textAlign = 'center'; ls.forEach((l, k) => g.fillText(l, 660, y + 38 + k * 34));
      g.fillStyle = '#4f9d84'; g.font = '800 18px Nunito, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('Lena', x + 16, y - 8);
    }
    if (sc.hear || sc.calib) {   // medidor de sonido
      const v = Math.min(1, Math.sqrt(Viz.level()) * 2.2); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(440, 690, 400, 14); g.fillStyle = v > 0.95 ? '#ff5252' : '#7fd8be'; g.fillRect(440, 690, 400 * v, 14);
      if (sc.calib) { g.fillStyle = '#7fd8be'; g.fillRect(440, 674, 400 * Math.min(1, ok / 1.4), 8); }
      g.fillStyle = '#c9d6dc'; g.font = '700 16px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(micOn ? 'Toca una nota larga' : 'Toca la pantalla para activar el micrófono', 640, 668);
    }
    btn(SKIP, 'Saltar ⏭', 'rgba(58,74,86,.85)');
    if (!fin && (!(sc.hear || sc.calib) || st > 12 || (micTried && !micOn))) btn(NEXT, 'Seguir ➡', 'rgba(47,111,112,.92)');
    FX.draw(g);
  }
  function click(p) {
    if (hit(SKIP, p)) { SFX.tick(); finish(); return; }
    const sc = SCENES[i];
    if (!fin && (!(sc.hear || sc.calib) || st > 12 || (micTried && !micOn)) && hit(NEXT, p)) next();
  }
  return { begin, update, draw, click, seen };
})();
