// Perfiles de alumno: personaje, color, título, medallas, logros y estadísticas. El personaje nunca es Orin ni un hada como Lena, para no confundir.
const COLORS = [   // color del aro: distingue a dos alumnos con el mismo personaje
  ['violeta', '#7e63e0'], ['verdeagua', '#26c6a9'], ['rojo', '#ef5350'], ['ambar', '#ffb300'], ['verde', '#66bb6a'], ['azul', '#42a5f5'], ['rosa', '#ec407a'], ['naranja', '#ff7043'], ['marron', '#8d6e63'], ['gris', '#78909c'], ['lima', '#d4e157'], ['morado', '#ab47bc'],
].map(([id, c]) => ({ id, c }));
const CHARS = ['elfo_verde', 'elfo_azul', 'elfo_castano', 'elfo_rosa', 'elfo_rojo', 'elfo_rubio', 'druida'], CHAR_IMG = {};
CHARS.forEach(k => { const im = new Image(); im.onload = () => { CHAR_IMG[k] = im; }; im.src = 'assets/avatares/' + k + '.png'; });
const newName = document.getElementById('newName');
let draft = { avatar: 'violeta', char: CHARS[0] }, createMsg = '', createBtns = [];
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
function oboeCircle(cx, cy, r) {
  g.fillStyle = '#546e7a'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke();
  drawOboeIcon(cx, cy, r * 1.05);
}
const recentStudent = () => Object.keys(db().students).sort((a, b) => (db().students[b].lastPlayed || 0) - (db().students[a].lastPlayed || 0))[0] || '';
let renaming = false;
function openCreate(rename) {
  renaming = !!rename; draft = rename ? { avatar: colorOf(student).id, char: charOf(student) } : { avatar: COLORS[Math.floor(Math.random() * COLORS.length)].id, char: CHARS[Math.floor(Math.random() * CHARS.length)] }; createMsg = '';
  newName.value = rename ? student : ''; newName.style.display = 'block'; state = 'create';
  setTimeout(() => { newName.focus(); newName.select(); }, 50);
}
function finishCreate() {
  const name = newName.value.trim();
  if (!name) { createMsg = 'Escribe tu nombre para continuar'; newName.focus(); return; }
  if (renaming) {
    if (name !== student && db().students[name]) { createMsg = 'Ese nombre ya existe'; return; }
    { const d = db(); d.students[name] = d.students[student]; if (name !== student) delete d.students[student]; d.students[name].avatar = draft.avatar; d.students[name].char = draft.char; d.last = name; saveDb(d); student = name; loadedFor = name; }
    newName.style.display = 'none'; renaming = false; state = 'profile'; return;
  }
  if (db().students[name]) { createMsg = 'Ya hay un perfil con ese nombre'; return; }
  newName.style.display = 'none'; student = name;
  const d = db(); d.students[name] = { levels: {}, avatar: draft.avatar, char: draft.char, instrument: 'oboe', created: Date.now(), lastPlayed: Date.now() }; d.last = name; saveDb(d);
  loadStudent(); sessionSecs = 0; Primera.begin(() => { Menu.reset(); toMenu(); });
}
function portrait(cx, cy, r, name, sel, look) {   // personaje dentro de un aro de color; look = { char, c } para uno que aún no existe
  const k = look ? look.char : charOf(name), c = look ? look.c : colorOf(name).c, im = CHAR_IMG[k];
  g.save(); g.fillStyle = '#5b51a8'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  if (im) { g.beginPath(); g.arc(cx, cy, r - 1, 0, 7); g.clip(); g.drawImage(im, cx - r, cy - r, r * 2, r * 2); }
  else { g.font = '800 ' + Math.round(r) + 'px Nunito, system-ui, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(name ? name[0].toUpperCase() : String(CHARS.indexOf(k) + 1), cx, cy + r * 0.36); }
  g.restore(); g.strokeStyle = c; g.lineWidth = Math.max(2.5, r * (sel ? 0.12 : 0.07)); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
}
function panel(x, y, w, h) { g.fillStyle = 'rgba(30,24,70,.92)'; g.strokeStyle = 'rgba(232,199,106,.6)'; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, 28); g.fill(); g.stroke(); }
function label(s, x, y, size, col) { g.font = '800 ' + size + 'px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = col || '#fff8e6'; g.fillText(s, x, y); }
function mainBtn(x, y, w, h, s, size) { g.fillStyle = '#349682'; g.strokeStyle = '#e8c76a'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); g.stroke(); label(s, x + w / 2, y + h / 2 + size * 0.35, size); }
function backBtn(list, fn) { g.fillStyle = 'rgba(45,35,88,.92)'; g.beginPath(); g.roundRect(20, 18, 150, 46, 23); g.fill(); label('← Volver', 95, 48, 20); list.push({ x: 20, y: 18, w: 150, h: 46, fn }); }
const NAME_BOX = { x: 590, y: 112, w: 400, h: 54 };   // hueco del campo de nombre (HTML)
function drawCreate() {   // Orin pregunta quién es: nombre, personaje y color
  createBtns = []; Intro.backdrop(); Intro.tick(frameDt);
  Intro.orin(165, 655, 330, ''); Intro.bubble(renaming ? '¿Quieres cambiar algo?' : '¡Me has oído! Por fin. ¿Quién eres?', 24, 275, 285, 150, 24);
  const cx = 790; panel(330, 44, 920, 632);
  label(renaming ? 'Tu nombre' : '¿Cómo te llamas?', cx, 92, 34, '#ffe9b8');
  label('Elige tu personaje', cx, 202, 22);
  const col = COLORS.find(x => x.id === draft.avatar).c;
  CHARS.forEach((k, i) => { const x = cx + (i - 3) * 122, y = 272, on = k === draft.char; portrait(x, y, on ? 57 : 50, '', on, { char: k, c: on ? col : 'rgba(255,255,255,.3)' }); createBtns.push({ x: x - 60, y: y - 60, w: 120, h: 120, fn: () => { draft.char = k; } }); });
  label('Tu color', cx, 366, 22);
  COLORS.forEach((a, i) => { const x = cx + (i - 5.5) * 58, y = 404; g.fillStyle = a.c; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill(); if (a.id === draft.avatar) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); } createBtns.push({ x: x - 28, y: y - 28, w: 56, h: 56, fn: () => { draft.avatar = a.id; } }); });
  label('Tu instrumento', cx, 464, 22);
  g.fillStyle = 'rgba(52,150,130,.35)'; g.strokeStyle = '#7fe8cc'; g.lineWidth = 4; g.beginPath(); g.roundRect(cx - 105, 480, 210, 74, 22); g.fill(); g.stroke();   // por ahora solo hay uno, y ya sale elegido
  g.fillStyle = '#f4efe0'; g.beginPath(); g.arc(cx - 58, 517, 29, 0, 7); g.fill(); drawOboeIcon(cx - 58, 517, 25); label('Oboe', cx + 26, 527, 28);
  label(createMsg, cx, 584, 20, '#ffca28');
  mainBtn(cx - 160, 598, 320, 64, renaming ? 'Guardar' : '¡Listo!', 30); createBtns.push({ x: cx - 160, y: 598, w: 320, h: 64, fn: finishCreate });
  if (renaming || Object.keys(db().students).length) backBtn(createBtns, () => { newName.style.display = 'none'; if (renaming) { renaming = false; state = 'profile'; } else openWho(); });
}
// ¿Quién juega? — al abrir el juego si ya hay perfiles (el iPad se comparte)
let whoBtns = [];
function openWho() { state = 'who'; }
function newPlayer() { Intro.begin(() => openCreate()); }   // cada alumno nuevo ve primero la historia
function drawWho() {
  whoBtns = []; Intro.backdrop(); label('¿Quién juega?', W / 2, 110, 52, '#ffe9b8');
  const names = Object.keys(db().students).sort((a, b) => (db().students[b].lastPlayed || 0) - (db().students[a].lastPlayed || 0)).slice(0, 11), n = names.length + 1;
  const cols = n <= 5 ? n : Math.ceil(n / 2), r = n <= 5 ? 84 : 72, dx = Math.min(230, 1180 / cols), y0 = n <= 5 ? 340 : 270;
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), x = W / 2 + (i % cols - (inRow - 1) / 2) * dx, y = y0 + row * 235, nm = names[i];
    if (nm) { portrait(x, y, r, nm, true); g.font = '800 26px Nunito, system-ui, sans-serif'; label(nm.length > 12 ? nm.slice(0, 11) + '…' : nm, x, y + r + 42, 26); }
    else { g.fillStyle = 'rgba(30,24,70,.75)'; g.strokeStyle = 'rgba(255,248,230,.6)'; g.lineWidth = 4; g.setLineDash([10, 9]); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.setLineDash([]); label('+', x, y + 26, 76); label('Nuevo', x, y + r + 42, 26); }
    whoBtns.push({ x: x - r - 14, y: y - r - 8, w: 2 * r + 28, h: 2 * r + 70, fn: nm ? () => { switchStudent(nm); touchProfile(); Menu.reset(); toMenu(); } : newPlayer });
  }
}
function whoTap(p) { for (const b of whoBtns) if (hit(b, p)) { SFX.tick(); b.fn(); return; } }
function createClick(p) { for (const b of createBtns) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.fn(); return; } }
newName.addEventListener('keydown', e => { if (e.key === 'Enter') finishCreate(); });
let profBtns = [], profDel = null;
const hashName = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
function colorOf(name) { const s = db().students[name], id = s && s.avatar; return COLORS.find(x => x.id === id) || COLORS[hashName(name || '') % COLORS.length]; }
function charOf(name) { const s = db().students[name], k = s && s.char; return CHARS.includes(k) ? k : CHARS[hashName(name || '') % CHARS.length]; }   // los perfiles de antes reciben uno fijo según su nombre
function profData(name) { return db().students[name] || null; }
function touchProfile() {   // crea o actualiza los datos de perfil (se llama al jugar o al elegir avatar)
  if (!student) return;
  const d = db(), s = d.students[student] = d.students[student] || { levels: {} };
  s.created = s.created || Date.now(); s.instrument = s.instrument || 'oboe'; s.avatar = s.avatar || colorOf(student).id; s.char = s.char || charOf(student); s.lastPlayed = Date.now();
  d.last = student; saveDb(d);
}
function setAvatar(id) { if (!student) return; touchProfile(); const d = db(); d.students[student].avatar = id; saveDb(d); }
function switchStudent(name) { student = name; loadStudent(); sessionSecs = 0; profDel = null; }
function deleteProfile(name) {
  const d = db(); delete d.students[name]; if (d.last === name) d.last = ''; saveDb(d);
  if (student === name) { student = ''; S = null; A = null; loadedFor = null; }
  profDel = null;
}
function medalColors(stars) { return stars >= 3 ? ['#ffd54f', '#ff8f00'] : stars === 2 ? ['#eceff1', '#90a4ae'] : stars === 1 ? ['#d7915a', '#8d5524'] : null; }

function pbtn(x, y, w, h, text, fn, opt = {}) {
  g.fillStyle = opt.fill || '#2d2358'; g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = (opt.font || 20) + 'px Nunito, system-ui, sans-serif'; g.fillText(text, x + w / 2, y + h / 2 + 7);
  profBtns.push({ x, y, w, h, fn });
}
function drawProfile() {
  profBtns = [];
  ensureStudent(); touchOnce();
  const av = colorOf(student), pd = profData(student) || {}, n = achCount(), tt = titleFor(n), pr = progress();
  g.fillStyle = 'rgba(30,24,70,.86)'; g.beginPath(); g.roundRect(40, 80, 1200, 640, 20); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 40px Nunito, system-ui, sans-serif'; g.fillText('Tu perfil', W / 2, 54);
  pbtn(20, 18, 150, 46, '← Volver', () => toMenu());
  // columna izquierda
  portrait(250, 205, 84, student, true);
  g.fillStyle = '#fff'; g.font = 'bold 36px Nunito, system-ui, sans-serif'; g.fillText(student, 250, 335);
  g.font = '22px Nunito, system-ui, sans-serif'; g.fillStyle = '#c8c2b0';
  g.fillText('Instrumento legendario: Oboe', 250, 372);
  g.fillText(tt[2] + ' ' + tt[1], 250, 404);
  g.fillText('🏆 ' + n + ' / ' + ACH.length + ' hazañas', 250, 436);
  g.fillText('Desde: ' + (pd.created ? new Date(pd.created).toLocaleDateString('es-ES') : 'hoy'), 250, 468);
  pbtn(110, 490, 280, 40, '✏ Cambiar nombre o personaje', () => openCreate(true), { font: 18 });
  // instrumento
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = 'bold 22px Nunito, system-ui, sans-serif'; g.fillText('Tu instrumento legendario', 480, 126);
  oboeCircle(520, 192, 44);
  g.fillStyle = '#ffe9b8'; g.font = 'bold 30px Nunito, system-ui, sans-serif'; g.fillText('Oboe', 590, 186);
  g.fillStyle = '#c8c2b0'; g.font = '18px Nunito, system-ui, sans-serif'; g.fillText('Cada nota que aciertas despierta su gema.', 590, 216);
  g.fillStyle = '#fff'; g.font = 'bold 22px Nunito, system-ui, sans-serif'; g.fillText('Tu color', 480, 262);
  COLORS.forEach((a, i) => { const cx = 500 + i * 52, cy = 296; g.fillStyle = a.c; g.beginPath(); g.arc(cx, cy, 19, 0, 7); g.fill(); if (a.id === av.id) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); } profBtns.push({ x: cx - 23, y: cy - 23, w: 46, h: 46, fn: () => setAvatar(a.id) }); });
  // estadísticas
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = 'bold 22px Nunito, system-ui, sans-serif'; g.fillText('Diario del Músico', 480, 352);
  g.font = '20px Nunito, system-ui, sans-serif'; g.fillStyle = '#c8c2b0';
  g.fillText('Esta sesión: ' + Math.round(sessionSecs / 60) + ' min · Últimos 7 días: ' + Math.round(weekSecs() / 60) + ' min · Días seguidos: ' + dayStreak(), 480, 380);
  g.fillText('Notas acertadas: ' + S.hits + ' · Clavadas: ' + S.perfect + ' · Mejor racha: ' + S.bestStreak + ' · Niveles completados: ' + levelsDone() + '/' + LEVELS.length, 480, 408);
  // medallas de nivel
  g.fillStyle = '#fff'; g.font = 'bold 22px Nunito, system-ui, sans-serif'; g.fillText('Sellos de nivel', 480, 452);
  const cur = LEVELS.findIndex((_, i) => !(pr[i] && pr[i].stars >= 1)), pg = IslaMap.page(cur < 0 ? LEVELS.length - 1 : cur);   // solo la zona por la que va
  g.font = '18px Nunito, system-ui, sans-serif'; g.fillStyle = '#c8c2b0'; g.fillText(pg.z === ZONA_EXTRA ? 'Más canciones' : ZONAS[pg.z].name, 660, 452);
  LEVELS.slice(pg.base, pg.base + pg.count).forEach((lv, k) => {
    const i = pg.base + k, cx = 510 + k * 64, cy = 490, res = pr[i], col = res && medalColors(res.stars);
    if (col) { g.fillStyle = col[1]; g.beginPath(); g.arc(cx, cy, 25, 0, 7); g.fill(); g.fillStyle = col[0]; g.beginPath(); g.arc(cx, cy, 19, 0, 7); g.fill(); g.fillStyle = '#3b2a10'; }
    else { g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(cx, cy, 25, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; }
    g.textAlign = 'center'; g.font = 'bold 22px Nunito, system-ui, sans-serif'; g.fillText(lv.n, cx, cy + 8);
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
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '18px Nunito, system-ui, sans-serif'; g.fillText('Perfiles:', 60, 703);
  const names = Object.keys(db().students).sort((a, b) => (db().students[b].lastPlayed || 0) - (db().students[a].lastPlayed || 0)).slice(0, 5);
  names.forEach((nm, i) => {
    const x = 150 + i * 150, a = colorOf(nm);
    g.fillStyle = nm === student ? '#349682' : '#2d2358'; g.beginPath(); g.roundRect(x, 684, 142, 34, 10); g.fill();
    g.fillStyle = a.c; g.beginPath(); g.arc(x + 17, 701, 11, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '16px Nunito, system-ui, sans-serif'; g.fillText(nm.length > 10 ? nm.slice(0, 9) + '…' : nm, x + 36, 707);
    profBtns.push({ x, y: 684, w: 142, h: 34, fn: () => switchStudent(nm) });
  });
  pbtn(910, 684, 150, 34, '+ Nuevo perfil', newPlayer, { font: 16 });
  const arm = profDel && profDel === student && performance.now() - profDelT < 4000;
  pbtn(1070, 684, 160, 34, arm ? '¿Seguro? Pulsa otra vez' : '🗑 Borrar perfil', () => { if (arm) deleteProfile(student); else { profDel = student; profDelT = performance.now(); } }, { font: 15, fill: arm ? '#c62828' : '#2d2358' });
}
let profDelT = 0, touchedFor = null, profileFrom = false;
function touchOnce() { if (touchedFor !== student && profData(student)) touchedFor = student; }
function profileClick(p) {
  for (const b of profBtns) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.fn(); return; }
}
