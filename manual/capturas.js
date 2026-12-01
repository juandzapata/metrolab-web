// Toma las capturas del manual en manual/capturas/F<n>-<nn>-<descripcion>.png.
// Uso: PW_CORE=<ruta>/playwright-core [CHROME=<ejecutable>] [BASE=<url>] node manual/capturas.js
// Usa un perfil nuevo: los datos de MetroLab viven en el navegador, así que siempre parte de los datos de ejemplo.
const fs = require("fs");
const path = require("path");
const { chromium } = require(process.env.PW_CORE || "playwright-core");

const BASE = process.env.BASE || "https://metrolab-web.vercel.app";
const OUT = path.join(__dirname, "capturas");
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  page.on("dialog", (d) => d.dismiss()); // parada: nunca se confirma Eliminar ni Archivar
  const pausa = (ms = 500) => page.waitForTimeout(ms);
  const arriba = () => page.evaluate(() => window.scrollTo(0, 0));
  // Captura del viewport, de la página completa o de un elemento.
  const shot = async (nombre, opc = {}) => {
    await pausa(opc.espera ?? 500);
    const file = path.join(OUT, `${nombre}.png`);
    if (opc.el) {
      await page.addStyleTag({ content: "header{position:relative!important}" });
      await opc.el.screenshot({ path: file });
    }
    else if (opc.full) {
      await page.addStyleTag({ content: "header{position:relative!important}" });
      await arriba();
      await pausa(200);
      await page.screenshot({ path: file, fullPage: true });
    } else await page.screenshot({ path: file });
    console.log("Captura", nombre);
  };
  const ir = async (ruta) => {
    await page.goto(BASE + ruta);
    await page.waitForLoadState("networkidle");
    await pausa(400);
  };

  // ===== F1 Primeros pasos =====
  await ir("/");
  await shot("F1-01-inicio-vacio");
  await page.getByRole("button", { name: "Cargar datos de ejemplo" }).click();
  await page.getByText("TER-001").first().waitFor();
  const p = page.locator("figure [data-punto]").nth(3);
  await p.focus();
  for (let k = 0; k < 4; k++) await page.keyboard.press("ArrowUp");
  await shot("F1-02-serie-de-ejemplo-explorada");
  await page.getByRole("button", { name: "Restablecer" }).click();
  await page.mouse.wheel(0, 700);
  await shot("F1-03-ensayos-recientes-y-calibraciones");
  await arriba();
  await shot("F1-04-menu", { el: page.locator("header") });

  // ===== F2 Registrar un ensayo =====
  await ir("/ensayos");
  await shot("F2-01-lista-de-ensayos");
  await ir("/ensayos/nuevo");
  await page.getByRole("button", { name: "Guardar ensayo" }).click();
  await shot("F2-02-validacion");
  await page.getByLabel("Título *").fill("Temperatura del baño termostático");
  await page.getByLabel("Magnitud *").selectOption("Temperatura");
  await page.getByLabel("Instrumento (opcional)").selectOption({ label: "TER-001 · Termómetro digital de punzón" });
  await page.locator("textarea").fill("28,1\n28,3\n28,2\n28,4\n28,0");
  await page.getByLabel("Condiciones ambientales (opcional)").fill("Baño a 28 °C, agitación constante");
  await shot("F2-03-formulario-con-vista-previa");
  await page.locator("textarea").fill("28,1\n28,3\nabc\n28,4");
  await shot("F2-04-lectura-no-valida", { el: page.locator("textarea").locator("..").locator("..") });
  await page.locator("textarea").fill("28,1\n28,3\n28,2\n28,4\n28,0");
  await page.getByRole("button", { name: "Guardar ensayo" }).click();
  await page.waitForURL(/ensayos\/ver/);

  // ===== F3 Analizar un ensayo =====
  await page.getByText("Lecturas en orden de adquisición").waitFor();
  await shot("F3-01-analisis");
  await page.locator("[data-punto]").nth(3).hover();
  await shot("F3-02-desviacion-de-una-lectura");
  await page.locator("[data-punto]").nth(4).focus();
  for (let k = 0; k < 5; k++) await page.keyboard.press("ArrowDown");
  await shot("F3-03-explorando");
  await page.getByRole("button", { name: "Restablecer" }).click();
  await page.getByRole("button", { name: "Ver procedimiento" }).click();
  await page.getByRole("heading", { name: "Procedimiento" }).scrollIntoViewIfNeeded();
  await shot("F3-04-procedimiento");
  await page.getByRole("heading", { name: "Incertidumbre tipo A del promedio" }).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 250);
  await shot("F3-05-simulador-de-n");
  await page.getByRole("heading", { name: "Datos originales" }).scrollIntoViewIfNeeded();
  await shot("F3-06-datos-originales");
  await ir("/ensayos");
  await page.getByRole("link", { name: /bloque patrón/ }).click();
  await page.getByText("Corrección").first().waitFor();
  await shot("F3-07-comparacion-con-referencia");
  await ir("/ensayos");
  await page.getByRole("link", { name: /Temperatura ambiente/ }).first().click();
  await page.getByRole("button", { name: /Usar la del instrumento/ }).click();
  await page.getByRole("button", { name: "Ver cálculo de la incertidumbre" }).click();
  await shot("F3-08-incertidumbre", { el: page.locator("section[aria-labelledby=incertidumbre]") });

  // ===== F4 Duplicar y modificar =====
  await ir("/ensayos");
  await page.getByRole("link", { name: /Temperatura ambiente/ }).first().click();
  await page.getByRole("link", { name: "Duplicar y modificar" }).click();
  await page.waitForFunction(() => document.querySelector("textarea")?.value.includes("28,4"));
  await page.locator("textarea").fill("28,1\n28,3\n28,2\n28,4\n30");
  await shot("F4-01-copia-en-edicion");
  await page.getByRole("button", { name: "Guardar ensayo" }).click();
  await page.waitForURL(/ensayos\/ver/);
  await page.getByText("Copia modificada de").waitFor();
  await shot("F4-02-copia-guardada");

  // ===== F5 Instrumentos =====
  await ir("/instrumentos");
  await shot("F5-01-lista-de-instrumentos");
  await page.getByRole("button", { name: /Vencidas/ }).click();
  await shot("F5-02-filtro-vencidas");
  await ir("/instrumentos/editar");
  await page.getByLabel("Código único *").fill("cal-001");
  await page.getByLabel("Nombre *").fill("Calibrador digital");
  await page.getByLabel("Categoría *").selectOption("Dimensional");
  await page.getByLabel("Magnitud *").selectOption("Longitud");
  await page.getByLabel("Última calibración").fill("2026-06-01");
  await page.getByLabel(/Intervalo de calibración/).fill("12");
  await page.getByRole("button", { name: "Guardar" }).click();
  await page.getByText("Ya existe un instrumento con este código.").waitFor();
  await shot("F5-03-registro-y-codigo-repetido", { full: true });
  await page.getByLabel("Código único *").fill("cal-002");
  await page.getByRole("button", { name: "Guardar" }).click();
  await page.waitForURL(/ficha/);
  await ir("/instrumentos");
  await page.getByRole("link", { name: /MAN-001/ }).click();
  await page.getByText("Ficha técnica").waitFor();
  await shot("F5-04-ficha", { full: true });
  await page.getByRole("button", { name: "Archivar" }).hover();
  await shot("F5-05-archivar-sin-confirmar");

  // ===== F6 Calibración multipunto =====
  await ir("/calibraciones");
  await shot("F6-01-lista-de-calibraciones");
  await ir("/calibraciones/nueva");
  await page.getByLabel("Título *").fill("Calibración del manómetro MAN-001");
  await page.getByLabel("Instrumento calibrado").selectOption({ label: "MAN-001 · Manómetro de carátula" });
  await page.getByLabel("Patrón utilizado").fill("Balanza de pesos muertos");
  await page.getByLabel(/Tolerancia ±/).fill("0,10");
  await page.getByLabel("Referencia del punto 1").fill("0");
  await page.getByLabel("Indicación del punto 1").fill("0");
  await page.getByLabel("Referencia del punto 2").fill("5");
  await page.getByLabel("Indicación del punto 2").fill("5,10");
  await page.getByLabel("Referencia del punto 3").fill("10");
  await page.getByLabel("Indicación del punto 3").fill("10,00");
  await shot("F6-02-puntos-de-subida");
  await page.getByRole("button", { name: "Agregar recorrido de bajada" }).click();
  await page.getByLabel("Indicación del punto 4").fill("10,00");
  await page.getByLabel("Indicación del punto 5").fill("5,04");
  await page.getByLabel("Indicación del punto 6").fill("0");
  await page.getByRole("heading", { name: "Puntos de calibración" }).scrollIntoViewIfNeeded();
  await shot("F6-03-recorrido-de-bajada-y-vista-previa");
  await page.getByRole("button", { name: "Guardar calibración" }).click();
  await page.waitForURL(/calibraciones\/ver/);
  await page.getByText("Histéresis H").waitFor();
  await shot("F6-04-resultado");
  await page.getByRole("button", { name: "Error", exact: true }).click();
  await page.getByLabel("En % del intervalo").check();
  await shot("F6-05-grafica-de-error");
  await page.getByRole("button", { name: "Ver procedimiento" }).click();
  await page.getByRole("heading", { name: "Procedimiento" }).scrollIntoViewIfNeeded();
  await shot("F6-06-procedimiento");
  await page.getByRole("heading", { name: "Pares para histéresis" }).scrollIntoViewIfNeeded();
  await shot("F6-07-tablas");

  // ===== F7 Señales industriales =====
  await ir("/senales");
  await shot("F7-01-senales");
  await page.getByRole("button", { name: "Magnitud → señal" }).click();
  await page.getByRole("textbox", { name: "Valor físico (m)", exact: true }).fill("3,75");
  await shot("F7-02-magnitud-a-senal");
  await page.getByRole("button", { name: "Señal → magnitud" }).click();
  await page.getByLabel(/Señal recibida/).fill("12");
  await page.getByLabel(/Modo práctica/).check();
  await page.getByLabel(/Tu predicción/).fill("2,4");
  await page.getByRole("heading", { name: "Calcular" }).scrollIntoViewIfNeeded();
  await shot("F7-03-modo-practica-antes");
  await page.getByRole("button", { name: "Revelar" }).click();
  await arriba();
  await page.mouse.wheel(0, 250);
  await shot("F7-04-modo-practica-revelado");
  await page.getByLabel(/Modo práctica/).uncheck();
  await page.getByLabel(/Señal recibida/).fill("22");
  await arriba();
  await page.mouse.wheel(0, 250);
  await shot("F7-05-extrapolacion");
  await page.getByLabel(/Señal recibida/).fill("12");
  await page.getByLabel(/Valor del patrón/).fill("3,75");
  await page.getByLabel(/Señal medida/).fill("15,8");
  await page.getByRole("heading", { name: "Investigar una diferencia" }).scrollIntoViewIfNeeded();
  await shot("F7-06-investigar-diferencia");
  await page.getByRole("button", { name: "Ver procedimiento" }).click();
  await page.getByText("La señal recorre").scrollIntoViewIfNeeded();
  await shot("F7-07-procedimiento");

  // ===== F8 Disponibilidad =====
  await ir("/disponibilidad");
  await shot("F8-01-disponibilidad-vacia");
  await page.getByRole("button", { name: /Cargar ejemplo/ }).click();
  await page.getByRole("button", { name: "Agregar parada" }).click();
  await page.getByLabel(/Duración 2/).fill("30");
  await page.getByLabel(/Inicio \(min\)/).nth(1).fill("120");
  await page.getByLabel("Motivo (opcional)").nth(1).fill("Ajuste de la máquina");
  await shot("F8-02-resultado-y-cinta", { full: true });
  await page.getByLabel(/Duración 2/).fill("500");
  await page.getByText("Revisa los datos").waitFor();
  await arriba();
  await shot("F8-03-validacion");
  await page.getByRole("button", { name: "Quitar parada 2" }).click();
  await page.getByRole("button", { name: "Continuar con OEE" }).scrollIntoViewIfNeeded();
  await shot("F8-04-continuar-con-oee", { el: page.getByRole("button", { name: "Continuar con OEE" }).locator("..") });
  await page.getByRole("button", { name: "Continuar con OEE" }).click();
  await page.getByRole("button", { name: /Cargar ejemplo 350/ }).click();
  await shot("F8-05-oee", { el: page.locator("section[aria-labelledby=oee]") });

  // ===== F9 Prácticas de clase =====
  await ir("/practicas");
  await shot("F9-01-practicas");
  await page.getByRole("link", { name: /Nivel de un tanque/ }).click();
  await page.getByRole("heading", { name: "Pregunta" }).waitFor();
  await page.getByLabel("Tu nombre (opcional)").fill("Ana Gómez");
  await page.getByLabel("Nivel que mostrará el PLC (m)").fill("2,5");
  await page.getByLabel(/Diferencia PLC − patrón/).fill("-0,5");
  await page.getByLabel(/Cómo lo calculaste/).fill("12 mA es la mitad del intervalo de 4 a 20 mA, así que el PLC indica la mitad de 5 m.");
  await shot("F9-02-tanque-pregunta", { full: true });
  await page.getByRole("button", { name: "Revelar resultado" }).click();
  await page.getByLabel("Conclusión").fill("El PLC indica 2,50 m, 0,50 m por debajo del patrón: al canal llegan 12 mA en lugar de 13,6 mA.");
  await shot("F9-03-tanque-resultado", { el: page.locator("section[aria-labelledby=resultado]") });
  await ir("/practicas/manometro");
  await page.getByLabel(/Presión donde ocurre/).fill("5");
  await page.getByLabel(/Diferencia entre subida y bajada/).fill("0,06");
  await page.getByLabel(/Cómo la encontraste/).fill("En la tabla, a 5 bar la subida da 5,10 y la bajada 5,04; en la gráfica de error es donde más se separan las curvas.");
  await page.getByRole("button", { name: "Revelar resultado" }).click();
  await shot("F9-04-manometro", { full: true });

  await browser.close();
  console.log("Listo:", fs.readdirSync(OUT).length, "capturas");
})().catch((e) => {
  console.error("ERROR:", e.message);
  process.exit(1);
});
