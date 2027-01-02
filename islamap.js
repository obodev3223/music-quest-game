// Mapa de la isla (menú de niveles): islas flotantes de CraftPix (assets/mapa, no incluido en el repo público).
// La zona actual (hasta 8 niveles, ver zonas.js) se ve a color y las demás, grises y con niebla. Si faltan las imágenes, el menú usa islas sencillas.
const IslaMap = (function () {
  const IMG = {}; let loaded = 0;
  const NAMES = []; for (let k = 1; k <= 11; k++) NAMES.push('isla_' + k); NAMES.push('casa', 'cristal', 'cueva');
  NAMES.forEach(n => { const im = new Image(); im.onload = () => { IMG[n] = im; loaded++; }; im.src = 'assets/mapa/' + n + '.png'; });
  const ISLES = [1, 3, 2, 5, 4, 7, 6, 8];
  const LV = 8;
  function page(sel) {   // niveles que se ven a la vez: los de la misma zona, de 8 en 8 como mucho
    const z = LEVELS[sel].zone, first = LEVELS.findIndex(l => l.zone === z), base = first + Math.floor((sel - first) / LV) * LV;
    let count = 0; while (count < LV && LEVELS[base + count] && LEVELS[base + count].zone === z) count++;
    return { z, base, count };
  }
  function pos(k) { return { x: 215 + k * 128, y: 410 + Math.sin(k * 0.95 + 0.6) * 58 + (k % 2 ? 8 : -6) }; }
  function ready() { return loaded >= NAMES.length; }
  function draw(pp, sel, pads, pr, N, unlockedFn) {
    const { z, base, count } = page(sel), start = base === 0;
    // cielo de la sección
    g.save(); const sky = g.createLinearGradient(0, 225, 0, 590); sky.addColorStop(0, 'rgba(120,190,230,.0)'); sky.addColorStop(0.5, 'rgba(120,190,230,.16)'); sky.addColorStop(1, 'rgba(120,190,230,0)'); g.fillStyle = sky; g.fillRect(0, 225, W, 365); g.restore();
    // islas lejanas grises (siguiente zona) con niebla
    for (let k = 0; k < 3; k++) { const im = IMG['isla_' + [9, 10, 11][k]]; g.save(); g.globalAlpha = 0.33; g.drawImage(im, 1050 + k * 70 - 30, 250 + k * 55 + Math.sin(t * 0.6 + k) * 4, im.width * 0.45, im.height * 0.45); g.restore(); }
    // casa del pueblo (inicio del camino)
    if (start) { const c = IMG.casa; g.drawImage(c, 28, 300 + Math.sin(t) * 3, c.width * 0.62, c.height * 0.62); txt('Aeloria', 84, 428, 18, 800, '#f4efe0'); }
    // senda de puntos entre islas
    g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(244,239,224,.6)'; g.lineWidth = 3; g.setLineDash([2, 12]); g.beginPath();
    if (start) g.moveTo(110, 410); for (let k = 0; k < count; k++) { const q = pos(k); k === 0 && !start ? g.moveTo(q.x, q.y) : g.lineTo(q.x, q.y); } g.stroke(); g.restore();
    // islas de nivel
    for (let k = 0; k < count; k++) {
      const i = base + k;
      const q = pos(k), ok = unlockedFn(i), res = pr[i], done = !!(res && res.stars >= 1), cur = i === sel;
      const im = IMG['isla_' + ISLES[k]], sc = (cur ? 0.52 : 0.44) * (ok ? 1 : 0.9), w = im.width * sc, h = im.height * sc, bob = Math.sin(t * 1.2 + k * 1.3) * (cur ? 5 : 3);
      g.save(); g.translate(q.x, q.y + bob);
      g.fillStyle = 'rgba(0,30,50,.25)'; g.beginPath(); g.ellipse(0, h * 0.62, w * 0.35, 9, 0, 0, 7); g.fill();
      g.globalAlpha = ok ? 1 : 0.5; g.drawImage(im, -w / 2, -h * 0.55, w, h);
      if (done) { g.globalAlpha = 1; g.fillStyle = 'rgba(255,215,100,.0)'; }
      g.globalAlpha = 1;
      // placa con el número / candado / estrellas
      g.fillStyle = cur ? '#e0bd62' : ok ? (done ? '#7fd8be' : '#f4efe0') : '#7a8790'; g.beginPath(); g.arc(0, -h * 0.28, cur ? 24 : 20, 0, 7); g.fill();
      g.strokeStyle = 'rgba(20,30,40,.7)'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#1b2a36'; g.textAlign = 'center'; g.font = '800 ' + (cur ? 26 : 22) + 'px Nunito, system-ui, sans-serif'; g.fillText(ok ? String(LEVELS[i].n) : '🔒', 0, -h * 0.28 + (cur ? 9 : 8));
      if (res && res.stars) { g.font = '16px Nunito, system-ui, sans-serif'; g.fillText('⭐'.repeat(res.stars), 0, h * 0.5); }
      g.restore();
      pads.push({ i, x: q.x, y: q.y - h * 0.2, r: Math.max(38, w * 0.35) });
      if (cur) { g.save(); g.strokeStyle = 'rgba(224,189,98,' + (0.5 + 0.3 * Math.sin(t * 4)).toFixed(2) + ')'; g.lineWidth = 4; g.beginPath(); g.arc(q.x, q.y + bob - h * 0.28, 32 + Math.sin(t * 4) * 2, 0, 7); g.stroke(); g.restore(); }
    }
    // niebla gris sobre las zonas aún cerradas y nombre de la zona
    const fg = g.createRadialGradient(1260, 400, 20, 1260, 400, 300); fg.addColorStop(0, 'rgba(150,165,175,.4)'); fg.addColorStop(1, 'rgba(150,165,175,0)'); g.fillStyle = fg; g.fillRect(900, 225, W - 900, 365);
    txt(z === 0 ? 'Tutorial' : z === ZONA_EXTRA ? 'Más canciones' : 'Zona ' + z + ' · ' + ZONAS[z].name, 640, 296, 22, 800, '#e8d9b0');
  }
  function lena(sel) {   // posición del hada sobre el nivel seleccionado
    const q = pos(sel - page(sel).base); return [q.x, q.y - 58, 104];
  }
  return { ready, draw, lena, page };
})();
