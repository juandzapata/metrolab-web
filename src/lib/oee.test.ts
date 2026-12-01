import { test } from "node:test";
import assert from "node:assert/strict";
import { cicloEnUnidad, oee } from "./oee.ts";

const near = (a: number | undefined, b: number, tol = 1e-9) =>
  assert.ok(a !== undefined && Math.abs(a - b) < tol, `${a} ≈ ${b}`);

test("turno 480 min, 60 de parada, ciclo 1 min, 350 piezas y 336 buenas", () => {
  const r = oee({ T: 480, O: 420, ciclo: 1, N: 350, G: 336 });
  assert.equal(r.estado, "calculado");
  near(r.A! * 100, 87.5);
  near(r.R! * 100, 250 / 3);
  near(r.Q! * 100, 96);
  near(r.oee! * 100, 70);
  near(r.oeeDirecto! * 100, 70);
  near(r.capacidadProgramada, 480);
  near(r.capacidadOperativa, 420);
  assert.deepEqual(r.cascada, { T: 480, O: 420, produccionIdeal: 350, buenaIdeal: 336 });
});

test("ejemplo de la guía: 380 piezas y 361 buenas → OEE 75,21 %", () => {
  const r = oee({ T: 480, O: 420, ciclo: 1, N: 380, G: 361 });
  near(r.oee! * 100, (361 / 480) * 100);
  near(r.produccionVsProgramada! * 100, (380 / 480) * 100);
});

test("datos faltantes e inválidos", () => {
  const f = oee({ T: 480, O: 420, ciclo: 1 });
  assert.equal(f.estado, "incompleto");
  assert.match(f.mensajes[0], /Faltan las piezas producidas y las piezas buenas/);
  assert.match(oee({ T: 480, O: 420, ciclo: 1, N: 10, G: 11 }).mensajes.join(), /no pueden superar/);
  assert.match(oee({ T: 480, O: 420, ciclo: 0, N: 10, G: 9 }).mensajes.join(), /ciclo ideal debe ser mayor/);
  assert.match(oee({ T: 480, O: 420, ciclo: 1, N: 10.5, G: 9 }).mensajes.join(), /entero/);
  assert.match(oee({ T: 480, O: 0, ciclo: 1, N: 10, G: 9 }).mensajes.join(), /tiempo operativo es cero/);
});

test("divisiones por cero y rendimiento mayor que 100 %", () => {
  const sinPiezas = oee({ T: 480, O: 420, ciclo: 1, N: 0, G: 0 });
  assert.equal(sinPiezas.Q, undefined);
  assert.equal(sinPiezas.estado, "incompleto");
  assert.match(sinPiezas.avisos.join(), /calidad no se puede calcular/);
  assert.match(oee({ T: 480, O: 420, ciclo: 2, N: 300, G: 300 }).avisos.join(), /supera el 100 %/);
});

test("unidades: 8 h equivalen a 480 min y ciclos en s/pieza", () => {
  near(cicloEnUnidad(60, "s", "min"), 1);
  near(cicloEnUnidad(1, "min", "h"), 1 / 60);
  const h = oee({ T: 8, O: 7, ciclo: cicloEnUnidad(60, "s", "h"), N: 350, G: 336 });
  near(h.oee! * 100, 70);
});
