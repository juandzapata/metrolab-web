"use client";
import { useEffect, useRef, useState } from "react";
import { estadoCalibracion } from "@/lib/calc";
import { ESTADOS_OPERATIVOS, type EstadoOperativo } from "@/lib/db";

// ---- Magnitude tone (SI-inspired hue per magnitude) ----

const TONO: Record<string, string> = {
  Longitud: "t-longitud",
  Dimensional: "t-longitud",
  Temperatura: "t-temperatura",
  Masa: "t-masa",
  "Tensión eléctrica": "t-electrica",
  "Corriente eléctrica": "t-electrica",
  "Resistencia eléctrica": "t-electrica",
  Eléctrica: "t-electrica",
  Presión: "t-presion",
  Tiempo: "t-tiempo",
};
export const tono = (magnitudOCategoria?: string) => TONO[magnitudOCategoria ?? ""] ?? "t-otra";

/** Small colored dot + magnitude name. */
export function Magnitud({ nombre, unidad }: { nombre: string; unidad?: string }) {
  return (
    <span className={`${tono(nombre)} inline-flex items-center gap-1.5 text-[13px] text-ink-2`}>
      <span className="h-2 w-2 rounded-full bg-tone" aria-hidden />
      {nombre}
      {unidad ? <span className="text-ink-3">· {unidad}</span> : null}
    </span>
  );
}

// ---- Animated number: tweens in place when the value changes ----

export function Num({
  value,
  format,
  className = "",
}: {
  value: number | undefined;
  format: (n: number | undefined) => string;
  className?: string;
}) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (value === undefined || from.current === undefined || !Number.isFinite(value) || !Number.isFinite(from.current)) {
      from.current = value;
      setShown(value);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = value;
      setShown(value);
      return;
    }
    const a = from.current;
    const b = value;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 380);
      const e = 1 - Math.pow(1 - k, 4);
      setShown(a + (b - a) * e);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = b;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      from.current = b;
    };
  }, [value]);
  // Settles on the exact formatted value once the tween ends.
  return <span className={`num ${className}`}>{format(shown)}</span>;
}

// ---- Form field ----

export function Field({
  label,
  error,
  hint,
  children,
  className = "",
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="kbd-label mb-1.5 block">{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 flex items-start gap-1.5 text-[13px] text-bad">
          <Icon name="alert" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1.5 block text-[12.5px] text-ink-3">{hint}</span>
      ) : null}
    </label>
  );
}

// ---- Calibration and operational state ----

const CAL = {
  vigente: { txt: "Calibración vigente", cls: "text-ok", dot: "bg-ok" },
  hoy: { txt: "Calibración vence hoy", cls: "text-warn", dot: "bg-warn" },
  vencida: { txt: "Calibración vencida", cls: "text-bad", dot: "bg-bad" },
  sin_fecha: { txt: "Sin fecha de calibración", cls: "text-ink-3", dot: "bg-rule-strong" },
};

/** Calibration-date status: an outlined calendar pill, distinct from the operational dot. */
export function CalBadge({ proxima }: { proxima?: string }) {
  const c = CAL[estadoCalibracion(proxima)];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border border-current/25 px-2.5 py-0.5 text-xs font-medium ${c.cls}`}>
      <Icon name="calendar" className="h-3 w-3" />
      {c.txt}
    </span>
  );
}

const EST: Record<EstadoOperativo, string> = {
  operativo: "bg-ok",
  en_calibracion: "bg-warn",
  fuera_servicio: "bg-bad",
};

export function EstadoBadge({ estado }: { estado: EstadoOperativo }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ink-2">
      <span className={`h-2 w-2 rounded-[2px] ${EST[estado]}`} aria-hidden />
      {ESTADOS_OPERATIVOS[estado]}
    </span>
  );
}

const DIA = 86_400_000;
const ms = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

/** Calibration ruler: last → next calibration with today's position. */
export function ReglaCalibracion({
  ultima,
  proxima,
  hoy,
  grande = false,
}: {
  ultima?: string;
  proxima?: string;
  hoy: string;
  grande?: boolean;
}) {
  if (!ultima || !proxima) {
    return (
      <div className={`${grande ? "h-3" : "h-1.5"} w-full rounded-full border border-dashed border-rule-strong`} aria-hidden />
    );
  }
  const total = Math.max(1, ms(proxima) - ms(ultima));
  const k = (ms(hoy) - ms(ultima)) / total;
  const est = estadoCalibracion(proxima, hoy);
  const color = est === "vencida" ? "bg-bad" : est === "hoy" ? "bg-warn" : "bg-ok";
  const dias = Math.round((ms(proxima) - ms(hoy)) / DIA);
  return (
    <div
      className="relative w-full"
      role="img"
      aria-label={dias >= 0 ? `Faltan ${dias} días para la próxima calibración` : `Calibración vencida hace ${-dias} días`}
    >
      <div className={`${grande ? "h-3" : "h-1.5"} w-full overflow-hidden rounded-full bg-paper-2`}>
        <div className={`h-full ${color} transition-[width] duration-700`} style={{ width: `${Math.min(100, Math.max(0, k * 100))}%` }} />
      </div>
      {grande && (
        <div className="mt-2 flex justify-between text-xs text-ink-3">
          <span>Última</span>
          <span className={est === "vencida" ? "font-medium text-bad" : est === "hoy" ? "font-medium text-warn" : ""}>
            {dias > 0 ? `faltan ${dias} días` : dias === 0 ? "vence hoy" : `vencida hace ${-dias} días`}
          </span>
          <span>Próxima</span>
        </div>
      )}
    </div>
  );
}

export function fechaLarga(iso?: string) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });
}

export const numeroEnsayo = (id?: number) => `E-${String(id ?? 0).padStart(4, "0")}`;

// ---- Icons: one 1.5px stroke family, 16px grid ----

const PATHS: Record<string, React.ReactNode> = {
  arrow: <path d="M3 8h10M9 4l4 4-4 4" />,
  back: <path d="M13 8H3M7 4 3 8l4 4" />,
  plus: <path d="M8 3v10M3 8h10" />,
  search: (
    <>
      <circle cx="7" cy="7" r="4.25" />
      <path d="m10.2 10.2 3.3 3.3" />
    </>
  ),
  copy: (
    <>
      <rect x="5.25" y="5.25" width="8" height="8" rx="1.5" />
      <path d="M10.75 5.25V3.75a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h1.5" />
    </>
  ),
  edit: <path d="M10.5 3.5 12.5 5.5 6 12H4v-2zM9 5l2 2" />,
  archive: (
    <>
      <rect x="2.5" y="3" width="11" height="3" rx="0.75" />
      <path d="M3.5 6v6.25a.75.75 0 0 0 .75.75h7.5a.75.75 0 0 0 .75-.75V6M6.5 8.5h3" />
    </>
  ),
  trash: <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.25h5.8l.6-8.25" />,
  restore: <path d="M3.5 8a4.5 4.5 0 1 0 1.3-3.2M3.5 2.75v2.5H6" />,
  calendar: (
    <>
      <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
      <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
    </>
  ),
  alert: (
    <>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 5v3.5M8 10.75v.01" />
    </>
  ),
  reset: <path d="M3 3v3.5h3.5M3.4 6.5A5 5 0 1 1 3 9" />,
  drag: <path d="M8 2.5v11M2.5 8h11M8 2.5 6.5 4M8 2.5 9.5 4M8 13.5 6.5 12M8 13.5l1.5-1.5M2.5 8 4 6.5M2.5 8 4 9.5M13.5 8 12 6.5M13.5 8 12 9.5" />,
  instrument: (
    <>
      <path d="M2.5 11.5a5.5 5.5 0 0 1 11 0" />
      <path d="M8 11.5 10.5 7.5" />
    </>
  ),
};

export function Icon({ name, className = "h-4 w-4" }: { name: keyof typeof PATHS | string; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {PATHS[name]}
    </svg>
  );
}
