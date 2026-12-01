"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, cargarEjemplos } from "@/lib/db";
import { estadisticas, estadoCalibracion, fmt } from "@/lib/calc";
import { CalBadge, Icon, Magnitud, fechaLarga, numeroEnsayo, tono } from "@/components/ui";
import SeriesPlot from "@/components/SeriesPlot";
import Ledger from "@/components/Ledger";

const MUESTRA = [28.1, 28.3, 28.2, 28.4, 28.0];

const ENTRADAS = [
  { href: "/practicas", titulo: "Prácticas de clase", texto: "Ejercicios listos para clase: predice, revela el resultado y escribe tu conclusión." },
  { href: "/ensayos/nuevo", titulo: "Nuevo ensayo", texto: "Registrar lecturas y verlas convertirse en análisis mientras escribes." },
  { href: "/instrumentos", titulo: "Instrumentos", texto: "Fichas, calibraciones y los ensayos en los que se usó cada uno." },
  { href: "/disponibilidad", titulo: "Disponibilidad", texto: "Tiempo planificado, paradas y el porcentaje que queda disponible." },
  { href: "/calibraciones/nueva", titulo: "Calibración multipunto", texto: "Error, corrección e histéresis comparando el instrumento con un patrón." },
  { href: "/senales", titulo: "Señales industriales", texto: "Escalamiento 4–20 mA y 0–10 V: de la señal a la indicación del PLC y al revés." },
];

export default function Inicio() {
  const instrumentos = useLiveQuery(() => db.instrumentos.toArray());
  const ensayos = useLiveQuery(() => db.ensayos.orderBy("id").reverse().limit(5).toArray());
  const [cargando, setCargando] = useState(false);
  const [muestra, setMuestra] = useState(MUESTRA);

  const alertas = (instrumentos ?? []).filter(
    (i) => !i.archivado && ["vencida", "hoy"].includes(estadoCalibracion(i.proximaCalibracion)),
  );
  const vacio = instrumentos?.length === 0 && ensayos?.length === 0;
  const tocada = muestra.some((v, i) => v !== MUESTRA[i]);

  return (
    <div className="rise space-y-16">
      <section className="grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
        <div className="lg:pt-6">
          <h1 className="text-[2.4rem] leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-[3.6rem]">
            Cada número, junto a la lectura que lo produjo.
          </h1>
          <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-ink-2">
            Registra una práctica, mira cómo cambian la media, la dispersión y la incertidumbre cuando mueves un dato, y
            retómala en la próxima clase.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/ensayos/nuevo" className="btn btn-primary h-11 px-5">
              Nuevo ensayo
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
            <Link href="/ensayos" className="btn h-11 px-5">
              Ver ensayos
            </Link>
          </div>
        </div>

        <figure className="t-temperatura panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
            <figcaption className="flex items-center gap-2 text-[13px] text-ink-3">
              <Icon name="drag" className="h-4 w-4 text-tone" />
              Serie de ejemplo · arrastra un punto
            </figcaption>
            {tocada && (
              <button className="btn btn-quiet h-7 text-[13px]" onClick={() => setMuestra(MUESTRA)}>
                <Icon name="reset" className="h-3.5 w-3.5" />
                Restablecer
              </button>
            )}
          </div>
          <div className="px-3 pb-3 sm:px-5 sm:pb-5">
            <SeriesPlot
              lecturas={muestra}
              unidad="°C"
              alto={260}
              onChange={(i, v) => setMuestra((m) => m.map((x, j) => (j === i ? v : x)))}
              etiqueta="Serie de ejemplo de temperatura; cada punto se puede mover"
            />
            <Ledger
              st={estadisticas(muestra)}
              unidad="°C"
              className="mt-2 grid grid-cols-1 gap-x-8 border-t border-rule px-2 pt-1 sm:grid-cols-2 sm:px-0 sm:[&>*:nth-child(2)]:border-t-0"
            />
          </div>
        </figure>
      </section>

      <nav aria-label="Secciones" className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {ENTRADAS.map((e) => (
          <Link key={e.href} href={e.href} className="group block border-t-2 border-ink py-5">
            <div className="flex items-center justify-between">
              <span className="text-xl font-semibold tracking-[-0.015em]">{e.titulo}</span>
              <Icon name="arrow" className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
            </div>
            <p className="mt-2 max-w-[38ch] text-[14.5px] text-ink-3">{e.texto}</p>
          </Link>
        ))}
      </nav>

      {vacio && (
        <section className="flex flex-col gap-4 rounded-2xl bg-paper-2 p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-[60ch] text-[15px] text-ink-2">
            Todavía no hay datos en este navegador. Puedes empezar desde cero o cargar un calibrador, un termómetro, un
            multímetro y dos ensayos de ejemplo.
          </p>
          <button
            className="btn btn-primary shrink-0"
            disabled={cargando}
            onClick={async () => {
              setCargando(true);
              await cargarEjemplos();
              setCargando(false);
            }}
          >
            Cargar datos de ejemplo
          </button>
        </section>
      )}

      <div className="grid gap-12 lg:grid-cols-[7fr_5fr]">
        <section>
          <div className="flex items-baseline justify-between">
            <h2 className="h2">Ensayos recientes</h2>
            <Link href="/ensayos" className="link text-sm">
              Ver todos
            </Link>
          </div>
          {ensayos?.length ? (
            <ul className="mt-3">
              {ensayos.map((e) => (
                <li key={e.id} className={tono(e.magnitud)}>
                  <Link
                    href={`/ensayos/ver?id=${e.id}`}
                    className="group grid grid-cols-[auto_1fr_auto] items-center gap-x-4 border-t border-rule py-3.5"
                  >
                    <span className="mono text-[12px] text-ink-3">{numeroEnsayo(e.id)}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium group-hover:text-tone">{e.titulo}</span>
                      <Magnitud nombre={e.magnitud} />
                    </span>
                    <span className="text-right">
                      <span className="num text-[15px]">{fmt(e.lecturas.reduce((a, b) => a + b, 0) / e.lecturas.length)}</span>
                      <span className="ml-1 text-[13px] text-ink-3">{e.unidad}</span>
                      <span className="block text-[12px] text-ink-3">
                        {e.lecturas.length} {e.lecturas.length === 1 ? "lectura" : "lecturas"}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mt-3 border-t border-rule pt-4">Aún no hay ensayos guardados.</p>
          )}
        </section>

        <section>
          <h2 className="h2">Calibraciones por atender</h2>
          {alertas.length ? (
            <ul className="mt-3">
              {alertas.map((i) => (
                <li key={i.id} className="border-t border-rule py-3.5">
                  <Link href={`/instrumentos/ficha?id=${i.id}`} className="font-medium hover:underline">
                    <span className="mono mr-2 text-[13px] text-ink-3">{i.codigo}</span>
                    {i.nombre}
                  </Link>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] text-ink-3">
                    <CalBadge proxima={i.proximaCalibracion} />
                    {fechaLarga(i.proximaCalibracion)}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mt-3 border-t border-rule pt-4">
              {instrumentos?.length ? "Ningún instrumento tiene la calibración vencida." : "Sin instrumentos registrados."}
            </p>
          )}
        </section>
      </div>

      <p className="max-w-[70ch] text-[12.5px] text-ink-3">
        Los datos se guardan solo en este navegador. En un computador compartido, otros usuarios
        del mismo perfil pueden verlos, y borrar los datos del navegador los elimina.
      </p>
    </div>
  );
}
