"use client";
import { useState } from "react";
import { fmt, fmtFijo, parseNum } from "@/lib/calc";
import { cicloEnUnidad, oee } from "@/lib/oee";
import { Field, Icon, Num } from "./ui";
import { Eq, Frac, I, V } from "./Math";

const pct = (x?: number) => fmtFijo(x === undefined ? undefined : x * 100, 2);

/** Factor card: value, formula with substitution and one sentence of meaning. */
function Factor({ nombre, valor, children, nota }: { nombre: string; valor?: number; children: React.ReactNode; nota: string }) {
  return (
    <div className="rounded-xl border border-rule p-4">
      <div className="text-[13px] text-ink-3">{nombre}</div>
      <div className="mt-0.5">
        <Num value={valor === undefined ? undefined : valor * 100} format={(v) => fmtFijo(v, 2)} className="text-[1.9rem] font-semibold tracking-[-0.02em] text-tone" />
        {valor !== undefined && <span className="ml-1 text-lg text-ink-3">%</span>}
      </div>
      <div className="mt-2 text-[14px]">{children}</div>
      <p className="mt-2 text-[12.5px] text-ink-3">{nota}</p>
    </div>
  );
}

/**
 * «Continuar con OEE»: reuses planned time and stops from the availability exercise and asks only for
 * ideal cycle, total pieces and good pieces.
 */
export default function OEE({ T, O, D, unidad }: { T: number; O: number; D: number; unidad: "min" | "h" }) {
  const [abierto, setAbierto] = useState(false);
  const [ciclo, setCiclo] = useState("");
  const [uCiclo, setUCiclo] = useState<"s" | "min" | "h">("min");
  const [N, setN] = useState("");
  const [G, setG] = useState("");

  const cRaw = parseNum(ciclo);
  const nRaw = parseNum(N);
  const gRaw = parseNum(G);
  const formato: string[] = [];
  if (Number.isNaN(cRaw)) formato.push("El tiempo de ciclo ideal debe ser un número.");
  if (Number.isNaN(nRaw)) formato.push("Las piezas producidas deben ser un número.");
  if (Number.isNaN(gRaw)) formato.push("Las piezas buenas deben ser un número.");
  const c = cRaw !== undefined && !Number.isNaN(cRaw) ? cicloEnUnidad(cRaw, uCiclo, unidad) : undefined;
  const r = formato.length ? undefined : oee({ T, O, ciclo: c, N: nRaw, G: gRaw });
  const mensajes = formato.length ? formato : r!.mensajes;
  const cas = r?.cascada;

  if (!abierto)
    return (
      <section className="flex flex-col gap-4 rounded-2xl border border-dashed border-rule-strong p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="h2">¿Y la producción del turno?</h2>
          <p className="muted mt-1 max-w-[60ch]">
            Con el mismo tiempo planificado y las mismas paradas puedes calcular la efectividad global del equipo (OEE). Solo faltan tres datos: el ciclo ideal, las piezas producidas y las piezas buenas.
          </p>
        </div>
        <button type="button" className="btn btn-tone h-11 shrink-0 px-5" onClick={() => setAbierto(true)}>
          Continuar con OEE
          <Icon name="arrow" className="h-4 w-4" />
        </button>
      </section>
    );

  return (
    <section className="panel step-in space-y-6 p-5 sm:p-7" aria-labelledby="oee">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="oee" className="h2">
            Efectividad global del equipo (OEE)
          </h2>
          <p className="muted mt-1">
            Del ejercicio de disponibilidad: tiempo planificado <span className="num font-medium text-ink">{fmt(T)} {unidad}</span>, paradas{" "}
            <span className="num font-medium text-ink">{fmt(D)} {unidad}</span> y tiempo operativo <span className="num font-medium text-ink">{fmt(O)} {unidad}</span>.{" "}
            <a href="#paradas" className="link">
              Editar las paradas
            </a>
          </p>
        </div>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setUCiclo(unidad === "h" ? "s" : "min");
            setCiclo(unidad === "h" ? "60" : "1");
            setN("350");
            setG("336");
          }}
        >
          Cargar ejemplo 350 / 336
        </button>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] items-start gap-2">
          <Field label="Tiempo de ciclo ideal por pieza" hint="El tiempo que tardaría una pieza a la velocidad ideal.">
            <input className="input num" inputMode="decimal" value={ciclo} onChange={(e) => setCiclo(e.target.value)} placeholder="Ej.: 1" />
          </Field>
          <label className="block pt-[1.65rem]">
            <span className="sr-only">Unidad del ciclo</span>
            <select className="input" value={uCiclo} onChange={(e) => setUCiclo(e.target.value as "s" | "min" | "h")}>
              <option value="s">s/pieza</option>
              <option value="min">min/pieza</option>
              <option value="h">h/pieza</option>
            </select>
          </label>
        </div>
        <Field label="Piezas producidas (N)">
          <input className="input num" inputMode="numeric" value={N} onChange={(e) => setN(e.target.value)} placeholder="Ej.: 350" />
        </Field>
        <Field label="Piezas buenas a la primera (G)">
          <input className="input num" inputMode="numeric" value={G} onChange={(e) => setG(e.target.value)} placeholder="Ej.: 336" />
        </Field>
      </div>
      {c !== undefined && uCiclo !== unidad && cRaw !== undefined && (
        <p className="-mt-3 text-[12.5px] text-ink-3">
          El ciclo se convierte a la unidad del turno: {fmt(cRaw)} {uCiclo}/pieza = {fmt(c, 6)} {unidad}/pieza.
        </p>
      )}

      {mensajes.length > 0 && (
        <ul className={`space-y-1 rounded-xl px-4 py-3 text-[13.5px] ${r?.estado === "incompleto" ? "bg-paper-2 text-ink-2" : "bg-[color-mix(in_oklab,var(--bad)_5%,white)] text-bad"}`} role="status">
          {mensajes.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      {r && r.avisos.length > 0 && (
        <ul className="space-y-1 rounded-xl bg-[color-mix(in_oklab,var(--warn)_10%,white)] px-4 py-3 text-[13.5px] text-[color-mix(in_oklab,var(--warn)_70%,black)]" role="status">
          {r.avisos.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      {r && r.A !== undefined && cas && (
        <>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-3">
            <Factor nombre="Disponibilidad (A)" valor={r.A} nota="Fracción del tiempo planificado en la que hubo operación.">
              <Eq terms={[<I key="a">A</I>, <Frac key="b" num={<I>O</I>} den={<I>T</I>} />, <Frac key="c" num={<V>{fmt(O)}</V>} den={<V>{fmt(T)}</V>} />]} />
            </Factor>
            <Factor nombre="Rendimiento (R)" valor={r.R} nota="Tiempo ideal de las piezas producidas frente al tiempo que la máquina operó.">
              {r.R !== undefined ? (
                <Eq terms={[<I key="a">R</I>, <Frac key="b" num={<><I>c</I>·<I>N</I></>} den={<I>O</I>} />, <Frac key="c" num={<span className="num"><V>{fmt(c, 6)}</V> × <V>{fmt(nRaw)}</V></span>} den={<V>{fmt(O)}</V>} />]} />
              ) : (
                <p className="text-ink-3">No se puede calcular con tiempo operativo cero.</p>
              )}
            </Factor>
            <Factor nombre="Calidad (Q)" valor={r.Q} nota={`Piezas buenas a la primera. Rechazos o reproceso: ${fmt((nRaw ?? 0) - (gRaw ?? 0))}.`}>
              {r.Q !== undefined ? (
                <Eq terms={[<I key="a">Q</I>, <Frac key="b" num={<I>G</I>} den={<I>N</I>} />, <Frac key="c" num={<V>{fmt(gRaw)}</V>} den={<V>{fmt(nRaw)}</V>} />]} />
              ) : (
                <p className="text-ink-3">No se puede calcular sin piezas producidas.</p>
              )}
            </Factor>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl bg-paper-2 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[13px] text-ink-3">OEE = A × R × Q</div>
              <div>
                <Num value={r.oee === undefined ? undefined : r.oee * 100} format={(v) => fmtFijo(v, 2)} className="text-[3rem] leading-none font-semibold tracking-[-0.03em] text-tone" />
                {r.oee !== undefined && <span className="ml-1 text-2xl text-ink-3">%</span>}
              </div>
            </div>
            {r.oee !== undefined && (
              <div className="text-[14px] text-ink-2">
                <Eq
                  terms={[
                    <span key="a">OEE</span>,
                    <span key="b" className="num">{pct(r.A)} % × {pct(r.R)} % × {pct(r.Q)} %</span>,
                    <V key="c">{pct(r.oee)} %</V>,
                  ]}
                />
                <p className="mt-1 text-[12.5px] text-ink-3">
                  Comprobación: <I>c</I>·<I>G</I>/<I>T</I> = {fmt(c, 6)} × {fmt(gRaw)} / {fmt(T)} = {pct(r.oeeDirecto)} %
                </p>
              </div>
            )}
          </div>

          <div>
            <h3 className="text-[15px] font-semibold">Dónde se pierde el tiempo</h3>
            <p className="muted mt-0.5">Cada barra es tiempo del turno expresado al ritmo ideal ({unidad}).</p>
            <div className="mt-4 space-y-2.5">
              {[
                { k: "Tiempo planificado", v: cas.T, perdida: undefined as string | undefined },
                { k: "Tiempo operativo", v: cas.O, perdida: `− ${fmt(cas.T - cas.O)} por paradas` },
                { k: "Producción al ritmo ideal (c·N)", v: cas.produccionIdeal, perdida: `− ${fmt(cas.O - cas.produccionIdeal, 4)} por rendimiento` },
                { k: "Producción buena al ritmo ideal (c·G)", v: cas.buenaIdeal, perdida: `− ${fmt(cas.produccionIdeal - cas.buenaIdeal, 4)} por calidad` },
              ].map((b, i) => (
                <div key={b.k} className="grid grid-cols-[minmax(0,1fr)] gap-1 sm:grid-cols-[15rem_minmax(0,1fr)] sm:items-center sm:gap-4">
                  <div className="text-[13.5px] text-ink-2">
                    {b.k}
                    {b.perdida && <span className="ml-2 text-[12.5px] text-ink-3 sm:hidden">{b.perdida}</span>}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-7 flex-1 overflow-hidden rounded-md bg-paper-2">
                      <div
                        className={`flex h-full items-center rounded-md px-2 text-[12px] font-medium whitespace-nowrap text-white transition-[width] duration-500 ${i === 3 ? "bg-tone" : "bg-[color-mix(in_oklab,var(--tone)_55%,white)]"}`}
                        style={{ width: `${Math.max(0, Math.min(100, (b.v / cas.T) * 100))}%` }}
                      >
                        <span className="num">{fmt(b.v, 4)}</span>
                      </div>
                    </div>
                    <span className="num hidden w-40 shrink-0 text-right text-[12.5px] text-ink-3 sm:inline">{b.perdida ?? ""}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 border-t border-rule pt-5 sm:grid-cols-2">
            <div>
              <h3 className="text-[15px] font-semibold">Producción frente a capacidad programada</h3>
              <p className="mt-1 text-[14px] text-ink-2">
                En todo el turno se podrían fabricar <span className="num font-medium">{fmt(r.capacidadProgramada, 2)}</span> piezas (<I>T</I>/<I>c</I>); en el tiempo que la máquina operó,{" "}
                <span className="num font-medium">{fmt(r.capacidadOperativa, 2)}</span> (<I>O</I>/<I>c</I>).
              </p>
              <p className="mt-1 text-[14px] text-ink-2">
                Se fabricaron {fmt(nRaw)}: <span className="num font-medium text-tone">{pct(r.produccionVsProgramada)} %</span> de la capacidad programada (= A × R).
              </p>
            </div>
            <p className="self-center rounded-xl bg-paper-2 px-4 py-3 text-[13.5px] text-ink-2">
              Para discutir: ¿qué parte de la pérdida viene de las paradas y qué parte de la velocidad de producción? Compara la barra de rendimiento con la de paradas.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
