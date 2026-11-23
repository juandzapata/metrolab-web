"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { fmt } from "@/lib/calc";
import { CalBadge, EstadoBadge, fechaLarga } from "@/components/ui";

function Ficha() {
  const router = useRouter();
  const id = Number(useSearchParams().get("id")) || 0; // 0 = not found (NaN is not a valid IndexedDB key)
  const inst = useLiveQuery(() => db.instrumentos.get(id), [id], null);
  const ensayos = useLiveQuery(() => db.ensayos.where("instrumentoId").equals(id).reverse().sortBy("fecha"), [id]);

  if (inst === null) return <p className="muted">Cargando…</p>;
  if (!inst)
    return (
      <p className="muted">
        No se encontró el instrumento. <Link href="/instrumentos" className="link">Volver a instrumentos</Link>
      </p>
    );

  const tieneEnsayos = (ensayos?.length ?? 0) > 0;

  async function quitar() {
    if (tieneEnsayos) {
      if (!confirm("El instrumento tiene ensayos asociados. Se archivará para conservar el vínculo. ¿Continuar?")) return;
      await db.instrumentos.update(id, { archivado: true });
    } else {
      if (!confirm(`¿Eliminar ${inst!.codigo}? Esta acción no se puede deshacer.`)) return;
      await db.instrumentos.delete(id);
      router.push("/instrumentos");
    }
  }

  const filas: [string, React.ReactNode][] = [
    ["Categoría", inst.categoria],
    ["Magnitud", `${inst.magnitud} (${inst.unidad})`],
    [
      "Rango",
      inst.rangoMin !== undefined || inst.rangoMax !== undefined
        ? `${fmt(inst.rangoMin)} a ${fmt(inst.rangoMax)} ${inst.unidad}`
        : "—",
    ],
    ["Resolución", inst.resolucion !== undefined ? `${fmt(inst.resolucion)} ${inst.unidad}` : "—"],
    ["Error del fabricante", inst.errorFabricante || "—"],
    ["Ubicación", inst.ubicacion || "—"],
    ["Marca / modelo", [inst.marca, inst.modelo].filter(Boolean).join(" · ") || "—"],
    ["Serie", inst.serie || "—"],
  ];

  return (
    <div className="space-y-5">
      <Link href="/instrumentos" className="link text-sm">
        ← Instrumentos
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-mono text-sm text-slate-500">{inst.codigo}</div>
          <h1 className="h1">{inst.nombre}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <EstadoBadge estado={inst.estado} />
            {inst.archivado && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">Archivado</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!inst.archivado && (
            <Link href={`/ensayos/nuevo?instrumento=${id}`} className="btn btn-primary">
              Nuevo ensayo
            </Link>
          )}
          <Link href={`/instrumentos/editar?id=${id}`} className="btn">
            Editar
          </Link>
          {inst.archivado ? (
            <button className="btn" onClick={() => db.instrumentos.update(id, { archivado: false })}>
              Restaurar
            </button>
          ) : (
            <button className="btn btn-danger" onClick={quitar} disabled={ensayos === undefined}>
              {tieneEnsayos ? "Archivar" : "Eliminar"}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="card md:col-span-2">
          <h2 className="h2">Ficha técnica</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            {filas.map(([k, v]) => (
              <div key={k}>
                <dt className="text-slate-500">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          {inst.observaciones && (
            <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-700">{inst.observaciones}</p>
          )}
        </section>

        <section className="card">
          <h2 className="h2">Calibración</h2>
          <div className="mt-2">
            <CalBadge proxima={inst.proximaCalibracion} />
          </div>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-slate-500">Última</dt>
              <dd className="font-medium">{fechaLarga(inst.ultimaCalibracion)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Intervalo</dt>
              <dd className="font-medium">{inst.intervaloMeses ? `${inst.intervaloMeses} meses` : "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Próxima</dt>
              <dd className="font-medium">{fechaLarga(inst.proximaCalibracion)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="card">
        <h2 className="h2">Ensayos con este instrumento</h2>
        {ensayos?.length ? (
          <ul className="mt-2 divide-y divide-slate-100">
            {ensayos.map((e) => (
              <li key={e.id}>
                <Link href={`/ensayos/ver?id=${e.id}`} className="flex flex-wrap justify-between gap-2 py-2 text-sm hover:text-teal-800">
                  <span>{e.titulo}</span>
                  <span className="text-slate-500">
                    {fechaLarga(e.fecha)} · {e.lecturas.length} {e.lecturas.length === 1 ? "lectura" : "lecturas"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted mt-2">Aún no se ha usado en ensayos.</p>
        )}
      </section>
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
