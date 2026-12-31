// Catálogo de sprites con NOMBRES LÓGICOS (papel en el juego → personaje del atlas). Para cambiar de pack basta con
// regenerar assets/sprites/ y editar ROLES. El arte (CraftPix) NO está en este repositorio público: assets/ está en .gitignore
// y se copia al desplegar desde el repositorio privado de assets. Si faltan los atlas, el juego sigue sin sprites (Lena sencilla en 2D).
const SPR = (function () {
  const DIR = 'assets/sprites/';
  const ROLES = {            // nombre lógico → clave en catalog.json
    heroe: 'heroe_mago', companera: 'hada', rival: 'vael',
    monstruo_zona1: 'monstruo_agua', monstruo_zona2: 'monstruo_golem', monstruo_zona3: 'monstruo_espectro',
    monstruo_zona4: 'monstruo_fuego', monstruo_zona5: 'monstruo_ciclope', monstruo_zona6: 'monstruo_hielo', monstruo_zona7: 'monstruo_calavera'
  };
  let cat = null, texs = {}, loading = null;
  async function load(roles) {   // carga solo los papeles pedidos (atlas ~1-2 MB cada uno)
    try {
      if (!cat) { const r = await fetch(DIR + 'catalog.json'); if (!r.ok) return false; cat = await r.json(); }
      for (const role of roles) {
        const key = ROLES[role], def = cat[key]; if (!def || texs[key]) continue;
        const base = await PIXI.Assets.load(DIR + def.image), src = base.source, frames = [];
        const total = Math.max(...Object.values(def.anims).map(a => a.start + a.frames));
        for (let i = 0; i < total; i++) frames.push(new PIXI.Texture({ source: src, frame: new PIXI.Rectangle((i % def.columns) * def.frameWidth, Math.floor(i / def.columns) * def.frameHeight, def.frameWidth, def.frameHeight) }));
        texs[key] = frames;
      }
      return true;
    } catch (e) { console.warn('Sin sprites', e); return false; }
  }
  // Actor: sprite animado con reproducción de animaciones por nombre (idle, attack, hurt, die, taunt...). Las puntuales vuelven a idle.
  function actor(role, h) {
    const key = ROLES[role], def = cat && cat[key], fr = texs[key]; if (!def || !fr) return null;
    const s = new PIXI.Sprite(fr[0]); s.anchor.set(0.5, 1); const sc = h / def.frameHeight; s.scale.set(sc);
    let cur = 'idle', f = 0, once = false, hold = false, idleT = 0;
    const a = {
      sprite: s, base: sc, def,
      play(name, keep) { if (!def.anims[name]) return; if (hold && name !== 'idle') return; cur = name; f = 0; once = name !== 'idle'; hold = !!keep; },
      flip(v) { s.scale.x = Math.abs(sc) * (v ? -1 : 1); },
      update(dt) {
        const an = def.anims[cur]; f += dt * def.fps; let i = Math.floor(f);
        if (i >= an.frames) { if (hold) i = an.frames - 1; else if (once) { cur = 'idle'; once = false; f = 0; i = 0; } else { f %= an.frames; i = Math.floor(f); } }
        if (cur === 'idle') { idleT += dt; }
        s.texture = fr[an.start + Math.min(i, an.frames - 1)];
      }
    };
    return a;
  }
  return { load, actor, ready: () => !!cat };
})();
