"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { fmt } from "@/lib/calc";
import { calibracion } from "@/lib/instrumentacion";
import { Icon, Magnitud, fechaLarga, tono } from "@/components/ui";

export default function Calibraciones() {
  const lista = useLiveQuery(() => db.calibraciones.orderBy("fecha").reverse().toArray());
  const instrumentos = useLiveQuery(() => db.instrumentos.toArray());
  const codigo = new Map((instrumentos ?? []).map((i) => [i.id, i.codigo]));

  return (
    <div className="rise space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">Calibraciones</h1>
          <p className="muted mt-2 max-w-[60ch]">
            Compara la indicación del instrumento con un patrón en varios puntos, en subida y en bajada, para ver su error
            y su histéresis.
          </p>
        </div>
        <Link href="/calibraciones/nueva" className="btn btn-primary">
          <Icon name="plus" className="h-3.5 w-3.5" />
          Nueva calibración
        </Link>
      </header>

      {lista && lista.length === 0 && <p className="muted border-t border-rule pt-6">Aún no hay calibraciones guardadas.</p>}

      <ul>
        {lista?.map((c) => {
          const r = calibracion(c.puntos, c.x0, c.x1, c.unidad);
          return (
            <li key={c.id} className={tono(c.magnitud)}>
              <Link href={`/calibraciones/ver?id=${c.id}`} className="group grid grid-cols-[1fr_auto] items-center gap-x-5 border-t border-rule py-4">
                <span className="min-w-0">
                  <span className="block truncate text-[16px] font-medium group-hover:text-tone">{c.titulo}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-ink-3">
                    <Magnitud nombre={c.magnitud} unidad={c.unidad} />
                    <span>{fechaLarga(c.fecha)}</span>
                    {c.instrumentoId && codigo.get(c.instrumentoId) ? <span className="mono">{codigo.get(c.instrumentoId)}</span> : null}
                    {c.origenId ? <span className="rounded-full bg-paper-2 px-2 text-[12px] text-ink-2">copia</span> : null}
                  </span>
                </span>
                <span className="text-right text-[13px] text-ink-3">
                  <span className="block">
                    {c.puntos.length} puntos · {fmt(c.x0)}–{fmt(c.x1)} {c.unidad}
                  </span>
                  {r.histeresis !== undefined && (
                    <span className="block">
                      histéresis <span className="num font-medium text-ink">{fmt(r.histeresis, 6)}</span> {c.unidad}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
