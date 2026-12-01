// Genera manual/Manual_MetroLab.pdf a partir de manual/manual.md con la identidad visual de MetroLab.
// Uso: PW_CORE=<ruta>/playwright-core [CHROME=<ejecutable>] node manual/pdf/generar.js
// Pasos: Markdown → HTML · capturas → JPEG reducidos · PDF del contenido (dos pasadas para numerar el índice)
//        · portada sin encabezado · unión de ambos con PDFKit (unir.swift).
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require(process.env.PW_CORE || "playwright-core");

const DIR = __dirname;
const MANUAL = path.join(DIR, "..");
const IMG = path.join(DIR, "img");
const SALIDA = path.join(MANUAL, "Manual_MetroLab.pdf");
fs.mkdirSync(IMG, { recursive: true });

// Color de cada sección: el tono de la magnitud con la que trabaja (como en la app).
const TONOS = ["#0e1726", "#d2461c", "#d2461c", "#d2461c", "#2457d6", "#0a7f9e", "#946200", "#08775f", "#2457d6"];

// ---------- Markdown mínimo (solo lo que usa manual.md) ----------
const inline = (t) =>
  t
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
      const nombre = path.basename(src).replace(/\.png$/, ".jpg");
      return `<figure><img src="img/${nombre}" alt="${alt}"><figcaption>${alt}</figcaption></figure>`;
    })
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/«(.+?)»/g, "«$1»");

function aHtml(md) {
  const lineas = md.split("\n");
  const out = [];
  const secciones = [];
  let i = 0;
  let lista = null; // "ol" | "ul"
  let item = null;
  const cerrarItem = () => { if (item !== null) { out.push(`<li>${item}</li>`); item = null; } };
  const cerrarLista = () => { cerrarItem(); if (lista) { out.push(`</${lista}>`); lista = null; } };
  let seccion = -1;
  const intro = [];
  while (i < lineas.length) {
    const l = lineas[i];
    if (/^# /.test(l)) { i++; continue; } // el título va en la portada
    let m;
    if ((m = l.match(/^## (.+)/))) {
      cerrarLista();
      if (seccion >= 0) out.push("</section>");
      seccion++;
      const id = `s${seccion}`;
      const num = l.match(/^## (\d+)\. /);
      secciones.push({ id, titulo: m[1].replace(/^\d+\. /, ""), num: num ? num[1] : null });
      const tono = num ? TONOS[+num[1] - 1] : "#0e1726";
      out.push(`<section class="sec${num ? " flujo" : ""}" style="--tone:${tono}"><h2 id="${id}">${num ? `<span class="n">${num[1].padStart(2, "0")}</span>` : ""}${m[1].replace(/^\d+\. /, "")}<span class="marca">@@${id}@@</span></h2>`);
      i++; continue;
    }
    if (/^---\s*$/.test(l)) { cerrarLista(); i++; continue; }
    if (/^\|/.test(l)) {
      cerrarLista();
      const filas = [];
      while (i < lineas.length && /^\|/.test(lineas[i])) { filas.push(lineas[i]); i++; }
      const celdas = (f) => f.split("|").slice(1, -1).map((c) => inline(c.trim()));
      const [cab, , ...cuerpo] = filas;
      out.push(`<table><thead><tr>${celdas(cab).map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${cuerpo.map((f) => `<tr>${celdas(f).map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
      continue;
    }
    if ((m = l.match(/^(\d+)\. (.+)/))) {
      if (lista !== "ol") { cerrarLista(); out.push("<ol>"); lista = "ol"; }
      cerrarItem(); item = `<p>${inline(m[2])}</p>`; i++; continue;
    }
    if ((m = l.match(/^- (.+)/))) {
      if (lista !== "ul") { cerrarLista(); out.push("<ul>"); lista = "ul"; }
      cerrarItem(); item = `<p>${inline(m[1])}</p>`; i++; continue;
    }
    if (/^ {3}\S/.test(l) && item !== null) {
      const t = l.trim();
      item += t.startsWith("- ") ? `<p class="vineta">${inline(t.slice(2))}</p>` : inline(t).startsWith("<figure") ? inline(t) : `<p>${inline(t)}</p>`;
      i++;
      continue;
    }
    if (!l.trim()) { if (lista && !/^( {3}|\d+\. |- )/.test(lineas[i + 1] || "")) cerrarLista(); i++; continue; }
    cerrarLista();
    (seccion < 0 ? intro : out).push(`<p>${inline(l)}</p>`);
    i++;
  }
  cerrarLista();
  out.push("</section>");
  return { html: out.join("\n"), secciones, intro: intro.join("") };
}

// ---------- Capturas → JPEG reducidos ----------
for (const f of fs.readdirSync(path.join(MANUAL, "capturas")).filter((f) => f.endsWith(".png"))) {
  const dst = path.join(IMG, f.replace(/\.png$/, ".jpg"));
  execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "82", "-Z", "1800", path.join(MANUAL, "capturas", f), "--out", dst], { stdio: "ignore" });
}

const css = fs.readFileSync(path.join(DIR, "estilos.css"), "utf8");
const marca = `<svg viewBox="0 0 28 28" width="SIZE" height="SIZE"><rect width="28" height="28" rx="8" fill="#0e1726"/><path d="M6 19h16" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><path d="M8 19v-3M11 19v-2M14 19v-4M17 19v-2M20 19v-3" stroke="#fff" stroke-opacity=".55" stroke-width="1.25" stroke-linecap="round"/><circle cx="15.5" cy="10" r="2.6" fill="#d2461c"/><path d="M15.5 12.6V15" stroke="#d2461c" stroke-width="1.5" stroke-linecap="round"/></svg>`;
const fecha = new Date().toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
const fuentes = '<link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">';

const { html, secciones, intro } = aHtml(fs.readFileSync(path.join(MANUAL, "manual.md"), "utf8"));

const indice = (paginas) =>
  `<section class="indice"><div class="intro">${intro}</div><h2>Contenido</h2><ol>${secciones
    .map((s) => `<li${s.num ? ` style="--tone:${TONOS[+s.num - 1]}"` : ""}><span class="t">${s.num ? `<span class="n">${s.num.padStart(2, "0")}</span>` : '<span class="n"></span>'}${s.titulo}</span><span class="dots"></span><span class="p">${paginas?.[s.id] ?? ""}</span></li>`)
    .join("")}</ol></section>`;

const doc = (cuerpo) => `<!doctype html><html lang="es"><head><meta charset="utf-8">${fuentes}<style>${css}</style></head><body>${cuerpo}</body></html>`;

const portada = doc(`<div class="portada">
  <div class="top">${marca.replace(/SIZE/g, "44")}<span>MetroLab</span></div>
  <div class="centro">
    <p class="kick">Manual de usuario</p>
    <h1>Cada número, junto a la lectura que lo produjo.</h1>
    <p class="sub">Ensayos, calibraciones, instrumentos, señales industriales y disponibilidad para las prácticas de metrología e instrumentación industrial.</p>
  </div>
  <div class="pie"><span>metrolab-web.vercel.app</span><span>${fecha}</span></div>
  <div class="tonos"><i style="background:#2457d6"></i><i style="background:#d2461c"></i><i style="background:#7440d0"></i><i style="background:#946200"></i><i style="background:#0a7f9e"></i><i style="background:#08775f"></i></div>
</div>`);

const header = `<div style="width:100%;margin:0 16mm;padding-top:8mm;font-family:Helvetica,Arial,sans-serif;font-size:7.5px;display:flex;justify-content:space-between;align-items:center;color:#5d6a7d;">
  <span style="display:flex;align-items:center;gap:6px;">${marca.replace(/SIZE/g, "12")}<b style="color:#0e1726;font-weight:600;">MetroLab</b></span>
  <span style="letter-spacing:1.4px;text-transform:uppercase;">Manual de usuario</span></div>`;
const footer = `<div style="width:100%;margin:0 16mm;padding-bottom:7mm;font-family:Helvetica,Arial,sans-serif;font-size:7.5px;display:flex;justify-content:space-between;color:#5d6a7d;">
  <span>metrolab-web.vercel.app</span><span style="color:#0e1726;font-weight:bold;"><span class="pageNumber"></span><span style="color:#b9c2ce;font-weight:normal;"> / <span class="totalPages"></span></span></span></div>`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const page = await browser.newPage();
  const pdfContenido = path.join(DIR, "contenido.pdf");
  const pdfPortada = path.join(DIR, "portada.pdf");
  const render = async (archivo, html, opc) => {
    const f = path.join(DIR, archivo);
    fs.writeFileSync(f, html);
    await page.goto("file://" + f);
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ format: "A4", printBackground: true, ...opc });
  };
  const opcContenido = { path: pdfContenido, displayHeaderFooter: true, headerTemplate: header, footerTemplate: footer, margin: { top: "22mm", bottom: "20mm", left: "16mm", right: "16mm" } };

  // Pasada 1: localizar en qué página queda cada sección (marcadores @@id@@).
  await render("manual.html", doc(indice() + html), opcContenido);
  const paginas = Object.fromEntries(
    execFileSync("swift", [path.join(DIR, "paginas.swift"), pdfContenido]).toString().trim().split("\n").map((l) => l.split("\t")).map(([id, p]) => [id, +p]),
  ); // misma numeración que el pie de página (la portada no cuenta)
  // Pasada 2: índice con números de página.
  await render("manual.html", doc(indice(paginas) + html), opcContenido);
  await render("portada.html", portada, { path: pdfPortada, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
  await browser.close();

  execFileSync("swift", [path.join(DIR, "unir.swift"), SALIDA, pdfPortada, pdfContenido]);
  fs.rmSync(pdfContenido);
  fs.rmSync(pdfPortada);
  console.log("PDF listo:", SALIDA, `(${(fs.statSync(SALIDA).size / 1e6).toFixed(1)} MB)`);
})();
