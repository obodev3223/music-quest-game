// Perfil de alumno: avatar ilustrado, instrumento, título, medallas, logros y estadísticas.
const AVATARS = [   // un mismo joven mago en 12 colores (el color de fondo y del aro distingue cada perfil)
  { id: 'duck', e: '🧙', c: '#5b44b8' }, { id: 'frog', e: '🧙', c: '#26a69a' }, { id: 'fox', e: '🧙', c: '#ef5350' }, { id: 'panda', e: '🧙', c: '#ffb300' }, { id: 'tiger', e: '🧙', c: '#66bb6a' }, { id: 'owl', e: '🧙', c: '#42a5f5' }, { id: 'octo', e: '🧙', c: '#ec407a' }, { id: 'unicorn', e: '🧙', c: '#ff7043' }, { id: 'rabbit', e: '🧙', c: '#8d6e63' }, { id: 'monkey', e: '🧙', c: '#78909c' }, { id: 'penguin', e: '🧙', c: '#d4e157' }, { id: 'turtle', e: '🧙', c: '#ab47bc' },
];
// Instrumentos ilustrados. Por ahora el juego se toca con oboe; el instrumento queda guardado como dato del perfil.
const INSTR = [
  { id: 'oboe', n: 'Oboe', c: '#546e7a', draw: 'oboe' }, { id: 'sax', n: 'Saxofón', e: '🎷', c: '#ffb300' }, { id: 'trumpet', n: 'Trompeta', e: '🎺', c: '#ff8f00' },
  { id: 'violin', n: 'Violín', e: '🎻', c: '#8d6e63' }, { id: 'guitar', n: 'Guitarra', e: '🎸', c: '#ef5350' }, { id: 'piano', n: 'Piano', e: '🎹', c: '#7e57c2' },
  { id: 'drums', n: 'Batería', e: '🥁', c: '#26a69a' },
];
const instrOf = id => INSTR.find(i => i.id === id) || INSTR[0];
const newName = document.getElementById('newName');
let draft = { avatar: 'duck', instrument: 'oboe' }, createMsg = '', createBtns = [];
function drawOboeIcon(cx, cy, r) {   // oboe dibujado: cuerpo oscuro, llaves doradas, pabellón y lengüeta
  g.save(); g.translate(cx, cy); g.rotate(-Math.PI / 4);
  const L2 = r * 1.5, w = r * 0.2;
  g.fillStyle = '#d7a86e'; g.beginPath(); g.roundRect(-r * 0.04, -L2 / 2 - r * 0.34, r * 0.08, r * 0.38, 2); g.fill();   // lengüeta
  g.fillStyle = '#212121'; g.beginPath(); g.roundRect(-w / 2, -L2 / 2, w, L2, w / 2); g.fill();                         // cuerpo
  g.beginPath(); g.moveTo(-w / 2, L2 / 2 - r * 0.25); g.lineTo(-w * 1.15, L2 / 2 + r * 0.12); g.lineTo(w * 1.15, L2 / 2 + r * 0.12); g.lineTo(w / 2, L2 / 2 - r * 0.25); g.fill(); // pabellón
  g.fillStyle = '#ffd54f';
  for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(0, -L2 / 2 + r * 0.3 + i * r * 0.25, w * 0.42, 0, 7); g.fill(); }
  g.fillRect(w * 0.45, -L2 / 2 + r * 0.45, w * 0.35, r * 0.7);
  g.restore();
}
function instrCircle(cx, cy, r, ins, ring) {
  g.fillStyle = ins.c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  if (ring) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); }
  if (ins.draw === 'oboe') drawOboeIcon(cx, cy, r * 1.05);
  else { g.font = Math.round(r * 1.1) + 'px Nunito, system-ui, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(ins.e, cx, cy + r * 0.38); }
}
const recentStudent = () => Object.keys(db().students).sort((a, b) => (db().students[b].lastPlayed || 0) - (db().students[a].lastPlayed || 0))[0] || '';
function setInstrument(id) { if (!student) return; touchProfile(); const d = db(); d.students[student].instrument = id; saveDb(d); }
let renaming = false;
function openCreate(rename) {
  renaming = !!rename; draft = { avatar: rename ? avatarOf(student).id : AVATARS[Math.floor(Math.random() * AVATARS.length)].id, instrument: 'oboe' }; createMsg = '';
  newName.value = rename ? student : ''; newName.style.display = 'block'; who.style.display = 'none'; state = 'create';
  setTimeout(() => { newName.focus(); newName.select(); }, 50);
}
function finishCreate() {
  const name = newName.value.trim();
  if (!name) { createMsg = 'Escribe tu nombre para continuar'; newName.focus(); return; }
  if (renaming) {
    if (name !== student && db().students[name]) { createMsg = 'Ese nombre ya existe'; return; }
    { const d = db(); d.students[name] = d.students[student]; if (name !== student) delete d.students[student]; d.students[name].avatar = draft.avatar; d.last = name; saveDb(d); student = name; whoIn.value = name; loadedFor = name; refreshList(); }
    newName.style.display = 'none'; renaming = false; state = 'profile'; return;
  }
  if (db().students[name]) { createMsg = 'Ya hay un mago con ese nombre'; return; }
  newName.style.display = 'none'; student = name; whoIn.value = name;
  const d = db(); d.students[name] = { levels: {}, avatar: draft.avatar, instrument: 'oboe', created: Date.now(), lastPlayed: Date.now() }; d.last = name; saveDb(d);
  loadStudent(); sessionSecs = 0; refreshList(); state = 'menu';
}
const WZ = {};   // retratos del mago ya coloreados (uno por color)
function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function rgbHsl(r, g2, b) { r /= 255; g2 /= 255; b /= 255; const mx = Math.max(r, g2, b), mn = Math.min(r, g2, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g2 - b) / d + 6) % 6 : mx === g2 ? (b - r) / d + 2 : (r - g2) / d + 4; h *= 60; } return [h, s, l]; }
function hslRgb(h, s, l) { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2; const [r, g2, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return [(r + m) * 255, (g2 + m) * 255, (b + m) * 255]; }
function wizardImg(col) {   // sombrero y cinta del mago en el color del perfil (sin ctx.filter, para que funcione en iPad)
  if (WZ[col]) return WZ[col];
  if (!(typeof LOGO !== 'undefined' && LOGO.complete && LOGO.naturalWidth)) return null;
  const s = LOGO.naturalWidth / 520, S = Math.round(142 * s), cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c2 = cv.getContext('2d'); c2.drawImage(LOGO, 378 * s, 100 * s, 142 * s, 142 * s, 0, 0, S, S);
  const im = c2.getImageData(0, 0, S, S), d = im.data, th = rgbHsl(...hexRgb(col))[0];
  for (let y = 0; y < S * 0.52; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4; if (d[i + 3] < 20) continue;
    const [h, sa, l] = rgbHsl(d[i], d[i + 1], d[i + 2]);
    let out = null;
    if (sa > 0.45 && h > 20 && h < 60 && l > 0.3) out = hslRgb(th, Math.min(1, sa + 0.1), l);                // cinta dorada
    else if (sa < 0.3 && l < 0.4 && y < S * 0.46) out = hslRgb(th, 0.5, Math.min(0.42, l * 1.25 + 0.06));    // cuerpo del sombrero
    if (out) { d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; }
  }
  c2.putImageData(im, 0, 0); return WZ[col] = cv;
}
function wizardPortrait(cx, cy, r, ring, col) {   // retrato del joven mago (recorte del logo); si no carga, un emoji
  g.save(); g.fillStyle = '#2a2262'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  const im = wizardImg(col || '#5b44b8');
  if (im) { g.beginPath(); g.arc(cx, cy, r - 2, 0, 7); g.clip(); g.drawImage(im, cx - r, cy - r, r * 2, r * 2); }
  else { g.font = Math.round(r * 1.1) + 'px Nunito, system-ui, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('🧙', cx, cy + r * 0.38); }
  g.restore(); g.strokeStyle = col || '#fff'; g.lineWidth = ring ? 7 : 4; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
}
function drawCreate() {
  createBtns = [];
  g.fillStyle = 'rgba(30,24,70,.86)'; g.beginPath(); g.roundRect(240, 40, 800, 640, 24); g.fill();
  g.strokeStyle = 'rgba(127,232,204,.4)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#ffe9b8'; g.textAlign = 'center'; g.font = 'bold 44px Nunito, system-ui, sans-serif'; g.fillText(renaming ? '✏ Cambia tu nombre' : '✨ ¡Cuéntale a Lena quién eres!', W / 2, 90);
  g.font = '22px Nunito, system-ui, sans-serif'; g.fillStyle = '#c8c2b0'; g.fillText('¿Cómo te llamas, Músico?', W / 2, 200);
  // el campo de nombre (HTML) queda sobre el hueco y=112..166
  wizardPortrait(W / 2, 310, 80, true, AVATARS.find(x => x.id === draft.avatar).c);
  g.fillStyle = '#fff'; g.font = 'bold 20px Nunito, system-ui, sans-serif'; g.fillText('Color de tu mago', W / 2, 432);
  AVATARS.forEach((a, i) => { const cx = W / 2 - 6 * 50 + 25 + i * 50, cy = 468; g.fillStyle = a.c; g.beginPath(); g.arc(cx, cy, 18, 0, 7); g.fill(); if (a.id === draft.avatar) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); } createBtns.push({ x: cx - 22, y: cy - 22, w: 44, h: 44, fn: () => draft.avatar = a.id }); });
  g.fillStyle = '#c8c2b0'; g.font = '20px Nunito, system-ui, sans-serif'; g.fillText('Tu instrumento legendario: Oboe', W / 2, 520);
  g.fillStyle = '#ffca28'; g.font = '20px Nunito, system-ui, sans-serif'; g.fillText(createMsg, W / 2, 546);
  g.fillStyle = '#349682'; g.beginPath(); g.roundRect(W / 2 - 150, 580, 300, 64, 32); g.fill(); g.strokeStyle = 'rgba(212,179,94,.8)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#fff'; g.font = 'bold 30px Nunito, system-ui, sans-serif'; g.fillText(renaming ? 'Guardar' : '¡Empezar!', W / 2, 622);
  createBtns.push({ x: W / 2 - 150, y: 580, w: 300, h: 64, fn: finishCreate });
  if (renaming || Object.keys(db().students).length) { g.fillStyle = '#2d2358'; g.beginPath(); g.roundRect(20, 18, 150, 46, 12); g.fill(); g.fillStyle = '#fff'; g.font = '22px Nunito, system-ui, sans-serif'; g.fillText('← Volver', 95, 48); createBtns.push({ x: 20, y: 18, w: 150, h: 46, fn: () => { newName.style.display = 'none'; if (renaming) { renaming = false; state = 'profile'; } else toMenu(); } }); }
}
function createClick(p) { for (const b of createBtns) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.fn(); return; } }
newName.addEventListener('keydown', e => { if (e.key === 'Enter') finishCreate(); });
let profBtns = [], profDel = null;
const hashName = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
function avatarOf(name) { const s = db().students[name], id = s && s.avatar; return AVATARS.find(x => x.id === id) || AVATARS[hashName(name || '') % AVATARS.length]; }
function profData(name) { return db().students[name] || null; }
function touchProfile() {   // crea o actualiza los datos de perfil (se llama al jugar o al elegir avatar)
  if (!student) return;
  const d = db(), s = d.students[student] = d.students[student] || { levels: {} };
  s.created = s.created || Date.now(); s.instrument = s.instrument || 'oboe'; s.avatar = s.avatar || avatarOf(student).id; s.lastPlayed = Date.now();
  d.last = student; saveDb(d);
}
function setAvatar(id) { if (!student) return; touchProfile(); const d = db(); d.students[student].avatar = id; saveDb(d); }
function switchStudent(name) { student = name; whoIn.value = name; loadStudent(); sessionSecs = 0; profDel = null; }
function deleteProfile(name) {
  const d = db(); delete d.students[name]; if (d.last === name) d.last = ''; saveDb(d);
  if (student === name) { student = ''; whoIn.value = ''; S = null; A = null; loadedFor = null; }
  profDel = null; refreshList();
}
function medalColors(stars) { return stars >= 3 ? ['#ffd54f', '#ff8f00'] : stars === 2 ? ['#eceff1', '#90a4ae'] : stars === 1 ? ['#d7915a', '#8d5524'] : null; }

function pbtn(x, y, w, h, text, fn, opt = {}) {
  g.fillStyle = opt.fill || '#2d2358'; g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = (opt.font || 20) + 'px Nunito, system-ui, sans-serif'; g.fillText(text, x + w / 2, y + h / 2 + 7);
  profBtns.push({ x, y, w, h, fn });
}
function avatarCircle(cx, cy, r, av, ring) {
  g.fillStyle = av.c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  if (ring) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); }
  g.font = Math.round(r * 1.1) + 'px Nunito, system-ui, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(av.e, cx, cy + r * 0.38);
}
function drawProfile() {
  profBtns = [];
  ensureStudent(); touchOnce();
  const av = avatarOf(student), pd = profData(student) || {}, n = achCount(), tt = titleFor(n), pr = progress();
  g.fillStyle = 'rgba(30,24,70,.86)'; g.beginPath(); g.roundRect(40, 80, 1200, 640, 20); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 40px Nunito, system-ui, sans-serif'; g.fillText('🧙 Tu perfil de mago', W / 2, 54);
  pbtn(20, 18, 150, 46, '← Volver', () => toMenu());
  // columna izquierda
  wizardPortrait(250, 205, 84, true, av.c);
  g.fillStyle = '#fff'; g.font = 'bold 36px Nunito, system-ui, sans-serif'; g.fillText(student, 250, 335);
  g.font = '22px Nunito, system-ui, sans-serif'; g.fillStyle = '#c8c2b0';
  g.fillText('Instrumento legendario: Oboe', 250, 372);
  g.fillText(tt[2] + ' ' + tt[1], 250, 404);
  g.fillText('🏆 ' + n + ' / ' + ACH.length + ' hazañas', 250, 436);
  g.fillText('Desde: ' + (pd.created ? new Date(pd.created).toLocaleDateString('es-ES') : 'hoy'), 250, 468);
  pbtn(150, 490, 200, 40, '✏ Cambiar nombre', () => openCreate(true), { font: 18 });
  // instrumento
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = 'bold 22px Nunito, system-ui, sans-serif'; g.fillText('Tu instrumento legendario', 480, 126);
  instrCircle(520, 192, 44, INSTR[0], true);
  g.fillStyle = '#ffe9b8'; g.font = 'bold 30px Nunito, system-ui, sans-serif'; g.fillText('Oboe', 590, 186);
  g.fillStyle = '#c8c2b0'; g.font = '18px Nunito, system-ui, sans-serif'; g.fillText('Cada nota que aciertas despierta su gema.', 590, 216);
  g.fillStyle = '#fff'; g.font = 'bold 22px Nunito, system-ui, sans-serif'; g.fillText('Color de tu mago', 480, 262);
  AVATARS.forEach((a, i) => { const cx = 500 + i * 52, cy = 296; g.fillStyle = a.c; g.beginPath(); g.arc(cx, cy, 19, 0, 7); g.fill(); if (a.id === av.id) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); } profBtns.push({ x: cx - 23, y: cy - 23, w: 46, h: 46, fn: () => setAvatar(a.id) }); });
  // estadísticas
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = 'bold 22px Nunito, system-ui, sans-serif'; g.fillText('Diario del Músico', 480, 352);
  g.font = '20px Nunito, system-ui, sans-serif'; g.fillStyle = '#c8c2b0';
  g.fillText('Esta sesión: ' + Math.round(sessionSecs / 60) + ' min · Últimos 7 días: ' + Math.round(weekSecs() / 60) + ' min · Días seguidos: ' + dayStreak(), 480, 380);
  g.fillText('Notas acertadas: ' + S.hits + ' · Clavadas: ' + S.perfect + ' · Mejor racha: ' + S.bestStreak + ' · Niveles completados: ' + levelsDone() + '/' + LEVELS.length, 480, 408);
  // medallas de nivel
  g.fillStyle = '#fff'; g.font = 'bold 22px Nunito, system-ui, sans-serif'; g.fillText('Sellos de nivel', 480, 452);
  LEVELS.forEach((lv, i) => {
    const cx = 510 + i * 64, cy = 490, res = pr[i], col = res && medalColors(res.stars);
    if (col) { g.fillStyle = col[1]; g.beginPath(); g.arc(cx, cy, 25, 0, 7); g.fill(); g.fillStyle = col[0]; g.beginPath(); g.arc(cx, cy, 19, 0, 7); g.fill(); g.fillStyle = '#3b2a10'; }
    else { g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(cx, cy, 25, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; }
    g.textAlign = 'center'; g.font = 'bold 22px Nunito, system-ui, sans-serif'; g.fillText(i + 1, cx, cy + 8);
  });
  g.textAlign = 'left'; g.fillStyle = '#aaa'; g.font = '15px Nunito, system-ui, sans-serif'; g.fillText('🥉 1 estrella · 🥈 2 estrellas · 🥇 3 estrellas', 480, 532);
  // logros recientes
  g.fillStyle = '#fff'; g.font = 'bold 22px Nunito, system-ui, sans-serif'; g.fillText('Últimas hazañas', 480, 566);
  const got = ACH.filter(a => A[a.id]).sort((a, b) => A[b.id] - A[a.id]).slice(0, 10);
  if (!got.length) { g.fillStyle = '#aaa'; g.font = '18px Nunito, system-ui, sans-serif'; g.fillText('Aún no hay hazañas: ¡Lena te espera!', 480, 600); }
  got.forEach((a, i) => { g.font = '34px Nunito, system-ui, sans-serif'; g.fillText(a.icon, 480 + i * 58, 624); });
  pbtn(1010, 612, 200, 40, '🏆 Ver hazañas', () => { state = 'ach'; profileFrom = true; });
  // alumnos: cambiar, nuevo, borrar
  g.fillStyle = 'rgba(30,24,70,.9)'; g.fillRect(0, 676, W, 44);
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '18px Nunito, system-ui, sans-serif'; g.fillText('Magos:', 60, 703);
  const names = Object.keys(db().students).sort((a, b) => (db().students[b].lastPlayed || 0) - (db().students[a].lastPlayed || 0)).slice(0, 5);
  names.forEach((nm, i) => {
    const x = 150 + i * 150, a = avatarOf(nm);
    g.fillStyle = nm === student ? '#349682' : '#2d2358'; g.beginPath(); g.roundRect(x, 684, 142, 34, 10); g.fill();
    g.fillStyle = a.c; g.beginPath(); g.arc(x + 17, 701, 11, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    g.textAlign = 'left'; g.font = '16px Nunito, system-ui, sans-serif'; g.fillText(nm.length > 10 ? nm.slice(0, 9) + '…' : nm, x + 36, 707);
    profBtns.push({ x, y: 684, w: 142, h: 34, fn: () => switchStudent(nm) });
  });
  pbtn(910, 684, 150, 34, '+ Nuevo mago', () => { openCreate(); }, { font: 16 });
  const arm = profDel && profDel === student && performance.now() - profDelT < 4000;
  pbtn(1070, 684, 160, 34, arm ? '¿Seguro? Pulsa otra vez' : '🗑 Borrar perfil', () => { if (arm) deleteProfile(student); else { profDel = student; profDelT = performance.now(); } }, { font: 15, fill: arm ? '#c62828' : '#2d2358' });
}
let profDelT = 0, touchedFor = null, profileFrom = false;
function touchOnce() { if (touchedFor !== student && profData(student)) touchedFor = student; }
function profileClick(p) {
  for (const b of profBtns) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.fn(); return; }
}
