"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { comparar, estadisticas, fmt, type Comparacion, type Estadisticas } from "@/lib/calc";
import { Stat, fechaLarga } from "@/components/ui";
import LecturasChart from "@/components/LecturasChart";

/** "a + b + … + z" with long series abbreviated. */
function sumaTexto(x: number[]) {
  const t = x.map((v) => fmt(v));
  return t.length > 8 ? [...t.slice(0, 3), "…", ...t.slice(-2)].join(" + ") : t.join(" + ");
}

function Formula({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="border-l-2 border-teal-600 pl-4">
      <h3 className="font-medium">{titulo}</h3>
      <div className="mt-1 space-y-1 text-sm text-slate-700">{children}</div>
    </div>
  );
}

const M = ({ children }: { children: React.ReactNode }) => (
  <div className="overflow-x-auto font-mono text-[13px] whitespace-nowrap text-slate-900">{children}</div>
);

function Procedimiento({ x, st, u, cmp, comparado }: { x: number[]; st: Estadisticas; u: string; cmp?: Comparacion; comparado: string }) {
  return (
    <section className="card space-y-5">
      <h2 className="h2">Procedimiento</h2>
      <Formula titulo="Promedio">
        <M>x̄ = Σxᵢ / n</M>
        <M>
          x̄ = ({sumaTexto(x)}) / {st.n} = {fmt(st.suma)} / {st.n} = {fmt(st.media)} {u}
        </M>
        <p>Es el valor central de la serie y el mejor estimado cuando las lecturas se toman en iguales condiciones.</p>
      </Formula>

      {st.n < 2 ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Con una sola lectura no es posible estimar la dispersión. Se necesitan al menos dos lecturas independientes
          tomadas en las mismas condiciones; con más repeticiones la estimación es más confiable.
        </p>
      ) : (
        <>
          <Formula titulo="Varianza muestral">
            <M>s² = Σ(xᵢ − x̄)² / (n − 1)</M>
            <M>
              s² = {fmt(st.varianza! * (st.n - 1), 6)} / {st.n - 1} = {fmt(st.varianza, 6)} {u}²
            </M>
            <p>Se divide entre n − 1 porque el promedio se calculó con los mismos datos.</p>
          </Formula>
          <Formula titulo="Desviación estándar muestral">
            <M>s = √s² = √{fmt(st.varianza, 6)} = {fmt(st.s)} {u}</M>
            <p>Indica cuánto se alejan, en promedio, las lecturas individuales del valor central.</p>
          </Formula>
          <Formula titulo="Incertidumbre tipo A del promedio">
            <M>u_A = s / √n</M>
            <M>
              u_A = {fmt(st.s)} / √{st.n} = {fmt(st.uA)} {u}
            </M>
            <p>
              Mide la duda sobre el promedio debida a la variación aleatoria. Es menor que s porque el promedio de varias
              lecturas es más estable que una lectura sola; si se duplica n, u_A se reduce en un factor de √2.
            </p>
          </Formula>
        </>
      )}

      {cmp && (
        <Formula titulo="Comparación con la referencia">
          <M>
            E = valor comparado − referencia = {fmt(cmp.valor)} − {fmt(cmp.referencia)} = {fmt(cmp.error, 6, true)} {u}
          </M>
          <M>
            C = −E = {fmt(cmp.correccion, 6, true)} {u}
          </M>
          {cmp.relativo !== undefined ? (
            <M>
              |E| / |ref| = {fmt(cmp.errorAbs, 6)} / {fmt(Math.abs(cmp.referencia))} = {fmt(cmp.relativo, 6)} →{" "}
              {fmt(cmp.porcentual, 4)} %
            </M>
          ) : (
            <p>{cmp.motivoSinRelativo}</p>
          )}
          <p>
            Valor comparado: {comparado}.{" "}
            {cmp.error === 0
              ? "La indicación coincide con la referencia."
              : `El valor indica ${cmp.error > 0 ? "más" : "menos"} que la referencia. Para corregirlo se suma la corrección (${fmt(cmp.correccion, 6, true)} ${u}) a la indicación.`}
          </p>
        </Formula>
      )}
    </section>
  );
}

function Ver() {
  const id = Number(useSearchParams().get("id")) || 0;
  const e = useLiveQuery(() => db.ensayos.get(id), [id], null);
  const inst = useLiveQuery(async () => (e?.instrumentoId ? db.instrumentos.get(e.instrumentoId) : undefined), [e?.instrumentoId]);
  const origen = useLiveQuery(async () => (e?.origenId ? db.ensayos.get(e.origenId) : undefined), [e?.origenId]);
  const [guiada, setGuiada] = useState(false);

  if (e === null) return <p className="muted">Cargando…</p>;
  if (!e)
    return (
      <p className="muted">
        No se encontró el ensayo. <Link href="/ensayos" className="link">Volver a ensayos</Link>
      </p>
    );

  const u = e.unidad;
  const st = estadisticas(e.lecturas);
  const porLectura = typeof e.compararCon === "number" && e.compararCon < e.lecturas.length;
  const valorComparado = porLectura ? e.lecturas[e.compararCon as number] : st.media;
  const comparado = porLectura ? `lectura ${(e.compararCon as number) + 1}` : "promedio";
  const cmp = e.referencia !== undefined ? comparar(valorComparado, e.referencia, u) : undefined;

  return (
    <div className="space-y-5">
      <Link href="/ensayos" className="link text-sm">
        ← Ensayos
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="h1">{e.titulo}</h1>
          <p className="muted mt-1">
            {fechaLarga(e.fecha)} · {e.magnitud} ({u})
            {inst && (
              <>
                {" · "}
                <Link href={`/instrumentos/ficha?id=${inst.id}`} className="link">
                  {inst.codigo} {inst.nombre}
                </Link>
              </>
            )}
          </p>
          {e.origenId && (
            <p className="muted mt-1">
              Copia modificada de{" "}
              {origen ? (
                <Link href={`/ensayos/ver?id=${origen.id}`} className="link">
                  «{origen.titulo}»
                </Link>
              ) : (
                "un ensayo eliminado"
              )}
            </p>
          )}
        </div>
        <Link href={`/ensayos/nuevo?desde=${e.id}`} className="btn">
          Duplicar y modificar
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Lecturas (n)" value={String(st.n)} />
        <Stat label="Promedio" value={fmt(st.media)} unit={u} />
        <Stat label="Desviación estándar s" value={fmt(st.s)} unit={u} />
        <Stat label="Incertidumbre tipo A" value={fmt(st.uA)} unit={u} />
      </div>
      {cmp && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label={`Error (${comparado})`} value={fmt(cmp.error, 6, true)} unit={u} />
          <Stat label="Corrección" value={fmt(cmp.correccion, 6, true)} unit={u} />
          <Stat label="Error absoluto" value={fmt(cmp.errorAbs, 6)} unit={u} />
          <Stat label="Error porcentual" value={fmt(cmp.porcentual)} unit="%" />
        </div>
      )}
      {cmp?.motivoSinRelativo && <p className="muted -mt-2">{cmp.motivoSinRelativo}</p>}
      {st.n < 2 && (
        <p className="muted -mt-2">Con una sola lectura no se estima la dispersión: se requieren al menos dos.</p>
      )}

      <section className="card">
        <h2 className="h2">Lecturas en orden de adquisición</h2>
        <LecturasChart lecturas={e.lecturas} unidad={u} media={st.media} referencia={e.referencia} />
      </section>

      <div>
        <button className="btn" onClick={() => setGuiada((g) => !g)} aria-expanded={guiada}>
          {guiada ? "Ocultar procedimiento" : "Ver procedimiento"}
        </button>
      </div>
      {guiada && <Procedimiento x={e.lecturas} st={st} u={u} cmp={cmp} comparado={comparado} />}

      <section className="card">
        <h2 className="h2">Datos originales</h2>
        <table className="mt-2 w-full max-w-sm text-sm">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="py-1 font-normal">Repetición</th>
              <th className="py-1 text-right font-normal">Lectura ({u})</th>
              {st.n > 1 && <th className="py-1 text-right font-normal">xᵢ − x̄</th>}
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {e.lecturas.map((v, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="py-1">{i + 1}</td>
                <td className="py-1 text-right">{fmt(v, 10)}</td>
                {st.n > 1 && <td className="py-1 text-right text-slate-500">{fmt(v - st.media, 4, true)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        {(e.condiciones || e.observaciones || e.referencia !== undefined) && (
          <dl className="mt-4 grid gap-3 border-t border-slate-100 pt-3 text-sm sm:grid-cols-3">
            {e.referencia !== undefined && (
              <div>
                <dt className="text-slate-500">Referencia</dt>
                <dd>
                  {fmt(e.referencia, 10)} {u}
                </dd>
              </div>
            )}
            {e.condiciones && (
              <div>
                <dt className="text-slate-500">Condiciones</dt>
                <dd>{e.condiciones}</dd>
              </div>
            )}
            {e.observaciones && (
              <div>
                <dt className="text-slate-500">Observaciones</dt>
                <dd>{e.observaciones}</dd>
              </div>
            )}
          </dl>
        )}
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Ver />
    </Suspense>
  );
}
