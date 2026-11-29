"use client";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type ConfigSenal } from "@/lib/db";
import { fmt, parseNum } from "@/lib/calc";
import { magnitudASenal, senalAMagnitud, type Escala } from "@/lib/instrumentacion";
import { Field, Icon, Num } from "@/components/ui";
import { Eq, Frac, I, V } from "@/components/Math";
import XYPlot, { type SerieXY } from "@/components/XYPlot";

type Plantilla = Omit<ConfigSenal, "id" | "creado">;

const PLANTILLAS: Plantilla[] = [
  { titulo: "Nivel de tanque", magnitud: "Nivel", unidad: "m", x0: 0, x1: 5, s0: 4, s1: 20, unidadSenal: "mA" },
  { titulo: "Presión de línea", magnitud: "Presión", unidad: "bar", x0: 0, x1: 100, s0: 0, s1: 10, unidadSenal: "V" },
  { titulo: "Temperatura de horno", magnitud: "Temperatura", unidad: "°C", x0: 0, x1: 150, s0: 4, s1: 20, unidadSenal: "mA" },
];

type Txt = Record<"titulo" | "magnitud" | "unidad" | "x0" | "x1" | "s0" | "s1" | "unidadSenal", string>;
const aTxt = (p: Plantilla): Txt => ({
  titulo: p.titulo,
  magnitud: p.magnitud,
  unidad: p.unidad,
  x0: fmt(p.x0, 10).replace(/\./g, ""),
  x1: fmt(p.x1, 10).replace(/\./g, ""),
  s0: fmt(p.s0, 10).replace(/\./g, ""),
  s1: fmt(p.s1, 10).replace(/\./g, ""),
  unidadSenal: p.unidadSenal,
});

export default function Senales() {
  const guardadas = useLiveQuery(() => db.senales.orderBy("id").reverse().toArray());
  const [c, setC] = useState<Txt>(aTxt(PLANTILLAS[0]));
  const [sentido, setSentido] = useState<"s2x" | "x2s">("s2x");
  const [entrada, setEntrada] = useState("12");
  const [practica, setPractica] = useState(false);
  const [prediccion, setPrediccion] = useState("");
  const [revelado, setRevelado] = useState(false);
  const [patron, setPatron] = useState("");
  const [medida, setMedida] = useState("");
  const [guiada, setGuiada] = useState(false);
  const [aviso, setAviso] = useState("");

  const e: Escala = { x0: parseNum(c.x0) ?? NaN, x1: parseNum(c.x1) ?? NaN, s0: parseNum(c.s0) ?? NaN, s1: parseNum(c.s1) ?? NaN };
  const v = parseNum(entrada);
  const r = v === undefined ? undefined : sentido === "s2x" ? senalAMagnitud(v, e) : magnitudASenal(v, e);
  const ok = r && r.ok ? r : undefined;
  const oculto = practica && !revelado;
  const uS = c.unidadSenal || "señal";
  const uX = c.unidad;

  // Investigation: reference (standard) value vs received signal.
  const xRef = parseNum(patron);
  const sMed = parseNum(medida);
  const esperada = xRef !== undefined && !Number.isNaN(xRef) ? magnitudASenal(xRef, e) : undefined;
  const plc = sMed !== undefined && !Number.isNaN(sMed) ? senalAMagnitud(sMed, e) : undefined;
  const errorPlc = plc?.ok && xRef !== undefined ? plc.valor - xRef : undefined;

  const set = (k: keyof Txt) => (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setC((p) => ({ ...p, [k]: ev.target.value }));
    setRevelado(false);
  };
  const cargar = (p: Plantilla) => {
    setC(aTxt(p));
    setEntrada(fmt((p.s0 + p.s1) / 2, 4).replace(/\./g, ""));
    setSentido("s2x");
    setRevelado(false);
    setPatron("");
    setMedida("");
  };

  // Switching direction keeps the same operating point: the result becomes the new input (12 mA ↔ 2,5 m).
  const cambiarSentido = (nuevo: "s2x" | "x2s") => {
    if (nuevo === sentido) return;
    if (ok) setEntrada(fmt(ok.valor, 6).replace(/\./g, ""));
    setSentido(nuevo);
    setRevelado(false);
    setPrediccion("");
  };

  const validaEscala = [e.x0, e.x1, e.s0, e.s1].every(Number.isFinite) && e.x0 !== e.x1 && e.s0 !== e.s1;
  const series: SerieXY[] = validaEscala
    ? [
        {
          id: "escala",
          nombre: "Escala del canal",
          puntos: [
            { x: e.s0, y: e.x0 },
            { x: e.s1, y: e.x1 },
          ],
          color: "var(--tone)",
          linea: true,
        },
        ...(ok && !oculto
          ? [
              {
                id: "actual",
                nombre: sentido === "s2x" ? "Indicación calculada" : "Señal esperada",
                puntos: [sentido === "s2x" ? { x: v!, y: ok.valor } : { x: ok.valor, y: v! }],
                color: "var(--tone)",
                forma: "circulo" as const,
              },
            ]
          : []),
        ...(esperada?.ok && xRef !== undefined
          ? [{ id: "esp", nombre: "Señal esperada para el patrón", puntos: [{ x: esperada.valor, y: xRef, etiqueta: "esperada", lado: "derecha" as const }], color: "var(--ink)", forma: "cuadro" as const, hueca: true }]
          : []),
        ...(plc?.ok && sMed !== undefined
          ? [{ id: "med", nombre: "Señal medida", puntos: [{ x: sMed, y: plc.valor, etiqueta: "medida", lado: "izquierda" as const }], color: "var(--bad)", forma: "triangulo" as const }]
          : []),
      ]
    : [];

  async function guardar() {
    if (!validaEscala) return;
    await db.senales.add({ ...e, titulo: c.titulo.trim() || `${c.magnitud} ${fmt(e.x0)}–${fmt(e.x1)} ${uX}`, magnitud: c.magnitud, unidad: uX, unidadSenal: c.unidadSenal, creado: new Date().toISOString() });
    setAviso("Configuración guardada en este navegador.");
    setTimeout(() => setAviso(""), 2500);
  }

  return (
    <div className="t-electrica rise space-y-8">
      <header>
        <h1 className="h1">Señales industriales</h1>
        <p className="muted mt-2 max-w-[64ch]">
          Un transmisor convierte la magnitud física en una señal lineal de 4–20 mA o 0–10 V. Introduce la señal para
          predecir la indicación del PLC, o la magnitud para calcular la señal que debería llegar.
        </p>
      </header>

      <section className="space-y-2">
        <h2 className="text-[13px] font-medium text-ink-3">Plantillas</h2>
        <div className="flex flex-wrap gap-2">
          {PLANTILLAS.map((p) => (
            <button key={p.titulo} className="chip" aria-pressed={c.titulo === p.titulo && c.unidad === p.unidad} onClick={() => cargar(p)}>
              {p.titulo} · {fmt(p.x0)}–{fmt(p.x1)} {p.unidad} · {fmt(p.s0)}–{fmt(p.s1)} {p.unidadSenal}
            </button>
          ))}
          {guardadas?.map((g) => (
            <span key={g.id} className="chip pr-1">
              <button onClick={() => cargar(g)} className="text-left">
                {g.titulo}
              </button>
              <button className="grid h-6 w-6 place-items-center rounded-full text-ink-3 hover:bg-paper-2 hover:text-bad" aria-label={`Eliminar ${g.titulo}`} onClick={() => db.senales.delete(g.id!)}>
                <Icon name="trash" className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="min-w-0 space-y-6">
          <section className="panel grid grid-cols-2 gap-4 p-5 sm:p-6">
            <h2 className="h2 col-span-2">Configuración del canal</h2>
            <Field label="Nombre" className="col-span-2">
              <input className="input" value={c.titulo} onChange={set("titulo")} />
            </Field>
            <Field label="Magnitud">
              <input className="input" value={c.magnitud} onChange={set("magnitud")} />
            </Field>
            <Field label="Unidad física">
              <input className="input" value={c.unidad} onChange={set("unidad")} />
            </Field>
            <Field label={`X₀ (${uX})`} hint="Valor físico en el extremo inferior de la señal">
              <input className="input num" inputMode="decimal" value={c.x0} onChange={set("x0")} />
            </Field>
            <Field label={`X₁ (${uX})`} hint="Puede ser menor que X₀ (escala descendente)">
              <input className="input num" inputMode="decimal" value={c.x1} onChange={set("x1")} />
            </Field>
            <Field label={`S₀ (${uS})`}>
              <input className="input num" inputMode="decimal" value={c.s0} onChange={set("s0")} />
            </Field>
            <Field label={`S₁ (${uS})`}>
              <input className="input num" inputMode="decimal" value={c.s1} onChange={set("s1")} />
            </Field>
            <Field label="Tipo de señal">
              <select
                className="input"
                value={c.unidadSenal}
                onChange={(ev) => {
                  const u = ev.target.value;
                  setC((p) => ({ ...p, unidadSenal: u, ...(u === "mA" ? { s0: "4", s1: "20" } : { s0: "0", s1: "10" }) }));
                }}
              >
                <option value="mA">4–20 mA</option>
                <option value="V">0–10 V</option>
              </select>
            </Field>
            <div className="flex items-end">
              <button className="btn h-11 w-full" onClick={guardar} disabled={!validaEscala}>
                Guardar configuración
              </button>
            </div>
            {aviso && <p className="col-span-2 text-[13px] text-ok" role="status">{aviso}</p>}
          </section>

          <section className="panel space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="h2">Calcular</h2>
              <div className="flex gap-1.5" role="group" aria-label="Sentido del cálculo">
                <button className="chip" aria-pressed={sentido === "s2x"} onClick={() => cambiarSentido("s2x")}>
                  Señal → magnitud
                </button>
                <button className="chip" aria-pressed={sentido === "x2s"} onClick={() => cambiarSentido("x2s")}>
                  Magnitud → señal
                </button>
              </div>
            </div>
            <Field label={sentido === "s2x" ? `Señal recibida (${uS})` : `Valor físico (${uX})`}>
              <input className="input num text-lg" inputMode="decimal" value={entrada} onChange={(ev) => { setEntrada(ev.target.value); setRevelado(false); }} />
            </Field>
            <label className="flex items-center gap-2 text-[13.5px] text-ink-2">
              <input type="checkbox" className="h-4 w-4 accent-[var(--tone)]" checked={practica} onChange={(ev) => { setPractica(ev.target.checked); setRevelado(false); }} />
              Modo práctica: predecir antes de ver el resultado
            </label>
            {practica && (
              <div className="flex flex-wrap items-end gap-3">
                <Field label={`Tu predicción (${sentido === "s2x" ? uX : uS})`} className="min-w-40 flex-1">
                  <input className="input num" inputMode="decimal" value={prediccion} onChange={(ev) => setPrediccion(ev.target.value)} />
                </Field>
                <button className="btn btn-tone h-11" onClick={() => setRevelado(true)} disabled={revelado}>
                  Revelar
                </button>
              </div>
            )}
            {r && !r.ok && <p className="text-[13.5px] text-bad">{r.error}</p>}
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <section className="panel p-5 sm:p-6">
            {ok && !oculto ? (
              <div aria-live="polite">
                <div className="text-[13px] text-ink-3">{sentido === "s2x" ? "Indicación en el PLC" : "Señal esperada"}</div>
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <span>
                    <Num value={ok.valor} format={(n) => fmt(n, 4)} className="text-[2.6rem] font-semibold tracking-[-0.03em] text-tone" />
                    <span className="ml-1.5 text-xl text-ink-3">{sentido === "s2x" ? uX : uS}</span>
                  </span>
                  <span className="text-[14px] text-ink-2">
                    <Num value={ok.fraccion * 100} format={(n) => fmt(n, 2)} className="font-medium" /> % del intervalo
                  </span>
                </div>
                {ok.extrapolado && (
                  <p className="mt-2 flex items-start gap-2 rounded-xl bg-[color-mix(in_oklab,var(--warn)_10%,white)] px-3.5 py-2.5 text-[13.5px] text-[color-mix(in_oklab,var(--warn)_70%,black)]">
                    <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
                    Resultado extrapolado: la entrada ({fmt(v)} {sentido === "s2x" ? uS : uX}) está fuera del intervalo configurado.
                  </p>
                )}
                {practica && revelado && parseNum(prediccion) !== undefined && !Number.isNaN(parseNum(prediccion)) && (
                  <p className="mt-2 text-[13.5px] text-ink-2">
                    Tu predicción fue {fmt(parseNum(prediccion))}; la diferencia es{" "}
                    <span className="num font-medium">{fmt(parseNum(prediccion)! - ok.valor, 4, true)}</span> {sentido === "s2x" ? uX : uS}.
                  </p>
                )}
              </div>
            ) : (
              <div className="grid h-24 place-items-center text-center text-sm text-ink-3">
                {oculto ? "Escribe tu predicción y pulsa «Revelar»." : "Completa la configuración y la entrada."}
              </div>
            )}
            <div className="mt-4">
              {validaEscala && (
                <XYPlot
                  series={series}
                  ejeX={`Señal (${uS})`}
                  ejeY={`${c.magnitud || "Magnitud"} (${uX})`}
                  etiqueta={`Recta de escalamiento de ${c.magnitud}`}
                  alto={280}
                />
              )}
            </div>
            <button className="btn mt-4" onClick={() => setGuiada((g) => !g)} aria-expanded={guiada} disabled={!ok || oculto}>
              {guiada ? "Ocultar procedimiento" : "Ver procedimiento"}
            </button>
            {guiada && ok && !oculto && (
              <div className="step-in mt-4 space-y-3 border-t border-rule pt-4 text-[14.5px] text-ink-2">
                {sentido === "s2x" ? (
                  <>
                    <Eq terms={[<I key="a">f</I>, <Frac key="b" num={<><I>S</I> − <I>S</I><sub>0</sub></>} den={<><I>S</I><sub>1</sub> − <I>S</I><sub>0</sub></>} />, <Frac key="c" num={<><V>{fmt(v)}</V> − {fmt(e.s0)}</>} den={<>{fmt(e.s1)} − {fmt(e.s0)}</>} />, <V key="d">{fmt(ok.fraccion, 4)}</V>]} />
                    <Eq terms={[<I key="a">X</I>, <><I>X</I><sub>0</sub> + <I>f</I>(<I>X</I><sub>1</sub> − <I>X</I><sub>0</sub>)</>, <span key="c" className="num">{fmt(e.x0)} + <V>{fmt(ok.fraccion, 4)}</V> × ({fmt(e.x1)} − {fmt(e.x0)})</span>, <span key="d"><V>{fmt(ok.valor, 4)}</V> {uX}</span>]} />
                    <p>La señal recorre el {fmt(ok.fraccion * 100, 2)} % de su intervalo, y la indicación recorre la misma fracción del intervalo físico.</p>
                  </>
                ) : (
                  <>
                    <Eq terms={[<I key="a">S</I>, <><I>S</I><sub>0</sub> + <Frac num={<><I>X</I> − <I>X</I><sub>0</sub></>} den={<><I>X</I><sub>1</sub> − <I>X</I><sub>0</sub></>} />(<I>S</I><sub>1</sub> − <I>S</I><sub>0</sub>)</>, <span key="c" className="num">{fmt(e.s0)} + <Frac num={<><V>{fmt(v)}</V> − {fmt(e.x0)}</>} den={<>{fmt(e.x1)} − {fmt(e.x0)}</>} /> × {fmt(e.s1 - e.s0)}</span>, <span key="d"><V>{fmt(ok.valor, 4)}</V> {uS}</span>]} />
                    <p>Es el punto de la recta que corresponde a ese valor físico: la señal que el canal debería recibir.</p>
                  </>
                )}
              </div>
            )}
          </section>

          <section className="panel space-y-4 p-5 sm:p-6">
            <div>
              <h2 className="h2">Investigar una diferencia</h2>
              <p className="muted mt-1">Compara lo que indica un patrón con la señal que realmente llega al PLC.</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label={`Valor del patrón (${uX})`}>
                <input className="input num" inputMode="decimal" value={patron} onChange={(ev) => setPatron(ev.target.value)} placeholder="3,75" />
              </Field>
              <Field label={`Señal medida (${uS})`}>
                <input className="input num" inputMode="decimal" value={medida} onChange={(ev) => setMedida(ev.target.value)} placeholder="15,8" />
              </Field>
            </div>
            {esperada?.ok && plc?.ok && errorPlc !== undefined && (
              <dl className="grid grid-cols-3 gap-4 border-t border-rule pt-4 text-[13px]">
                <div>
                  <dt className="text-ink-3">Señal esperada</dt>
                  <dd className="num mt-0.5 text-[17px] font-medium">{fmt(esperada.valor, 4)} {uS}</dd>
                </div>
                <div>
                  <dt className="text-ink-3">Indicación del PLC</dt>
                  <dd className="num mt-0.5 text-[17px] font-medium">{fmt(plc.valor, 4)} {uX}</dd>
                </div>
                <div>
                  <dt className="text-ink-3">Error (indicación − patrón)</dt>
                  <dd className="num mt-0.5 text-[17px] font-medium text-tone">{fmt(errorPlc, 4, true)} {uX}</dd>
                </div>
              </dl>
            )}
            {esperada?.ok && plc?.ok && (
              <p className="text-[13.5px] text-ink-2">
                ¿Qué verificarías primero: el patrón, la señal recibida (cableado, carga, fuente) o la configuración del canal en el PLC? Justifica con los valores.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
