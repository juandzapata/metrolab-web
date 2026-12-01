// Class practices built into the app: same statement and data for everyone (no accounts),
// each student's answers and conclusion live in their browser. Tested in practicas.test.ts.
import { calibracion, senalAMagnitud, magnitudASenal, type Escala, type PuntoCal } from "./instrumentacion.ts";

export type PlantillaId = "tanque" | "manometro";

export const PRACTICAS: { id: PlantillaId; titulo: string; tema: string; resumen: string; magnitud: string }[] = [
  {
    id: "tanque",
    titulo: "Nivel de un tanque",
    tema: "Señales industriales",
    resumen: "Un transmisor de 4–20 mA mide el nivel de un tanque de 0 a 5 m. ¿Qué indicará el PLC y cuánto difiere del patrón?",
    magnitud: "Longitud",
  },
  {
    id: "manometro",
    titulo: "Calibración de un manómetro",
    tema: "Calibración multipunto",
    resumen: "Compara las lecturas de subida y bajada a una misma presión y encuentra dónde se da la mayor diferencia.",
    magnitud: "Presión",
  },
];

// ---- Práctica 1: nivel de un tanque ----

export const TANQUE = {
  escala: { x0: 0, x1: 5, s0: 4, s1: 20 } as Escala,
  unidad: "m",
  unidadSenal: "mA",
  patron: 3.0, // m
  senalRecibida: 12, // mA
};

export function solucionTanque() {
  const plc = senalAMagnitud(TANQUE.senalRecibida, TANQUE.escala);
  const esperada = magnitudASenal(TANQUE.patron, TANQUE.escala);
  if (!plc.ok || !esperada.ok) throw new Error("Escala inválida");
  return {
    fraccion: plc.fraccion,
    plc: plc.valor, // 2,50 m
    diferencia: plc.valor - TANQUE.patron, // −0,50 m (PLC − patrón)
    senalEsperada: esperada.valor, // 13,6 mA
  };
}

// ---- Práctica 2: calibración de un manómetro (datos del ejemplo) ----

export const MANOMETRO = {
  unidad: "bar",
  x0: 0,
  x1: 10,
  puntos: [
    { ref: 0, ind: 0, sentido: "subida" },
    { ref: 5, ind: 5.1, sentido: "subida" },
    { ref: 10, ind: 10, sentido: "subida" },
    { ref: 10, ind: 10, sentido: "bajada" },
    { ref: 5, ind: 5.04, sentido: "bajada" },
    { ref: 0, ind: 0, sentido: "bajada" },
  ] as PuntoCal[],
};

export function solucionManometro() {
  const r = calibracion(MANOMETRO.puntos, MANOMETRO.x0, MANOMETRO.x1, MANOMETRO.unidad);
  return { resultado: r, punto: r.histeresisRef!, diferencia: r.histeresis! }; // 5 bar, 0,06 bar
}

// ---- Evaluación de una respuesta numérica ----

export type Evaluacion = "vacia" | "correcta" | "revisar";

/** Compares a typed answer with the expected value; tolerance is half of the last decimal the practice asks for. */
export function evaluar(respuesta: number | undefined, esperado: number, tolerancia = 0.005): Evaluacion {
  if (respuesta === undefined || Number.isNaN(respuesta)) return "vacia";
  return Math.abs(respuesta - esperado) <= tolerancia + 1e-12 ? "correcta" : "revisar";
}
