"use client";
import { fmt, fmtFijo, parseNum } from "@/lib/calc";
import { evaluar, solucionTanque, TANQUE } from "@/lib/practicas";
import { Field, Icon } from "@/components/ui";
import { Eq, Frac, I, V } from "@/components/Math";
import XYPlot, { type SerieXY } from "@/components/XYPlot";
import { BadgeRespuesta, MarcoPractica, usePractica } from "@/components/Practica";

const { escala: e, unidad: u, unidadSenal: us } = TANQUE;

export default function PracticaTanque() {
  const practica = usePractica("tanque");
  const { p, resp, cambiar } = practica;
  const sol = solucionTanque();
  const nivel = parseNum(p?.respuestas.nivel ?? "");
  const dif = parseNum(p?.respuestas.diferencia ?? "");
  const puedeRevelar = nivel !== undefined && !Number.isNaN(nivel);

  const series: SerieXY[] = [
    { id: "escala", nombre: "Escala del canal", puntos: [{ x: e.s0, y: e.x0 }, { x: e.s1, y: e.x1 }], color: "var(--tone)", linea: true },
    ...(p?.revelado
      ? [
          { id: "pat", nombre: "Lo que indica el patrón", puntos: [{ x: sol.senalEsperada, y: TANQUE.patron, etiqueta: `patrón ${fmtFijo(TANQUE.patron, 2)} ${u}`, lado: "derecha" as const }], color: "var(--ink)", forma: "cuadro" as const, hueca: true },
          { id: "plc", nombre: "Lo que indica el PLC", puntos: [{ x: TANQUE.senalRecibida, y: sol.plc, etiqueta: `PLC ${fmtFijo(sol.plc, 2)} ${u}`, lado: "izquierda" as const }], color: "var(--bad)", forma: "triangulo" as const },
        ]
      : []),
  ];

  return (
    <MarcoPractica plantilla="tanque" practica={practica} ejemplo="Ejemplo: el PLC indica menos que el patrón porque…">
      {p && (
        <>
          <section className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
            <div className="panel p-5 sm:p-6">
              <h2 className="h2">Situación</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
                Un tanque de {fmt(e.x0)} a {fmt(e.x1)} {u} tiene un transmisor de nivel con salida de {fmt(e.s0)} a {fmt(e.s1)} {us}, conectado a un canal analógico del PLC configurado con esa misma escala. Para comprobarlo, un técnico mide el nivel con un patrón.
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-rule pt-4 text-[14px]">
                <div>
                  <dt className="text-ink-3">Intervalo físico</dt>
                  <dd className="num font-medium">{fmt(e.x0)} a {fmt(e.x1)} {u}</dd>
                </div>
                <div>
                  <dt className="text-ink-3">Señal del transmisor</dt>
                  <dd className="num font-medium">{fmt(e.s0)} a {fmt(e.s1)} {us}</dd>
                </div>
                <div>
                  <dt className="text-ink-3">El patrón indica</dt>
                  <dd className="num font-medium">{fmtFijo(TANQUE.patron, 2)} {u}</dd>
                </div>
                <div>
                  <dt className="text-ink-3">Al PLC llegan</dt>
                  <dd className="num font-medium">{fmt(TANQUE.senalRecibida)} {us}</dd>
                </div>
              </dl>
            </div>
            <div className="panel p-5 sm:p-6">
              <XYPlot series={series} ejeX={`Señal (${us})`} ejeY={`Nivel (${u})`} etiqueta="Recta de escalamiento del canal de nivel" alto={260} />
            </div>
          </section>

          <section className="panel space-y-5 p-5 sm:p-6">
            <div>
              <h2 className="h2">Pregunta</h2>
              <p className="mt-2 text-[16px] font-medium text-ink">
                Si el patrón indica {fmtFijo(TANQUE.patron, 2)} {u} y al PLC llegan {fmt(TANQUE.senalRecibida)} {us}, ¿qué nivel mostrará el PLC y cuánto difiere del patrón?
              </p>
              <p className="muted mt-1">Escribe tu respuesta antes de revelar el resultado.</p>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
              <Field label={`Nivel que mostrará el PLC (${u})`}>
                <input className="input num" inputMode="decimal" value={p.respuestas.nivel ?? ""} onChange={(ev) => resp("nivel", ev.target.value)} />
              </Field>
              <Field label={`Diferencia PLC − patrón (${u})`} hint="Negativa si el PLC indica menos que el patrón.">
                <input className="input num" inputMode="decimal" value={p.respuestas.diferencia ?? ""} onChange={(ev) => resp("diferencia", ev.target.value)} />
              </Field>
              <Field label="¿Cómo lo calculaste? (opcional)" className="sm:col-span-2">
                <textarea className="input min-h-20" value={p.respuestas.razonamiento ?? ""} onChange={(ev) => resp("razonamiento", ev.target.value)} />
              </Field>
            </div>
            {!p.revelado && (
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="btn btn-tone h-11 px-5" disabled={!puedeRevelar} onClick={() => cambiar({ revelado: true })}>
                  Revelar resultado
                </button>
                {!puedeRevelar && <span className="text-[13px] text-ink-3">Escribe primero el nivel que mostrará el PLC.</span>}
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
                  <div className="text-[13px] text-ink-3">El PLC indica</div>
                  <div className="num text-[2rem] font-semibold text-tone">
                    {fmtFijo(sol.plc, 2)} <span className="text-lg font-normal text-ink-3">{u}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[13px] text-ink-2">
                    Tu respuesta: {p.respuestas.nivel || "—"} <BadgeRespuesta ev={evaluar(nivel, sol.plc)} />
                  </div>
                </div>
                <div className="rounded-xl border border-rule p-4">
                  <div className="text-[13px] text-ink-3">Diferencia frente al patrón</div>
                  <div className="num text-[2rem] font-semibold text-tone">
                    {sol.diferencia > 0 ? "+" : ""}{fmtFijo(sol.diferencia, 2)} <span className="text-lg font-normal text-ink-3">{u}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[13px] text-ink-2">
                    Tu respuesta: {p.respuestas.diferencia || "—"} <BadgeRespuesta ev={evaluar(dif, sol.diferencia)} />
                  </div>
                </div>
              </div>
              <div className="space-y-3 text-[14.5px] text-ink-2">
                <Eq terms={[<I key="a">f</I>, <Frac key="b" num={<><I>S</I> − <I>S</I><sub>0</sub></>} den={<><I>S</I><sub>1</sub> − <I>S</I><sub>0</sub></>} />, <Frac key="c" num={<><V>{fmt(TANQUE.senalRecibida)}</V> − {fmt(e.s0)}</>} den={<>{fmt(e.s1)} − {fmt(e.s0)}</>} />, <V key="d">{fmt(sol.fraccion, 2)}</V>]} />
                <Eq terms={[<span key="a">nivel PLC</span>, <><I>X</I><sub>0</sub> + <I>f</I>(<I>X</I><sub>1</sub> − <I>X</I><sub>0</sub>)</>, <span key="c" className="num">{fmt(e.x0)} + <V>{fmt(sol.fraccion, 2)}</V> × {fmt(e.x1 - e.x0)}</span>, <span key="d"><V>{fmtFijo(sol.plc, 2)}</V> {u}</span>]} />
                <Eq terms={[<span key="a">diferencia</span>, <span key="b">PLC − patrón</span>, <span key="c" className="num">{fmtFijo(sol.plc, 2)} − {fmtFijo(TANQUE.patron, 2)}</span>, <span key="d"><V>{fmtFijo(sol.diferencia, 2)}</V> {u}</span>]} />
                <p>
                  El PLC muestra {fmtFijo(Math.abs(sol.diferencia), 2)} {u} <strong>por debajo</strong> del patrón. Si el nivel real fuera {fmtFijo(TANQUE.patron, 2)} {u}, al PLC deberían llegar{" "}
                  <span className="num font-medium">{fmt(sol.senalEsperada, 2)} {us}</span>: llegan {fmt(sol.senalEsperada - TANQUE.senalRecibida, 2)} {us} menos.
                </p>
                <p className="flex items-start gap-2 rounded-xl bg-paper-2 px-4 py-3 text-[13.5px]">
                  <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-tone" />
                  Para discutir: ¿qué revisarías primero, el patrón, la señal que realmente sale del transmisor (cableado, carga, fuente) o la configuración del canal del PLC?
                </p>
              </div>
            </section>
          )}
        </>
      )}
    </MarcoPractica>
  );
}
