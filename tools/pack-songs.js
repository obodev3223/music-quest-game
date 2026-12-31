// Cifra las canciones (.json + audio) en songs/pack.enc con un código de clase (AES-256-GCM, clave PBKDF2).
// Uso: node tools/pack-songs.js <carpeta-con-json-y-audio> <código> [salida=songs/pack.enc]
// Las fuentes (notas y audio con derechos de autor) NO se suben al repo: solo el .enc, que sin el código no se puede abrir.
const fs = require('fs'), path = require('path'), { webcrypto: C } = require('crypto');
const ITER = 600000;
const norm = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
(async () => {
  const [dir, code, out = 'songs/pack.enc'] = process.argv.slice(2);
  if (!dir || !code) { console.error('Uso: node tools/pack-songs.js <carpeta> <código> [salida]'); process.exit(1); }
  const songs = [], audios = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const json = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), a = json.audio ? fs.readFileSync(path.join(dir, json.audio)) : Buffer.alloc(0);
    songs.push({ json, size: a.length, mime: /\.m4a$/i.test(json.audio) ? 'audio/mp4' : /\.wav$/i.test(json.audio) ? 'audio/wav' : 'audio/mpeg' }); audios.push(a);
  }
  const head = Buffer.from(JSON.stringify({ songs })), len = Buffer.alloc(4); len.writeUInt32BE(head.length);
  const plain = Buffer.concat([len, head, ...audios]), salt = C.getRandomValues(new Uint8Array(16)), iv = C.getRandomValues(new Uint8Array(12));
  const km = await C.subtle.importKey('raw', Buffer.from(norm(code)), 'PBKDF2', false, ['deriveKey']);
  const key = await C.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const ct = Buffer.from(await C.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.concat([Buffer.from('MQP1'), salt, iv, ct]));
  console.log(songs.length + ' canción(es) → ' + out + ' (' + Math.round((16 + 12 + 4 + ct.length) / 1024) + ' KB)');
})();
