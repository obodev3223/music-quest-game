# Panel de profesor (solo para Jose)

Abrir `…/admin/` en la web del juego. Pide una clave de GitHub una vez; en otros dispositivos se pasa con el botón «Conectar otro dispositivo» (QR).

- **Clave**: GitHub › Settings › Developer settings › Fine-grained tokens › solo el repo `music-quest-game`, permiso *Contents: Read and write*.
- Añadir (.json o «Nueva»), borrar, ocultar, editar notas y acordes.
- **Niveles**: por zona, cada nivel tiene un hueco por dificultad (Base, Afianzar, Dominio); se añaden canciones con la lista o arrastrando, todas las que se quieran por hueco (el juego las alterna, primero las no superadas). Se guarda en `songs/index.json` como `{ "file": "x.json", "slots": ["1.3.2"] }` (zona 1, nivel 3, Afianzar; zona 0 = tutorial). Zonas, niveles y notas nuevas: `zonas.js`.
- «Publicar cambios» hace un commit en la rama indicada (por defecto `main`); el juego lee `songs/index.json` en cada carga.
- **PDF y MP3**: se guardan solo en el dispositivo (IndexedDB), nunca se suben. El MP3 de cada canción lo usa el juego en ese mismo dispositivo. No pongas PDF ni claves en este repo (es público).

- **Ajustes (⚙)** de cada nivel y dificultad: vidas, velocidad, margen de afinación, parte de la nota, nubes, acelerar y acompañamiento. Se guardan en `songs/niveles.json` (solo lo cambiado); reglas comunes al juego y al panel en `zonas.js`.
- **Notas: meta y margen**: aciertos que llenan cada nota (abren los niveles siguientes) y margen de afinación para contarlos. `songs/notas.json`; lógica en `notas.js`.

## Preparar canciones
Cada canción es un `.json`: `name`, `bpm`, `audioStart`, `notes` `[["B4",4,4],…]` (nota, pulso de inicio, duración; pulso 0 = primer clic de la cuenta atrás) y `chords` `[[4,"Bm"],…]`.

## Otros dispositivos
En uno ya conectado: «Conectar otro dispositivo» muestra un QR; escanéalo con el otro. La clave va solo en el enlace (fragmento `#`), nunca en el repo. `qrcode.js` = qrcode-generator (MIT).

## Versión
El panel tiene su propia versión (`PANEL_VERSION` en `admin/index.html`, visible en la cabecera), distinta de la del juego (`version.js`). Súbela con cada cambio en `admin/`.
