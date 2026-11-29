"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { fmt, hoyISO } from "@/lib/calc";
import { CalBadge, EstadoBadge, Icon, Magnitud, ReglaCalibracion, fechaLarga, numeroEnsayo, tono } from "@/components/ui";

function Ficha() {
  const router = useRouter();
  const id = Number(useSearchParams().get("id")) || 0; // 0 = not found (NaN is not a valid IndexedDB key)
  const inst = useLiveQuery(() => db.instrumentos.get(id), [id], null);
  const ensayos = useLiveQuery(() => db.ensayos.where("instrumentoId").equals(id).reverse().sortBy("fecha"), [id]);
  const calibraciones = useLiveQuery(() => db.calibraciones.where("instrumentoId").equals(id).reverse().sortBy("fecha"), [id]);

  if (inst === null) return <p className="muted">Cargando…</p>;
  if (!inst)
    return (
      <p className="muted">
        No se encontró el instrumento.{" "}
        <Link href="/instrumentos" className="link">
          Volver a instrumentos
        </Link>
      </p>
    );

  const tieneEnsayos = (ensayos?.length ?? 0) + (calibraciones?.length ?? 0) > 0;

  async function quitar() {
    if (tieneEnsayos) {
      if (!confirm("El instrumento tiene ensayos o calibraciones asociados. Se archivará para conservar el vínculo. ¿Continuar?")) return;
      await db.instrumentos.update(id, { archivado: true });
    } else {
      if (!confirm(`¿Eliminar ${inst!.codigo}? Esta acción no se puede deshacer.`)) return;
      await db.instrumentos.delete(id);
      router.push("/instrumentos");
    }
  }

  const filas: [string, React.ReactNode][] = [
    ["Categoría", inst.categoria],
    ["Magnitud", <Magnitud key="m" nombre={inst.magnitud} unidad={inst.unidad} />],
    [
      "Rango",
      inst.rangoMin !== undefined || inst.rangoMax !== undefined ? (
        <span className="num">
          {fmt(inst.rangoMin)} a {fmt(inst.rangoMax)} {inst.unidad}
        </span>
      ) : (
        "—"
      ),
    ],
    ["Resolución", inst.resolucion !== undefined ? <span className="num">{fmt(inst.resolucion)} {inst.unidad}</span> : "—"],
    ["Error del fabricante", inst.errorFabricante || "—"],
    ["Ubicación", inst.ubicacion || "—"],
    ["Marca / modelo", [inst.marca, inst.modelo].filter(Boolean).join(" · ") || "—"],
    ["Serie", inst.serie || "—"],
  ];

  return (
    <div className={`${tono(inst.categoria)} rise space-y-10`}>
      <Link href="/instrumentos" className="inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink">
        <Icon name="back" className="h-3.5 w-3.5" />
        Instrumentos
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <h1 className="h1">{inst.nombre}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <span className="mono text-[14px] text-ink-3">{inst.codigo}</span>
            <Magnitud nombre={inst.magnitud} unidad={inst.unidad} />
            <EstadoBadge estado={inst.estado} />
            {inst.archivado && <span className="rounded-full bg-paper-2 px-2.5 py-0.5 text-xs text-ink-2">Archivado</span>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!inst.archivado && (
            <Link href={`/ensayos/nuevo?instrumento=${id}`} className="btn btn-tone">
              <Icon name="plus" className="h-3.5 w-3.5" />
              Nuevo ensayo
            </Link>
          )}
          {!inst.archivado && (
            <Link href={`/calibraciones/nueva?instrumento=${id}`} className="btn">
              Nueva calibración
            </Link>
          )}
          <Link href={`/instrumentos/editar?id=${id}`} className="btn">
            <Icon name="edit" className="h-3.5 w-3.5" />
            Editar
          </Link>
          {inst.archivado ? (
            <button className="btn" onClick={() => db.instrumentos.update(id, { archivado: false })}>
              <Icon name="restore" className="h-3.5 w-3.5" />
              Restaurar
            </button>
          ) : (
            <button className="btn btn-danger ml-4" onClick={quitar} disabled={ensayos === undefined || calibraciones === undefined}>
              <Icon name={tieneEnsayos ? "archive" : "trash"} className="h-3.5 w-3.5" />
              {tieneEnsayos ? "Archivar" : "Eliminar"}
            </button>
          )}
        </div>
      </header>

      <section className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="h2">Calibración</h2>
          <CalBadge proxima={inst.proximaCalibracion} />
        </div>
        <div className="mt-5">
          <ReglaCalibracion ultima={inst.ultimaCalibracion} proxima={inst.proximaCalibracion} hoy={hoyISO()} grande />
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-ink-3">Última</dt>
            <dd className="mt-0.5 font-medium">{fechaLarga(inst.ultimaCalibracion)}</dd>
          </div>
          <div className="text-center">
            <dt className="text-ink-3">Intervalo</dt>
            <dd className="mt-0.5 font-medium">{inst.intervaloMeses ? `${inst.intervaloMeses} meses` : "—"}</dd>
          </div>
          <div className="text-right">
            <dt className="text-ink-3">Próxima</dt>
            <dd className="mt-0.5 font-medium">{fechaLarga(inst.proximaCalibracion)}</dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-10 lg:grid-cols-[5fr_7fr]">
        <section>
          <h2 className="h2">Ficha técnica</h2>
          <dl className="mt-3">
            {filas.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[9.5rem_1fr] gap-3 border-t border-rule py-2.5 text-[14.5px]">
                <dt className="text-ink-3">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          {inst.observaciones && <p className="mt-4 rounded-xl bg-paper-2 px-4 py-3 text-sm text-ink-2">{inst.observaciones}</p>}
        </section>

        <section>
          <h2 className="h2">Ensayos con este instrumento</h2>
          {ensayos?.length ? (
            <ul className="mt-3">
              {ensayos.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/ensayos/ver?id=${e.id}`}
                    className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 border-t border-rule py-3 text-[14.5px]"
                  >
                    <span className="mono text-[12px] text-ink-3">{numeroEnsayo(e.id)}</span>
                    <span className="truncate font-medium group-hover:text-tone">{e.titulo}</span>
                    <span className="text-[13px] text-ink-3">
                      {fechaLarga(e.fecha)} · {e.lecturas.length} {e.lecturas.length === 1 ? "lectura" : "lecturas"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mt-3 border-t border-rule pt-4">Aún no se ha usado en ensayos.</p>
          )}
        </section>

        {!!calibraciones?.length && (
          <section className="lg:col-start-2">
            <h2 className="h2">Calibraciones multipunto</h2>
            <ul className="mt-3">
              {calibraciones.map((c) => (
                <li key={c.id}>
                  <Link href={`/calibraciones/ver?id=${c.id}`} className="group grid grid-cols-[1fr_auto] items-center gap-4 border-t border-rule py-3 text-[14.5px]">
                    <span className="truncate font-medium group-hover:text-tone">{c.titulo}</span>
                    <span className="text-[13px] text-ink-3">
                      {fechaLarga(c.fecha)} · {c.puntos.length} puntos
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Ficha />
    </Suspense>
  );
}
