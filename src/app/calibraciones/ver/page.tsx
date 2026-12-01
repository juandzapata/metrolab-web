"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { fmt } from "@/lib/calc";
import { calibracion } from "@/lib/instrumentacion";
import { Icon, Magnitud, fechaLarga, tono } from "@/components/ui";
import { Eq, Frac, I, V } from "@/components/Math";
import { BadgeTolerancia, GraficasCalibracion, ResumenCalibracion } from "@/components/CalibracionVista";

function Ver() {
  const id = Number(useSearchParams().get("id")) || 0;
  const c = useLiveQuery(() => db.calibraciones.get(id), [id], null);
  const inst = useLiveQuery(async () => (c?.instrumentoId ? db.instrumentos.get(c.instrumentoId) : undefined), [c?.instrumentoId]);
  const origen = useLiveQuery(async () => (c?.origenId ? db.calibraciones.get(c.origenId) : undefined), [c?.origenId]);
  const [guiada, setGuiada] = useState(false);

  if (c === null) return <p className="muted">Cargando…</p>;
  if (!c)
    return (
      <p className="muted">
        No se encontró la calibración.{" "}
        <Link href="/calibraciones" className="link">
          Volver a calibraciones
        </Link>
      </p>
    );

  const u = c.unidad;
  const span = Math.abs(c.x1 - c.x0);
  const r = calibracion(c.puntos, c.x0, c.x1, u);
  const e = r.errorMaxAbs;
  const par = r.pares.find((p) => p.ref === r.histeresisRef);

  return (
    <div className={`${tono(c.magnitud)} rise space-y-8`}>
      <Link href="/calibraciones" className="inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink">
        <Icon name="back" className="h-3.5 w-3.5" />
        Calibraciones
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <h1 className="h1">{c.titulo}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-ink-3">
            <Magnitud nombre={c.magnitud} unidad={u} />
            <span>{fechaLarga(c.fecha)}</span>
            <span>
              Intervalo {fmt(c.x0)}–{fmt(c.x1)} {u}
            </span>
            {inst && (
              <Link href={`/instrumentos/ficha?id=${inst.id}`} className="link">
                <span className="mono">{inst.codigo}</span> {inst.nombre}
              </Link>
            )}
          </div>
          {(c.patron || c.tolerancia) && (
            <p className="mt-1.5 text-[14px] text-ink-3">
              {c.patron && <>Patrón: {c.patron}</>}
              {c.patron && c.tolerancia ? " · " : ""}
              {c.tolerancia ? <>Tolerancia del ejercicio: ±{fmt(c.tolerancia, 6)} {u}</> : null}
            </p>
          )}
          {c.origenId && (
            <p className="mt-1.5 text-[14px] text-ink-3">
              Copia modificada de{" "}
              {origen ? (
                <Link href={`/calibraciones/ver?id=${origen.id}`} className="link">
                  «{origen.titulo}»
                </Link>
              ) : (
                "una calibración eliminada"
              )}
            </p>
          )}
        </div>
        <Link href={`/calibraciones/nueva?desde=${c.id}`} className="btn">
          <Icon name="copy" className="h-3.5 w-3.5" />
          Duplicar y modificar
        </Link>
      </header>

      <section className="panel p-5 sm:p-6">
        <GraficasCalibracion r={r} unidad={u} x0={c.x0} x1={c.x1} tolerancia={c.tolerancia} />
        <div className="mt-5 border-t border-rule pt-5">
          <ResumenCalibracion r={r} unidad={u} tolerancia={c.tolerancia} />
        </div>
      </section>

      <div>
        <button className="btn" onClick={() => setGuiada((g) => !g)} aria-expanded={guiada}>
          <span className={`transition-transform duration-300 ${guiada ? "rotate-90" : ""}`}>
            <Icon name="arrow" className="h-3.5 w-3.5" />
          </span>
          {guiada ? "Ocultar procedimiento" : "Ver procedimiento"}
        </button>
      </div>
      {guiada && (
        <section className="panel step-in space-y-6 p-5 sm:p-7">
          <h2 className="h2">Procedimiento</h2>
          {e && (
            <div className="space-y-3 text-[14.5px] text-ink-2">
              <h3 className="text-[16px] font-semibold text-ink">Error y corrección en cada punto</h3>
              <p>Ejemplo con el punto de mayor error ({fmt(e.ref)} {u}, {e.sentido}):</p>
              <Eq terms={[<I key="a">E</I>, <><I>y</I> − <I>x</I></>, <span key="c" className="num"><V>{fmt(e.ind)}</V> − <V>{fmt(e.ref)}</V></span>, <span key="d"><V>{fmt(e.error, 6, true)}</V> <span className="text-ink-3">{u}</span></span>]} />
              <Eq terms={[<I key="a">C</I>, <><I>x</I> − <I>y</I></>, <span key="c"><V>{fmt(e.correccion, 6, true)}</V> <span className="text-ink-3">{u}</span></span>]} />
              {span > 0 && (
                <Eq terms={[<span key="a">% del intervalo</span>, <Frac key="b" num={<>100 <I>E</I></>} den={<>|<I>X</I><sub>1</sub> − <I>X</I><sub>0</sub>|</>} />, <Frac key="c" num={<span className="num">100 × {fmt(e.error, 6)}</span>} den={<span className="num">{fmt(span)}</span>} />, <V key="d">{fmt(e.pctIntervalo, 4)} %</V>]} />
              )}
              <p>Un error positivo significa que el instrumento indica más que el patrón; la corrección, con signo contrario, se suma a la indicación.</p>
            </div>
          )}
          {par && r.histeresis !== undefined && (
            <div className="space-y-3 border-t border-rule pt-6 text-[14.5px] text-ink-2">
              <h3 className="text-[16px] font-semibold text-ink">Histéresis observada</h3>
              <p>Se comparan las indicaciones de subida y bajada en la misma referencia (promediando repeticiones) y se toma la mayor diferencia.</p>
              <Eq terms={[<I key="a">H</I>, <span key="b">máx |ȳ<sub>subida</sub> − ȳ<sub>bajada</sub>|</span>, <span key="c" className="num">|<V>{fmt(par.mediaSubida)}</V> − <V>{fmt(par.mediaBajada)}</V>|</span>, <span key="d"><V>{fmt(r.histeresis, 6)}</V> <span className="text-ink-3">{u}</span></span>]} />
              {r.histeresisPct !== undefined && (
                <Eq terms={[<span key="a">H en %</span>, <Frac key="b" num={<>100 <I>H</I></>} den={<>|<I>X</I><sub>1</sub> − <I>X</I><sub>0</sub>|</>} />, <V key="c">{fmt(r.histeresisPct, 4)} %</V>]} />
              )}
            </div>
          )}
          <div className="rounded-xl bg-paper-2 p-4 text-[14px] text-ink-2">
            <p className="font-medium text-ink">Para discutir</p>
            <p className="mt-1">
              ¿Qué información desaparece si se promedian subida y bajada antes de dibujar las curvas? Tu conclusión debe citar un punto y su sentido de recorrido. Para evaluar conformidad harían falta la tolerancia, la incertidumbre y una regla de decisión.
            </p>
          </div>
        </section>
      )}

      <div className="grid gap-10 lg:grid-cols-[7fr_5fr]">
        <section className="min-w-0">
          <h2 className="h2">Datos originales</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-[14px]">
              <thead>
                <tr className="text-left text-[12.5px] text-ink-3">
                  <th className="py-2 font-normal">#</th>
                  <th className="py-2 font-normal">Sentido</th>
                  <th className="py-2 text-right font-normal">Referencia ({u})</th>
                  <th className="py-2 text-right font-normal">Indicación ({u})</th>
                  <th className="py-2 text-right font-normal">Error ({u})</th>
                  <th className="py-2 text-right font-normal">Corrección ({u})</th>
                  {span > 0 && <th className="py-2 text-right font-normal">% intervalo</th>}
                  {c.tolerancia ? <th className="py-2 pl-3 text-left font-normal">Frente a ±{fmt(c.tolerancia, 6)}</th> : null}
                </tr>
              </thead>
              <tbody className="num">
                {r.puntos.map((p, i) => (
                  <tr key={i} className="border-t border-rule">
                    <td className="py-2 text-ink-3">{i + 1}</td>
                    <td className="py-2 font-sans">{p.sentido === "subida" ? "Subida" : "Bajada"}</td>
                    <td className="py-2 text-right">{fmt(p.ref, 10)}</td>
                    <td className="py-2 text-right">{fmt(p.ind, 10)}</td>
                    <td className="py-2 text-right text-tone">{fmt(p.error, 6, true)}</td>
                    <td className="py-2 text-right">{fmt(p.correccion, 6, true)}</td>
                    {span > 0 && <td className="py-2 text-right text-ink-3">{fmt(p.pctIntervalo, 3, true)}</td>}
                    {c.tolerancia ? (
                      <td className="py-2 pl-3 font-sans">
                        <BadgeTolerancia error={p.error} tolerancia={c.tolerancia} />
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="min-w-0">
          <h2 className="h2">Pares para histéresis</h2>
          <table className="mt-3 w-full text-[14px]">
            <thead>
              <tr className="text-left text-[12.5px] text-ink-3">
                <th className="py-2 font-normal">Ref. ({u})</th>
                <th className="py-2 text-right font-normal">Subida</th>
                <th className="py-2 text-right font-normal">Bajada</th>
                <th className="py-2 text-right font-normal">|Diferencia|</th>
              </tr>
            </thead>
            <tbody className="num">
              {r.pares.map((p) => (
                <tr key={p.ref} className={`border-t border-rule ${p.ref === r.histeresisRef ? "bg-[color-mix(in_oklab,var(--tone)_8%,white)]" : ""}`}>
                  <td className="py-2 pl-1">{fmt(p.ref)}</td>
                  <td className="py-2 text-right">
                    {p.mediaSubida !== undefined ? fmt(p.mediaSubida, 6) : "—"}
                    {p.nSubida > 1 && <span className="ml-1 text-[11px] text-ink-3">(n={p.nSubida})</span>}
                  </td>
                  <td className="py-2 text-right">
                    {p.mediaBajada !== undefined ? fmt(p.mediaBajada, 6) : "—"}
                    {p.nBajada > 1 && <span className="ml-1 text-[11px] text-ink-3">(n={p.nBajada})</span>}
                  </td>
                  <td className="py-2 pr-1 text-right">{p.diferencia !== undefined ? fmt(p.diferencia, 6) : <span className="font-sans text-[12.5px] text-ink-3">pendiente</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(c.condiciones || c.observaciones) && (
            <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
              {c.condiciones && (
                <div>
                  <dt className="text-ink-3">Condiciones</dt>
                  <dd className="mt-0.5">{c.condiciones}</dd>
                </div>
              )}
              {c.observaciones && (
                <div>
                  <dt className="text-ink-3">Observaciones</dt>
                  <dd className="mt-0.5">{c.observaciones}</dd>
                </div>
              )}
            </dl>
          )}
        </section>
      </div>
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
