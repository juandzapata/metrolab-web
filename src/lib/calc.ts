// Pure calculation and parsing functions. No React, no DB: tested in calc.test.ts.

export type Estadisticas = {
  n: number;
  media: number;
  suma: number;
  varianza?: number;
  s?: number;
  uA?: number;
};

export function estadisticas(x: number[]): Estadisticas {
  const n = x.length;
  if (n === 0) throw new Error("Sin lecturas");
  const suma = x.reduce((a, b) => a + b, 0);
  const media = suma / n;
  if (n < 2) return { n, media, suma };
  const varianza = x.reduce((a, v) => a + (v - media) ** 2, 0) / (n - 1);
  const s = Math.sqrt(varianza);
  return { n, media, suma, varianza, s, uA: s / Math.sqrt(n) };
}

// Interval scales (arbitrary zero): a relative error is not meaningful.
const ESCALAS_SIN_CERO_ABSOLUTO = ["°C", "°F"];

export type Comparacion = {
  valor: number;
  referencia: number;
  error: number;
  correccion: number;
  errorAbs: number;
  relativo?: number;
  porcentual?: number;
  motivoSinRelativo?: string;
};

export function comparar(valor: number, referencia: number, unidad = ""): Comparacion {
  const error = valor - referencia;
  const base = { valor, referencia, error, correccion: -error, errorAbs: Math.abs(error) };
  if (referencia === 0)
    return { ...base, motivoSinRelativo: "La referencia es cero: el porcentaje está indefinido." };
  if (ESCALAS_SIN_CERO_ABSOLUTO.includes(unidad.trim()))
    return {
      ...base,
      motivoSinRelativo: `La escala en ${unidad} tiene un cero arbitrario: el error relativo no tiene sentido físico.`,
    };
  const relativo = Math.abs(error) / Math.abs(referencia);
  return { ...base, relativo, porcentual: relativo * 100 };
}

export type Parada = { duracion: number; inicio?: number };

export type ResultadoDisponibilidad = {
  errores: string[];
  totalParadas?: number;
  operativo?: number;
  disponibilidad?: number;
  proporcionParada?: number;
};

export function disponibilidad(planificado: number, paradas: Parada[]): ResultadoDisponibilidad {
  const errores: string[] = [];
  if (!(planificado > 0)) errores.push("El tiempo planificado debe ser un número mayor que cero.");

  paradas.forEach((p, i) => {
    if (!Number.isFinite(p.duracion)) errores.push(`Parada ${i + 1}: escribe la duración.`);
    else if (p.duracion < 0) errores.push(`Parada ${i + 1}: la duración no puede ser negativa.`);
    if (p.inicio === undefined) return;
    if (!Number.isFinite(p.inicio) || p.inicio < 0)
      errores.push(`Parada ${i + 1}: el inicio debe ser cero o positivo.`);
    else if (planificado > 0 && p.inicio + p.duracion > planificado)
      errores.push(`Parada ${i + 1}: termina después del final del período planificado.`);
  });

  const conInicio = paradas
    .map((p, i) => ({ ...p, i }))
    .filter((p) => p.inicio !== undefined && Number.isFinite(p.inicio))
    .sort((a, b) => a.inicio! - b.inicio!);
  for (let k = 1; k < conInicio.length; k++) {
    const prev = conInicio[k - 1];
    const cur = conInicio[k];
    if (cur.inicio! < prev.inicio! + prev.duracion)
      errores.push(`Las paradas ${prev.i + 1} y ${cur.i + 1} se solapan.`);
  }

  const totalParadas = paradas.reduce((a, p) => a + (Number.isFinite(p.duracion) ? p.duracion : 0), 0);
  if (planificado > 0 && totalParadas > planificado)
    errores.push("La suma de las paradas supera el tiempo planificado.");

  if (errores.length) return { errores };
  const operativo = planificado - totalParadas;
  return {
    errores,
    totalParadas,
    operativo,
    disponibilidad: operativo / planificado,
    proporcionParada: totalParadas / planificado,
  };
}

// ---- Calibration dates (ISO YYYY-MM-DD strings, compared lexically) ----

export type EstadoCalibracion = "sin_fecha" | "vencida" | "hoy" | "vigente";

export function hoyISO(): string {
  return new Date().toLocaleDateString("sv-SE"); // local YYYY-MM-DD
}

export function sumarMeses(fechaISO: string, meses: number): string {
  const [y, m, d] = fechaISO.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + meses, 1));
  const ultimoDia = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
  dt.setUTCDate(Math.min(d, ultimoDia));
  return dt.toISOString().slice(0, 10);
}

export function estadoCalibracion(proxima: string | undefined, hoy = hoyISO()): EstadoCalibracion {
  if (!proxima) return "sin_fecha";
  if (proxima < hoy) return "vencida";
  if (proxima === hoy) return "hoy";
  return "vigente";
}

// ---- Parsing and formatting (Spanish decimal comma) ----

const NUM = /^[-+]?(\d+\.?\d*|\.\d+)$/;

/** Parses one number; accepts "28,1" or "28.1". Empty → undefined, invalid → NaN. */
export function parseNum(s: string): number | undefined {
  const t = s.trim().replace(",", ".");
  if (t === "") return undefined;
  return NUM.test(t) ? Number(t) : NaN;
}

/**
 * Parses a list of readings separated by newlines, spaces, ";" or "/".
 * If the text uses "." as decimal mark, "," is treated as a separator too.
 */
export type LecturaInvalida = { pos: number; texto: string }; // pos: 1-based position among all readings typed

export function parseLecturas(texto: string): { valores: number[]; invalidos: LecturaInvalida[] } {
  const sep = texto.includes(".") ? /[\s;/|,]+/ : /[\s;/|]+/;
  const valores: number[] = [];
  const invalidos: LecturaInvalida[] = [];
  texto
    .split(sep)
    .filter(Boolean)
    .forEach((tok, i) => {
      const v = parseNum(tok);
      if (v === undefined) return;
      if (Number.isNaN(v)) invalidos.push({ pos: i + 1, texto: tok });
      else valores.push(v);
    });
  return { valores, invalidos };
}

const listaY = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`);

/** "Revisa la lectura 3: “abc” debe ser un número." (or the plural form for several). */
export function mensajeLecturas(invalidos: LecturaInvalida[]): string | undefined {
  if (!invalidos.length) return undefined;
  if (invalidos.length === 1) return `Revisa la lectura ${invalidos[0].pos}: “${invalidos[0].texto}” debe ser un número.`;
  return `Revisa las lecturas ${listaY(invalidos.map((x) => String(x.pos)))}: ${listaY(invalidos.map((x) => `“${x.texto}”`))} deben ser números.`;
}

/** Fixed number of decimals (keeps trailing zeros), for reported results such as 28,20 ± 0,24. */
export function fmtFijo(n: number | undefined, decimales: number): string {
  if (n === undefined || !Number.isFinite(n)) return "—";
  return n.toLocaleString("es-CO", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
}

export function fmt(n: number | undefined, decimales = 4, conSigno = false): string {
  if (n === undefined || !Number.isFinite(n)) return "—";
  return n.toLocaleString("es-CO", {
    maximumFractionDigits: decimales,
    signDisplay: conSigno ? "exceptZero" : "auto",
  });
}
