// Overall Equipment Effectiveness for one machine, one shift and one product.
// OEE = A × R × Q, with A = O/T, R = c·N/O, Q = G/N. Independent check: OEE = c·G/T.
// Tested in oee.test.ts.

export type EntradaOEE = {
  T: number; // planned time
  O: number; // operating time (T − stops), same unit as T
  ciclo?: number; // ideal cycle time per piece, already in the unit of T
  N?: number; // total pieces produced
  G?: number; // good pieces (first time right)
};

export type ResultadoOEE = {
  estado: "calculado" | "incompleto" | "invalido";
  mensajes: string[]; // what is missing or wrong, in plain words
  avisos: string[]; // valid but worth checking
  A?: number;
  R?: number;
  Q?: number;
  oee?: number;
  oeeDirecto?: number; // c·G/T
  capacidadProgramada?: number; // T/c pieces
  capacidadOperativa?: number; // O/c pieces
  produccionVsProgramada?: number; // c·N/T = A × R
  cascada?: { T: number; O: number; produccionIdeal: number; buenaIdeal: number }; // T → O → c·N → c·G
};

const entero = (x: number) => Number.isInteger(x) && x >= 0;

export function oee(e: EntradaOEE): ResultadoOEE {
  const mensajes: string[] = [];
  const avisos: string[] = [];
  const falta = (x: number | undefined) => x === undefined;

  if (!(e.T > 0)) mensajes.push("El tiempo planificado debe ser mayor que cero.");
  if (!(e.O >= 0) || e.O > e.T) mensajes.push("El tiempo operativo debe estar entre cero y el tiempo planificado.");
  if (falta(e.ciclo) || falta(e.N) || falta(e.G)) {
    const f = [falta(e.ciclo) && "el tiempo de ciclo ideal", falta(e.N) && "las piezas producidas", falta(e.G) && "las piezas buenas"].filter(Boolean);
    const lista = f.join(", ").replace(/, ([^,]*)$/, " y $1");
    return { estado: "incompleto", mensajes: [...mensajes, `${f.length > 1 ? "Faltan" : "Falta"} ${lista}.`], avisos };
  }
  const c = e.ciclo!;
  const N = e.N!;
  const G = e.G!;
  if (!(c > 0)) mensajes.push("El tiempo de ciclo ideal debe ser mayor que cero.");
  if (!entero(N)) mensajes.push("Las piezas producidas deben ser un número entero, cero o mayor.");
  if (!entero(G)) mensajes.push("Las piezas buenas deben ser un número entero, cero o mayor.");
  if (entero(N) && entero(G) && G > N) mensajes.push("Las piezas buenas no pueden superar el total producido.");
  if (e.O === 0 && N > 0) mensajes.push("Hay piezas producidas, pero el tiempo operativo es cero: revisa las paradas.");
  if (mensajes.length) return { estado: "invalido", mensajes, avisos };

  const { T, O } = e;
  const A = O / T;
  const R = O > 0 ? (c * N) / O : undefined;
  const Q = N > 0 ? G / N : undefined;
  if (O === 0) avisos.push("Con tiempo operativo cero el rendimiento no se puede calcular (división por cero).");
  if (N === 0) avisos.push("Sin piezas producidas la calidad no se puede calcular (división por cero).");
  if (R !== undefined && R > 1)
    avisos.push("El rendimiento supera el 100 %: revisa el ciclo ideal, los conteos y que los tiempos estén en la misma unidad antes de dar el ejercicio por válido.");

  const oeeVal = R !== undefined && Q !== undefined ? A * R * Q : undefined;
  return {
    estado: oeeVal === undefined ? "incompleto" : "calculado",
    mensajes,
    avisos,
    A,
    R,
    Q,
    oee: oeeVal,
    oeeDirecto: (c * G) / T,
    capacidadProgramada: T / c,
    capacidadOperativa: O / c,
    produccionVsProgramada: (c * N) / T,
    cascada: { T, O, produccionIdeal: c * N, buenaIdeal: c * G },
  };
}

/** Converts an ideal cycle given in s/pieza, min/pieza or h/pieza to the shift unit (min or h). */
export function cicloEnUnidad(valor: number, unidadCiclo: "s" | "min" | "h", unidadTurno: "min" | "h"): number {
  const enMin = unidadCiclo === "s" ? valor / 60 : unidadCiclo === "h" ? valor * 60 : valor;
  return unidadTurno === "h" ? enMin / 60 : enMin;
}
