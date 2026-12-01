import { test } from "node:test";
import assert from "node:assert/strict";
import { combinar, decimalesResultado, presupuesto } from "./incertidumbre.ts";
import { estadisticas } from "./calc.ts";

const near = (a: number | undefined, b: number, tol = 1e-4) =>
  assert.ok(a !== undefined && Math.abs(a - b) < tol, `${a} ≈ ${b}`);

test("dos aportes de 0,03 y 0,04 mm dan 0,05 mm; con k = 2, 0,10 mm", () => {
  near(combinar([0.03, 0.04]), 0.05, 1e-12);
  // 0,03 como tipo A (s/√n) y 0,04 como certificado (U/k).
  const r = presupuesto({ s: 0.03 * 2, n: 4, ucert: 0.08, kcert: 2, k: 2 });
  near(r.uc, 0.05, 1e-12);
  near(r.U, 0.1, 1e-12);
  near(r.aplicables[0].contribucion, 36, 1e-9);
  near(r.aplicables[1].contribucion, 64, 1e-9);
});

test("ejemplo de la guía: temperatura más certificado de 0,10 °C estándar", () => {
  const st = estadisticas([28.1, 28.3, 28.2, 28.4, 28.0]);
  const r = presupuesto({ s: st.s, n: st.n, ucert: 0.2, kcert: 2, k: 2 });
  near(r.uc, 0.12247);
  near(r.U, 0.24495);
  assert.equal(decimalesResultado(r.U!), 2); // (28,20 ± 0,24) °C
});

test("resolución digital d/√12", () => {
  const r = presupuesto({ n: 1, resolucion: 0.1 });
  near(r.aplicables.find((a) => a.id === "resolucion")?.u, 0.1 / Math.sqrt(12), 1e-12);
});

test("una sola lectura: el tipo A no aplica y se explica", () => {
  const r = presupuesto({ n: 1, k: 2 });
  assert.equal(r.aportes[0].u, undefined);
  assert.match(r.aportes[0].motivo!, /al menos dos lecturas/);
  assert.equal(r.uc, undefined);
});

test("validaciones del certificado, la resolución y k", () => {
  assert.ok(presupuesto({ n: 3, s: 1, ucert: 0.2 }).errores.some((e) => e.includes("factor de cobertura k del certificado")));
  assert.ok(presupuesto({ n: 3, s: 1, resolucion: 0 }).errores.length);
  assert.ok(presupuesto({ n: 3, s: 1, k: 0 }).errores.length);
});

test("decimales del resultado: U con dos cifras significativas", () => {
  assert.equal(decimalesResultado(0.2449), 2);
  assert.equal(decimalesResultado(0.0707), 3);
  assert.equal(decimalesResultado(1.3), 1);
  assert.equal(decimalesResultado(12), 0);
});
