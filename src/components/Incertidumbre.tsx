"use client";
import { useEffect, useRef, useState } from "react";
import { db, type Presupuesto } from "@/lib/db";
import { fmt, fmtFijo, parseNum, type Estadisticas } from "@/lib/calc";
import { decimalesResultado, presupuesto } from "@/lib/incertidumbre";
import { Field, Icon, Num } from "./ui";
import { Eq, Frac, I, Sqrt, V } from "./Math";
import { UA } from "./Ledger";

type Txt = { resolucion: string; ucert: string; kcert: string; certificado: string; k: string };
const txt = (n?: number) => (n === undefined ? "" : fmt(n, 10).replace(/\./g, ""));
const desde = (p?: Presupuesto): Txt => ({
  resolucion: txt(p?.resolucion),
  ucert: txt(p?.ucert),
  kcert: txt(p?.kcert),
  certificado: p?.certificado ?? "",
  k: txt(p?.k ?? 2),
});

/**
 * Uncertainty budget of a test: type A from the readings, optional resolution and certificate (type B),
 * combined u_c by root-sum-of-squares and expanded U = k·u_c. Settings are saved on the test.
 */
export default function Incertidumbre({
  ensayoId,
  st,
  unidad,
  guardado,
  resolucionInstrumento,
}: {
  ensayoId: number;
  st: Estadisticas;
  unidad: string;
  guardado?: Presupuesto;
  resolucionInstrumento?: number;
}) {
  const [t, setT] = useState<Txt>(() => desde(guardado));
  const [calculo, setCalculo] = useState(false);
  const primera = useRef(true);

  useEffect(() => setT(desde(guardado)), [ensayoId]); // eslint-disable-line react-hooks/exhaustive-deps

  const num = (s: string) => parseNum(s);
  const entrada = {
    s: st.s,
    n: st.n,
    resolucion: num(t.resolucion),
    ucert: num(t.ucert),
    kcert: num(t.kcert),
    k: num(t.k) ?? NaN,
  };
  const r = presupuesto(entrada);

  // Save valid settings on the test (debounced). Readings are never touched.
  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    if (r.errores.length || [entrada.resolucion, entrada.ucert, entrada.kcert].some((v) => v !== undefined && Number.isNaN(v))) return;
    const p: Presupuesto = { k: entrada.k };
    if (entrada.resolucion !== undefined) p.resolucion = entrada.resolucion;
    if (entrada.ucert !== undefined) p.ucert = entrada.ucert;
    if (entrada.kcert !== undefined) p.kcert = entrada.kcert;
    if (t.certificado.trim()) p.certificado = t.certificado.trim();
    const h = setTimeout(() => db.ensayos.update(ensayoId, { presupuesto: p }), 400);
    return () => clearTimeout(h);
  }, [t]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: keyof Txt) => (e: React.ChangeEvent<HTMLInputElement>) => setT((p) => ({ ...p, [k]: e.target.value }));
  const dec = r.U !== undefined ? decimalesResultado(r.U) : 4;
  const tipoA = r.aportes.find((a) => a.id === "A")!;

  return (
    <section className="panel p-5 sm:p-6" aria-labelledby="incertidumbre">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="incertidumbre" className="h2">
            Incertidumbre del resultado
          </h2>
          <p className="muted mt-1 max-w-[62ch]">
            Suma las fuentes que tengas: las lecturas repetidas y, si los conoces, la resolución del instrumento y su certificado de calibración.
          </p>
        </div>
        {r.U !== undefined && (
          <div className="text-right" aria-live="polite">
            <div className="text-[13px] text-ink-3">Resultado</div>
            <div className="text-2xl font-semibold tracking-[-0.02em]">
              <span className="num">{fmtFijo(st.media, dec)}</span> ±{" "}
              <Num value={r.U} format={(v) => fmtFijo(v, dec)} className="text-tone" /> <span className="text-lg font-normal text-ink-3">{unidad}</span>
            </div>
            <div className="text-[12.5px] text-ink-3">
              k = {fmt(r.k)} · u<sub>c</sub> = <span className="num">{fmt(r.uc, 4)}</span> {unidad}
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-rule p-4">
          <h3 className="text-[14px] font-semibold">Lecturas repetidas · tipo A</h3>
          {tipoA.u !== undefined ? (
            <p className="mt-2 text-[14px] text-ink-2">
              <I>s</I>/√<I>n</I> = <span className="num">{fmt(st.s, 4)}</span>/√{st.n} ={" "}
              <span className="num font-medium text-tone">{fmt(tipoA.u, 4)}</span> {unidad}
            </p>
          ) : (
            <p className="mt-2 flex items-start gap-2 text-[13.5px] text-[color-mix(in_oklab,var(--warn)_70%,black)]">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
              {tipoA.motivo}
            </p>
          )}
          <p className="mt-2 text-[12.5px] text-ink-3">Se calcula solo con tus lecturas.</p>
        </div>

        <div className="rounded-xl border border-rule p-4">
          <h3 className="text-[14px] font-semibold">Resolución del instrumento · tipo B</h3>
          <Field label={`Resolución d (${unidad}, opcional)`} hint="Instrumento digital que redondea a la resolución d: u = d/√12." className="mt-2">
            <input className="input num" inputMode="decimal" value={t.resolucion} onChange={set("resolucion")} placeholder="Ejemplo: 0,1" />
          </Field>
          {resolucionInstrumento !== undefined && !t.resolucion && (
            <button type="button" className="btn btn-quiet mt-1 h-8 px-1 text-[13px] text-tone" onClick={() => setT((p) => ({ ...p, resolucion: txt(resolucionInstrumento) }))}>
              Usar la del instrumento ({fmt(resolucionInstrumento)} {unidad})
            </button>
          )}
        </div>

        <div className="rounded-xl border border-rule p-4">
          <h3 className="text-[14px] font-semibold">Certificado de calibración · tipo B</h3>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <Field label={`U certificado (${unidad})`}>
              <input className="input num" inputMode="decimal" value={t.ucert} onChange={set("ucert")} placeholder="Ej.: 0,2" />
            </Field>
            <Field label="k certificado">
              <input className="input num" inputMode="decimal" value={t.kcert} onChange={set("kcert")} placeholder="Ej.: 2" />
            </Field>
            <Field label="Identificación (opcional)" className="col-span-2">
              <input className="input" value={t.certificado} onChange={set("certificado")} placeholder="Número o laboratorio" />
            </Field>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-end gap-4">
        <Field label="Factor de cobertura k del resultado" className="w-56">
          <input className="input num" inputMode="decimal" value={t.k} onChange={set("k")} />
        </Field>
        <p className="mb-2 max-w-[56ch] text-[12.5px] text-ink-3">
          Esta versión supone aportes independientes y expresados en la misma unidad ({unidad}). Con k = 2 suele hablarse de una cobertura cercana al 95 % si los supuestos lo justifican.
        </p>
      </div>

      {r.errores.length > 0 && (
        <ul className="mt-4 space-y-1 rounded-xl bg-[color-mix(in_oklab,var(--bad)_5%,white)] px-4 py-3 text-[13.5px] text-bad" role="alert">
          {r.errores.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      {r.uc === undefined && !r.errores.length && (
        <p className="mt-4 text-[13.5px] text-ink-3">Agrega la resolución del instrumento o los datos del certificado para obtener un resultado con incertidumbre.</p>
      )}

      {r.uc !== undefined && (
        <>
          <table className="mt-6 w-full text-[14px]">
            <thead>
              <tr className="text-left text-[12.5px] text-ink-3">
                <th className="py-2 font-normal">Fuente</th>
                <th className="hidden py-2 font-normal sm:table-cell">Tipo</th>
                <th className="py-2 text-right font-normal">
                  u<sub>i</sub> ({unidad})
                </th>
                <th className="py-2 pl-4 font-normal sm:pl-6">Aporte a u<sub>c</sub>²</th>
              </tr>
            </thead>
            <tbody>
              {r.aplicables.map((a) => (
                <tr key={a.id} className="border-t border-rule">
                  <td className="py-2.5">{a.fuente}</td>
                  <td className="hidden py-2.5 text-ink-3 sm:table-cell">{a.tipo}</td>
                  <td className="num py-2.5 text-right">{fmt(a.u, 4)}</td>
                  <td className="py-2.5 pl-4 sm:pl-6">
                    <div className="flex items-center gap-3">
                      <div className="hidden h-2 w-full max-w-48 overflow-hidden rounded-full bg-paper-2 sm:block">
                        <div className="h-full rounded-full bg-tone transition-[width] duration-500" style={{ width: `${a.contribucion}%` }} />
                      </div>
                      <span className="num w-14 text-right text-[13px] whitespace-nowrap">{fmt(a.contribucion, 1)} %</span>
                    </div>
                  </td>
                </tr>
              ))}
              <tr className="border-t-2 border-ink">
                <td className="py-2.5 font-medium">
                  Incertidumbre combinada u<sub>c</sub>
                </td>
                <td className="hidden sm:table-cell" />
                <td className="num py-2.5 text-right font-medium">{fmt(r.uc, 4)}</td>
                <td />
              </tr>
              <tr className="border-t border-rule">
                <td className="py-2.5 font-medium">
                  Incertidumbre expandida U = k·u<sub>c</sub> (k = {fmt(r.k)})
                </td>
                <td className="hidden sm:table-cell" />
                <td className="num py-2.5 text-right font-medium text-tone">{fmt(r.U, 4)}</td>
                <td />
              </tr>
            </tbody>
          </table>

          <button type="button" className="btn mt-5" onClick={() => setCalculo((c) => !c)} aria-expanded={calculo}>
            {calculo ? "Ocultar cálculo" : "Ver cálculo de la incertidumbre"}
          </button>
          {calculo && (
            <div className="step-in mt-4 space-y-3 border-t border-rule pt-4 text-[14.5px] text-ink-2">
              {r.aplicables.map((a) =>
                a.id === "A" ? (
                  <Eq key="A" terms={[<I key="a"><UA /></I>, <Frac key="b" num={<I>s</I>} den={<Sqrt><I>n</I></Sqrt>} />, <Frac key="c" num={<V>{fmt(st.s, 4)}</V>} den={<Sqrt><V>{st.n}</V></Sqrt>} />, <span key="d"><V>{fmt(a.u, 4)}</V> <span className="text-ink-3">{unidad}</span></span>]} />
                ) : a.id === "resolucion" ? (
                  <Eq key="R" terms={[<I key="a">u<sub>d</sub></I>, <Frac key="b" num={<I>d</I>} den={<Sqrt>12</Sqrt>} />, <Frac key="c" num={<V>{fmt(entrada.resolucion)}</V>} den={<Sqrt>12</Sqrt>} />, <span key="d"><V>{fmt(a.u, 4)}</V> <span className="text-ink-3">{unidad}</span></span>]} />
                ) : (
                  <Eq key="C" terms={[<I key="a">u<sub>cert</sub></I>, <Frac key="b" num={<I>U</I>} den={<I>k</I>} />, <Frac key="c" num={<V>{fmt(entrada.ucert)}</V>} den={<V>{fmt(entrada.kcert)}</V>} />, <span key="d"><V>{fmt(a.u, 4)}</V> <span className="text-ink-3">{unidad}</span></span>]} />
                ),
              )}
              <Eq
                terms={[
                  <I key="a">u<sub>c</sub></I>,
                  <Sqrt key="b">Σ <I>u</I><sub>i</sub>²</Sqrt>,
                  <Sqrt key="c">
                    <span className="num">{r.aplicables.map((a) => `${fmt(a.u, 4)}²`).join(" + ")}</span>
                  </Sqrt>,
                  <span key="d"><V>{fmt(r.uc, 4)}</V> <span className="text-ink-3">{unidad}</span></span>,
                ]}
              />
              <Eq terms={[<I key="a">U</I>, <><I>k</I> · <I>u</I><sub>c</sub></>, <span key="c" className="num">{fmt(r.k)} × {fmt(r.uc, 4)}</span>, <span key="d"><V>{fmt(r.U, 4)}</V> <span className="text-ink-3">{unidad}</span></span>]} />
              <p>
                Se informa {fmtFijo(st.media, dec)} ± {fmtFijo(r.U, dec)} {unidad}: la incertidumbre se redondea a dos cifras significativas y el promedio a la misma posición decimal. La fuente con la barra más larga es la que más conviene mejorar.
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
