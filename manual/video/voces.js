// Genera un MP3 por escena del guion con ElevenLabs y guarda escenas.json con las duraciones.
// Uso: node voces.js            (solo genera los audios que falten)
//      node voces.js --rehacer  (regenera todos)
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const dir = __dirname;
// Lee manual/video/.env y, si existe, el .env.local de la raíz del proyecto (el primero gana).
const leer = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '')
  .split('\n').filter((l) => l.includes('=') && !l.trim().startsWith('#'))
  .map((l) => [l.slice(0, l.indexOf('=')).replace(/^export\s+/, '').trim(), l.slice(l.indexOf('=') + 1).trim().replace(/^['"]|['"]$/g, '')]);
const env = Object.fromEntries([...leer(path.join(dir, '..', '..', '.env.local')), ...leer(path.join(dir, '.env'))]);
const KEY = env.ELEVENLABS_API_KEY || env.ELEVEN_LABS_TOKEN;
const VOICE = env.ELEVENLABS_VOICE_ID;
const MODEL = env.ELEVENLABS_MODEL_ID || 'eleven_v4';
if (!KEY || !VOICE) throw new Error('Falta ELEVENLABS_API_KEY (o ELEVEN_LABS_TOKEN) o ELEVENLABS_VOICE_ID en .env.local o manual/video/.env');

// Escenas: "### 1.3 Título" seguido de "**Narración:** texto".
const escenas = [];
let actual = null;
for (const linea of fs.readFileSync(path.join(dir, 'guion.md'), 'utf8').split('\n')) {
  const h = linea.match(/^### (\d+)\.(\d+) (.+)/);
  if (h) actual = { video: +h[1], id: `${h[1]}.${h[2]}`, titulo: h[3].trim() };
  const n = linea.match(/^\*\*Narración:\*\* (.+)/);
  if (n && actual) { escenas.push({ ...actual, narracion: n[1].trim() }); actual = null; }
}

const audioDir = path.join(dir, 'audio');
fs.mkdirSync(audioDir, { recursive: true });
const rehacer = process.argv.includes('--rehacer');
// Opcional: --solo=1.1,2.1 genera solo esas escenas (las demás se omiten si no tienen audio).
const soloArg = process.argv.find((a) => a.startsWith('--solo='));
const solo = soloArg ? soloArg.slice(7).split(',') : null;

(async () => {
  for (const e of escenas) {
    const mp3 = path.join(audioDir, `${e.id}.mp3`);
    if (solo && !solo.includes(e.id) && !fs.existsSync(mp3)) continue;
    if ((solo && solo.includes(e.id)) || (!solo && (rehacer || !fs.existsSync(mp3)))) {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text: e.narracion, model_id: MODEL, voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
      });
      if (!r.ok) throw new Error(`ElevenLabs ${r.status} en escena ${e.id}: ${(await r.text()).slice(0, 300)}`);
      fs.writeFileSync(mp3, Buffer.from(await r.arrayBuffer()));
      console.log('Audio generado', e.id);
    }
    e.audio = `audio/${e.id}.mp3`;
    e.duracion = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3]).toString().trim();
  }
  const listas = escenas.filter((e) => e.duracion);
  fs.writeFileSync(path.join(dir, 'escenas.json'), JSON.stringify(listas, null, 2));
  const total = listas.reduce((s, e) => s + e.duracion, 0);
  console.log(`${listas.length} escenas · ${total.toFixed(1)} s de narración`);
})();
