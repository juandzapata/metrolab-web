// Run: npm test  (node --test, native TypeScript type stripping)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  comparar,
  disponibilidad,
  estadisticas,
  estadoCalibracion,
  fmt,
  mensajeLecturas,
  parseLecturas,
  sumarMeses,
} from "./calc.ts";

const near = (a: number | undefined, b: number, tol = 1e-4) =>
  assert.ok(a !== undefined && Math.abs(a - b) < tol, `${a} ≈ ${b}`);

test("serie de temperatura del documento", () => {
  const r = estadisticas([28.1, 28.3, 28.2, 28.4, 28.0]);
  assert.equal(r.n, 5);
  near(r.media, 28.2);
  near(r.s, 0.1581);
  near(r.uA, 0.0707);
  assert.equal(fmt(r.s), "0,1581");
  assert.equal(fmt(r.uA), "0,0707");
});

test("una sola lectura no estima dispersión", () => {
  const r = estadisticas([10.02]);
  assert.equal(r.s, undefined);
  assert.equal(r.uA, undefined);
});

test("comparación dimensional", () => {
  const c = comparar(10.02, 10.0, "mm");
  near(c.error, 0.02);
  near(c.correccion, -0.02);
  near(c.porcentual, 0.2);
  assert.equal(fmt(c.error, 4, true), "+0,02");
});

test("referencia cero: porcentaje indefinido", () => {
  const c = comparar(0.05, 0, "mm");
  near(c.error, 0.05);
  assert.equal(c.porcentual, undefined);
  assert.ok(c.motivoSinRelativo);
});

test("°C no admite error relativo", () => {
  assert.equal(comparar(25.3, 25, "°C").porcentual, undefined);
});

test("disponibilidad 480/60 y 480/120", () => {
  near(disponibilidad(480, [{ duracion: 60 }]).disponibilidad, 0.875);
  assert.equal(disponibilidad(480, [{ duracion: 60 }]).operativo, 420);
  near(disponibilidad(480, [{ duracion: 120 }]).disponibilidad, 0.75);
  near(disponibilidad(480, []).disponibilidad, 1);
});

test("disponibilidad: validaciones", () => {
  assert.ok(disponibilidad(0, []).errores.length);
  assert.ok(disponibilidad(480, [{ duracion: -5 }]).errores.length);
  assert.ok(disponibilidad(480, [{ duracion: 300 }, { duracion: 300 }]).errores.length);
  const solape = disponibilidad(480, [
    { inicio: 10, duracion: 30 },
    { inicio: 30, duracion: 10 },
  ]);
  assert.ok(solape.errores.some((e) => e.includes("solapan")));
  assert.ok(disponibilidad(480, [{ inicio: 470, duracion: 20 }]).errores.length);
});

test("parseLecturas con coma o punto decimal", () => {
  assert.deepEqual(parseLecturas("28,1 / 28,3 / 28,2").valores, [28.1, 28.3, 28.2]);
  assert.deepEqual(parseLecturas("28.1, 28.3\n28.2").valores, [28.1, 28.3, 28.2]);
  assert.deepEqual(parseLecturas("1;2;abc").invalidos, [{ pos: 3, texto: "abc" }]);
});

test("mensaje de lectura mal escrita indica posición y valor", () => {
  const r = parseLecturas("28,1\n28,3\nabc\n28,4");
  assert.deepEqual(r.valores, [28.1, 28.3, 28.4]);
  assert.equal(mensajeLecturas(r.invalidos), "Revisa la lectura 3: “abc” debe ser un número.");
  assert.equal(
    mensajeLecturas(parseLecturas("x 1 2 y 3 z").invalidos),
    "Revisa las lecturas 1, 4 y 6: “x”, “y” y “z” deben ser números.",
  );
  assert.equal(mensajeLecturas([]), undefined);
});

test("fechas de calibración", () => {
  assert.equal(sumarMeses("2026-01-31", 1), "2026-02-28");
  assert.equal(sumarMeses("2025-10-01", 12), "2026-10-01");
  assert.equal(estadoCalibracion(undefined, "2026-11-23"), "sin_fecha");
  assert.equal(estadoCalibracion("2026-11-22", "2026-11-23"), "vencida");
  assert.equal(estadoCalibracion("2026-11-23", "2026-11-23"), "hoy");
  assert.equal(estadoCalibracion("2026-12-01", "2026-11-23"), "vigente");
});
