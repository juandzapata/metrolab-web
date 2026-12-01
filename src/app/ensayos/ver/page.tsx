"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { comparar, estadisticas, fmt, type Comparacion, type Estadisticas } from "@/lib/calc";
import { Icon, Magnitud, Num, fechaLarga, numeroEnsayo, tono } from "@/components/ui";
import SeriesPlot from "@/components/SeriesPlot";
import Incertidumbre from "@/components/Incertidumbre";
import Ledger, { Fila, UA } from "@/components/Ledger";
import { Eq, Frac, I, Sqrt, V } from "@/components/Math";

/** Substituted readings "a + b + … + z"; the active one is highlighted. */
function Suma({ x, activo }: { x: number[]; activo: number | null }) {
  const idx = x.length > 8 ? [0, 1, 2, -1, x.length - 2, x.length - 1] : x.map((_, i) => i);
  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-x-1">
      {idx.map((i, k) => (
        <span key={k} className="inline-flex items-center gap-x-1">
          {k > 0 && <span className="text-ink-3">+</span>}
          {i < 0 ? (
            "…"
          ) : (
            <span className={`num rounded px-0.5 font-medium text-tone transition-colors ${activo === i ? "bg-[color-mix(in_oklab,var(--tone)_16%,white)]" : ""}`}>
              {fmt(x[i])}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

function Paso({ n, titulo, children }: { n: number; titulo: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 border-t border-rule py-6 first:border-t-0 first:pt-2">
      <span className="num grid h-7 w-7 place-items-center rounded-full bg-paper-2 text-[12px] text-ink-2">{n}</span>
      <div className="min-w-0">
        <h3 className="text-[16px] font-semibold">{titulo}</h3>
        <div className="mt-2 space-y-3 text-[14.5px] leading-relaxed text-ink-2">{children}</div>
      </div>
    </div>
  );
}

/** Didactic simulator: how u_A shrinks with n for the current s. Axes, ticks and a labeled marker. */
function SimuladorN({ s, n0, u }: { s: number; n0: number; u: string }) {
  const [n, setN] = useState(n0);
  const wrap = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(560);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const max = Math.max(40, n0 * 2);
  const H = 170;
  const m = { t: 14, r: 12, b: 34, l: 56 };
  const ymax = s / Math.SQRT2;
  const px = (k: number) => m.l + ((k - 2) / (max - 2)) * (W - m.l - m.r);
  const py = (v: number) => m.t + (1 - v / ymax) * (H - m.t - m.b);
  const curva = Array.from({ length: max - 1 }, (_, i) => i + 2)
    .map((k, i) => `${i ? "L" : "M"}${px(k).toFixed(1)},${py(s / Math.sqrt(k)).toFixed(1)}`)
    .join(" ");
  const yt = [0, ymax / 2, ymax];
  const xt = [2, ...[10, 20, 30, 40, 60, 80].filter((k) => k <= max)];
  const halo = { paintOrder: "stroke", stroke: "white", strokeWidth: 4, strokeLinejoin: "round" } as const;
  return (
    <div className="mt-3 rounded-xl border border-rule p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="min-w-48 flex-1">
          <span className="kbd-label">
            ¿Y si tomaras <span className="num text-tone">{n}</span> lecturas con la misma dispersión?
          </span>
          <input type="range" min={2} max={max} value={n} onChange={(e) => setN(Number(e.target.value))} className="mt-2 w-full accent-[var(--tone)]" />
        </label>
        <div className="text-right">
          <div className="text-[13px] text-ink-3">
            <I><UA /></I> = <Frac num={<I>s</I>} den={<Sqrt><span className="num">{n}</span></Sqrt>} />
          </div>
          <Num value={s / Math.sqrt(n)} format={(v) => fmt(v, 4)} className="text-xl font-medium text-tone" />
          <span className="ml-1 text-sm text-ink-3">{u}</span>
        </div>
      </div>
      <div ref={wrap} className="mt-3 min-w-0">
        <svg width={W} height={H} className="block overflow-visible" aria-hidden>
          {yt.map((v) => (
            <g key={v}>
              <line x1={m.l} x2={W - m.r} y1={py(v)} y2={py(v)} stroke="var(--rule)" />
              <text x={m.l - 8} y={py(v)} dy="0.32em" textAnchor="end" className="num fill-[var(--ink-3)] text-[11px]">
                {fmt(v, 4)}
              </text>
            </g>
          ))}
          {xt.map((k) => (
            <text key={k} x={px(k)} y={H - m.b + 16} textAnchor="middle" className="num fill-[var(--ink-3)] text-[11px]">
              {k}
            </text>
          ))}
          <text x={m.l + (W - m.l - m.r) / 2} y={H - 2} textAnchor="middle" className="fill-[var(--ink-3)] text-[11px]">
            número de lecturas n
          </text>
          <text transform={`translate(12 ${m.t + (H - m.t - m.b) / 2}) rotate(-90)`} textAnchor="middle" className="fill-[var(--ink-3)] text-[11px]">
            uA ({u})
          </text>
          <path d={curva} fill="none" stroke="var(--tone)" strokeWidth={1.75} />
          <line x1={px(n0)} x2={px(n0)} y1={m.t} y2={H - m.b} stroke="var(--ink-3)" strokeDasharray="2 3" />
          <text x={px(n0) + 5} y={m.t + 10} className="fill-[var(--ink-2)] text-[11px]" style={halo}>
            tu ensayo, n = {n0}
          </text>
          <circle cx={px(n)} cy={py(s / Math.sqrt(n))} r={5} fill="var(--tone)" stroke="white" strokeWidth={2} />
        </svg>
      </div>
      <p className="mt-1 text-[12.5px] text-ink-3">Cuadruplicar las lecturas reduce la incertidumbre del promedio a la mitad.</p>
    </div>
  );
}

function Procedimiento({ x, st, u, cmp, comparado, activo }: { x: number[]; st: Estadisticas; u: string; cmp?: Comparacion; comparado: string; activo: number | null }) {
  let paso = 0;
  const U = <span className="text-ink-3">{u}</span>;
  return (
    <section className="panel step-in p-5 sm:p-7">
      <h2 className="h2 mb-2">Procedimiento</h2>
      <Paso n={++paso} titulo="Promedio">
        <Eq terms={[<I key="a">x̄</I>, <Frac key="b" num={<>Σ<I>x</I>ᵢ</>} den={<I>n</I>} />]} />
        <Eq
          terms={[
            <I key="a">x̄</I>,
            <Frac key="b" num={<Suma x={x} activo={activo} />} den={<V>{st.n}</V>} />,
            <Frac key="c" num={<span className="num">{fmt(st.suma)}</span>} den={<span className="num">{st.n}</span>} />,
            <span key="d"><V>{fmt(st.media)}</V> {U}</span>,
          ]}
        />
        <p>Es el valor central de la serie y el mejor estimado cuando las lecturas se toman en iguales condiciones.</p>
      </Paso>

      {st.n < 2 ? (
        <p className="my-4 flex items-start gap-2 rounded-xl bg-[color-mix(in_oklab,var(--warn)_10%,white)] px-4 py-3 text-sm text-[color-mix(in_oklab,var(--warn)_70%,black)]">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          Con una sola lectura no es posible estimar la dispersión. Se necesitan al menos dos lecturas independientes
          tomadas en las mismas condiciones; con más repeticiones la estimación es más confiable.
        </p>
      ) : (
        <>
          <Paso n={++paso} titulo="Varianza muestral">
            <Eq terms={[<><I>s</I>²</>, <Frac key="b" num={<>Σ(<I>x</I>ᵢ − <I>x̄</I>)²</>} den={<><I>n</I> − 1</>} />]} />
            <Eq
              terms={[
                <><I>s</I>²</>,
                <Frac key="b" num={<V>{fmt(st.varianza! * (st.n - 1), 6)}</V>} den={<V>{st.n - 1}</V>} />,
                <span key="c"><V>{fmt(st.varianza, 6)}</V> <span className="text-ink-3">{u}²</span></span>,
              ]}
            />
            <p>Se divide entre n − 1 porque el promedio se calculó con los mismos datos.</p>
          </Paso>
          <Paso n={++paso} titulo="Desviación estándar muestral">
            <Eq
              terms={[
                <I key="a">s</I>,
                <Sqrt key="b"><I>s</I>²</Sqrt>,
                <Sqrt key="c"><V>{fmt(st.varianza, 6)}</V></Sqrt>,
                <span key="d"><V>{fmt(st.s)}</V> {U}</span>,
              ]}
            />
            <p>Indica cuánto se alejan, en promedio, las lecturas individuales del valor central.</p>
          </Paso>
          <Paso n={++paso} titulo="Incertidumbre tipo A del promedio">
            <Eq terms={[<I key="a"><UA /></I>, <Frac key="b" num={<I>s</I>} den={<Sqrt><I>n</I></Sqrt>} />]} />
            <Eq
              terms={[
                <I key="a"><UA /></I>,
                <Frac key="b" num={<V>{fmt(st.s)}</V>} den={<Sqrt><V>{st.n}</V></Sqrt>} />,
                <span key="c"><V>{fmt(st.uA)}</V> {U}</span>,
              ]}
            />
            <p>
              Mide la duda sobre el promedio debida a la variación aleatoria. Es menor que s porque el promedio de varias
              lecturas es más estable que una lectura sola; si se duplica n, la incertidumbre se reduce en un factor de √2.
            </p>
            <SimuladorN s={st.s!} n0={st.n} u={u} />
          </Paso>
        </>
      )}

      {cmp && (
        <Paso n={++paso} titulo="Comparación con la referencia">
          <Eq
            terms={[
              <I key="a">E</I>,
              <span key="b">valor comparado − referencia</span>,
              <span key="c"><V>{fmt(cmp.valor)}</V> − <V>{fmt(cmp.referencia)}</V></span>,
              <span key="d"><V>{fmt(cmp.error, 6, true)}</V> {U}</span>,
            ]}
          />
          <Eq terms={[<I key="a">C</I>, <span key="b">−<I>E</I></span>, <span key="c"><V>{fmt(cmp.correccion, 6, true)}</V> {U}</span>]} />
          {cmp.relativo !== undefined ? (
            <Eq
              terms={[
                <Frac key="a" num={<>|<I>E</I>|</>} den={<>|ref|</>} />,
                <Frac key="b" num={<span className="num">{fmt(cmp.errorAbs, 6)}</span>} den={<span className="num">{fmt(Math.abs(cmp.referencia))}</span>} />,
                <span key="c" className="num">{fmt(cmp.relativo, 6)}</span>,
                <V key="d">{fmt(cmp.porcentual, 4)} %</V>,
              ]}
            />
          ) : (
            <p>{cmp.motivoSinRelativo}</p>
          )}
          <p>
            Valor comparado: {comparado}.{" "}
            {cmp.error === 0
              ? "La indicación coincide con la referencia."
              : `El valor indica ${cmp.error > 0 ? "más" : "menos"} que la referencia. Para corregirlo se suma la corrección (${fmt(cmp.correccion, 6, true)} ${u}) a la indicación.`}
          </p>
        </Paso>
      )}
    </section>
  );
}

function Ver() {
  const router = useRouter();
  const id = Number(useSearchParams().get("id")) || 0;
  const e = useLiveQuery(() => db.ensayos.get(id), [id], null);
  const inst = useLiveQuery(async () => (e?.instrumentoId ? db.instrumentos.get(e.instrumentoId) : undefined), [e?.instrumentoId]);
  const origen = useLiveQuery(async () => (e?.origenId ? db.ensayos.get(e.origenId) : undefined), [e?.origenId]);
  const [guiada, setGuiada] = useState(false);
  const [activo, setActivo] = useState<number | null>(null);
  const [explora, setExplora] = useState<number[] | null>(null);

  // Reset the sandbox when switching tests.
  useEffect(() => setExplora(null), [id]);

  if (e === null) return <p className="muted">Cargando…</p>;
  if (!e)
    return (
      <p className="muted">
        No se encontró el ensayo.{" "}
        <Link href="/ensayos" className="link">
          Volver a ensayos
        </Link>
      </p>
    );

  const u = e.unidad;
  const x = explora ?? e.lecturas;
  const cambiada = explora !== null && explora.some((v, i) => v !== e.lecturas[i]);
  const st = estadisticas(x);
  const porLectura = typeof e.compararCon === "number" && e.compararCon < x.length;
  const valorComparado = porLectura ? x[e.compararCon as number] : st.media;
  const comparado = porLectura ? `lectura ${(e.compararCon as number) + 1}` : "promedio";
  const cmp = e.referencia !== undefined ? comparar(valorComparado, e.referencia, u) : undefined;
  const stOrig = estadisticas(e.lecturas);
  const dmax = Math.max(1e-12, ...e.lecturas.map((v) => Math.abs(v - stOrig.media)));

  async function guardarCopia() {
    const nuevo = await db.ensayos.add({
      ...e!,
      id: undefined,
      titulo: `${e!.titulo} (exploración)`,
      lecturas: x,
      origenId: e!.id,
      creado: new Date().toISOString(),
    });
    router.push(`/ensayos/ver?id=${nuevo}`);
  }

  return (
    <div className={`${tono(e.magnitud)} rise space-y-8`}>
      <Link href="/ensayos" className="inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink">
        <Icon name="back" className="h-3.5 w-3.5" />
        Ensayos
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <h1 className="h1">{e.titulo}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-ink-3">
            <span className="mono text-ink-3">{numeroEnsayo(e.id)}</span>
            <Magnitud nombre={e.magnitud} unidad={u} />
            <span>{fechaLarga(e.fecha)}</span>
            {inst && (
              <Link href={`/instrumentos/ficha?id=${inst.id}`} className="link">
                <span className="mono">{inst.codigo}</span> {inst.nombre}
              </Link>
            )}
          </div>
          {e.origenId && (
            <p className="mt-2 text-[14px] text-ink-3">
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
          <Icon name="copy" className="h-3.5 w-3.5" />
          Duplicar y modificar
        </Link>
      </header>

      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-5 py-3">
          <h2 className="text-[15px] font-semibold">Lecturas en orden de adquisición</h2>
          {cambiada ? (
            <div className="flex flex-wrap items-center gap-2" role="status">
              <span className="text-[13px] text-tone">Explorando: el ensayo guardado no cambia.</span>
              <button className="btn btn-quiet h-8 text-[13px]" onClick={() => setExplora(null)}>
                <Icon name="reset" className="h-3.5 w-3.5" />
                Restablecer
              </button>
              <button className="btn btn-tone h-8 text-[13px]" onClick={guardarCopia}>
                Guardar como copia
              </button>
            </div>
          ) : (
            <span className="flex items-center gap-1.5 text-[13px] text-ink-3">
              <Icon name="drag" className="h-4 w-4" />
              Arrastra un punto para explorar
            </span>
          )}
        </div>
        <div className="grid gap-4 p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-8">
          <SeriesPlot
            lecturas={x}
            unidad={u}
            referencia={e.referencia}
            activo={activo}
            onActivo={setActivo}
            onChange={(i, v) => setExplora((prev) => (prev ?? e.lecturas).map((w, j) => (j === i ? v : w)))}
            alto={320}
          />
          <div className="px-2 lg:px-0">
            <Ledger st={st} unidad={u} />
            {st.n < 2 && (
              <p className="mt-2 text-[13px] text-ink-3">Con una sola lectura no se estima la dispersión: se requieren al menos dos.</p>
            )}
          </div>
        </div>
      </section>

      {cmp && (
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-8">
          <div className="grid min-w-0 gap-x-8 sm:grid-cols-2">
            <Fila simbolo="E" nombre={`Error (${comparado})`} valor={cmp.error} unidad={u} dec={6} signo destacado formula="valor − referencia" />
            <Fila simbolo="C" nombre="Corrección" valor={cmp.correccion} unidad={u} dec={6} signo formula="−E" />
            <Fila simbolo="|E|" nombre="Error absoluto" valor={cmp.errorAbs} unidad={u} dec={6} formula="|valor − referencia|" />
            <Fila simbolo="%" nombre="Error porcentual" valor={cmp.porcentual} unidad="%" formula={<><Frac num={<>|<I>E</I>|</>} den="|ref|" /> × 100</>} />
          </div>
          {cmp.motivoSinRelativo && (
            <p className="self-center rounded-xl bg-paper-2 px-4 py-3 text-[13.5px] text-ink-2">{cmp.motivoSinRelativo}</p>
          )}
        </section>
      )}

      <Incertidumbre ensayoId={e.id!} st={st} unidad={u} guardado={e.presupuesto} resolucionInstrumento={inst?.resolucion} />

      <div>
        <button className="btn" onClick={() => setGuiada((g) => !g)} aria-expanded={guiada}>
          <span className={`transition-transform duration-300 ${guiada ? "rotate-90" : ""}`}>
            <Icon name="arrow" className="h-3.5 w-3.5" />
          </span>
          {guiada ? "Ocultar procedimiento" : "Ver procedimiento"}
        </button>
      </div>
      {guiada && <Procedimiento x={x} st={st} u={u} cmp={cmp} comparado={comparado} activo={activo} />}

      <section>
        <h2 className="h2">Datos originales</h2>
        <table className="mt-3 w-full max-w-xl text-[14.5px]">
          <thead>
            <tr className="text-left text-[12.5px] text-ink-3">
              <th className="py-2 font-normal">Repetición</th>
              <th className="py-2 text-right font-normal">Lectura ({u})</th>
              {stOrig.n > 1 && <th className="py-2 text-right font-normal">Desviación ({u})</th>}
            </tr>
          </thead>
          <tbody className="num">
            {e.lecturas.map((v, i) => (
              <tr
                key={i}
                onMouseEnter={() => setActivo(i)}
                onMouseLeave={() => setActivo(null)}
                className={`border-t border-rule transition-colors ${activo === i ? "bg-[color-mix(in_oklab,var(--tone)_8%,white)]" : ""}`}
              >
                <td className="py-2 pl-1">{i + 1}</td>
                <td className="py-2 text-right">{fmt(v, 10)}</td>
                {stOrig.n > 1 && (
                  <td className="py-2 pr-1">
                    <span className="flex items-center justify-end gap-3">
                      <span className="relative hidden h-2 w-24 sm:block" aria-hidden>
                        <span className="absolute inset-y-0 left-1/2 w-px bg-rule-strong" />
                        <span
                          className="absolute inset-y-0 rounded-sm bg-tone/60"
                          style={{
                            left: v >= stOrig.media ? "50%" : `${50 - (Math.abs(v - stOrig.media) / dmax) * 50}%`,
                            width: `${(Math.abs(v - stOrig.media) / dmax) * 50}%`,
                          }}
                        />
                      </span>
                      <span className="num w-14 text-right text-ink-3">{fmt(v - stOrig.media, 4, true)}</span>
                    </span>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {(e.condiciones || e.observaciones || e.referencia !== undefined) && (
          <dl className="mt-6 grid max-w-xl gap-4 text-sm sm:grid-cols-3">
            {e.referencia !== undefined && (
              <div>
                <dt className="text-ink-3">Referencia</dt>
                <dd className="num mt-0.5">
                  {fmt(e.referencia, 10)} {u}
                </dd>
              </div>
            )}
            {e.condiciones && (
              <div>
                <dt className="text-ink-3">Condiciones</dt>
                <dd className="mt-0.5">{e.condiciones}</dd>
              </div>
            )}
            {e.observaciones && (
              <div>
                <dt className="text-ink-3">Observaciones</dt>
                <dd className="mt-0.5">{e.observaciones}</dd>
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
