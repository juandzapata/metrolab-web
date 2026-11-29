"use client";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { fmt } from "@/lib/calc";
import { ticks } from "./SeriesPlot";

export type Forma = "circulo" | "cuadro" | "triangulo" | "diamante";

export type SerieXY = {
  id: string;
  nombre: string;
  puntos: { x: number; y: number; etiqueta?: string; lado?: "derecha" | "izquierda" }[];
  color: string; // CSS color or var()
  linea?: boolean; // connect points in order
  punteada?: boolean;
  forma?: Forma; // omit to draw only the line
  hueca?: boolean;
};

export type Guia = { tipo: "diagonal" } | { tipo: "horizontal"; y: number; etiqueta?: string } | { tipo: "vertical"; x: number; etiqueta?: string };

function Marca({ forma, x, y, r, color, hueca, activa }: { forma: Forma; x: number; y: number; r: number; color: string; hueca?: boolean; activa?: boolean }) {
  const fill = hueca && !activa ? "white" : color;
  const p = { fill, stroke: color, strokeWidth: 2.25 };
  const k = activa ? r + 1.5 : r;
  if (forma === "cuadro") return <rect x={x - k} y={y - k} width={2 * k} height={2 * k} rx={1.5} {...p} />;
  if (forma === "triangulo")
    return <path d={`M${x},${y - k * 1.2} L${x + k * 1.1},${y + k * 0.8} L${x - k * 1.1},${y + k * 0.8} Z`} strokeLinejoin="round" {...p} />;
  if (forma === "diamante") return <path d={`M${x},${y - k * 1.25} L${x + k * 1.25},${y} L${x},${y + k * 1.25} L${x - k * 1.25},${y} Z`} {...p} />;
  return <circle cx={x} cy={y} r={k} {...p} />;
}

/** Generic x–y chart: axes with nice ticks, series, guide lines, labeled marks and a hover readout. */
export default function XYPlot({
  series,
  guias = [],
  ejeX,
  ejeY,
  alto = 320,
  dominioX,
  dominioY,
  etiqueta,
  decimales = 4,
}: {
  series: SerieXY[];
  guias?: Guia[];
  ejeX: string;
  ejeY: string;
  alto?: number;
  dominioX?: [number, number];
  dominioY?: [number, number];
  etiqueta: string;
  decimales?: number;
}) {
  const cid = `clip${useId().replace(/:/g, "")}`;
  const wrap = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(640);
  const [hover, setHover] = useState<{ s: number; i: number } | null>(null);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    setAncho(Math.max(240, el.clientWidth));
    const ro = new ResizeObserver(([e]) => setAncho(Math.max(240, e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const todos = series.flatMap((s) => s.puntos);
  const pad = ([a, b]: [number, number]): [number, number] => {
    if (b - a < 1e-12) return [a - Math.max(Math.abs(a) * 0.05, 0.5), b + Math.max(Math.abs(b) * 0.05, 0.5)];
    const d = (b - a) * 0.08;
    return [a - d, b + d];
  };
  const ext = (v: number[]): [number, number] => (v.length ? [Math.min(...v), Math.max(...v)] : [0, 1]);
  const ys = todos.map((p) => p.y);
  for (const g of guias) if (g.tipo === "horizontal") ys.push(g.y);
  const xs = todos.map((p) => p.x);
  for (const g of guias) if (g.tipo === "vertical") xs.push(g.x);
  const [x0, x1] = dominioX ?? pad(ext(xs));
  const [y0, y1] = dominioY ?? pad(ext(ys));

  const compacto = ancho < 480;
  const m = { t: 18, r: compacto ? 12 : 22, b: 46, l: compacto ? 52 : 64 };
  const w = ancho - m.l - m.r;
  const h = alto - m.t - m.b;
  const X = (v: number) => m.l + ((v - x0) / (x1 - x0)) * w;
  const Y = (v: number) => m.t + (1 - (v - y0) / (y1 - y0)) * h;
  const tx = ticks(x0, x1, compacto ? 4 : 6);
  const ty = ticks(y0, y1, compacto ? 4 : 5);
  const halo = { paintOrder: "stroke", stroke: "white", strokeWidth: 5, strokeLinejoin: "round" } as const;

  // diagonal y = x clipped to the plot box
  const dLo = Math.max(x0, y0);
  const dHi = Math.min(x1, y1);

  const act = hover ? series[hover.s]?.puntos[hover.i] : undefined;

  return (
    <div ref={wrap} className="relative w-full min-w-0 select-none">
      <svg width={ancho} height={alto} className="block overflow-visible" role="img" aria-label={etiqueta} onPointerLeave={() => setHover(null)}>
        <defs>
          <clipPath id={cid}>
            <rect x={m.l} y={m.t} width={w} height={h} />
          </clipPath>
        </defs>
        {ty.map((t) => (
          <g key={`y${t}`}>
            <line x1={m.l} x2={ancho - m.r} y1={Y(t)} y2={Y(t)} stroke="var(--rule)" />
            <text x={m.l - 9} y={Y(t)} dy="0.32em" textAnchor="end" className="num fill-[var(--ink-3)] text-[11.5px]">
              {fmt(t, 4)}
            </text>
          </g>
        ))}
        {tx.map((t) => (
          <text key={`x${t}`} x={X(t)} y={alto - m.b + 18} textAnchor="middle" className="num fill-[var(--ink-3)] text-[11.5px]">
            {fmt(t, 4)}
          </text>
        ))}
        <line x1={m.l} x2={ancho - m.r} y1={m.t + h} y2={m.t + h} stroke="var(--rule-strong)" />
        <text x={m.l + w / 2} y={alto - 6} textAnchor="middle" className="fill-[var(--ink-3)] text-[11.5px]">
          {ejeX}
        </text>
        <text transform={`translate(${compacto ? 12 : 16} ${m.t + h / 2}) rotate(-90)`} textAnchor="middle" className="fill-[var(--ink-3)] text-[11.5px]">
          {ejeY}
        </text>

        <g clipPath={`url(#${cid})`}>
          {guias.map((g, k) =>
            g.tipo === "diagonal" ? (
              dHi > dLo && <line key={k} x1={X(dLo)} y1={Y(dLo)} x2={X(dHi)} y2={Y(dHi)} stroke="var(--ink-3)" strokeWidth={1.25} strokeDasharray="5 5" />
            ) : g.tipo === "horizontal" ? (
              <line key={k} x1={m.l} x2={ancho - m.r} y1={Y(g.y)} y2={Y(g.y)} stroke="var(--ink-3)" strokeWidth={1.25} strokeDasharray="5 5" />
            ) : (
              <line key={k} x1={X(g.x)} x2={X(g.x)} y1={m.t} y2={m.t + h} stroke="var(--ink-3)" strokeWidth={1.25} strokeDasharray="5 5" />
            ),
          )}
          {series.map((s) =>
            s.linea && s.puntos.length > 1 ? (
              <polyline
                key={s.id}
                points={s.puntos.map((p) => `${X(p.x)},${Y(p.y)}`).join(" ")}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.punteada ? "6 4" : undefined}
                strokeLinejoin="round"
              />
            ) : null,
          )}
        </g>

        {guias.map((g, k) =>
          g.tipo === "diagonal" ? (
            dHi > dLo && (
              <text key={`gl${k}`} x={X(dHi) - 4} y={Y(dHi) + 14} textAnchor="end" className="fill-[var(--ink-3)] text-[11px]" style={halo}>
                ideal y = x
              </text>
            )
          ) : g.tipo === "horizontal" && g.etiqueta ? (
            <text key={`gl${k}`} x={m.l + 6} y={Y(g.y) - 6} className="fill-[var(--ink-3)] text-[11px]" style={halo}>
              {g.etiqueta}
            </text>
          ) : g.tipo === "vertical" && g.etiqueta ? (
            <text key={`gl${k}`} x={X(g.x) + 5} y={m.t + 12} className="fill-[var(--ink-3)] text-[11px]" style={halo}>
              {g.etiqueta}
            </text>
          ) : null,
        )}

        {series.map((s, si) =>
          s.forma
            ? s.puntos.map((p, i) => {
                const on = hover?.s === si && hover.i === i;
                return (
                  <g key={`${s.id}-${i}`} onPointerEnter={() => setHover({ s: si, i })} onFocus={() => setHover({ s: si, i })} onBlur={() => setHover(null)} tabIndex={0} className="outline-none" aria-label={`${s.nombre}: ${fmt(p.x, decimales)}; ${fmt(p.y, decimales)}`}>
                    <circle cx={X(p.x)} cy={Y(p.y)} r={14} fill="transparent" />
                    <Marca forma={s.forma!} x={X(p.x)} y={Y(p.y)} r={5.5} color={s.color} hueca={s.hueca} activa={on} />
                    {p.etiqueta && (
                      <text
                        x={p.lado === "izquierda" ? X(p.x) - 10 : X(p.x) + 10}
                        y={p.lado === "izquierda" ? Y(p.y) + 18 : Y(p.y) - 10}
                        textAnchor={p.lado === "izquierda" ? "end" : "start"}
                        className="text-[11.5px] font-medium"
                        fill={s.color}
                        style={halo}
                      >
                        {p.etiqueta}
                      </text>
                    )}
                  </g>
                );
              })
            : null,
        )}
      </svg>

      {act && hover && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-[0_6px_18px_-6px_rgb(14_23_38/0.5)]"
          style={{ left: Math.min(Math.max(X(act.x), 90), ancho - 90), top: Y(act.y) - 14 }}
        >
          <span className="text-white/70">{series[hover.s].nombre}</span>{" "}
          <span className="num">
            {fmt(act.x, decimales)} → {fmt(act.y, decimales)}
          </span>
        </div>
      )}

      <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1 px-1 text-[12.5px] text-ink-2" aria-hidden>
        {series.map((s) => (
          <li key={s.id} className="flex items-center gap-1.5">
            <svg width="22" height="12">
              {s.linea && <line x1="1" x2="21" y1="6" y2="6" stroke={s.color} strokeWidth="2" strokeDasharray={s.punteada ? "4 3" : undefined} />}
              {s.forma && <Marca forma={s.forma} x={11} y={6} r={4} color={s.color} hueca={s.hueca} />}
            </svg>
            {s.nombre}
          </li>
        ))}
      </ul>
    </div>
  );
}
