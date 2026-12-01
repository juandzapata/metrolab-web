"use client";
import { useState } from "react";
import { fmt } from "@/lib/calc";
import { estadoTolerancia, type EstadoTolerancia, type ResultadoCalibracion } from "@/lib/instrumentacion";

const TOL: Record<EstadoTolerancia, { txt: string; cls: string }> = {
  dentro: { txt: "Dentro", cls: "border-[color-mix(in_oklab,var(--ok)_35%,white)] bg-[color-mix(in_oklab,var(--ok)_8%,white)] text-ok" },
  limite: { txt: "En el límite", cls: "border-[color-mix(in_oklab,var(--warn)_40%,white)] bg-[color-mix(in_oklab,var(--warn)_9%,white)] text-warn" },
  fuera: { txt: "Fuera", cls: "border-[color-mix(in_oklab,var(--bad)_35%,white)] bg-[color-mix(in_oklab,var(--bad)_7%,white)] text-bad" },
};

/** Observed error vs. tolerance, as a small pill. */
export function BadgeTolerancia({ error, tolerancia }: { error: number; tolerancia: number }) {
  const t = TOL[estadoTolerancia(error, tolerancia)];
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap ${t.cls}`}>{t.txt}</span>;
}
import XYPlot, { type SerieXY } from "./XYPlot";

/** Charts for a calibration: indication vs reference (with y = x) and error vs reference. */
export function GraficasCalibracion({ r, unidad, x0, x1, tolerancia, alto = 300 }: { r: ResultadoCalibracion; unidad: string; x0: number; x1: number; tolerancia?: number; alto?: number }) {
  const [vista, setVista] = useState<"ind" | "err">("ind");
  const [pct, setPct] = useState(false);
  const span = Math.abs(x1 - x0);
  const sub = r.puntos.filter((p) => p.sentido === "subida");
  const baj = r.puntos.filter((p) => p.sentido === "bajada");
  const errY = (p: (typeof r.puntos)[number]) => (pct && span > 0 ? p.pctIntervalo! : p.error);
  const uE = pct ? "% del intervalo" : unidad;

  const series: SerieXY[] =
    vista === "ind"
      ? [
          { id: "s", nombre: "Subida", puntos: sub.map((p) => ({ x: p.ref, y: p.ind })), color: "var(--tone)", forma: "circulo", linea: sub.length > 1 },
          { id: "b", nombre: "Bajada", puntos: baj.map((p) => ({ x: p.ref, y: p.ind })), color: "var(--ink)", forma: "triangulo", hueca: true, linea: baj.length > 1, punteada: true },
        ]
      : [
          { id: "s", nombre: "Error en subida", puntos: [...sub].sort((a, b) => a.ref - b.ref).map((p) => ({ x: p.ref, y: errY(p) })), color: "var(--tone)", forma: "circulo", linea: sub.length > 1 },
          { id: "b", nombre: "Error en bajada", puntos: [...baj].sort((a, b) => a.ref - b.ref).map((p) => ({ x: p.ref, y: errY(p) })), color: "var(--ink)", forma: "triangulo", hueca: true, linea: baj.length > 1, punteada: true },
        ];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5" role="group" aria-label="Vista de la gráfica">
          <button type="button" className="chip whitespace-nowrap" aria-pressed={vista === "ind"} onClick={() => setVista("ind")}>
            Indicación
          </button>
          <button type="button" className="chip whitespace-nowrap" aria-pressed={vista === "err"} onClick={() => setVista("err")}>
            Error
          </button>
        </div>
        {vista === "err" && span > 0 && (
          <label className="flex items-center gap-2 text-[13px] text-ink-2">
            <input type="checkbox" className="h-4 w-4 accent-[var(--tone)]" checked={pct} onChange={(e) => setPct(e.target.checked)} />
            En % del intervalo
          </label>
        )}
      </div>
      <XYPlot
        series={series.filter((s) => s.puntos.length)}
        guias={
          vista === "ind"
            ? [{ tipo: "diagonal" }]
            : [
                { tipo: "horizontal", y: 0, etiqueta: "error cero" },
                ...(tolerancia
                  ? ([1, -1].map((sg) => {
                      const t = pct && span > 0 ? (100 * tolerancia) / span : tolerancia;
                      return { tipo: "horizontal", y: sg * t, etiqueta: `${sg > 0 ? "+" : "−"}tolerancia ${fmt(t, 4)} ${uE === "% del intervalo" ? "%" : uE}` };
                    }) as { tipo: "horizontal"; y: number; etiqueta: string }[])
                  : []),
              ]
        }
        ejeX={`Referencia (${unidad})`}
        ejeY={vista === "ind" ? `Indicación (${unidad})` : `Error (${uE})`}
        etiqueta={vista === "ind" ? "Indicación del instrumento frente al valor de referencia" : "Error de indicación frente al valor de referencia"}
        alto={alto}
      />
      {vista === "ind" && (
        <p className="mt-2 text-[12.5px] text-ink-3">
          Frente a todo el intervalo, las diferencias suelen ser casi invisibles: la vista «Error» las amplía alrededor de cero.
        </p>
      )}
    </div>
  );
}

/** Hysteresis summary: H, where it happens, and its share of the interval. */
export function ResumenCalibracion({ r, unidad, tolerancia }: { r: ResultadoCalibracion; unidad: string; tolerancia?: number }) {
  const e = r.errorMaxAbs;
  const cuenta = (est: EstadoTolerancia) => (tolerancia ? r.puntos.filter((p) => estadoTolerancia(p.error, tolerancia) === est).length : 0);
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
      <div>
        <dt className="text-[13px] text-ink-3">Puntos</dt>
        <dd className="num mt-0.5 text-xl font-medium">{r.puntos.length}</dd>
      </div>
      <div>
        <dt className="text-[13px] text-ink-3">Error máximo</dt>
        <dd className="mt-0.5 text-xl font-medium">
          <span className="num text-tone">{e ? fmt(e.error, 6, true) : "—"}</span>
          {e && <span className="ml-1 text-sm text-ink-3">{unidad}</span>}
        </dd>
        {e && <dd className="text-[12px] text-ink-3">en {fmt(e.ref)} {unidad}, {e.sentido}</dd>}
      </div>
      <div>
        <dt className="text-[13px] text-ink-3">Histéresis H</dt>
        <dd className="mt-0.5 text-xl font-medium">
          <span className="num">{r.histeresis !== undefined ? fmt(r.histeresis, 6) : "—"}</span>
          {r.histeresis !== undefined && <span className="ml-1 text-sm text-ink-3">{unidad}</span>}
        </dd>
        {r.histeresisRef !== undefined && <dd className="text-[12px] text-ink-3">en {fmt(r.histeresisRef)} {unidad}</dd>}
      </div>
      <div>
        <dt className="text-[13px] text-ink-3">H en % del intervalo</dt>
        <dd className="mt-0.5 text-xl font-medium">
          <span className="num">{r.histeresisPct !== undefined ? fmt(r.histeresisPct, 3) : "—"}</span>
          {r.histeresisPct !== undefined && <span className="ml-1 text-sm text-ink-3">%</span>}
        </dd>
      </div>
      {tolerancia ? (
        <div className="col-span-full rounded-xl bg-paper-2 px-4 py-3 text-[13.5px] text-ink-2">
          <p>
            <span className="font-medium text-ink">
              Tolerancia ±{fmt(tolerancia, 6)} {unidad}:
            </span>{" "}
            {cuenta("dentro")} dentro · {cuenta("limite")} en el límite · {cuenta("fuera")} fuera
          </p>
          <p className="mt-1 text-[12.5px] text-ink-3">
            Se compara el error observado de cada punto con la tolerancia del ejercicio, sin considerar la incertidumbre. El signo indica si el instrumento mide por encima (+) o por debajo (−) del patrón.
          </p>
        </div>
      ) : null}
      {r.histeresis === undefined && (
        <p className="col-span-full text-[13px] text-ink-3">
          La histéresis necesita al menos una referencia medida en subida y en bajada.
        </p>
      )}
      {r.pendientes.length > 0 && r.histeresis !== undefined && (
        <p className="col-span-full text-[13px] text-ink-3">
          Sin pareja en el otro sentido: {r.pendientes.map((p) => `${fmt(p)} ${unidad}`).join(", ")}.
        </p>
      )}
    </dl>
  );
}
