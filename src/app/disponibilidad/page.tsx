"use client";
import { useState } from "react";
import { disponibilidad, fmt, parseNum, type Parada } from "@/lib/calc";
import { Field, Stat } from "@/components/ui";

type Fila = { duracion: string; inicio: string; motivo: string };
const filaVacia = (): Fila => ({ duracion: "", inicio: "", motivo: "" });

export default function Disponibilidad() {
  const [unidad, setUnidad] = useState("min");
  const [planificado, setPlanificado] = useState("");
  const [filas, setFilas] = useState<Fila[]>([]);

  const plan = parseNum(planificado);
  const paradas: Parada[] = filas.map((f) => {
    const d = parseNum(f.duracion);
    const i = parseNum(f.inicio);
    return { duracion: d ?? NaN, inicio: i };
  });
  const listo = plan !== undefined;
  const r = listo ? disponibilidad(plan, paradas) : undefined;
  const ok = r && r.errores.length === 0;

  const setFila = (k: number, campo: keyof Fila, v: string) =>
    setFilas((fs) => fs.map((f, j) => (j === k ? { ...f, [campo]: v } : f)));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="h1">Disponibilidad de una máquina</h1>
        <p className="muted mt-1">
          Ingrese el tiempo planificado y las paradas ocurridas dentro de ese período, todo en la misma unidad.
        </p>
      </div>

      <section className="card grid gap-4 sm:grid-cols-3">
        <Field label={`Tiempo planificado (${unidad}) *`} className="sm:col-span-2">
          <input
            className="input"
            inputMode="decimal"
            value={planificado}
            onChange={(e) => setPlanificado(e.target.value)}
            placeholder="Ejemplo: 480"
            aria-invalid={listo && !(plan > 0)}
          />
        </Field>
        <Field label="Unidad de tiempo">
          <select className="input" value={unidad} onChange={(e) => setUnidad(e.target.value)}>
            <option value="min">minutos</option>
            <option value="h">horas</option>
          </select>
        </Field>
      </section>

      <section className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="h2">Paradas</h2>
          <button className="btn" onClick={() => setFilas((fs) => [...fs, filaVacia()])}>
            Agregar parada
          </button>
        </div>
        {filas.length === 0 && <p className="muted">Sin paradas: la máquina operó todo el tiempo planificado.</p>}
        {filas.map((f, k) => (
          <div key={k} className="grid grid-cols-2 items-end gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_1fr_2fr_auto]">
            <Field label={`Duración ${k + 1} (${unidad})`}>
              <input className="input" inputMode="decimal" value={f.duracion} onChange={(e) => setFila(k, "duracion", e.target.value)} />
            </Field>
            <Field label={`Inicio (${unidad}, opcional)`}>
              <input
                className="input"
                inputMode="decimal"
                value={f.inicio}
                onChange={(e) => setFila(k, "inicio", e.target.value)}
                placeholder="desde el inicio del turno"
              />
            </Field>
            <Field label="Motivo (opcional)" className="col-span-2 sm:col-span-1">
              <input className="input" value={f.motivo} onChange={(e) => setFila(k, "motivo", e.target.value)} />
            </Field>
            <button
              className="btn btn-danger col-span-2 sm:col-span-1"
              onClick={() => setFilas((fs) => fs.filter((_, j) => j !== k))}
              aria-label={`Quitar parada ${k + 1}`}
            >
              Quitar
            </button>
          </div>
        ))}
        <p className="text-xs text-slate-500">Si indica el inicio de cada parada, se verifica que no se solapen ni excedan el período.</p>
      </section>

      {r && r.errores.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          <p className="font-medium">Revise los datos:</p>
          <ul className="mt-1 list-disc pl-5">
            {r.errores.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      {ok && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Tiempo operativo" value={fmt(r.operativo)} unit={unidad} />
            <Stat label="Tiempo en parada" value={fmt(r.totalParadas)} unit={unidad} />
            <Stat label="Disponibilidad" value={fmt(r.disponibilidad! * 100, 2)} unit="%" />
            <Stat label="Proporción en parada" value={fmt(r.proporcionParada! * 100, 2)} unit="%" />
          </div>

          <div className="h-4 w-full overflow-hidden rounded-full bg-red-200" aria-hidden>
            <div className="h-full bg-teal-600" style={{ width: `${r.disponibilidad! * 100}%` }} />
          </div>

          <section className="card space-y-3 text-sm">
            <h2 className="h2">Cálculo explicado</h2>
            <p className="font-mono">
              Tiempo operativo = planificado − paradas = {fmt(plan)} − {fmt(r.totalParadas)} = {fmt(r.operativo)} {unidad}
            </p>
            <p className="font-mono">
              Disponibilidad = operativo / planificado = {fmt(r.operativo)} / {fmt(plan)} = {fmt(r.disponibilidad, 4)} ={" "}
              {fmt(r.disponibilidad! * 100, 2)} %
            </p>
            <p className="text-slate-700">
              Cada {unidad === "min" ? "minuto" : "hora"} de parada resta {fmt(100 / plan!, 4)} puntos porcentuales,
              porque la disponibilidad compara el tiempo que la máquina estuvo operando con el tiempo que debía operar.
              {filas.length > 0 &&
                ` En este ejercicio, las paradas restan ${fmt(r.proporcionParada! * 100, 2)} puntos al 100 % posible.`}
            </p>
            {paradas.length > 1 && (
              <ul className="list-disc pl-5 text-slate-700">
                {paradas.map((p, k) => (
                  <li key={k}>
                    Parada {k + 1}
                    {filas[k].motivo ? ` (${filas[k].motivo})` : ""}: {fmt(p.duracion)} {unidad}, resta{" "}
                    {fmt((p.duracion / plan!) * 100, 2)} puntos.
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
