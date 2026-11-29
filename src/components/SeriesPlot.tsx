"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { estadisticas, fmt } from "@/lib/calc";

/** 1-2-5 "nice" ticks covering [lo, hi]. */
export function ticks(lo: number, hi: number, target = 5) {
  const raw = (hi - lo) / target;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

function dominio(valores: number[]): [number, number] {
  let lo = Math.min(...valores);
  let hi = Math.max(...valores);
  if (hi - lo < 1e-12) {
    const d = Math.max(Math.abs(lo) * 0.01, 0.5);
    lo -= d;
    hi += d;
  }
  const pad = (hi - lo) * 0.18;
  return [lo - pad, hi + pad];
}

const decimales = (x: number) => {
  const s = String(x);
  const i = s.indexOf(".");
  return i < 0 ? 0 : s.length - i - 1;
};

/**
 * Readings vs. repetition with mean line, ±s band and deviation stems.
 * With `onChange`, points can be dragged (pointer) or nudged (arrow keys).
 */
export default function SeriesPlot({
  lecturas,
  unidad,
  referencia,
  onChange,
  activo,
  onActivo,
  alto = 300,
  etiqueta,
}: {
  lecturas: number[];
  unidad: string;
  referencia?: number;
  onChange?: (i: number, v: number) => void;
  activo?: number | null;
  onActivo?: (i: number | null) => void;
  alto?: number;
  etiqueta?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [ancho, setAncho] = useState(640);
  const [arrastre, setArrastre] = useState<number | null>(null);
  const [dominioFijo, setDominioFijo] = useState<[number, number] | null>(null);
  const [hoverLocal, setHoverLocal] = useState<number | null>(null);
  const act = activo !== undefined ? activo : hoverLocal;
  const setAct = (i: number | null) => (onActivo ? onActivo(i) : setHoverLocal(i));

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    setAncho(Math.max(240, el.clientWidth));
    const ro = new ResizeObserver(([e]) => setAncho(Math.max(240, e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = lecturas.length;
  const st = n ? estadisticas(lecturas) : undefined;
  const paso = useMemo(() => Math.pow(10, -Math.max(1, ...lecturas.map(decimales))), [lecturas]);

  const valoresDominio = [...lecturas];
  if (st?.s !== undefined) valoresDominio.push(st.media - st.s, st.media + st.s);
  if (referencia !== undefined) valoresDominio.push(referencia);
  const [lo, hi] = dominioFijo ?? (n ? dominio(valoresDominio) : [0, 1]);

  const compacto = ancho < 480;
  const m = { t: 22, r: compacto ? 14 : 24, b: 44, l: compacto ? 50 : 64 };
  const w = ancho - m.l - m.r;
  const h = alto - m.t - m.b;
  const x = (i: number) => m.l + (n <= 1 ? w / 2 : (i / (n - 1)) * w * 0.9 + w * 0.05);
  const y = (v: number) => m.t + (1 - (v - lo) / (hi - lo)) * h;
  const inv = (py: number) => lo + (1 - (py - m.t) / h) * (hi - lo);
  const ts = ticks(lo, hi, compacto ? 4 : 5);
  const r = n > 40 ? 3.5 : n > 15 ? 5 : 6.5;

  function moverA(i: number, clientY: number) {
    const rect = svg.current!.getBoundingClientRect();
    const raw = inv(clientY - rect.top);
    const v = Math.round(raw / paso) * paso;
    onChange?.(i, Number(v.toFixed(10)));
  }

  useEffect(() => {
    if (arrastre === null) return;
    const move = (e: PointerEvent) => moverA(arrastre, e.clientY);
    const up = () => {
      setArrastre(null);
      setDominioFijo(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  });

  const editable = !!onChange;
  // Paper halo so labels stay legible over stems, points and lines.
  const halo = { paintOrder: "stroke", stroke: "white", strokeWidth: 5, strokeLinejoin: "round" } as const;

  return (
    <div ref={wrap} className="relative w-full min-w-0 select-none">
      <svg
        ref={svg}
        width={ancho}
        height={alto}
        className="block overflow-visible"
        role="group"
        aria-label={etiqueta ?? `Gráfica de ${n} lecturas en ${unidad}`}
        onPointerLeave={() => arrastre === null && setAct(null)}
      >
        {/* grid + y ticks */}
        {ts.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={ancho - m.r} y1={y(t)} y2={y(t)} stroke="var(--rule)" />
            <text x={m.l - 10} y={y(t)} dy="0.32em" textAnchor="end" className="num fill-[var(--ink-3)] text-[11.5px]">
              {fmt(t, 4)}
            </text>
          </g>
        ))}
        <text
          transform={`translate(${compacto ? 12 : 16} ${m.t + h / 2}) rotate(-90)`}
          textAnchor="middle"
          className="fill-[var(--ink-3)] text-[11.5px]"
        >
          Lectura ({unidad})
        </text>
        {/* x ticks */}
        {lecturas.map((_, i) =>
          n <= 25 || i % Math.ceil(n / 12) === 0 ? (
            <text key={i} x={x(i)} y={alto - m.b + 18} textAnchor="middle" className="num fill-[var(--ink-3)] text-[11.5px]">
              {i + 1}
            </text>
          ) : null,
        )}
        <text x={m.l + w / 2} y={alto - 6} textAnchor="middle" className="fill-[var(--ink-3)] text-[11.5px]">
          Número de repetición
        </text>

        {st && (
          <>
            {st.s !== undefined && (
              <rect
                x={m.l}
                width={w}
                y={y(st.media + st.s)}
                height={Math.max(0, y(st.media - st.s) - y(st.media + st.s))}
                fill="color-mix(in oklab, var(--tone) 9%, transparent)"
               
              />
            )}
            {referencia !== undefined && (
              <g>
                <line x1={m.l} x2={ancho - m.r} y1={y(referencia)} y2={y(referencia)} stroke="var(--ink)" strokeWidth={1.25} strokeDasharray="2 4" />
                <text x={m.l + 6} y={y(referencia) + 15} className="fill-[var(--ink)] text-[11.5px] font-medium" style={halo}>
                  Referencia {fmt(referencia)} {unidad}
                </text>
              </g>
            )}
            {/* deviation stems */}
            {n <= 40 &&
              lecturas.map((v, i) => (
                <line
                  key={i}
                  x1={x(i)}
                  x2={x(i)}
                  y1={y(st.media)}
                  y2={y(v)}
                  stroke="var(--tone)"
                  strokeOpacity={act === null || act === i ? 0.45 : 0.15}
                  strokeWidth={act === i ? 2 : 1.25}
                />
              ))}
            <line x1={m.l} x2={ancho - m.r} y1={y(st.media)} y2={y(st.media)} stroke="var(--tone)" strokeWidth={1.75} strokeDasharray="7 5" />
            <text x={ancho - m.r} y={y(st.media) - 8} textAnchor="end" className="fill-[var(--tone)] text-[12px] font-semibold" style={halo}>
              Promedio {fmt(st.media)} {unidad}
            </text>
            {st.s !== undefined && !compacto && (
              <text x={ancho - m.r} y={y(st.media + st.s) - 6} textAnchor="end" className="fill-[var(--ink-3)] text-[11px]" style={halo}>
                banda ±s
              </text>
            )}
          </>
        )}

        {/* points */}
        {lecturas.map((v, i) => {
          const on = act === i;
          return (
            <g
              key={i}
              data-punto=""
              className={`${editable ? "cursor-ns-resize" : "cursor-default"} outline-none`}
              tabIndex={0}
              role={editable ? "slider" : "img"}
              aria-label={`Lectura ${i + 1}: ${fmt(v)} ${unidad}`}
              aria-valuenow={editable ? v : undefined}
              aria-orientation={editable ? "vertical" : undefined}
              onPointerEnter={() => arrastre === null && setAct(i)}
              onFocus={() => setAct(i)}
              onBlur={() => setAct(null)}
              onPointerDown={(e) => {
                if (!editable) return;
                e.preventDefault();
                setDominioFijo([lo, hi]);
                setArrastre(i);
                setAct(i);
              }}
              onKeyDown={(e) => {
                if (!editable) return;
                const d = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
                if (!d) return;
                e.preventDefault();
                onChange!(i, Number((v + d * paso * (e.shiftKey ? 10 : 1)).toFixed(10)));
              }}
            >
              <circle cx={x(i)} cy={y(v)} r={Math.max(r * 2.4, 14)} fill="transparent" />
              {on && <circle cx={x(i)} cy={y(v)} r={r + 6} fill="color-mix(in oklab, var(--tone) 16%, transparent)" />}
              <circle
                cx={x(i)}
                cy={y(v)}
                r={on ? r + 1 : r}
                fill={on ? "var(--tone)" : "white"}
                stroke="var(--tone)"
                strokeWidth={2.25}
                opacity={act === null || on ? 1 : 0.55}
              />
            </g>
          );
        })}
      </svg>

      {/* readout for the focused point */}
      {act !== null && act !== undefined && act < n && st && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-[0_6px_18px_-6px_rgb(14_23_38/0.5)]"
          style={{ left: Math.min(Math.max(x(act), 90), ancho - 90), top: y(lecturas[act]) - 16 }}
        >
          <span className="text-white/70">Lectura {act + 1}</span>{" "}
          <span className="num font-medium">
            {fmt(lecturas[act])} {unidad}
          </span>
          <span className="text-white/70"> · desviación </span>
          <span className="num">{fmt(lecturas[act] - st.media, 4, true)}</span>
        </div>
      )}
    </div>
  );
}
