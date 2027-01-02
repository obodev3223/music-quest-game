// Lena, la guía: habla en una viñeta de cómic abajo a la izquierda.
// Todos los mensajes (ánimo, fallos, vidas, rachas, afinación perfecta) y la nota que suena salen en la viñeta.
// Solo dibujo: no toca el pentagrama, los espíritus ni las gemas.
const Msg = (function () {
  let missBy = {}, cur = null, streak = 0, hits = 0, mood = 'idle';
  const MOTIV = ['¡Sigue así!', '¡Qué bien suena!', '¡Muy bien!', '¡Genial!', '¡Eso es!', '¡Qué bonito!'];
  const COMBO = {
    3: ['¡Racha de 3!', '#4f9d9d'], 5: ['🔥 ¡5 seguidas!', '#c98a3a'], 8: ['🔥 ¡8 seguidas!', '#c2654a'], 10: ['🔥🔥 ¡10 seguidas! ¡Imparable!', '#b04a4a'],
    15: ['⚡ ¡15 seguidas!', '#c9a552'], 20: ['👑 ¡20 seguidas!', '#8a6fae'], 30: ['👑 ¡30 seguidas!', '#8a6fae'], 40: ['👑 ¡40 seguidas!', '#8a6fae'], 50: ['🏆 ¡50 seguidas!', '#c9a552']
  };
  function say(text, color, prio, dur, md) {
    if (cur && cur.t < cur.dur * 0.6 && cur.prio > prio) return;   // no pisa un mensaje más importante que aún se está viendo
    cur = { text, color, prio, t: 0, dur: dur || 2.0 }; mood = md || 'happy';
  }
  // ---- Lena de reserva (si no cargan las imágenes): una luz con alas y carita ----
  function guide(x, y, s, md, tt) {
    const cheer = md === 'cheer', oops = md === 'oops', sur = md === 'surprised', flap = 0.75 + 0.25 * Math.sin(tt * (cheer ? 22 : 12));
    g.save(); g.translate(x, y + (cheer ? -Math.abs(Math.sin(tt * 9)) * 12 : Math.sin(tt * 2.2) * 5)); g.scale(s, s);
    g.fillStyle = 'rgba(190,240,255,.55)'; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5;
    for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 34 * flap, -14, 26 * flap, 15, d * -0.55, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(d * 27 * flap, 12, 17 * flap, 10, d * 0.5, 0, 7); g.fill(); g.stroke(); }
    g.shadowColor = '#ffe9b8'; g.shadowBlur = 30;
    const hg = g.createRadialGradient(-8, -10, 2, 0, 0, 30); hg.addColorStop(0, '#fff'); hg.addColorStop(0.5, '#ffe9b8'); hg.addColorStop(1, '#e0bd62');
    g.fillStyle = hg; g.beginPath(); g.arc(0, 0, 28, 0, 7); g.fill(); g.shadowBlur = 0;
    g.fillStyle = '#1b2a36'; for (const ex of [-9, 9]) { g.beginPath(); g.ellipse(ex, -3, 3.5, sur ? 5.5 : 4.5, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#1b2a36'; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath();
    if (oops) g.arc(0, 14, 6, Math.PI * 1.15, Math.PI * 1.85); else if (sur) g.arc(0, 10, 4, 0, 7); else g.arc(0, 5, 7, 0.2, Math.PI - 0.2);
    g.stroke(); g.restore();
  }
  function bubble(text, color, k) {   // viñeta de una línea
    const fs = 23; g.font = '800 ' + fs + 'px Nunito, system-ui, sans-serif';
    const w = Math.min(640, g.measureText(text).width + 40), h = 46, x = 178, y = 500, tx = 176, ty = 664;
    g.save(); g.translate(tx, ty); const pop = k < 1 ? 0.6 + 0.4 * (1 - Math.pow(1 - k, 3)) + 0.12 * Math.sin(k * Math.PI) : 1; g.scale(pop, pop); g.translate(-tx, -ty); g.globalAlpha *= Math.min(1, k * 2.5);
    g.shadowColor = 'rgba(0,30,60,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
    g.fillStyle = '#f4efe0'; g.strokeStyle = color; g.lineWidth = 3.5; g.lineJoin = 'round';
    g.beginPath(); g.roundRect(x, y, w, h, 20); g.moveTo(x + 22, y + h - 2); g.lineTo(tx, ty); g.lineTo(x + 52, y + h - 2); g.fill(); g.stroke();
    g.shadowBlur = 0; g.shadowOffsetY = 0; g.shadowColor = 'transparent';
    g.fillStyle = '#f4efe0'; g.beginPath(); g.moveTo(x + 26, y + h - 3); g.lineTo(tx + 1, ty - 6); g.lineTo(x + 48, y + h - 3); g.closePath(); g.fill();   // tapa la unión
    g.textAlign = 'center'; g.fillStyle = '#1b2a36'; g.fillText(text, x + w / 2, y + h / 2 + fs * 0.36);
    g.restore();
  }
  return {
    guide,   // Lena de reserva suelta (tutorial)
    reset() {
      PX.react('reset'); streak = 0; hits = 0; cur = null; mood = 'idle'; missBy = {}; say('¡Vamos allá!', '#4f9d84', 1, 1.8, 'cheer');
      const pide = L && L.song && Notas.pedida(L.notes); if (pide) say('🪄 Orin necesita chispas de ' + NOTE_LABEL(pide) + ' para su hechizo', '#8a6fae', 2, 3.6, 'cheer');
      else if (L && L.song && Notas.apagada(L.notes)) say('✨ La gema de ' + NOTE_LABEL(Notas.apagada(L.notes)) + ' se apaga. ¡Devuélvele el brillo!', '#8a6fae', 2, 3.6, 'cheer');
      const hard = (typeof bins !== 'undefined' && bins ? bins : []).filter(b => isHard(b.midi)).map(b => b.label);
      if (hard.length) say('💜 Lena: ojo con ' + hard.join(', ') + ', ¡son difíciles! dan +40 y energía violeta', '#8a6fae', 4, 4.2, 'surprised');
    },
    gem(b) { SFX.combo(); PX.react('gem'); say('💎 ¡Gema de ' + b.label + ' completa!', '#c9a552', 4, 2.6, 'cheer'); },
    onHit(i) {
      streak++; hits++;
      if (COMBO[streak] || (streak > 50 && streak % 10 === 0)) SFX.combo(); else if (i.cents < 5) SFX.perfect(); else SFX.hit();
      if (COMBO[streak]) { say(COMBO[streak][0], COMBO[streak][1], 4, 2.2, 'cheer'); return; }
      if (streak > 50 && streak % 10 === 0) { say('🏆 ¡' + streak + ' seguidas!', '#c9a552', 4, 2.2, 'cheer'); return; }
      if (i.cents < 5) say('🎯 ¡Afinación perfecta!', '#c9a552', 3, 2, 'cheer');
      else if (i.whole) say('🌬️ ¡Aliento largo!', '#8a6fae', 3, 2, 'cheer');
      else if (i.precise) say('⏱️ ¡En el pulso!', '#4f7fae', 2, 1.8, 'happy');
      else if (i.fast) say('⚡ ¡Rapidísimo!', '#c9a552', 2, 1.8, 'happy');
      else if (i.cents < 12) say('¡Muy bien afinada!', '#4f9d84', 2, 1.8, 'happy');
      else if (hits % 6 === 0) say(MOTIV[Math.floor(Math.random() * MOTIV.length)], '#4f7fae', 1, 1.8, 'happy');
    },
    early(n) {   // n = aviso número n por tocar antes de tiempo; 0 = pierde una vida
      SFX.warn();
      if (n === 0) PX.react('miss');
      if (n === 0) say('⏳ ¡Demasiado pronto! Pierdes una vida', '#b04a4a', 4, 2.4, 'surprised');
      else say(n === 1 ? '✋ ¡Espera, todavía no es tu nota!' : '✋ ¡Espera! Otra vez y pierdes una vida', '#c98a3a', 3, 2.2, 'oops');
    },
    onMiss(n) {
      SFX.miss(); PX.react('miss');
      const was = streak; streak = 0;
      const lives = L && L.lives ? L.lives - misses : 99;
      if (n && n.bin) {   // pista de Lena tras fallar varias veces la misma nota
        const k = n.bin.label, c = missBy[k] = (missBy[k] || 0) + 1;
        if (c >= 2 && c % 2 === 0 && lives > 1) {
          const off = n.centsN > 0 ? Math.round(n.centsSum / n.centsN) : 0;
          say('💡 Lena: ' + (n.centsN > 0 ? 'tu ' + k + ' no estaba afinada. ¡Despacio, mira el cristal y busca el verde!' : 'no oigo tu ' + k + '. Sopla más firme y con aire constante'), '#4f9d84', 3, 3.6, 'happy');
          return;
        }
      }
      if (lives === 1) say('💔 ¡Última vida!', '#b04a4a', 4, 2.4, 'surprised');
      else if (lives === 2) say('¡Cuidado! Te quedan 2 vidas', '#c98a3a', 3, 2.4, 'surprised');
      else say(was >= 5 ? '¡Racha rota! Otra vez' : '¡Casi! Inténtalo otra vez', '#c2654a', 2, 1.9, 'oops');
    },
    draw(dt) {
      if (cur) { cur.t += dt; if (cur.t >= cur.dur) { cur = null; mood = 'idle'; } }
      if (!PX.hasFairy()) guide(74, 655, 1.2, cur ? mood : 'idle', t);   // con sprites, el hada de PixiJS hace de guía
      if (cur) {
        const k = Math.min(1, cur.t / 0.35), fade = cur.t > cur.dur - 0.3 ? Math.max(0, (cur.dur - cur.t) / 0.3) : 1;
        g.save(); g.globalAlpha = fade; bubble(cur.text, cur.color, k); g.restore();
      }
    }
  };
})();
