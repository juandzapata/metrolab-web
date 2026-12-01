import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluar, solucionManometro, solucionTanque } from "./practicas.ts";

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≈ ${b}`);

test("tanque: con 12 mA el PLC indica 2,50 m, 0,50 m por debajo del patrón de 3,00 m", () => {
  const s = solucionTanque();
  near(s.fraccion, 0.5);
  near(s.plc, 2.5);
  near(s.diferencia, -0.5);
  near(s.senalEsperada, 13.6);
});

test("manómetro: la mayor diferencia entre subida y bajada es 0,06 bar a 5 bar", () => {
  const s = solucionManometro();
  assert.equal(s.punto, 5);
  near(s.diferencia, 0.06);
});

test("evaluación de respuestas", () => {
  assert.equal(evaluar(undefined, 2.5), "vacia");
  assert.equal(evaluar(2.5, 2.5), "correcta");
  assert.equal(evaluar(2.504, 2.5), "correcta");
  assert.equal(evaluar(2.4, 2.5), "revisar");
  assert.equal(evaluar(0.5, -0.5), "revisar"); // el signo importa: el PLC indica menos que el patrón
});
