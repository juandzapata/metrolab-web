"use client";
import { useState } from "react";
import { disponibilidad, fmt, parseNum, type Parada } from "@/lib/calc";
import { Field, Icon, Num } from "@/components/ui";
import { Eq, Frac, V } from "@/components/Math";
import OEE from "@/components/OEE";

type Fila = { duracion: string; inicio: string; motivo: string };
const filaVacia = (): Fila => ({ duracion: "", inicio: "", motivo: "" });

/**
 * The shift as a tape of fixed capacity: each stop is a block whose length is
 * exactly its duration. Stops with a start sit at their position; the rest
 * stack from the end of the shift.
 */
function Cinta({ plan, paradas, unidad, activa, onActiva, disponible }: { plan: number; paradas: Parada[]; unidad: string; activa: number | null; onActiva: (i: number | null) => void; disponible?: number }) {
  let cola = plan;
  const bloques = paradas.map((p, i) => {
    const d = Math.max(0, p.duracion);
    let ini = p.inicio;
    if (ini === undefined) {
      cola -= d;
      ini = cola;
    }
    return { i, ini, d, conInicio: p.inicio !== undefined };
  });
  const marcas = [0, 0.25, 0.5, 0.75, 1];
  return (
    <div>
      {disponible !== undefined && (
        <div className="mb-2 flex items-center justify-between text-[12.5px]">
          <span className="flex items-center gap-1.5 text-ink-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[color-mix(in_oklab,var(--tone)_30%,white)]" aria-hidden />
            Operando <span className="num font-medium text-tone">{fmt(disponible * 100, 2)} %</span>
          </span>
          <span className="flex items-center gap-1.5 text-ink-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[color-mix(in_oklab,var(--bad)_78%,black)]" aria-hidden />
            Paradas <span className="num font-medium">{fmt((1 - disponible) * 100, 2)} %</span>
          </span>
        </div>
      )}
      <div className="relative h-14 overflow-hidden rounded-xl bg-[color-mix(in_oklab,var(--tone)_16%,white)]" role="img" aria-label="Línea del turno con las paradas">
        <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0,transparent_calc(10%-1px),color-mix(in_oklab,var(--tone)_22%,white)_calc(10%-1px),color-mix(in_oklab,var(--tone)_22%,white)_10%)]" />

        {bloques.map((b) => (
          <div
            key={b.i}
            onPointerEnter={() => onActiva(b.i)}
            onPointerLeave={() => onActiva(null)}
            className={`absolute inset-y-0 border-x border-white/70 transition-[left,width,background] duration-300 ease-out ${
              activa === b.i ? "bg-ink" : "bg-[color-mix(in_oklab,var(--bad)_78%,black)]"
            } ${b.conInicio || activa === b.i ? "" : "bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--bad)_78%,black)_0_6px,color-mix(in_oklab,var(--bad)_65%,black)_6px_12px)]"}`}
            style={{ left: `${(b.ini / plan) * 100}%`, width: `${(b.d / plan) * 100}%` }}
          >
            {b.d / plan > 0.06 && (
              <span className="num absolute inset-x-0 bottom-1.5 text-center text-[11.5px] font-medium text-white">{fmt(b.d)}</span>
            )}
          </div>
        ))}
      </div>
      <div className="relative mt-1.5 h-4">
        {marcas.map((k) => (
          <span
            key={k}
            className={`num absolute text-[11px] text-ink-3 ${k === 0 ? "" : k === 1 ? "-translate-x-full" : "-translate-x-1/2"}`}
            style={{ left: `${k * 100}%` }}
          >
            {fmt(plan * k, 1)}
            {k === 1 ? ` ${unidad}` : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function Disponibilidad() {
  const [unidad, setUnidad] = useState("min");
  const [planificado, setPlanificado] = useState("");
  const [filas, setFilas] = useState<Fila[]>([]);
  const [activa, setActiva] = useState<number | null>(null);

  const plan = parseNum(planificado);
  const paradas: Parada[] = filas.map((f) => ({ duracion: parseNum(f.duracion) ?? NaN, inicio: parseNum(f.inicio) }));
  const listo = plan !== undefined;
  const r = listo ? disponibilidad(plan, paradas) : undefined;
  const ok = r && r.errores.length === 0;

  const setFila = (k: number, campo: keyof Fila, v: string) =>
    setFilas((fs) => fs.map((f, j) => (j === k ? { ...f, [campo]: v } : f)));
  const u = unidad === "min" ? "minuto" : "hora";

  return (
    <div className="t-tiempo rise space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">Disponibilidad de una máquina</h1>
          <p className="muted mt-2 max-w-[62ch]">
            Ingresa el tiempo planificado y las paradas ocurridas dentro de ese período, todo en la misma unidad. El
            resultado cambia mientras escribes.
          </p>
        </div>
        <button
          className="btn"
          onClick={() => {
            setUnidad("min");
            setPlanificado("480");
            setFilas([{ duracion: "60", inicio: "", motivo: "Cambio de herramienta" }]);
          }}
        >
          Cargar ejemplo 480 / 60
        </button>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="space-y-6">
          <section className="panel grid gap-5 p-5 sm:grid-cols-3 sm:p-6">
            <Field label={`Tiempo planificado (${unidad}) *`} className="sm:col-span-2">
              <input
                className="input num text-lg"
                inputMode="decimal"
                value={planificado}
                onChange={(e) => setPlanificado(e.target.value)}
                placeholder="Ejemplo: 480"
                aria-invalid={listo && !(plan > 0)}
              />
            </Field>
            <Field label="Unidad de tiempo">
              <select className="input" value={unidad} onChange={(e) => setUnidad(e.target.value)}>
                <option value="min">minutos</option>
                <option value="h">horas</option>
              </select>
            </Field>
          </section>

          <section id="paradas" className="panel scroll-mt-24 p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="h2">Paradas</h2>
              <button className="btn h-9" onClick={() => setFilas((fs) => [...fs, filaVacia()])}>
                <Icon name="plus" className="h-3.5 w-3.5" />
                Agregar parada
              </button>
            </div>
            {filas.length === 0 && <p className="muted mt-4">Sin paradas: la máquina operó todo el tiempo planificado.</p>}
            <div className="mt-2">
              {filas.map((f, k) => (
                <div
                  key={k}
                  onPointerEnter={() => setActiva(k)}
                  onPointerLeave={() => setActiva(null)}
                  className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-3 border-t border-rule py-4 transition-colors first:border-t-0 ${
                    activa === k ? "bg-[color-mix(in_oklab,var(--tone)_5%,white)]" : ""
                  }`}
                >
                  <Field label={`Duración ${k + 1} (${unidad})`}>
                    <input className="input num" inputMode="decimal" value={f.duracion} onChange={(e) => setFila(k, "duracion", e.target.value)} />
                  </Field>
                  <Field label={`Inicio (${unidad})`}>
                    <input
                      className="input num"
                      inputMode="decimal"
                      value={f.inicio}
                      onChange={(e) => setFila(k, "inicio", e.target.value)}
                      placeholder="opcional"
                    />
                  </Field>
                  <Field label="Motivo (opcional)" className="col-span-3 row-start-2">
                    <input className="input" value={f.motivo} onChange={(e) => setFila(k, "motivo", e.target.value)} />
                  </Field>
                  <button
                    className="btn btn-quiet h-11 text-bad"
                    onClick={() => setFilas((fs) => fs.filter((_, j) => j !== k))}
                    aria-label={`Quitar parada ${k + 1}`}
                  >
                    <Icon name="trash" className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[12.5px] text-ink-3">
              Si indicas el inicio de cada parada, se verifica que no se solapen ni excedan el período. Las paradas sin
              inicio se dibujan rayadas al final del turno.
            </p>
          </section>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24">
          {r && r.errores.length > 0 && (
            <div className="rounded-2xl border border-[color-mix(in_oklab,var(--bad)_30%,white)] bg-[color-mix(in_oklab,var(--bad)_5%,white)] p-5 text-sm text-bad" role="alert">
              <p className="flex items-center gap-2 font-medium">
                <Icon name="alert" className="h-4 w-4" />
                Revisa los datos:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-6">
                {r.errores.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {!r && (
            <div className="grid h-64 place-items-center rounded-2xl border border-dashed border-rule-strong text-center text-sm text-ink-3">
              <span className="max-w-[30ch]">Escribe el tiempo planificado para ver el turno y su disponibilidad.</span>
            </div>
          )}

          {ok && (
            <section className="panel p-5 sm:p-7">
              <p className="text-[19px] leading-snug text-ink-2 sm:text-[22px]">
                La máquina estuvo disponible el{" "}
                <span className="whitespace-nowrap">
                  <Num value={r.disponibilidad! * 100} format={(v) => fmt(v, 2)} className="font-semibold text-tone" />
                  <span className="font-semibold text-tone"> %</span>
                </span>{" "}
                del tiempo planificado.
              </p>
              <dl className="mt-4 grid grid-cols-3 gap-4 border-t border-rule pt-4 text-[13px]">
                <div>
                  <dt className="text-ink-3">Tiempo operativo</dt>
                  <dd className="mt-0.5">
                    <Num value={r.operativo} format={(v) => fmt(v)} className="text-[17px] font-medium" /> {unidad}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-3">Tiempo en parada</dt>
                  <dd className="mt-0.5">
                    <Num value={r.totalParadas} format={(v) => fmt(v)} className="text-[17px] font-medium" /> {unidad}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-3">Proporción en parada</dt>
                  <dd className="mt-0.5">
                    <Num value={r.proporcionParada! * 100} format={(v) => fmt(v, 2)} className="text-[17px] font-medium" /> %
                  </dd>
                </div>
              </dl>

              <div className="mt-6">
                <Cinta plan={plan!} paradas={paradas} unidad={unidad} activa={activa} onActiva={setActiva} disponible={r.disponibilidad} />
              </div>

              <div className="mt-6 space-y-2 border-t border-rule pt-5 text-[14px]">
                <h2 className="h2 mb-2">Cálculo explicado</h2>
                <Eq
                  terms={[
                    <span key="a">tiempo operativo</span>,
                    <span key="b">planificado − paradas</span>,
                    <span key="c" className="num">{fmt(plan)} − {fmt(r.totalParadas)}</span>,
                    <span key="d"><V>{fmt(r.operativo)}</V> <span className="text-ink-3">{unidad}</span></span>,
                  ]}
                />
                <Eq
                  terms={[
                    <span key="a">disponibilidad</span>,
                    <Frac key="b" num="operativo" den="planificado" />,
                    <Frac key="c" num={<span className="num">{fmt(r.operativo)}</span>} den={<span className="num">{fmt(plan)}</span>} />,
                    <span key="d" className="num">{fmt(r.disponibilidad, 4)}</span>,
                    <V key="e">{fmt(r.disponibilidad! * 100, 2)} %</V>,
                  ]}
                />
                <p className="pt-1 leading-relaxed text-ink-2">
                  Cada {u} de parada resta <span className="num font-medium">{fmt(100 / plan!, 4)}</span> puntos porcentuales,
                  porque la disponibilidad compara el tiempo que la máquina estuvo operando con el tiempo que debía operar.
                  {filas.length > 0 &&
                    ` En este ejercicio, las paradas restan ${fmt(r.proporcionParada! * 100, 2)} puntos al 100 % posible.`}
                </p>
                {paradas.length > 1 && (
                  <ul className="space-y-1 pt-1 text-ink-2">
                    {paradas.map((p, k) => (
                      <li
                        key={k}
                        className={`flex justify-between gap-4 rounded-lg px-2 py-1 ${activa === k ? "bg-paper-2" : ""}`}
                        onPointerEnter={() => setActiva(k)}
                        onPointerLeave={() => setActiva(null)}
                      >
                        <span>
                          Parada {k + 1}
                          {filas[k].motivo ? ` (${filas[k].motivo})` : ""}: <span className="num">{fmt(p.duracion)}</span> {unidad}
                        </span>
                        <span className="num whitespace-nowrap text-ink-3">−{fmt((p.duracion / plan!) * 100, 2)} pts</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      {ok && <OEE T={plan!} O={r.operativo!} D={r.totalParadas!} unidad={unidad === "h" ? "h" : "min"} />}
    </div>
  );
}
