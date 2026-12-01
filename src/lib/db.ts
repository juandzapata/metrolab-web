import Dexie, { type EntityTable } from "dexie";
import { hoyISO, sumarMeses } from "./calc";

export type EstadoOperativo = "operativo" | "en_calibracion" | "fuera_servicio";

export const ESTADOS_OPERATIVOS: Record<EstadoOperativo, string> = {
  operativo: "Operativo",
  en_calibracion: "En calibración",
  fuera_servicio: "Fuera de servicio",
};

export const CATEGORIAS = ["Dimensional", "Temperatura", "Eléctrica", "Presión", "Masa", "Otra"];

// Magnitude → default unit
export const MAGNITUDES: Record<string, string> = {
  Temperatura: "°C",
  Longitud: "mm",
  Presión: "kPa",
  Masa: "g",
  "Tensión eléctrica": "V",
  "Corriente eléctrica": "mA",
  "Resistencia eléctrica": "Ω",
  Tiempo: "s",
  Otra: "",
};

export type Instrumento = {
  id?: number;
  codigo: string;
  nombre: string;
  categoria: string;
  magnitud: string;
  unidad: string;
  rangoMin?: number;
  rangoMax?: number;
  resolucion?: number;
  errorFabricante: string;
  ubicacion: string;
  estado: EstadoOperativo;
  marca: string;
  modelo: string;
  serie: string;
  observaciones: string;
  ultimaCalibracion?: string;
  intervaloMeses?: number;
  proximaCalibracion?: string; // derived from ultimaCalibracion + intervaloMeses on save
  archivado: boolean;
};

export type Ensayo = {
  id?: number;
  titulo: string;
  fecha: string;
  magnitud: string;
  unidad: string;
  lecturas: number[]; // acquisition order is the array order
  instrumentoId?: number;
  referencia?: number;
  compararCon: "promedio" | number; // number = index of the reading compared
  condiciones: string;
  observaciones: string;
  origenId?: number; // set when the test is a modified copy of another
  creado: string;
  presupuesto?: Presupuesto; // optional uncertainty budget settings (readings stay untouched)
};

/** Uncertainty budget inputs for a test, all in the test unit. Empty fields = source not used. */
export type Presupuesto = {
  resolucion?: number; // digital resolution d → d/√12
  ucert?: number; // certificate expanded uncertainty
  kcert?: number; // certificate coverage factor
  certificado?: string; // certificate identification
  k: number; // coverage factor for the reported result
};

export type PuntoCalibracion = { ref: number; ind: number; sentido: "subida" | "bajada"; obs: string };

/** Multipoint calibration. Saved records are immutable; edits go to an identified copy. */
export type Calibracion = {
  id?: number;
  titulo: string;
  fecha: string;
  instrumentoId?: number;
  patron: string; // reference standard used
  magnitud: string;
  unidad: string;
  x0: number; // calibrated interval
  x1: number;
  tolerancia?: number; // ±T in the calibration unit; empty = only show the error
  condiciones: string;
  observaciones: string;
  puntos: PuntoCalibracion[]; // original order kept
  origenId?: number;
  creado: string;
};

/** Saved signal-scaling configuration (transmitter → PLC channel). */
export type ConfigSenal = {
  id?: number;
  titulo: string;
  magnitud: string;
  unidad: string;
  x0: number;
  x1: number;
  s0: number;
  s1: number;
  unidadSenal: string; // "mA" | "V"
  creado: string;
};

/** A student's work on a built-in class practice (one per practice per browser). */
export type Practica = {
  plantilla: "tanque" | "manometro"; // primary key: one per practice per browser
  estudiante: string;
  respuestas: Record<string, string>; // raw text as typed, so nothing is lost
  revelado: boolean;
  conclusion: string;
  creado: string;
  actualizado: string;
};

export const db = new Dexie("metrolab") as Dexie & {
  instrumentos: EntityTable<Instrumento, "id">;
  ensayos: EntityTable<Ensayo, "id">;
  calibraciones: EntityTable<Calibracion, "id">;
  senales: EntityTable<ConfigSenal, "id">;
  practicas: EntityTable<Practica, "plantilla">;
};

db.version(1).stores({
  instrumentos: "++id, &codigo, categoria",
  ensayos: "++id, instrumentoId, fecha, origenId",
});
// v2 adds tables only; existing records are untouched.
db.version(2).stores({
  calibraciones: "++id, instrumentoId, fecha, origenId",
  senales: "++id",
});
// v3 adds class practices; existing records are untouched.
db.version(3).stores({
  practicas: "plantilla",
});

export function conProximaCalibracion(i: Instrumento): Instrumento {
  const proximaCalibracion =
    i.ultimaCalibracion && i.intervaloMeses ? sumarMeses(i.ultimaCalibracion, i.intervaloMeses) : undefined;
  return { ...i, proximaCalibracion };
}

const base = { marca: "", modelo: "", serie: "", observaciones: "", archivado: false } as const;

export async function cargarEjemplos() {
  await db.transaction("rw", [db.instrumentos, db.ensayos, db.calibraciones], async () => {
    const [cal, ter, man] = (await db.instrumentos.bulkAdd(
      (
      [
        {
          ...base,
          codigo: "CAL-001",
          nombre: "Calibrador pie de rey",
          categoria: "Dimensional",
          magnitud: "Longitud",
          unidad: "mm",
          rangoMin: 0,
          rangoMax: 150,
          resolucion: 0.02,
          errorFabricante: "±0,03 mm",
          ubicacion: "Laboratorio de metrología, estante A",
          estado: "operativo",
          marca: "Mitutoyo",
          modelo: "530-104",
          ultimaCalibracion: "2026-05-15",
          intervaloMeses: 12,
        },
        {
          ...base,
          codigo: "TER-001",
          nombre: "Termómetro digital de punzón",
          categoria: "Temperatura",
          magnitud: "Temperatura",
          unidad: "°C",
          rangoMin: -50,
          rangoMax: 300,
          resolucion: 0.1,
          errorFabricante: "±0,5 °C",
          ubicacion: "Laboratorio de metrología, gabinete 2",
          estado: "operativo",
          ultimaCalibracion: "2025-10-01",
          intervaloMeses: 12,
        },
        {
          ...base,
          codigo: "MAN-001",
          nombre: "Manómetro de carátula",
          categoria: "Presión",
          magnitud: "Presión",
          unidad: "bar",
          rangoMin: 0,
          rangoMax: 10,
          resolucion: 0.05,
          errorFabricante: "±1 % del intervalo",
          ubicacion: "Banco hidráulico",
          estado: "operativo",
          ultimaCalibracion: "2026-03-10",
          intervaloMeses: 12,
        },
        {
          ...base,
          codigo: "MUL-001",
          nombre: "Multímetro digital",
          categoria: "Eléctrica",
          magnitud: "Tensión eléctrica",
          unidad: "V",
          rangoMin: 0,
          rangoMax: 600,
          resolucion: 0.01,
          errorFabricante: "±(0,5 % de la lectura + 2 dígitos)",
          ubicacion: "Laboratorio de instrumentación",
          estado: "fuera_servicio",
          observaciones: "Pantalla con segmentos intermitentes.",
        },
      ] satisfies Instrumento[]).map(conProximaCalibracion),
      { allKeys: true },
    )) as number[];
    const creado = new Date().toISOString();
    await db.ensayos.bulkAdd([
      {
        titulo: "Temperatura ambiente del laboratorio",
        fecha: hoyISO(),
        magnitud: "Temperatura",
        unidad: "°C",
        lecturas: [28.1, 28.3, 28.2, 28.4, 28.0],
        instrumentoId: ter,
        presupuesto: { ucert: 0.2, kcert: 2, certificado: "Certificado TER-001 (ejemplo)", k: 2 },
        compararCon: "promedio",
        condiciones: "Lecturas tomadas cada minuto, puerta cerrada",
        observaciones: "",
        creado,
      },
      {
        titulo: "Verificación con bloque patrón de 10 mm",
        fecha: hoyISO(),
        magnitud: "Longitud",
        unidad: "mm",
        lecturas: [10.02],
        instrumentoId: cal,
        referencia: 10,
        compararCon: 0,
        condiciones: "20 °C",
        observaciones: "",
        creado,
      },
    ]);
    await db.calibraciones.add({
      titulo: "Calibración del manómetro con balanza de pesos muertos",
      fecha: hoyISO(),
      instrumentoId: man,
      patron: "Balanza de pesos muertos (ejemplo)",
      magnitud: "Presión",
      unidad: "bar",
      x0: 0,
      x1: 10,
      tolerancia: 0.1,
      condiciones: "21 °C",
      observaciones: "",
      puntos: [
        { ref: 0, ind: 0, sentido: "subida", obs: "" },
        { ref: 5, ind: 5.1, sentido: "subida", obs: "" },
        { ref: 10, ind: 10, sentido: "subida", obs: "" },
        { ref: 10, ind: 10, sentido: "bajada", obs: "" },
        { ref: 5, ind: 5.04, sentido: "bajada", obs: "" },
        { ref: 0, ind: 0, sentido: "bajada", obs: "" },
      ],
      creado,
    });
  });
}
