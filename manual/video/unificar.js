// Une los videos de salida/ en uno solo, con portada, una placa por sección y cierre.
// Uso: PW_CORE=<ruta>/playwright-core [CHROME=<ejecutable>] node manual/video/unificar.js
// Salida: salida/MetroLab_Manual_en_video.mp4
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require(process.env.PW_CORE || "playwright-core");

const DIR = __dirname;
const SAL = path.join(DIR, "salida");
const TMP = path.join(DIR, "grabacion", "placas");
fs.mkdirSync(TMP, { recursive: true });

const videos = fs
  .readdirSync(SAL)
  .filter((f) => /^Video_\d+_.+\.mp4$/.test(f))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
const titulo = (f) => f.replace(/^Video_\d+_/, "").replace(/\.mp4$/, "").replace(/_/g, " ").replace("OEE", "OEE").replace("Calibracion", "Calibración").replace("Senales", "Señales").replace("Practicas", "Prácticas").replace("maquina", "máquina");
const TONOS = ["#0e1726", "#d2461c", "#0a7f9e", "#946200", "#08775f", "#2457d6"];
const marca = `<svg viewBox="0 0 28 28" width="64" height="64"><rect width="28" height="28" rx="8" fill="#0e1726"/><path d="M6 19h16" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><path d="M8 19v-3M11 19v-2M14 19v-4M17 19v-2M20 19v-3" stroke="#fff" stroke-opacity=".55" stroke-width="1.25" stroke-linecap="round"/><circle cx="15.5" cy="10" r="2.6" fill="#d2461c"/><path d="M15.5 12.6V15" stroke="#d2461c" stroke-width="1.5" stroke-linecap="round"/></svg>`;
const base = `<link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600&display=swap" rel="stylesheet">
<style>*{margin:0;box-sizing:border-box}body{width:1440px;height:900px;background:#fbfcfd;color:#0e1726;font-family:"Schibsted Grotesk",Helvetica,sans-serif;display:flex;flex-direction:column;justify-content:center;padding:0 140px;position:relative;overflow:hidden}
.k{font-size:30px;color:#5d6a7d;font-weight:500}.t{font-size:96px;line-height:1.02;letter-spacing:-.035em;font-weight:600;margin-top:18px;max-width:1100px}
.s{font-size:30px;color:#3a4658;margin-top:28px;max-width:1000px;line-height:1.4}.bar{position:absolute;left:0;right:0;bottom:0;height:14px;display:flex}.bar i{flex:1}
.n{font-size:34px;font-weight:600}.m{display:flex;align-items:center;gap:22px;font-size:44px;font-weight:600;letter-spacing:-.02em}</style>`;
const barra = `<div class="bar">${["#2457d6", "#d2461c", "#7440d0", "#946200", "#0a7f9e", "#08775f"].map((c) => `<i style="background:${c}"></i>`).join("")}</div>`;

const placas = [
  { id: "portada", seg: 4, html: `<div class="m">${marca}MetroLab</div><div class="t" style="margin-top:60px">Manual de usuario en video</div><div class="s">Prácticas de metrología e instrumentación industrial: ensayos, calibraciones, señales, disponibilidad, OEE y prácticas de clase.</div>${barra}` },
  ...videos.map((f, i) => ({
    id: `s${i + 1}`,
    seg: 2.6,
    html: `<div class="n" style="color:${TONOS[i % TONOS.length]}">${String(i + 1).padStart(2, "0")}</div><div class="t">${titulo(f)}</div><div class="bar"><i style="background:${TONOS[i % TONOS.length]}"></i></div>`,
  })),
  { id: "cierre", seg: 4, html: `<div class="m">${marca}MetroLab</div><div class="s" style="margin-top:40px;font-size:40px;color:#0e1726">metrolab-web.vercel.app</div><div class="s">Los datos se guardan en tu navegador. Sin cuentas ni instalaciones.</div>${barra}` },
];

const ff = (args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: "inherit" });

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const p of placas) {
    await page.setContent(`<!doctype html><html lang="es"><head><meta charset="utf-8">${base}</head><body>${p.html}</body></html>`);
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    const png = path.join(TMP, `${p.id}.png`);
    await page.screenshot({ path: png });
    p.mp4 = path.join(TMP, `${p.id}.mp4`);
    ff(["-loop", "1", "-t", String(p.seg), "-i", png, "-f", "lavfi", "-t", String(p.seg), "-i", "anullsrc=r=44100:cl=stereo",
      "-vf", "fade=t=in:st=0:d=0.4,fade=t=out:st=" + (p.seg - 0.4) + ":d=0.4,format=yuv420p", "-r", "30", "-c:v", "libx264", "-crf", "18", "-c:a", "aac", "-shortest", p.mp4]);
  }
  await browser.close();

  // Orden: portada, (placa + video) por sección, cierre. Se normaliza todo antes de unir.
  const orden = [placas[0].mp4, ...videos.flatMap((f, i) => [placas[i + 1].mp4, path.join(SAL, f)]), placas.at(-1).mp4];
  const entradas = orden.flatMap((f) => ["-i", f]);
  const norm = orden
    .map((_, i) => `[${i}:v]scale=1440:900,fps=30,format=yuv420p,setsar=1[v${i}];[${i}:a]aresample=44100,aformat=channel_layouts=stereo[a${i}]`)
    .join(";");
  const concat = orden.map((_, i) => `[v${i}][a${i}]`).join("") + `concat=n=${orden.length}:v=1:a=1[v][a]`;
  const final = path.join(SAL, "MetroLab_Manual_en_video.mp4");
  ff([...entradas, "-filter_complex", `${norm};${concat}`, "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", final]);
  const dur = +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", final]).toString();
  console.log(`Video final: ${final} (${Math.floor(dur / 60)}:${String(Math.round(dur % 60)).padStart(2, "0")}, ${(fs.statSync(final).size / 1e6).toFixed(1)} MB)`);
})();
