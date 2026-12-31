# Panel de profesor (solo para Jose)

Abrir `…/admin/` en la web del juego. Pide una clave de GitHub una sola vez por dispositivo (se guarda solo en el navegador).

- **Clave**: GitHub › Settings › Developer settings › Fine-grained tokens › solo el repo `music-quest-game`, permiso *Contents: Read and write*.
- Añadir (.json o «Nueva»), borrar, reordenar (el orden = nivel de canción), ocultar, editar notas y acordes.
- «Publicar cambios» hace un commit en la rama indicada (por defecto `main`); el juego lee `songs/index.json` en cada carga.
- **PDF**: se guardan solo en el dispositivo (IndexedDB), nunca se suben. No pongas PDF ni claves en este repo (es público).

## Preparar canciones
Cada canción es un `.json`: `name`, `bpm`, `audioStart`, `notes` `[["B4",4,4],…]` (nota, pulso de inicio, duración; pulso 0 = primer clic de la cuenta atrás) y `chords` `[[4,"Bm"],…]`.
