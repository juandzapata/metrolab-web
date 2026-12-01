// Pure functions for industrial signal scaling and multipoint calibration.
// Tested in instrumentacion.test.ts.

// ---- Signal scaling (linear transmitter) ----

export type Escala = {
  x0: number; // physical value at s0
  x1: number; // physical value at s1 (may be < x0: descending scale)
  s0: number; // electrical signal at x0 (e.g. 4 mA)
  s1: number; // electrical signal at x1 (e.g. 20 mA)
};

export type ResultadoEscala =
  | { ok: true; valor: number; fraccion: number; extrapolado: boolean }
  | { ok: false; error: string };

function validar(e: Escala): string | undefined {
  if (![e.x0, e.x1, e.s0, e.s1].every(Number.isFinite)) return "Completa los cuatro extremos de la escala.";
  if (e.s1 === e.s0) return "Los extremos de señal no pueden ser iguales (intervalo de amplitud cero).";
  if (e.x1 === e.x0) return "Los extremos físicos no pueden ser iguales (intervalo de amplitud cero).";
}

/** Signal → physical indication. f = (S − S0)/(S1 − S0); X = X0 + f(X1 − X0). */
export function senalAMagnitud(s: number, e: Escala): ResultadoEscala {
  const err = validar(e);
  if (err) return { ok: false, error: err };
  if (!Number.isFinite(s)) return { ok: false, error: "Escribe la señal." };
  const f = (s - e.s0) / (e.s1 - e.s0);
  return { ok: true, valor: e.x0 + f * (e.x1 - e.x0), fraccion: f, extrapolado: f < 0 || f > 1 };
}

/** Physical value → expected signal. S = S0 + (X − X0)(S1 − S0)/(X1 − X0). */
export function magnitudASenal(x: number, e: Escala): ResultadoEscala {
  const err = validar(e);
  if (err) return { ok: false, error: err };
  if (!Number.isFinite(x)) return { ok: false, error: "Escribe el valor físico." };
  const f = (x - e.x0) / (e.x1 - e.x0);
  return { ok: true, valor: e.s0 + f * (e.s1 - e.s0), fraccion: f, extrapolado: f < 0 || f > 1 };
}

// ---- Multipoint calibration ----

export type EstadoTolerancia = "dentro" | "limite" | "fuera";

/**
 * Compares the observed error with a symmetric tolerance ±T (same unit).
 * |E| equal to T (within floating-point noise, e.g. 5,10 − 5,00) counts as "on the limit".
 */
export function estadoTolerancia(error: number, tolerancia: number): EstadoTolerancia {
  const t = Math.abs(tolerancia);
  const d = Math.abs(error) - t;
  const eps = 1e-9 * Math.max(1, t, Math.abs(error));
  if (Math.abs(d) <= eps) return "limite";
  return d < 0 ? "dentro" : "fuera";
}

export type Sentido = "subida" | "bajada";

export type PuntoCal = {
  ref: number; // reference (standard) value x
  ind: number; // instrument indication y
  sentido: Sentido;
  obs?: string;
};

export type PuntoCalculado = PuntoCal & {
  error: number; // E = y − x
  correccion: number; // C = x − y
  pctIntervalo?: number; // 100E / |X1 − X0|
  pctRef?: number; // 100|E| / |x| when the scale allows and x ≠ 0
};

export type ParHisteresis = {
  ref: number;
  mediaSubida?: number;
  nSubida: number;
  mediaBajada?: number;
  nBajada: number;
  diferencia?: number; // |mean up − mean down|, only when both directions exist
};

export type ResultadoCalibracion = {
  puntos: PuntoCalculado[];
  pares: ParHisteresis[];
  histeresis?: number; // max |mean up − mean down|
  histeresisRef?: number; // reference where it happens
  histeresisPct?: number; // 100H / |X1 − X0|
  errorMaxAbs?: PuntoCalculado;
  pendientes: number[]; // references without a pair in the other direction
};

const SIN_CERO_ABSOLUTO = ["°C", "°F"];
const clave = (x: number) => Number(x.toPrecision(12));

export function calibracion(puntos: PuntoCal[], x0: number, x1: number, unidad = ""): ResultadoCalibracion {
  const span = Math.abs(x1 - x0);
  const relativo = !SIN_CERO_ABSOLUTO.includes(unidad.trim());
  const calc: PuntoCalculado[] = puntos.map((p) => {
    const error = p.ind - p.ref;
    return {
      ...p,
      error,
      correccion: -error,
      pctIntervalo: span > 0 ? (100 * error) / span : undefined,
      pctRef: relativo && p.ref !== 0 ? (100 * Math.abs(error)) / Math.abs(p.ref) : undefined,
    };
  });

  // Pair by reference value, averaging repetitions per direction.
  const grupos = new Map<number, { sub: number[]; baj: number[] }>();
  for (const p of puntos) {
    const k = clave(p.ref);
    if (!grupos.has(k)) grupos.set(k, { sub: [], baj: [] });
    grupos.get(k)![p.sentido === "subida" ? "sub" : "baj"].push(p.ind);
  }
  const media = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined);
  const pares: ParHisteresis[] = [...grupos.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([ref, g]) => {
      const ms = media(g.sub);
      const mb = media(g.baj);
      return {
        ref,
        mediaSubida: ms,
        nSubida: g.sub.length,
        mediaBajada: mb,
        nBajada: g.baj.length,
        diferencia: ms !== undefined && mb !== undefined ? Math.abs(ms - mb) : undefined,
      };
    });

  const conPar = pares.filter((p) => p.diferencia !== undefined);
  const peor = conPar.reduce<ParHisteresis | undefined>((m, p) => (!m || p.diferencia! > m.diferencia! ? p : m), undefined);
  const errorMaxAbs = calc.reduce<PuntoCalculado | undefined>((m, p) => (!m || Math.abs(p.error) > Math.abs(m.error) ? p : m), undefined);

  return {
    puntos: calc,
    pares,
    histeresis: peor?.diferencia,
    histeresisRef: peor?.ref,
    histeresisPct: peor && span > 0 ? (100 * peor.diferencia!) / span : undefined,
    errorMaxAbs,
    pendientes: pares.filter((p) => p.diferencia === undefined).map((p) => p.ref),
  };
}
