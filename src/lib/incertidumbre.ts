// Uncertainty budget for a test (first version): independent contributions, all in the test unit.
// Tested in incertidumbre.test.ts.

export type Aporte = {
  id: "A" | "resolucion" | "certificado";
  fuente: string;
  tipo: "A" | "B";
  u?: number; // standard uncertainty; undefined when not applicable
  motivo?: string; // why it is not applicable
};

export type EntradaPresupuesto = {
  s?: number; // sample standard deviation of the readings
  n: number; // number of readings
  resolucion?: number; // digital resolution d
  ucert?: number; // expanded uncertainty from the calibration certificate
  kcert?: number; // coverage factor declared in the certificate
  k?: number; // coverage factor for the expanded result
};

export type ResultadoPresupuesto = {
  aportes: Aporte[];
  aplicables: (Aporte & { u: number; contribucion: number })[]; // contribucion: % of u_c²
  uc?: number;
  k?: number;
  U?: number;
  errores: string[];
};

const ok = (x?: number) => x !== undefined && Number.isFinite(x);

/** Root-sum-of-squares of independent standard uncertainties. */
export const combinar = (us: number[]) => Math.sqrt(us.reduce((a, u) => a + u * u, 0));

export function presupuesto(e: EntradaPresupuesto): ResultadoPresupuesto {
  const errores: string[] = [];
  const aportes: Aporte[] = [];

  // Type A: s/√n, needs at least two independent readings.
  aportes.push(
    e.n >= 2 && ok(e.s)
      ? { id: "A", fuente: "Lecturas repetidas", tipo: "A", u: e.s! / Math.sqrt(e.n) }
      : {
          id: "A",
          fuente: "Lecturas repetidas",
          tipo: "A",
          motivo: "Con una sola lectura no se puede estimar el tipo A: hacen falta al menos dos lecturas independientes en las mismas condiciones.",
        },
  );

  // Type B, digital resolution: rectangular over ±d/2 → d/√12.
  if (e.resolucion !== undefined) {
    if (!(ok(e.resolucion) && e.resolucion > 0)) errores.push("La resolución debe ser un número mayor que cero.");
    else aportes.push({ id: "resolucion", fuente: "Resolución del instrumento", tipo: "B", u: e.resolucion / Math.sqrt(12) });
  }

  // Type B, certificate: U_cert / k_cert.
  if (e.ucert !== undefined || e.kcert !== undefined) {
    if (!(ok(e.ucert) && e.ucert! > 0)) errores.push("Escribe la incertidumbre expandida del certificado (mayor que cero).");
    else if (!(ok(e.kcert) && e.kcert! > 0)) errores.push("Indica el factor de cobertura k del certificado (mayor que cero).");
    else aportes.push({ id: "certificado", fuente: "Certificado de calibración", tipo: "B", u: e.ucert! / e.kcert! });
  }

  const k = e.k ?? 2;
  if (!(ok(k) && k > 0)) errores.push("El factor de cobertura k debe ser mayor que cero.");

  const conU = aportes.filter((a): a is Aporte & { u: number } => a.u !== undefined);
  if (errores.length || !conU.length) return { aportes, aplicables: [], errores };
  const uc = combinar(conU.map((a) => a.u));
  return {
    aportes,
    aplicables: conU.map((a) => ({ ...a, contribucion: uc > 0 ? (100 * a.u * a.u) / (uc * uc) : 0 })),
    uc,
    k,
    U: k * uc,
    errores,
  };
}

/**
 * Rounds a result for reporting: U to two significant figures and the value to the same decimal place.
 * Returns the number of decimals to use (e.g. U = 0,2449 → 2 decimals → 28,20 ± 0,24).
 */
export function decimalesResultado(U: number): number {
  if (!(U > 0) || !Number.isFinite(U)) return 4;
  return Math.max(0, 1 - Math.floor(Math.log10(U)));
}
