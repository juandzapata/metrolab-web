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
};

export const db = new Dexie("metrolab") as Dexie & {
  instrumentos: EntityTable<Instrumento, "id">;
  ensayos: EntityTable<Ensayo, "id">;
};

db.version(1).stores({
  instrumentos: "++id, &codigo, categoria",
  ensayos: "++id, instrumentoId, fecha, origenId",
});

export function conProximaCalibracion(i: Instrumento): Instrumento {
  const proximaCalibracion =
    i.ultimaCalibracion && i.intervaloMeses ? sumarMeses(i.ultimaCalibracion, i.intervaloMeses) : undefined;
  return { ...i, proximaCalibracion };
}

const base = { marca: "", modelo: "", serie: "", observaciones: "", archivado: false } as const;

export async function cargarEjemplos() {
  await db.transaction("rw", db.instrumentos, db.ensayos, async () => {
    const [cal, ter] = (await db.instrumentos.bulkAdd(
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
  });
}
