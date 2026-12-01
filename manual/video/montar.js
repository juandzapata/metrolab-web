// Arma un MP4 por video a partir de grabacion/sesion.webm, grabacion/marcas.json y los audios.
// Uso: node montar.js   → salida en salida/Video_<n>.mp4
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const DIR = __dirname;
const ESPERA_COMPRIMIDA = 3; // debe coincidir con grabar.js
const OFFSET = +(process.env.OFFSET || 0); // ajuste fino si el video y las marcas quedan corridos (segundos)
// Cada grabación parcial deja grabacion/sesion_<tag>.webm + grabacion/marcas_<tag>.json.
const marcas = fs.readdirSync(path.join(DIR, 'grabacion')).filter((f) => /^marcas_.+\.json$/.test(f)).flatMap((f) => {
  const tag = f.slice(7, -5);
  return JSON.parse(fs.readFileSync(path.join(DIR, 'grabacion', f), 'utf8')).map((m) => ({ ...m, webm: path.join(DIR, 'grabacion', `sesion_${tag}.webm`) }));
}).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
const escenas = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(DIR, 'escenas.json'), 'utf8')).map((e) => [e.id, e]));
const titulos = { 1: 'Primeros_pasos', 2: 'Registrar_y_analizar_un_ensayo', 3: 'Calibracion_multipunto', 4: 'Senales_industriales', 5: 'Disponibilidad_y_OEE', 6: 'Practicas_de_clase' };
const tmp = path.join(DIR, 'grabacion', 'tmp');
const out = path.join(DIR, 'salida');
fs.mkdirSync(tmp, { recursive: true });
fs.mkdirSync(out, { recursive: true });
const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });

const clips = {};
for (const m of marcas) {
  // Tramos: normal / espera acelerada / normal ...
  const tramos = [];
  let t = m.ini;
  for (const [a, b] of m.esperas) {
    if (a > t) tramos.push({ a: t, b: a, vel: 1 });
    tramos.push({ a, b, vel: (b - a) / ESPERA_COMPRIMIDA });
    t = b;
  }
  if (m.fin > t) tramos.push({ a: t, b: m.fin, vel: 1 });

  const filtros = tramos.map((r, i) =>
    `[0:v]trim=start=${(r.a + OFFSET).toFixed(3)}:end=${(r.b + OFFSET).toFixed(3)},setpts=(PTS-STARTPTS)/${r.vel.toFixed(4)},fps=30[v${i}]`);
  // Si la voz es más larga que la escena grabada, se congela el último fotograma lo necesario.
  const largo = tramos.reduce((s, r) => s + (r.b - r.a) / r.vel, 0);
  const extra = Math.max(0, escenas[m.id].duracion + 0.3 + 0.5 - largo);
  const concat = tramos.map((_, i) => `[v${i}]`).join('') + `concat=n=${tramos.length}:v=1:a=0` +
    (extra > 0 ? `[vc];[vc]tpad=stop_mode=clone:stop_duration=${extra.toFixed(2)}[v]` : '[v]');
  const clip = path.join(tmp, `${m.id}.mp4`);
  ff(['-i', m.webm, '-i', path.join(DIR, escenas[m.id].audio),
    '-filter_complex', `${filtros.join(';')};${concat};[1:a]adelay=300|300,apad[a]`,
    '-map', '[v]', '-map', '[a]', '-shortest',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', clip]);
  (clips[m.video] ||= []).push(clip);
  console.log('Escena', m.id, 'lista');
}

for (const [video, lista] of Object.entries(clips)) {
  const txt = path.join(tmp, `lista_${video}.txt`);
  fs.writeFileSync(txt, lista.map((c) => `file '${c}'`).join('\n'));
  const mp4 = path.join(out, `Video_${video}_${titulos[video]}.mp4`);
  ff(['-f', 'concat', '-safe', '0', '-i', txt, '-c', 'copy', '-movflags', '+faststart', mp4]);
  const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString();
  console.log(`Video ${video}: ${mp4} (${Math.floor(dur / 60)}:${String(Math.round(dur % 60)).padStart(2, '0')})`);
}
