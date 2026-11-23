import { estadoCalibracion } from "@/lib/calc";
import { ESTADOS_OPERATIVOS, type EstadoOperativo } from "@/lib/db";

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
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-sm text-red-700">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-slate-500">{hint}</span>
      ) : null}
    </label>
  );
}

const CAL = {
  vigente: { txt: "Calibración vigente", cls: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  hoy: { txt: "Calibración vence hoy", cls: "border-amber-300 bg-amber-50 text-amber-800" },
  vencida: { txt: "Calibración vencida", cls: "border-red-200 bg-red-50 text-red-800" },
  sin_fecha: { txt: "Sin fecha de calibración", cls: "border-slate-200 bg-slate-50 text-slate-600" },
};

/** Calibration-date status. Pill with calendar wording, distinct from the operational state. */
export function CalBadge({ proxima }: { proxima?: string }) {
  const c = CAL[estadoCalibracion(proxima)];
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${c.cls}`}>
      {c.txt}
    </span>
  );
}

const EST: Record<EstadoOperativo, string> = {
  operativo: "bg-emerald-600",
  en_calibracion: "bg-amber-500",
  fuera_servicio: "bg-red-600",
};

/** Operational state: dot + text, visually distinct from the calibration pill. */
export function EstadoBadge({ estado }: { estado: EstadoOperativo }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-700">
      <span className={`h-2 w-2 rounded-full ${EST[estado]}`} aria-hidden />
      {ESTADOS_OPERATIVOS[estado]}
    </span>
  );
}

export function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
        {value}
        {unit && value !== "—" ? <span className="ml-1 text-sm font-normal text-slate-500">{unit}</span> : null}
      </div>
    </div>
  );
}

export function fechaLarga(iso?: string) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });
}
