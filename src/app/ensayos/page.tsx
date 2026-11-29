"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, MAGNITUDES } from "@/lib/db";
import { fmt } from "@/lib/calc";
import { Icon, Magnitud, fechaLarga, numeroEnsayo, tono } from "@/components/ui";

/** The test's actual readings as a tiny dot strip (data, not decoration). */
function Tira({ x }: { x: number[] }) {
  const lo = Math.min(...x);
  const hi = Math.max(...x);
  const W = 84;
  const H = 26;
  const px = (i: number) => (x.length === 1 ? W / 2 : 4 + (i / (x.length - 1)) * (W - 8));
  const py = (v: number) => (hi === lo ? H / 2 : H - 4 - ((v - lo) / (hi - lo)) * (H - 8));
  const media = x.reduce((a, b) => a + b, 0) / x.length;
  return (
    <svg width={W} height={H} aria-hidden className="shrink-0">
      <line x1={0} x2={W} y1={py(media)} y2={py(media)} stroke="var(--tone)" strokeOpacity={0.5} strokeDasharray="3 3" />
      {x.slice(0, 60).map((v, i) => (
        <circle key={i} cx={px(i)} cy={py(v)} r={2.4} fill="var(--tone)" />
      ))}
    </svg>
  );
}

export default function Ensayos() {
  const ensayos = useLiveQuery(() => db.ensayos.orderBy("fecha").reverse().toArray());
  const instrumentos = useLiveQuery(() => db.instrumentos.toArray());
  const [q, setQ] = useState("");
  const [mag, setMag] = useState("");
  const nombre = new Map((instrumentos ?? []).map((i) => [i.id, i.codigo]));
  const texto = q.trim().toLowerCase();
  const presentes = Object.keys(MAGNITUDES).filter((m) => ensayos?.some((e) => e.magnitud === m));
  const lista = (ensayos ?? []).filter(
    (e) =>
      (!mag || e.magnitud === mag) &&
      (!texto || [e.titulo, e.magnitud, nombre.get(e.instrumentoId) ?? ""].some((s) => s.toLowerCase().includes(texto))),
  );

  return (
    <div className="rise space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">Ensayos</h1>
          <p className="muted mt-2">
            {ensayos ? `${ensayos.length} ${ensayos.length === 1 ? "ensayo guardado" : "ensayos guardados"}` : "Cargando…"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/calibraciones/nueva" className="btn">
            Nueva calibración
          </Link>
          <Link href="/ensayos/nuevo" className="btn btn-primary">
            <Icon name="plus" className="h-3.5 w-3.5" />
            Nuevo ensayo
          </Link>
        </div>
      </header>

      <div className="space-y-3">
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <input
            className="input pl-10"
            placeholder="Buscar por título, magnitud o código de instrumento"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Buscar ensayos"
          />
        </div>
        {presentes.length > 1 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Magnitud">
            <button className="chip" aria-pressed={!mag} onClick={() => setMag("")}>
              Todas
            </button>
            {presentes.map((m) => (
              <button key={m} className={`chip ${tono(m)}`} aria-pressed={mag === m} onClick={() => setMag(m)}>
                <span className="h-2 w-2 rounded-full bg-tone" aria-hidden />
                {m}
              </button>
            ))}
          </div>
        )}
      </div>

      {ensayos && lista.length === 0 && (
        <p className="muted border-t border-rule pt-6">
          {ensayos.length ? "Ningún ensayo coincide con la búsqueda." : "Aún no hay ensayos guardados."}
        </p>
      )}

      <ul>
        {lista.map((e) => (
          <li key={e.id} className={tono(e.magnitud)}>
            <Link
              href={`/ensayos/ver?id=${e.id}`}
              className="group grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 border-t border-rule py-4 sm:grid-cols-[5rem_1fr_auto_8rem]"
            >
              <span className="mono hidden text-[12.5px] text-ink-3 sm:block">{numeroEnsayo(e.id)}</span>
              <span className="min-w-0">
                <span className="block truncate text-[16px] font-medium group-hover:text-tone">{e.titulo}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-ink-3">
                  <Magnitud nombre={e.magnitud} />
                  <span>{fechaLarga(e.fecha)}</span>
                  {e.instrumentoId && nombre.get(e.instrumentoId) ? <span className="mono">{nombre.get(e.instrumentoId)}</span> : null}
                  {e.origenId ? <span className="rounded-full bg-paper-2 px-2 text-[12px] text-ink-2">copia</span> : null}
                </span>
              </span>
              <span className="hidden sm:block">
                <Tira x={e.lecturas} />
              </span>
              <span className="text-right">
                <span className="num text-[16px]">{fmt(e.lecturas.reduce((a, b) => a + b, 0) / e.lecturas.length)}</span>
                <span className="ml-1 text-[13px] text-ink-3">{e.unidad}</span>
                <span className="block text-[12px] text-ink-3">
                  promedio de {e.lecturas.length} {e.lecturas.length === 1 ? "lectura" : "lecturas"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
