"use client";
import { fmt, fmtFijo, parseNum } from "@/lib/calc";
import { evaluar, MANOMETRO, solucionManometro } from "@/lib/practicas";
import { Field, Icon } from "@/components/ui";
import { Eq, I, V } from "@/components/Math";
import { GraficasCalibracion } from "@/components/CalibracionVista";
import { BadgeRespuesta, MarcoPractica, usePractica } from "@/components/Practica";

const u = MANOMETRO.unidad;

export default function PracticaManometro() {
  const practica = usePractica("manometro");
  const { p, resp, cambiar } = practica;
  const sol = solucionManometro();
  const r = sol.resultado;
  const punto = parseNum(p?.respuestas.punto ?? "");
  const dif = parseNum(p?.respuestas.diferencia ?? "");
  const puedeRevelar = punto !== undefined && !Number.isNaN(punto) && (p?.respuestas.como ?? "").trim().length > 0;

  return (
    <MarcoPractica plantilla="manometro" practica={practica} ejemplo="Ejemplo: la mayor diferencia aparece a mitad del intervalo porque…">
      {p && (
        <>
          <section className="panel p-5 sm:p-6">
            <h2 className="h2">Situación</h2>
            <p className="mt-2 max-w-[75ch] text-[15px] leading-relaxed text-ink-2">
              Se calibró un manómetro de {fmt(MANOMETRO.x0)} a {fmt(MANOMETRO.x1)} {u} con una balanza de pesos muertos. Primero se subió la presión pasando por 0, 5 y 10 {u}; después se bajó por los mismos puntos. En cada punto se anotó lo que indicaba el manómetro.
            </p>
          </section>

          <section className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="panel p-5 sm:p-6">
              <h2 className="h2">Lecturas</h2>
              <table className="mt-3 w-full text-[14.5px]">
                <thead>
                  <tr className="text-left text-[12.5px] text-ink-3">
                    <th className="py-2 font-normal">Patrón ({u})</th>
                    <th className="py-2 text-right font-normal">Subida ({u})</th>
                    <th className="py-2 text-right font-normal">Bajada ({u})</th>
                    {p.revelado && <th className="py-2 text-right font-normal">|Diferencia|</th>}
                  </tr>
                </thead>
                <tbody className="num">
                  {r.pares.map((x) => (
                    <tr key={x.ref} className={`border-t border-rule ${p.revelado && x.ref === sol.punto ? "bg-[color-mix(in_oklab,var(--tone)_9%,white)]" : ""}`}>
                      <td className="py-2.5 pl-1">{fmt(x.ref)}</td>
                      <td className="py-2.5 text-right">{fmtFijo(x.mediaSubida, 2)}</td>
                      <td className="py-2.5 text-right">{fmtFijo(x.mediaBajada, 2)}</td>
                      {p.revelado && <td className="py-2.5 pr-1 text-right font-medium">{fmtFijo(x.diferencia, 2)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-[12.5px] text-ink-3">Cada fila compara las dos indicaciones obtenidas a la misma presión del patrón.</p>
            </div>
            <div className="panel p-5 sm:p-6">
              <GraficasCalibracion r={r} unidad={u} x0={MANOMETRO.x0} x1={MANOMETRO.x1} alto={260} />
            </div>
          </section>

          <section className="panel space-y-5 p-5 sm:p-6">
            <div>
              <h2 className="h2">Pregunta</h2>
              <p className="mt-2 text-[16px] font-medium text-ink">
                ¿A qué presión se da la mayor diferencia entre la lectura de subida y la de bajada, y cuánto vale esa diferencia?
              </p>
              <p className="muted mt-1">Usa la tabla y la gráfica. Explica cómo la encontraste antes de revelar el resultado.</p>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
              <Field label={`Presión donde ocurre (${u})`}>
                <input className="input num" inputMode="decimal" value={p.respuestas.punto ?? ""} onChange={(ev) => resp("punto", ev.target.value)} />
              </Field>
              <Field label={`Diferencia entre subida y bajada (${u})`}>
                <input className="input num" inputMode="decimal" value={p.respuestas.diferencia ?? ""} onChange={(ev) => resp("diferencia", ev.target.value)} />
              </Field>
              <Field label="¿Cómo la encontraste? Cita la tabla y la gráfica" className="sm:col-span-2">
                <textarea className="input min-h-24" value={p.respuestas.como ?? ""} onChange={(ev) => resp("como", ev.target.value)} />
              </Field>
            </div>
            {!p.revelado && (
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="btn btn-tone h-11 px-5" disabled={!puedeRevelar} onClick={() => cambiar({ revelado: true })}>
                  Revelar resultado
                </button>
                {!puedeRevelar && <span className="text-[13px] text-ink-3">Escribe la presión y explica cómo la encontraste.</span>}
              </div>
            )}
          </section>

          {p.revelado && (
            <section className="panel step-in space-y-5 p-5 sm:p-6" aria-labelledby="resultado">
              <h2 id="resultado" className="h2">
                Resultado
              </h2>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-rule p-4">
                  <div className="text-[13px] text-ink-3">Presión con la mayor diferencia</div>
                  <div className="num text-[2rem] font-semibold text-tone">
                    {fmt(sol.punto)} <span className="text-lg font-normal text-ink-3">{u}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[13px] text-ink-2">
                    Tu respuesta: {p.respuestas.punto || "—"} <BadgeRespuesta ev={evaluar(punto, sol.punto)} />
                  </div>
                </div>
                <div className="rounded-xl border border-rule p-4">
                  <div className="text-[13px] text-ink-3">Diferencia (histéresis observada)</div>
                  <div className="num text-[2rem] font-semibold text-tone">
                    {fmt(sol.diferencia, 2)} <span className="text-lg font-normal text-ink-3">{u}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[13px] text-ink-2">
                    Tu respuesta: {p.respuestas.diferencia || "—"} <BadgeRespuesta ev={evaluar(dif, sol.diferencia)} />
                  </div>
                </div>
              </div>
              <div className="space-y-3 text-[14.5px] text-ink-2">
                {r.pares.map((x) => (
                  <Eq
                    key={x.ref}
                    terms={[
                      <span key="a" className="num">
                        a {fmt(x.ref)} {u}: |{fmt(x.mediaSubida, 4)} − {fmt(x.mediaBajada, 4)}|
                      </span>,
                      x.ref === sol.punto ? <V key="b">{fmt(x.diferencia, 4)} {u}</V> : <span key="b" className="num">{fmt(x.diferencia, 4)} {u}</span>,
                    ]}
                  />
                ))}
                <Eq terms={[<I key="a">H</I>, <span key="b">la mayor de esas diferencias</span>, <span key="c"><V>{fmt(sol.diferencia, 2)}</V> {u}</span>]} />
                <p>
                  En los extremos (0 y 10 {u}) ambos recorridos coinciden; a {fmt(sol.punto)} {u} el manómetro indica {fmt(r.pares.find((x) => x.ref === sol.punto)?.mediaSubida, 2)} {u} al subir y{" "}
                  {fmt(r.pares.find((x) => x.ref === sol.punto)?.mediaBajada, 2)} {u} al bajar. En la gráfica de «Error», es el punto donde las dos curvas se separan más.
                </p>
                <p className="flex items-start gap-2 rounded-xl bg-paper-2 px-4 py-3 text-[13.5px]">
                  <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-tone" />
                  Para discutir: ¿qué información se perdería si se promediaran subida y bajada antes de comparar?
                </p>
              </div>
            </section>
          )}
        </>
      )}
    </MarcoPractica>
  );
}
