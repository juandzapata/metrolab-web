// Graba los videos de MetroLab siguiendo escenas.json (generado por voces.js).
// Uso: PW_CORE=<ruta>/playwright-core [CHROME=<ejecutable>] [SOLO=1,3] node manual/video/grabar.js
// Salida: grabacion/sesion_<tag>.webm + grabacion/marcas_<tag>.json (tiempos de cada escena).
// Basado en la plantilla del manual de CLA (utilidades escena, clic, mover, escribir).
const fs = require("fs");
const path = require("path");
const { chromium } = require(process.env.PW_CORE || "playwright-core");

const DIR = __dirname;
const BASE = process.env.BASE || "https://metrolab-web.vercel.app";
const PAUSA_FINAL = 0.8; // segundos extra al terminar cada audio

const escenas = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(DIR, "escenas.json"), "utf8")).map((e) => [e.id, e]));
const outDir = path.join(DIR, "grabacion");
const SOLO = process.env.SOLO ? process.env.SOLO.split(",").map(Number) : null;
const TAG = SOLO ? "v" + SOLO.join("") : "todos";
fs.mkdirSync(outDir, { recursive: true });

// Cursor visible y anillo en cada clic.
const initScript = () => {
  const css = `#pw-cursor{position:fixed;z-index:2147483647;width:22px;height:22px;margin:-3px 0 0 -3px;pointer-events:none;
      background:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22'><path d='M3 2l15 8-6.5 1.6L9 18z' fill='black' stroke='white' stroke-width='1.5'/></svg>") no-repeat}
    .pw-click{position:fixed;z-index:2147483646;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;pointer-events:none;
      border:3px solid #d2461c;animation:pwc .6s ease-out forwards}
    @keyframes pwc{from{transform:scale(.3);opacity:1}to{transform:scale(1.4);opacity:0}}
    nextjs-portal{display:none!important}`;
  const add = () => {
    if (document.getElementById("pw-cursor")) return;
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    const c = document.createElement("div"); c.id = "pw-cursor"; c.style.left = "-50px"; c.style.top = "-50px"; document.body.appendChild(c);
    document.addEventListener("mousemove", (e) => { c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px"; }, true);
    document.addEventListener("mousedown", (e) => {
      const r = document.createElement("div"); r.className = "pw-click"; r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
      document.body.appendChild(r); setTimeout(() => r.remove(), 700);
    }, true);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add();
};

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, headless: !process.env.VER });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: outDir, size: { width: 1440, height: 900 } } });
  await context.addInitScript(initScript);
  const page = await context.newPage();
  const t0 = Date.now();
  const seg = () => (Date.now() - t0) / 1000;
  const sleep = (s) => page.waitForTimeout(s * 1000);

  // --- utilidades ---
  const marcas = [];
  const mover = async (loc) => {
    await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox();
    if (b) await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 25 });
    await sleep(0.3);
  };
  const clic = async (loc) => { await mover(loc); await loc.click(); await sleep(0.4); };
  const escribir = async (loc, texto) => { await clic(loc); await loc.fill(""); await loc.pressSequentially(texto, { delay: 45 }); };
  const arrastrar = async (loc, dy) => {
    await mover(loc);
    const b = await loc.boundingBox();
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.mouse.down();
    await page.mouse.move(x, y + dy, { steps: 30 });
    await page.mouse.up();
    await sleep(0.5);
  };
  const scroll = async (dy) => { await page.mouse.wheel(0, dy); await sleep(0.9); };
  const ir = async (ruta) => { await page.goto(BASE + ruta); await page.waitForLoadState("networkidle"); await sleep(0.6); };
  const escena = async (id, fn) => {
    const e = escenas[id];
    if (!e || (SOLO && !SOLO.includes(e.video))) return;
    const ini = seg();
    console.log(`Escena ${id} · ${e.titulo}`);
    await fn();
    const falta = e.duracion + PAUSA_FINAL - (seg() - ini);
    if (falta > 0) await sleep(falta);
    marcas.push({ id, video: e.video, ini, fin: seg(), esperas: [] });
    fs.writeFileSync(path.join(outDir, `marcas_${TAG}.json`), JSON.stringify(marcas, null, 2));
  };
  const toca = (v) => !SOLO || SOLO.includes(v);

  try {
    // Sin video 1, se cargan los datos de ejemplo fuera de cámara (este tramo no entra en el montaje).
    await ir("/");
    if (!toca(1)) {
      await page.getByRole("button", { name: "Cargar datos de ejemplo" }).click();
      await page.getByText("TER-001").first().waitFor();
    }

    // ================= VIDEO 1 · Primeros pasos =================
    if (toca(1)) {
      await escena("1.1", async () => {
        await mover(page.getByRole("heading", { level: 1 }));
        await sleep(1);
        await mover(page.locator("figure"));
      });
      await escena("1.2", async () => {
        await clic(page.getByRole("button", { name: "Cargar datos de ejemplo" }));
        await page.getByText("TER-001").first().waitFor();
        await scroll(500);
        await mover(page.getByRole("heading", { name: "Ensayos recientes" }));
        await scroll(-500);
      });
      await escena("1.3", async () => {
        await arrastrar(page.locator("figure [data-punto]").nth(3), -60);
        await sleep(0.8);
        await arrastrar(page.locator("figure [data-punto]").nth(1), 50);
        await mover(page.getByText("Incertidumbre tipo").first());
      });
      await escena("1.4", async () => {
        await clic(page.getByRole("button", { name: "Restablecer" }));
      });
      await escena("1.5", async () => {
        await scroll(700);
        await mover(page.getByRole("heading", { name: "Calibraciones por atender" }));
        await sleep(0.6);
        await mover(page.getByText("Los datos se guardan solo en este navegador"));
      });
      await escena("1.6", async () => {
        await scroll(-1500);
        for (const n of ["Prácticas", "Ensayos", "Calibraciones", "Instrumentos", "Señales", "Disponibilidad"]) {
          await mover(page.locator("header nav").getByRole("link", { name: n }));
          await sleep(0.4);
        }
      });
    }

    // ================= VIDEO 2 · Registrar y analizar un ensayo =================
    if (toca(2)) {
      await ir("/ensayos");
      await escena("2.1", async () => {
        await mover(page.getByRole("heading", { name: "Ensayos", exact: true }));
        await clic(page.locator("main").getByRole("link", { name: "Nuevo ensayo" }));
        await page.getByText("Vista previa en vivo").waitFor();
      });
      await escena("2.2", async () => {
        await escribir(page.getByLabel("Título *"), "Temperatura del baño termostático");
        await clic(page.getByLabel("Magnitud *"));
        await page.getByLabel("Magnitud *").selectOption("Temperatura");
        await sleep(0.4);
        await clic(page.getByLabel("Instrumento (opcional)"));
        await page.getByLabel("Instrumento (opcional)").selectOption({ label: "TER-001 · Termómetro digital de punzón" });
        await mover(page.getByLabel("Unidad *"));
      });
      await escena("2.3", async () => {
        const ta = page.locator("textarea");
        await clic(ta);
        for (const v of ["28,1", "28,3", "28,2", "28,4", "28,0"]) {
          await ta.pressSequentially(v, { delay: 60 });
          await ta.press("Enter");
          await sleep(0.5);
        }
        await mover(page.getByText("Vista previa en vivo"));
      });
      await escena("2.4", async () => {
        await clic(page.getByRole("button", { name: "Guardar ensayo" }));
        await page.getByText("Lecturas en orden de adquisición").waitFor();
        await sleep(0.6);
        await mover(page.getByText("Promedio").first());
      });
      await escena("2.5", async () => {
        await mover(page.locator("[data-punto]").nth(1));
        await sleep(1.2);
        await mover(page.locator("[data-punto]").nth(3));
      });
      await escena("2.6", async () => {
        await arrastrar(page.locator("[data-punto]").nth(4), 70);
        await mover(page.getByText("Explorando: el ensayo guardado no cambia."));
        await mover(page.getByRole("button", { name: "Guardar como copia" }));
      });
      await escena("2.7", async () => {
        await clic(page.getByRole("button", { name: "Restablecer" }));
        await clic(page.getByRole("button", { name: "Ver procedimiento" }));
        await scroll(500);
        await mover(page.getByRole("heading", { name: "Varianza muestral" }));
        await scroll(400);
        await mover(page.getByRole("heading", { name: "Incertidumbre tipo A del promedio" }));
      });
      await escena("2.8", async () => {
        const r = page.locator('input[type="range"]');
        await mover(r);
        const b = await r.boundingBox();
        await page.mouse.down();
        await page.mouse.move(b.x + b.width * 0.55, b.y + b.height / 2, { steps: 40 });
        await page.mouse.up();
        await sleep(0.8);
      });
      await escena("2.9", async () => {
        const sec = page.locator("section[aria-labelledby=incertidumbre]");
        await mover(sec.getByRole("heading", { name: "Incertidumbre del resultado" }));
        await clic(page.getByRole("button", { name: /Usar la del instrumento/ }));
        await escribir(page.getByLabel(/U certificado/), "0,2");
        await escribir(page.getByLabel("k certificado"), "2");
        await sleep(0.5);
        await sec.locator("table").scrollIntoViewIfNeeded();
        await mover(sec.getByText("Incertidumbre expandida U"));
        await page.evaluate(() => document.querySelector("section[aria-labelledby=incertidumbre]").scrollIntoView({ block: "start", behavior: "smooth" }));
        await sleep(0.8);
        await mover(sec.getByText("Resultado", { exact: true }));
      });
    }

    // ================= VIDEO 3 · Calibración multipunto =================
    if (toca(3)) {
      await ir("/calibraciones");
      await escena("3.1", async () => {
        await clic(page.getByRole("link", { name: "Nueva calibración" }));
        await page.getByText("Puntos de calibración").waitFor();
        await escribir(page.getByLabel("Título *"), "Calibración del manómetro");
        await clic(page.getByLabel("Instrumento calibrado"));
        await page.getByLabel("Instrumento calibrado").selectOption({ label: "MAN-001 · Manómetro de carátula" });
        await sleep(0.4);
        await mover(page.getByLabel(/Intervalo calibrado/));
      });
      await escena("3.2", async () => {
        await page.getByRole("heading", { name: "Puntos de calibración" }).scrollIntoViewIfNeeded();
        const datos = [["0", "0"], ["5", "5,10"], ["10", "10,00"]];
        for (const [k, [r, v]] of datos.entries()) {
          await escribir(page.getByLabel(`Referencia del punto ${k + 1}`), r);
          await escribir(page.getByLabel(`Indicación del punto ${k + 1}`), v);
        }
      });
      await escena("3.3", async () => {
        await clic(page.getByRole("button", { name: "Agregar recorrido de bajada" }));
        for (const [k, v] of [[4, "10,00"], [5, "5,04"], [6, "0"]]) await escribir(page.getByLabel(`Indicación del punto ${k}`), v);
        await mover(page.getByText("Vista previa en vivo"));
      });
      await escena("3.4", async () => {
        await page.getByLabel(/Tolerancia ±/).scrollIntoViewIfNeeded();
        await escribir(page.getByLabel(/Tolerancia ±/), "0,10");
        await page.evaluate(() => [...document.querySelectorAll("h2")].find((h) => h.textContent === "Puntos de calibración")?.scrollIntoView({ block: "start", behavior: "smooth" }));
        await sleep(1);
        await mover(page.locator("tbody").getByText("En el límite", { exact: true }).first());
        await sleep(0.6);
        await mover(page.locator("tbody").getByText("Dentro", { exact: true }).first());
      });
      await escena("3.5", async () => {
        await clic(page.getByRole("button", { name: "Guardar calibración" }));
        await page.getByText("Histéresis H").waitFor();
        await sleep(0.5);
        await mover(page.getByText("Error máximo"));
        await sleep(0.6);
        await mover(page.getByText("Histéresis H"));
        await scroll(350);
        await mover(page.getByText(/Tolerancia ±0,1 bar:/));
      });
      await escena("3.6", async () => {
        await scroll(-350);
        await clic(page.getByRole("button", { name: "Error", exact: true }));
        await sleep(0.8);
        await mover(page.getByText(/\+tolerancia/));
      });
      await escena("3.7", async () => {
        await clic(page.getByRole("button", { name: "Ver procedimiento" }));
        await scroll(600);
        await mover(page.getByRole("heading", { name: "Histéresis observada" }));
        await scroll(800);
        await mover(page.getByRole("heading", { name: "Pares para histéresis" }));
      });
    }

    // ================= VIDEO 4 · Señales industriales =================
    if (toca(4)) {
      await ir("/senales");
      await escena("4.1", async () => {
        await mover(page.getByRole("button", { name: /Nivel de tanque/ }));
        await sleep(0.5);
        await mover(page.getByRole("heading", { name: "Configuración del canal" }));
        await mover(page.getByLabel(/S₁/));
      });
      await escena("4.2", async () => {
        await escribir(page.getByLabel(/Señal recibida/), "12");
        await mover(page.getByText("Indicación en el PLC"));
      });
      await escena("4.3", async () => {
        await clic(page.getByRole("button", { name: "Magnitud → señal" }));
        await escribir(page.getByRole("textbox", { name: "Valor físico (m)", exact: true }), "3,75");
        await mover(page.getByText("Señal esperada").first());
      });
      await escena("4.4", async () => {
        await clic(page.getByRole("button", { name: "Señal → magnitud" }));
        await escribir(page.getByLabel(/Señal recibida/), "12");
        await clic(page.getByLabel(/Modo práctica/));
        await escribir(page.getByLabel(/Tu predicción/), "2,4");
        await clic(page.getByRole("button", { name: "Revelar" }));
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
        await sleep(0.8);
        await mover(page.getByText(/Tu predicción fue/));
      });
      await escena("4.5", async () => {
        await clic(page.getByLabel(/Modo práctica/));
        await page.getByRole("heading", { name: "Investigar una diferencia" }).scrollIntoViewIfNeeded();
        await escribir(page.getByLabel(/Valor del patrón/), "3,75");
        await escribir(page.getByLabel(/Señal medida/), "15,8");
        await scroll(300);
        await mover(page.getByText("Error (indicación − patrón)"));
      });
    }

    // ================= VIDEO 5 · Disponibilidad =================
    if (toca(5)) {
      await ir("/disponibilidad");
      await escena("5.1", async () => {
        await escribir(page.getByLabel(/Tiempo planificado/), "480");
      });
      await escena("5.2", async () => {
        await clic(page.getByRole("button", { name: "Agregar parada" }));
        await escribir(page.getByLabel(/Duración 1/), "60");
        await clic(page.getByRole("button", { name: "Agregar parada" }));
        await escribir(page.getByLabel(/Duración 2/), "30");
        await escribir(page.getByLabel(/Inicio \(min\)/).nth(1), "120");
      });
      await escena("5.3", async () => {
        await mover(page.getByText(/La máquina estuvo disponible/));
        await sleep(0.8);
        await mover(page.getByRole("img", { name: "Línea del turno con las paradas" }));
      });
      await escena("5.4", async () => {
        await mover(page.getByRole("heading", { name: "Cálculo explicado" }));
        await scroll(250);
        await mover(page.getByText(/Cada minuto de parada resta/));
      });
      await escena("5.5", async () => {
        await escribir(page.getByLabel(/Duración 2/), "500");
        await page.getByText("Revisa los datos").scrollIntoViewIfNeeded();
        await mover(page.getByText("Revisa los datos"));
      });
      await escena("5.6", async () => {
        await escribir(page.getByLabel(/Duración 2/), "30");
        const btn = page.getByRole("button", { name: "Continuar con OEE" });
        await btn.scrollIntoViewIfNeeded();
        await clic(btn);
        await escribir(page.getByLabel("Tiempo de ciclo ideal por pieza"), "1");
        await escribir(page.getByLabel("Piezas producidas (N)"), "350");
        await escribir(page.getByLabel("Piezas buenas a la primera (G)"), "336");
      });
      await escena("5.7", async () => {
        await page.getByText("Disponibilidad (A)").scrollIntoViewIfNeeded();
        for (const t of ["Disponibilidad (A)", "Rendimiento (R)", "Calidad (Q)"]) {
          await mover(page.getByText(t, { exact: true }));
          await sleep(0.7);
        }
        await scroll(250);
        await mover(page.getByText("OEE = A × R × Q"));
      });
      await escena("5.8", async () => {
        await page.getByRole("heading", { name: "Dónde se pierde el tiempo" }).scrollIntoViewIfNeeded();
        await scroll(150);
        await mover(page.getByText(/por paradas/).last());
        await sleep(0.6);
        await mover(page.getByText(/por rendimiento/).last());
        await sleep(0.6);
        await mover(page.getByText(/por calidad/).last());
      });
    }

    // ================= VIDEO 6 · Prácticas de clase =================
    if (toca(6)) {
      await ir("/practicas");
      await escena("6.1", async () => {
        await mover(page.getByRole("link", { name: /Nivel de un tanque/ }));
        await sleep(0.6);
        await mover(page.getByRole("link", { name: /Calibración de un manómetro/ }));
      });
      await escena("6.2", async () => {
        await clic(page.getByRole("link", { name: /Nivel de un tanque/ }));
        await page.getByRole("heading", { name: "Situación" }).waitFor();
        await mover(page.getByRole("heading", { name: "Situación" }));
        await sleep(0.8);
        await page.getByRole("heading", { name: "Pregunta" }).scrollIntoViewIfNeeded();
        await mover(page.getByText(/¿qué nivel mostrará el PLC/));
      });
      await escena("6.3", async () => {
        await page.getByLabel("Tu nombre (opcional)").scrollIntoViewIfNeeded();
        await escribir(page.getByLabel("Tu nombre (opcional)"), "Ana");
        await page.getByRole("heading", { name: "Pregunta" }).scrollIntoViewIfNeeded();
        await escribir(page.getByLabel("Nivel que mostrará el PLC (m)"), "2,5");
        await escribir(page.getByLabel(/Diferencia PLC − patrón/), "-0,5");
        await escribir(page.getByLabel(/Cómo lo calculaste/), "12 mA es la mitad del intervalo.");
      });
      await escena("6.4", async () => {
        await clic(page.getByRole("button", { name: "Revelar resultado" }));
        await page.locator("section[aria-labelledby=resultado]").scrollIntoViewIfNeeded();
        await sleep(0.5);
        await mover(page.getByText("El PLC indica", { exact: true }));
        await sleep(0.6);
        await mover(page.getByText("Coincide").first());
      });
      await escena("6.5", async () => {
        const c = page.getByLabel("Conclusión");
        await c.scrollIntoViewIfNeeded();
        await escribir(c, "El PLC indica 0,50 m menos que el patrón.");
      });
      await escena("6.6", async () => {
        await ir("/practicas/manometro");
        await page.getByRole("heading", { name: "Lecturas" }).scrollIntoViewIfNeeded();
        await mover(page.getByRole("heading", { name: "Lecturas" }));
        await sleep(0.6);
        await mover(page.locator("tbody tr").nth(1));
        await sleep(0.6);
        await clic(page.getByRole("button", { name: "Error", exact: true }));
      });
    }
  } catch (err) {
    console.error("ERROR:", err.message);
    process.exitCode = 1;
  }

  const video = page.video();
  await context.close();
  await browser.close();
  const webm = path.join(outDir, `sesion_${TAG}.webm`);
  fs.renameSync(await video.path(), webm);
  fs.writeFileSync(path.join(outDir, `marcas_${TAG}.json`), JSON.stringify(marcas, null, 2));
  console.log("Grabación lista:", webm);
})();
