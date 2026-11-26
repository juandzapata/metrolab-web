"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Dexie from "dexie";
import {
  db,
  CATEGORIAS,
  ESTADOS_OPERATIVOS,
  MAGNITUDES,
  conProximaCalibracion,
  type EstadoOperativo,
  type Instrumento,
} from "@/lib/db";
import { fmt, hoyISO, parseNum, sumarMeses } from "@/lib/calc";
import { Field, Icon, ReglaCalibracion, fechaLarga, tono } from "@/components/ui";

type Form = Record<
  | "codigo" | "nombre" | "categoria" | "magnitud" | "unidad" | "rangoMin" | "rangoMax" | "resolucion"
  | "errorFabricante" | "ubicacion" | "marca" | "modelo" | "serie" | "observaciones" | "ultimaCalibracion"
  | "intervaloMeses",
  string
> & { estado: EstadoOperativo };

const VACIO: Form = {
  codigo: "", nombre: "", categoria: "", magnitud: "", unidad: "", rangoMin: "", rangoMax: "", resolucion: "",
  errorFabricante: "", ubicacion: "", marca: "", modelo: "", serie: "", observaciones: "", ultimaCalibracion: "",
  intervaloMeses: "", estado: "operativo",
};

const str = (n?: number) => (n === undefined ? "" : fmt(n, 10).replace(/\./g, ""));

function Editor() {
  const router = useRouter();
  const id = Number(useSearchParams().get("id")) || undefined;
  const [f, setF] = useState<Form>(VACIO);
  const [original, setOriginal] = useState<Instrumento>();
  const [errores, setErrores] = useState<Partial<Record<keyof Form, string>>>({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!id) return;
    db.instrumentos.get(id).then((i) => {
      if (!i) return;
      setOriginal(i);
      setF({
        ...i,
        rangoMin: str(i.rangoMin),
        rangoMax: str(i.rangoMax),
        resolucion: str(i.resolucion),
        ultimaCalibracion: i.ultimaCalibracion ?? "",
        intervaloMeses: i.intervaloMeses?.toString() ?? "",
      });
    });
  }, [id]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const intervalo = parseNum(f.intervaloMeses);
  const proxima =
    f.ultimaCalibracion && intervalo && Number.isInteger(intervalo) && intervalo > 0
      ? sumarMeses(f.ultimaCalibracion, intervalo)
      : undefined;

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    const err: typeof errores = {};
    for (const k of ["codigo", "nombre", "categoria", "magnitud", "unidad"] as const)
      if (!f[k].trim()) err[k] = "Campo obligatorio.";
    const min = parseNum(f.rangoMin);
    const max = parseNum(f.rangoMax);
    const res = parseNum(f.resolucion);
    if (Number.isNaN(min)) err.rangoMin = "Escriba un número.";
    if (Number.isNaN(max)) err.rangoMax = "Escriba un número.";
    if (min !== undefined && max !== undefined && min >= max) err.rangoMax = "Debe ser mayor que el mínimo.";
    if (res !== undefined && !(res > 0)) err.resolucion = "Escriba un número mayor que cero.";
    if (intervalo !== undefined && !(Number.isInteger(intervalo) && intervalo > 0))
      err.intervaloMeses = "Escriba un número entero de meses mayor que cero.";
    if (intervalo !== undefined && !f.ultimaCalibracion)
      err.ultimaCalibracion = "Indique la última calibración para calcular la próxima.";
    setErrores(err);
    if (Object.keys(err).length) return;

    const inst: Instrumento = conProximaCalibracion({
      ...f,
      id,
      codigo: f.codigo.trim().toUpperCase(),
      nombre: f.nombre.trim(),
      unidad: f.unidad.trim(),
      rangoMin: min,
      rangoMax: max,
      resolucion: res,
      ultimaCalibracion: f.ultimaCalibracion || undefined,
      intervaloMeses: intervalo,
      archivado: original?.archivado ?? false,
    });
    setGuardando(true);
    try {
      const nuevoId = await db.instrumentos.put(inst);
      router.push(`/instrumentos/ficha?id=${nuevoId}`);
    } catch (ex) {
      setGuardando(false);
      if (ex instanceof Dexie.ConstraintError) setErrores({ codigo: "Ya existe un instrumento con este código." });
      else throw ex;
    }
  }

  return (
    <form onSubmit={guardar} className={`${tono(f.categoria || f.magnitud)} rise mx-auto max-w-3xl space-y-6`} noValidate>
      <div>
        <Link
          href={id ? `/instrumentos/ficha?id=${id}` : "/instrumentos"}
          className="inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink"
        >
          <Icon name="back" className="h-3.5 w-3.5" />
          Volver
        </Link>
        <h1 className="h1 mt-3">{id ? "Editar instrumento" : "Registrar instrumento"}</h1>
        <p className="muted mt-2">Los campos con * son obligatorios. El color sigue a la categoría que elijas.</p>
      </div>

      <section className="panel grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:grid-cols-2 sm:p-7">
        <h2 className="h2 sm:col-span-2">Identificación</h2>
        <Field label="Código único *" error={errores.codigo} hint="Ejemplo: TER-002">
          <input className="input mono" value={f.codigo} onChange={set("codigo")} aria-invalid={!!errores.codigo} />
        </Field>
        <Field label="Nombre *" error={errores.nombre}>
          <input className="input" value={f.nombre} onChange={set("nombre")} aria-invalid={!!errores.nombre} />
        </Field>
        <Field label="Categoría *" error={errores.categoria}>
          <select className="input" value={f.categoria} onChange={set("categoria")} aria-invalid={!!errores.categoria}>
            <option value="">Seleccione…</option>
            {CATEGORIAS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Estado operativo">
          <select className="input" value={f.estado} onChange={set("estado")}>
            {Object.entries(ESTADOS_OPERATIVOS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Marca">
          <input className="input" value={f.marca} onChange={set("marca")} />
        </Field>
        <Field label="Modelo">
          <input className="input" value={f.modelo} onChange={set("modelo")} />
        </Field>
        <Field label="Número de serie">
          <input className="input" value={f.serie} onChange={set("serie")} />
        </Field>
        <Field label="Ubicación">
          <input className="input" value={f.ubicacion} onChange={set("ubicacion")} />
        </Field>
      </section>

      <section className="panel grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:grid-cols-2 sm:p-7">
        <h2 className="h2 sm:col-span-2">Características metrológicas</h2>
        <Field label="Magnitud *" error={errores.magnitud}>
          <select
            className="input"
            value={f.magnitud}
            aria-invalid={!!errores.magnitud}
            onChange={(e) => setF((p) => ({ ...p, magnitud: e.target.value, unidad: MAGNITUDES[e.target.value] ?? p.unidad }))}
          >
            <option value="">Seleccione…</option>
            {Object.keys(MAGNITUDES).map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
        <Field label="Unidad *" error={errores.unidad}>
          <input className="input" value={f.unidad} onChange={set("unidad")} aria-invalid={!!errores.unidad} />
        </Field>
        <Field label={`Rango mínimo${f.unidad ? ` (${f.unidad})` : ""}`} error={errores.rangoMin}>
          <input className="input" inputMode="decimal" value={f.rangoMin} onChange={set("rangoMin")} aria-invalid={!!errores.rangoMin} />
        </Field>
        <Field label={`Rango máximo${f.unidad ? ` (${f.unidad})` : ""}`} error={errores.rangoMax}>
          <input className="input" inputMode="decimal" value={f.rangoMax} onChange={set("rangoMax")} aria-invalid={!!errores.rangoMax} />
        </Field>
        <Field label={`Resolución${f.unidad ? ` (${f.unidad})` : ""}`} error={errores.resolucion}>
          <input className="input" inputMode="decimal" value={f.resolucion} onChange={set("resolucion")} aria-invalid={!!errores.resolucion} />
        </Field>
        <Field label="Especificación de error del fabricante" hint="Ejemplo: ±0,5 °C o ±(0,5 % + 2 dígitos)">
          <input className="input" value={f.errorFabricante} onChange={set("errorFabricante")} />
        </Field>
      </section>

      <section className="panel grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:grid-cols-2 sm:p-7">
        <h2 className="h2 sm:col-span-2">Calibración</h2>
        <Field label="Última calibración" error={errores.ultimaCalibracion}>
          <input type="date" className="input" value={f.ultimaCalibracion} onChange={set("ultimaCalibracion")} aria-invalid={!!errores.ultimaCalibracion} />
        </Field>
        <Field label="Intervalo de calibración (meses)" error={errores.intervaloMeses}>
          <input className="input" inputMode="numeric" value={f.intervaloMeses} onChange={set("intervaloMeses")} aria-invalid={!!errores.intervaloMeses} />
        </Field>
        <div className="rounded-xl bg-paper-2 p-4 sm:col-span-2">
          <p className="text-sm text-ink-2">
            Próxima calibración: <strong className="text-ink">{proxima ? fechaLarga(proxima) : "sin fecha"}</strong>
            <span className="text-ink-3"> (se calcula con la última fecha y el intervalo)</span>
          </p>
          <div className="mt-3">
            <ReglaCalibracion ultima={f.ultimaCalibracion || undefined} proxima={proxima} hoy={hoyISO()} grande />
          </div>
        </div>
        <Field label="Observaciones" className="sm:col-span-2">
          <textarea className="input" rows={3} value={f.observaciones} onChange={set("observaciones")} />
        </Field>
      </section>

      <div className="sticky bottom-0 -mx-4 flex gap-2 border-t border-rule bg-[color-mix(in_oklab,var(--paper)_92%,transparent)] px-4 py-3 backdrop-blur-md sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        <button className="btn btn-primary" disabled={guardando}>
          Guardar
        </button>
        <Link href={id ? `/instrumentos/ficha?id=${id}` : "/instrumentos"} className="btn">
          Cancelar
        </Link>
      </div>
    </form>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Editor />
    </Suspense>
  );
}
