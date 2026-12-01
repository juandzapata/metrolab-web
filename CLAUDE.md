# MetroLab Web

App for metrology and industrial instrumentation lab classes. Product truth in `PRODUCT.md`, visual system in `DESIGN.md`. UI copy is Spanish, informal "tú", no regionalisms.

## User manual (`manual/`)

- Approved flows: `manual/flujos.md` (source of truth for scope).
- Screenshots: `manual/capturas/F<n>-<nn>-<descripcion>.png`, taken with `manual/capturas.js` (Playwright, 1440×900). Manual: `manual/manual.md`; PDF built from `manual/pdf/`.
- Environment: https://metrolab-web.vercel.app (no login). Data lives only in the browser, so every flow is recorded on a fresh browser profile after «Cargar datos de ejemplo».

### Default rule

Stop before confirming «Eliminar» or «Archivar» on an instrument and before deleting a saved signal configuration: capture the button or dialog and cancel. Everything else (create, save, duplicate) is local and allowed.

### Videos

- Authorized flows: Primeros pasos (F1), Ensayo (F2 + F3), Calibración (F6), Señales (F7), Disponibilidad y OEE (F8), Prácticas (F9).
- ElevenLabs credentials live in the project root `.env.local` (`ELEVEN_LABS_TOKEN`, `ELEVENLABS_VOICE_ID`; git-ignored). `manual/video/.env` also works and takes precedence. Never print, copy or commit them.
- Pipeline (run from `manual/video/`, `PW_CORE` pointing to a playwright install and `CHROME` to a Chromium binary): `node voces.js` → `node grabar.js` (`SOLO=n` re-records one video) → `node montar.js` (MP4s in `salida/`) → `node unificar.js` (single final video `salida/MetroLab_Manual_en_video.mp4` with cover, section title cards and closing).
- Model `eleven_v4`. Narration never starts with "En este video".
- Generated media (`manual/video/audio`, `grabacion`, `salida`) is not committed.
