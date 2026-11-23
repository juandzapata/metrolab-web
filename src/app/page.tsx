"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, cargarEjemplos } from "@/lib/db";
import { estadoCalibracion, fmt } from "@/lib/calc";
import { CalBadge, fechaLarga } from "@/components/ui";

export default function Inicio() {
  const instrumentos = useLiveQuery(() => db.instrumentos.toArray());
  const ensayos = useLiveQuery(() => db.ensayos.orderBy("id").reverse().limit(5).toArray());
  const [cargando, setCargando] = useState(false);

  const alertas = (instrumentos ?? []).filter(
    (i) => !i.archivado && ["vencida", "hoy"].includes(estadoCalibracion(i.proximaCalibracion)),
  );
  const vacio = instrumentos?.length === 0 && ensayos?.length === 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">Inicio</h1>
        <p className="muted mt-1">Registre una práctica, revise sus cálculos y retómela en la próxima clase.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/ensayos/nuevo" className="card group block hover:border-teal-600">
          <div className="font-semibold text-teal-800">Nuevo ensayo</div>
          <p className="muted mt-1">Registrar lecturas y ver su análisis.</p>
        </Link>
        <Link href="/instrumentos" className="card block hover:border-teal-600">
          <div className="font-semibold text-teal-800">Instrumentos</div>
          <p className="muted mt-1">Fichas, calibraciones y ensayos asociados.</p>
        </Link>
        <Link href="/disponibilidad" className="card block hover:border-teal-600">
          <div className="font-semibold text-teal-800">Disponibilidad</div>
          <p className="muted mt-1">Tiempo planificado, paradas y porcentaje disponible.</p>
        </Link>
      </div>

      {vacio && (
        <div className="card border-dashed">
          <p className="text-sm">
            Todavía no hay datos en este navegador. Puede empezar desde cero o cargar un calibrador, un termómetro, un
            multímetro y dos ensayos de ejemplo.
          </p>
          <button
            className="btn mt-3"
            disabled={cargando}
            onClick={async () => {
              setCargando(true);
              await cargarEjemplos();
              setCargando(false);
            }}
          >
            Cargar datos de ejemplo
          </button>
        </div>
      )}

      {alertas.length > 0 && (
        <section className="card">
          <h2 className="h2">Calibraciones por atender</h2>
          <ul className="mt-2 divide-y divide-slate-100">
            {alertas.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/instrumentos/ficha?id=${i.id}`} className="link text-sm">
                  {i.codigo} · {i.nombre}
                </Link>
                <span className="flex items-center gap-2 text-xs text-slate-500">
                  {fechaLarga(i.proximaCalibracion)} <CalBadge proxima={i.proximaCalibracion} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <div className="flex items-center justify-between">
          <h2 className="h2">Ensayos recientes</h2>
          <Link href="/ensayos" className="link text-sm">
            Ver todos
          </Link>
        </div>
        {ensayos?.length ? (
          <ul className="mt-2 divide-y divide-slate-100">
            {ensayos.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/ensayos/ver?id=${e.id}`}
                  className="flex flex-wrap justify-between gap-2 py-2 text-sm hover:text-teal-800"
                >
                  <span>{e.titulo}</span>
                  <span className="text-slate-500">
                    {e.lecturas.length} {e.lecturas.length === 1 ? "lectura" : "lecturas"} ·{" "}
                    {fmt(e.lecturas.reduce((a, b) => a + b, 0) / e.lecturas.length)} {e.unidad}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted mt-2">Aún no hay ensayos guardados.</p>
        )}
      </section>

      <p className="text-xs text-slate-500">
        Los datos se guardan solo en este navegador. En un computador compartido, otros usuarios del mismo perfil
        pueden verlos, y borrar los datos del navegador los elimina.
      </p>
    </div>
  );
}
