// Capa gráfica PixiJS (WebGL) bajo el canvas 2D: fondo sobrio, rayos de luz, motas, panel del pentagrama,
// zona de acierto luminosa y destellos al acertar. Si WebGL o PixiJS fallan, el juego sigue con el fondo 2D.
const PX = (function () {
  const W = 1280, H = 720;
  let app = null, ready = false, want = false, shown = false, T = 0;
  let lenaT = 0, lenaPos = null, lenaOn = false, mapaT = 0, introBg = false, bgColor = null, bgGray = null, zoneK = 0, flyers = [], growK = 0, scene = null, playing = false, cast, actors = {}, actorState = '', rays, motes = [], fx, zoneSpr, zoneCol = 0, lineSpr, coreSpr, brackets, glints = [], sparks = [], lastBeat = -99, zoneT = 0, panel, pool = [], live = [], rings = [], soft, ring, zoneInfo = {};
  function ctex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return PIXI.Texture.from(c); }
  function background(c) {
    const sky = c.createLinearGradient(0, 0, 0, H * 0.8); sky.addColorStop(0, '#0a1420'); sky.addColorStop(0.55, '#16293a'); sky.addColorStop(1, '#2f4d62');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const mg = c.createRadialGradient(1260, -30, 4, 1260, -30, 420); mg.addColorStop(0, 'rgba(232,217,176,.55)'); mg.addColorStop(0.15, 'rgba(232,217,176,.18)'); mg.addColorStop(1, 'rgba(232,217,176,0)');
    c.fillStyle = mg; c.fillRect(700, 0, 580, 420);   // luz de luna desde la esquina superior derecha
    for (let i = 0; i < 90; i++) { const x = (i * 337) % W, y = (i * 151) % 330, r = (i % 7 === 0) ? 1.4 : 0.8; c.fillStyle = 'rgba(230,236,245,' + (0.15 + (i % 5) * 0.08) + ')'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    const hill = (y0, a1, f1, a2, f2, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 16) c.lineTo(x, y0 - Math.sin(x / f1) * a1 - Math.sin(x / f2 + 1.3) * a2); c.lineTo(W, H); c.fill(); };
    hill(520, 26, 210, 12, 77, '#22404a'); hill(560, 18, 150, 10, 61, '#1a3338'); hill(610, 14, 120, 8, 47, '#12262b');
    const mist = c.createLinearGradient(0, 470, 0, 600); mist.addColorStop(0, 'rgba(180,200,210,0)'); mist.addColorStop(0.5, 'rgba(180,200,210,.10)'); mist.addColorStop(1, 'rgba(180,200,210,0)');
    c.fillStyle = mist; c.fillRect(0, 470, W, 130);
  }
  async function init() {
    if (!window.PIXI) return;
    try {
      app = new PIXI.Application();
      await app.init({ width: W, height: H, background: '#0a1420', antialias: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: false, preference: 'webgl' });
    } catch (e) { console.warn('PixiJS no disponible', e); app = null; return; }
    const cv = app.canvas; cv.id = 'px'; cv.style.display = 'none'; document.body.insertBefore(cv, document.getElementById('c'));
    soft = ctex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
    ring = ctex(128, 128, (c) => { c.strokeStyle = '#fff'; c.lineWidth = 5; c.shadowColor = '#fff'; c.shadowBlur = 10; c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke(); });
    const st = app.stage;
    st.addChild(new PIXI.Sprite(ctex(W, H, background)));
    rays = new PIXI.Container(); rays.blendMode = 'add'; rays.position.set(1260, -30); st.addChild(rays);
    const rayTex = ctex(1100, 120, (c, w, h) => { c.filter = 'blur(10px)'; const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(0, h / 2 - 3); c.lineTo(w, h / 2 - 44); c.lineTo(w, h / 2 + 44); c.lineTo(0, h / 2 + 3); c.fill(); });   // rayo ya difuminado (sin filtros en tiempo real)
    for (let i = 0; i < 6; i++) { const r = new PIXI.Sprite(rayTex); r.anchor.set(0, 0.5); r.tint = 0xe8d9b0; r.baseRot = 2.2 + i * 0.13; r.scale.y = 0.6 + (i % 3) * 0.45; r.ph = i * 1.7; rays.addChild(r); }
    const mc = new PIXI.Container(); mc.blendMode = 'add'; st.addChild(mc);
    for (let i = 0; i < 46; i++) { const s = new PIXI.Sprite(soft); s.anchor.set(0.5); s.tint = i % 3 ? 0xe8d9b0 : 0x9fd8c8; s.x = Math.random() * W; s.y = Math.random() * H;
      s.sc = 0.08 + Math.random() * 0.22; s.vy = -(4 + Math.random() * 12); s.ph = Math.random() * 6.28; s.f = 0.6 + Math.random() * 1.4; mc.addChild(s); motes.push(s); }
    panel = new PIXI.Graphics(); st.addChild(panel);
    panel.roundRect(130, 146, 1110, 274, 22).fill({ color: 0x0a1622, alpha: 0.62 }).stroke({ color: 0xd4b35e, alpha: 0.28, width: 1.5 });
    panel.roundRect(140, 152, 1090, 2, 1).fill({ color: 0xffffff, alpha: 0.06 });
    const band = (w, h) => ctex(w, h, (c) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-in'; const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.2, '#000'); v.addColorStop(0.8, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(0, 0, w, h); });
    // El foco: halo ancho + columna de luz central + marcos en las esquinas + brillos en las 5 líneas + chispas que suben
    zoneSpr = new PIXI.Sprite(band(140, 300)); zoneSpr.blendMode = 'add'; st.addChild(zoneSpr);
    coreSpr = new PIXI.Sprite(band(20, 300)); coreSpr.blendMode = 'add'; coreSpr.anchor.set(0.5, 0); st.addChild(coreSpr);
    for (let i = 0; i < 5; i++) { const gl = new PIXI.Sprite(soft); gl.anchor.set(0.5); gl.blendMode = 'add'; st.addChild(gl); glints.push(gl); }
    brackets = new PIXI.Graphics(); brackets.blendMode = 'add'; st.addChild(brackets);
    for (let i = 0; i < 26; i++) { const sp = new PIXI.Sprite(soft); sp.anchor.set(0.5); sp.blendMode = 'add'; sp.u = Math.random(); sp.k = Math.random(); sp.sp = 0.25 + Math.random() * 0.5; sp.sc = 0.06 + Math.random() * 0.12; st.addChild(sp); sparks.push(sp); }
    lineSpr = new PIXI.Sprite(soft); lineSpr.anchor.set(0.5); lineSpr.blendMode = 'add'; st.addChild(lineSpr);
    cast = new PIXI.Container(); st.addChild(cast);
    fx = new PIXI.Container(); fx.blendMode = 'add'; st.addChild(fx);
    st.addChild(new PIXI.Sprite(ctex(W, H, (c) => { const gr = c.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); })));
    app.ticker.add((tk) => tick(Math.min(0.05, tk.deltaMS / 1000)));
    ready = true; apply(); loadCast();
  }
  // Reparto con sprites (héroe, hada, monstruo de la zona). Si no hay atlas, no se muestra y Lena se dibuja en 2D (messages.js).
  async function loadZoneBg() {   // fondo de la zona: gris al principio y a color según el progreso (zoneK 0..1)
    try {
      const [gr, co] = await Promise.all([PIXI.Assets.load('assets/fondos/fondo_aguas_gris.jpg'), PIXI.Assets.load('assets/fondos/fondo_aguas.jpg')]);
      bgGray = new PIXI.Sprite(gr); bgColor = new PIXI.Sprite(co);
      [bgGray, bgColor].forEach((b, i) => { b.width = W; b.height = H; b.visible = false; app.stage.addChildAt(b, 1 + i); });
      const shade = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x07121c, alpha: 0.38 }); shade.visible = false; app.stage.addChildAt(shade, 3); bgColor.shade = shade;
    } catch (e) { console.warn('Sin fondo de zona', e); }
  }
  async function loadCast() {
    loadZoneBg();
    if (typeof SPR === 'undefined' || !(await SPR.load(['heroe', 'companera', 'monstruo_zona1']))) return;
    const put = (k, role, h, x, y, flip) => { const a = SPR.actor(role, h); if (!a) return; a.sprite.position.set(x, y); a.flip(flip); a.baseY = y; a.sprite.visible = false; cast.addChild(a.sprite); actors[k] = a; };
    put('heroe', 'heroe', 190, 1185, 712, false); put('monstruo', 'monstruo_zona1', 140, 270, 712, true); put('hada', 'companera', 100, 90, 520, false);
  }
  const POS = { heroe: [1170, 600], monstruo: [270, 610] };
  function fly(x, y, to, tint, n) {   // chispas de energía que viajan al héroe (acierto) o al monstruo (fallo)
    for (let i = 0; i < n; i++) { const p = new PIXI.Sprite(soft); p.anchor.set(0.5); p.tint = i % 3 ? tint : 0xffffff;
      Object.assign(p, { x0: x, y0: y, x1: POS[to][0], y1: POS[to][1], k: -Math.random() * 0.35, dur: 0.7 + Math.random() * 0.35, arc: (Math.random() - 0.5) * 220, s0: 0.14 + Math.random() * 0.16 }); p.alpha = 0; fx.addChild(p); flyers.push(p); }
  }
  function react(kind) {   // 'hit' | 'miss' | 'win' | 'lose': el héroe, el monstruo y el hada reaccionan
    const h = actors.heroe, m = actors.monstruo, f = actors.hada; if (!h) return;
    if (kind === 'hit') { h.play('attack'); m && m.play('hurt'); f && f.play('taunt'); }
    else if (kind === 'miss') { fly(330, 300, 'monstruo', 0xd9776f, 10); h.play('hurt'); m && m.play('taunt'); f && f.play('hurt'); }
    else if (kind === 'win') { h.play('taunt'); m && m.play('die', true); f && f.play('taunt'); }
    else if (kind === 'lose') { h.play('die', true); m && m.play('taunt'); f && f.play('hurt'); }
    else if (kind === 'gem') { h.play('taunt'); f && f.play('taunt'); }
    else if (kind === 'reset') for (const k in actors) actors[k].play('idle');
  }
  function apply() { if (!ready || shown === want) return; shown = want; app.canvas.style.display = want ? 'block' : 'none'; if (want) app.ticker.start(); else app.ticker.stop(); }
  function tick(dt) {
    T += dt;
    if (bgColor) { const on = playing || introBg; bgGray.visible = bgColor.visible = bgColor.shade.visible = on; bgColor.alpha = zoneK; }
    for (const k in actors) { const a = actors[k]; a.update(dt); if (k === 'heroe') { if (a.flash > 0) a.flash -= dt; a.sprite.tint = a.flash > 0 ? (Math.floor(T * 14) % 2 ? 0xcaa6ff : 0xffffff) : 0xffffff; } if (k === 'monstruo' && !scene) { a.mult = 1 + 0.9 * growK; a.sprite.scale.set(a.base * a.mult * (a.sprite.scale.x < 0 ? -1 : 1), a.base * a.mult); a.sprite.tint = growK > 0.66 ? 0xffb0a0 : growK > 0.33 ? 0xffd8cc : 0xffffff; } const sp = scene && scene[k]; if (sp) { a.sprite.x = sp[0]; a.baseY = sp[1]; a.sprite.scale.set(sp[2] / a.def.frameHeight * (a.sprite.scale.x < 0 ? -1 : 1), sp[2] / a.def.frameHeight); } a.sprite.y = a.baseY + (k === 'hada' ? Math.sin(T * 2.2) * 8 : 0); if (a.mapT > 0) a.mapT -= dt; a.sprite.visible = playing || !!sp || (k === 'heroe' && mapaT > 0) || (k === 'hada' && a.mapT > 0); if (k === 'hada' && !sp && !(a.mapT > 0) && a.onMap) { a.onMap = false; a.sprite.x = 90; a.baseY = 520; a.sprite.scale.set(a.base); } if (k === 'heroe' && !sp && mapaT <= 0 && a.onMap) { a.onMap = false; a.sprite.x = 1185; a.baseY = 712; a.sprite.scale.set(a.base); } }
    mapaT = Math.max(0, mapaT - dt);
    { const f = actors.hada; if (f) { if (lenaT > 0 && playing) { lenaT -= dt; lenaOn = true; f.sprite.x = lenaPos[0]; f.baseY = lenaPos[1]; f.sprite.scale.set(lenaPos[2] / f.def.frameHeight); f.sprite.visible = true; } else if (lenaOn) { lenaOn = false; f.sprite.x = 90; f.baseY = 520; f.sprite.scale.set(f.base); } } }
    rays.children.forEach((r, i) => { r.rotation = r.baseRot + Math.sin(T * 0.12 + r.ph) * 0.05; r.alpha = 0.035 + 0.025 * Math.sin(T * 0.4 + r.ph); });
    for (const s of motes) { s.y += s.vy * dt; s.x += Math.sin(T * 0.5 + s.ph) * 6 * dt; if (s.y < -20) { s.y = H + 20; s.x = Math.random() * W; }
      s.alpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(T * s.f + s.ph)); s.scale.set(s.sc); }
    const z = zoneInfo, target = z.good ? 0x7fd8be : z.near ? 0xd4b35e : 0xe8d9b0, base = z.good ? 0.34 : z.near ? 0.24 : z.inZone ? 0.17 : 0.1, lev = z.good ? 1 : z.near ? 0.75 : z.inZone ? 0.55 : 0.3;
    zoneSpr.visible = coreSpr.visible = brackets.visible = !!z.reading; lineSpr.visible = !!z.rhythm;
    glints.forEach(x => x.visible = !!z.reading); sparks.forEach(x => x.visible = !!z.reading);
    if (z.reading) {
      zoneT += dt; const y0 = z.y0, y1 = z.y1, cx = (z.x0 + z.x1) / 2, w = z.x1 - z.x0, bf = z.beat - Math.floor(z.beat), pulse = Math.pow(1 - bf, 3), breathe = 0.5 + 0.5 * Math.sin(T * 2.4);
      zoneSpr.position.set(z.x0 - w * 0.25, y0 - 20); zoneSpr.width = w * 1.5; zoneSpr.height = y1 - y0 + 40; zoneSpr.tint = target;
      zoneSpr.alpha += (base + 0.05 * breathe + 0.12 * pulse * lev - zoneSpr.alpha) * Math.min(1, dt * 10);
      coreSpr.position.set(cx, y0 - 10); coreSpr.height = y1 - y0 + 20; coreSpr.width = 10 + 14 * pulse + (z.good ? 8 : 0); coreSpr.tint = z.good ? 0xe6fff5 : target; coreSpr.alpha = Math.min(1, (0.25 + 0.5 * lev) * (0.7 + 0.5 * pulse));
      z.lines.forEach((ly, i) => { const gl = glints[i]; gl.position.set(cx, ly); gl.width = w * 1.3 * (1 + 0.12 * pulse); gl.height = 22 + 10 * pulse; gl.tint = target; gl.alpha = (0.28 + 0.4 * lev) * (0.75 + 0.25 * pulse); });
      // marcos de esquina (se redibujan solo si cambian la zona o el color)
      const key = z.x0 + '|' + y0 + '|' + y1 + '|' + w;
      if (brackets.key !== key) { brackets.key = key; brackets.clear(); const L = 26, r = 12;
        for (const [sx, sy, px, py] of [[z.x0, y0, 1, 1], [z.x1, y0, -1, 1], [z.x0, y1, 1, -1], [z.x1, y1, -1, -1]]) { brackets.moveTo(sx, sy + py * L).lineTo(sx, sy + py * r).quadraticCurveTo(sx, sy, sx + px * r, sy).lineTo(sx + px * L, sy); }
        brackets.stroke({ color: 0xffffff, width: 3.5, cap: 'round', join: 'round' }); }
      brackets.tint = z.good ? 0x9fffe0 : z.near ? 0xe6c46a : 0xd4b35e; brackets.alpha = 0.45 + 0.4 * lev * (0.7 + 0.3 * breathe) + 0.15 * pulse;
      // chispas que suben por la columna de luz (más y más vivas cuanto mejor se toca)
      sparks.forEach((sp, i) => { sp.k = (sp.k + dt * sp.sp * (0.6 + lev)) % 1; sp.position.set(cx + Math.sin(sp.u * 40 + T * 1.3) * w * 0.42 * (0.4 + sp.u), y1 + 10 - sp.k * (y1 - y0 + 20)); sp.tint = i % 3 ? target : 0xffffff; sp.scale.set(sp.sc * (0.7 + lev)); sp.alpha = Math.sin(sp.k * Math.PI) * (0.25 + 0.6 * lev) * (i / sparks.length < lev + 0.15 ? 1 : 0); });
      // onda de luz en cada pulso del metrónomo
      const fb = Math.floor(z.beat); if (fb !== lastBeat) { if (lastBeat > -99 && z.beat >= 0) addRing(ring, cx, (y0 + y1) / 2, 0.5, 1.5 + lev * 0.8, 0.7, 0.18 + 0.22 * lev, target); lastBeat = fb; }
    } else lastBeat = -99;
    if (z.rhythm) { lineSpr.position.set(z.lineX, 283); lineSpr.width = 70; lineSpr.height = 360; lineSpr.tint = target; lineSpr.alpha = base * 2; }
    for (const p of flyers) { p.k += dt / p.dur; const k = Math.max(0, p.k), e = k * k * (3 - 2 * k); p.x = p.x0 + (p.x1 - p.x0) * e + Math.sin(k * Math.PI) * p.arc * 0.4; p.y = p.y0 + (p.y1 - p.y0) * e - Math.sin(k * Math.PI) * 90; p.alpha = p.k < 0 ? 0 : Math.sin(Math.min(1, k) * Math.PI) * 0.95; p.scale.set(p.s0 * (1.2 - 0.5 * k)); }
    for (const p of flyers.filter(p => p.k >= 1)) { fx.removeChild(p); p.destroy(); } flyers = flyers.filter(p => p.k < 1);
    for (const p of live) { p.age += dt; p.vy += 60 * dt; p.vx *= 0.97; p.vy *= 0.97; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.age / p.life; p.alpha = k; p.scale.set(p.s0 * (0.4 + 0.6 * k)); }
    for (const p of live.filter(p => p.age >= p.life)) { fx.removeChild(p); pool.push(p); } live = live.filter(p => p.age < p.life);
    for (const r of rings) { r.age += dt; const k = r.age / r.life; r.scale.set(r.s0 + k * r.grow); r.alpha = (1 - k) * r.a0; }
    for (const r of rings.filter(r => r.age >= r.life)) { fx.removeChild(r); r.destroy(); } rings = rings.filter(r => r.age < r.life);
  }
  function addRing(tex, x, y, s0, grow, life, a0, tint) { const r = new PIXI.Sprite(tex); r.anchor.set(0.5); r.position.set(x, y); r.tint = tint; Object.assign(r, { age: 0, life, s0, grow, a0 }); r.scale.set(s0); fx.addChild(r); rings.push(r); }
  return {
    init, background, ready: () => ready, react, lena(l) { lenaPos = l; lenaT = 0.2; }, mapa(l) { if (!actors.heroe || !l) return; mapaT = 0.2; const a = actors.heroe; if (!a.onMap) { a.sprite.x = l[0]; a.baseY = l[1]; a.onMap = true; } a.sprite.x += (l[0] - a.sprite.x) * 0.15; a.baseY += (l[1] - a.baseY) * 0.15; a.sprite.scale.set(l[2] / a.def.frameHeight); const f = actors.hada; if (f) { if (!f.onMap) { f.sprite.x = l[0] - 70; f.baseY = l[1] - 70; f.onMap = true; } f.sprite.x += (l[0] - 70 - f.sprite.x) * 0.1; f.baseY += (l[1] - 70 - f.baseY) * 0.1; f.sprite.scale.set(52 / f.def.frameHeight); f.sprite.visible = true; f.mapT = 0.2; } }, zoneBg: () => !!bgGray, introBg(v) { introBg = !!v; }, colorZone(k) { zoneK = Math.max(0, Math.min(1, k)); }, grow(v) { growK += (Math.max(0, Math.min(1, v)) - growK) * 0.08; }, scene(c) { scene = c; }, hasFairy: () => playing && !!actors.hada,
    on: () => ready && want,
    show(v, mode) { want = !!v; if (ready) { const pl = mode === 'play'; panel.visible = pl; playing = pl; if (!pl) zoneInfo = {}; } apply(); },
    zone(info) { zoneInfo = info || {}; },
    hit(x, y, perfect, hard) {
      if (!ready) return false;
      react('hit'); fly(x, y, 'heroe', hard ? 0xb98cff : perfect ? 0x7fd8be : 0xe8d9b0, hard ? 30 : 12); if (hard && actors.heroe) actors.heroe.flash = 0.8;
      const tint = hard ? 0xb98cff : perfect ? 0x7fd8be : 0xe8d9b0;
      addRing(soft, x, y, 1.2, 2.2, 0.45, 0.9, tint);      // destello
      addRing(ring, x, y, 0.25, 0.9, 0.55, 0.8, tint);     // onda
      for (let i = 0; i < 22; i++) { const p = pool.pop() || Object.assign(new PIXI.Sprite(soft), {}); p.anchor.set(0.5); const a = Math.random() * 6.283, v = 90 + Math.random() * 240;
        Object.assign(p, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, age: 0, life: 0.5 + Math.random() * 0.5, s0: 0.12 + Math.random() * 0.18 }); p.position.set(x, y); p.tint = i % 4 ? tint : 0xffffff; fx.addChild(p); live.push(p); }
      return true;
    }
  };
})();
PX.init();
