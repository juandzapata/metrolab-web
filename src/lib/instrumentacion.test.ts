// Reference values from "Guía de integración de cálculos para MetroLab Web" v3.0.
import { test } from "node:test";
import assert from "node:assert/strict";
import { calibracion, estadoTolerancia, magnitudASenal, senalAMagnitud, type Escala, type PuntoCal } from "./instrumentacion.ts";

const near = (a: number | undefined, b: number, tol = 1e-9) =>
  assert.ok(a !== undefined && Math.abs(a - b) < tol, `${a} ≈ ${b}`);
const val = (r: ReturnType<typeof senalAMagnitud>) => {
  assert.ok(r.ok, !r.ok ? r.error : "");
  return r as Extract<typeof r, { ok: true }>;
};

const tanque: Escala = { x0: 0, x1: 5, s0: 4, s1: 20 };

test("tanque 0–5 m con 4–20 mA", () => {
  const r = val(senalAMagnitud(12, tanque));
  near(r.fraccion, 0.5);
  near(r.valor, 2.5);
  near(val(magnitudASenal(3.75, tanque)).valor, 16);
  near(val(senalAMagnitud(4, tanque)).valor, 0);
  near(val(senalAMagnitud(20, tanque)).valor, 5);
});

test("investigar: 15,8 mA frente a patrón de 3,75 m", () => {
  const plc = val(senalAMagnitud(15.8, tanque)).valor;
  near(plc, 3.6875);
  near(plc - 3.75, -0.0625);
});

test("plantilla 0–10 V para 0–100 bar", () => {
  const e: Escala = { x0: 0, x1: 100, s0: 0, s1: 10 };
  near(val(senalAMagnitud(2.5, e)).valor, 25);
  near(val(magnitudASenal(25, e)).valor, 2.5);
});

test("escala descendente, extrapolación y amplitud cero", () => {
  const d: Escala = { x0: 100, x1: 0, s0: 4, s1: 20 };
  near(val(senalAMagnitud(4, d)).valor, 100);
  near(val(senalAMagnitud(20, d)).valor, 0);
  assert.equal(val(senalAMagnitud(22, tanque)).extrapolado, true);
  assert.equal(val(senalAMagnitud(12, tanque)).extrapolado, false);
  assert.equal(senalAMagnitud(12, { ...tanque, s1: 4 }).ok, false);
  assert.equal(magnitudASenal(1, { ...tanque, x1: 0 }).ok, false);
});

test("calibración multipunto del manómetro 0–10 bar", () => {
  const p: PuntoCal[] = [
    { ref: 0, ind: 0, sentido: "subida" },
    { ref: 5, ind: 5.1, sentido: "subida" },
    { ref: 10, ind: 10, sentido: "subida" },
    { ref: 10, ind: 10, sentido: "bajada" },
    { ref: 5, ind: 5.04, sentido: "bajada" },
    { ref: 0, ind: 0, sentido: "bajada" },
  ];
  const r = calibracion(p, 0, 10, "bar");
  near(r.puntos[1].error, 0.1);
  near(r.puntos[1].correccion, -0.1);
  near(r.puntos[4].error, 0.04);
  near(r.histeresis, 0.06);
  assert.equal(r.histeresisRef, 5);
  near(r.histeresisPct, 0.6);
  assert.equal(r.puntos[0].pctRef, undefined); // reference zero: keep error in bar
  assert.deepEqual(r.pendientes, []);
});

test("calibración: repeticiones promediadas y puntos sin pareja", () => {
  const r = calibracion(
    [
      { ref: 5, ind: 5.1, sentido: "subida" },
      { ref: 5, ind: 5.2, sentido: "subida" },
      { ref: 5, ind: 5.0, sentido: "bajada" },
      { ref: 8, ind: 8.1, sentido: "subida" },
    ],
    0,
    10,
  );
  near(r.pares[0].mediaSubida, 5.15);
  assert.equal(r.pares[0].nSubida, 2);
  near(r.histeresis, 0.15);
  assert.deepEqual(r.pendientes, [8]);
});

test("tolerancia ±0,10 bar: dentro, en el límite y fuera conservando el signo", () => {
  assert.equal(estadoTolerancia(-0.08, 0.1), "dentro");
  assert.equal(estadoTolerancia(5.1 - 5.0, 0.1), "limite"); // 0,0999999… por redondeo binario
  assert.equal(estadoTolerancia(-0.1, 0.1), "limite");
  assert.equal(estadoTolerancia(0.12, 0.1), "fuera");
  assert.equal(estadoTolerancia(-0.12, 0.1), "fuera");
});
