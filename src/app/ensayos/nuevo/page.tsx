"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, MAGNITUDES, ESTADOS_OPERATIVOS, type Ensayo } from "@/lib/db";
import { fmt, hoyISO, parseLecturas, parseNum } from "@/lib/calc";
import { Field } from "@/components/ui";

type Form = {
  titulo: string;
  fecha: string;
  magnitud: string;
  unidad: string;
  instrumentoId: string;
  lecturas: string;
  referencia: string;
  compararCon: string; // "promedio" or reading index
  condiciones: string;
  observaciones: string;
};

const numTxt = (n: number) => fmt(n, 10).replace(/\./g, "");

function Nuevo() {
  const router = useRouter();
  const params = useSearchParams();
  const desde = Number(params.get("desde")) || undefined;
  const instParam = params.get("instrumento") ?? "";
  const instrumentos = useLiveQuery(() => db.instrumentos.orderBy("codigo").toArray());
  const [f, setF] = useState<Form>({
    titulo: "",
    fecha: hoyISO(),
    magnitud: "",
    unidad: "",
    instrumentoId: instParam,
    lecturas: "",
    referencia: "",
    compararCon: "promedio",
    condiciones: "",
    observaciones: "",
  });
  const [errores, setErrores] = useState<Partial<Record<keyof Form, string>>>({});
  const [guardando, setGuardando] = useState(false);

  // Prefill: copy of an existing test, or magnitude/unit of the chosen instrument.
  useEffect(() => {
    if (desde) {
      db.ensayos.get(desde).then((e) => {
        if (!e) return;
        setF({
          titulo: `${e.titulo} (copia)`,
          fecha: hoyISO(),
          magnitud: e.magnitud,
          unidad: e.unidad,
          instrumentoId: e.instrumentoId?.toString() ?? "",
          lecturas: e.lecturas.map(numTxt).join("\n"),
          referencia: e.referencia !== undefined ? numTxt(e.referencia) : "",
          compararCon: String(e.compararCon),
          condiciones: e.condiciones,
          observaciones: e.observaciones,
        });
      });
    } else if (instParam) {
      db.instrumentos.get(Number(instParam)).then((i) => {
        if (i) setF((p) => ({ ...p, magnitud: i.magnitud, unidad: i.unidad }));
      });
    }
  }, [desde, instParam]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const { valores, invalidos } = parseLecturas(f.lecturas);
  const referencia = parseNum(f.referencia);
  const disponibles = (instrumentos ?? []).filter(
    (i) => (!i.archivado || String(i.id) === f.instrumentoId) && (!f.magnitud || i.magnitud === f.magnitud),
  );
  const elegido = instrumentos?.find((i) => String(i.id) === f.instrumentoId);

  function elegirInstrumento(v: string) {
    const i = instrumentos?.find((x) => String(x.id) === v);
    setF((p) => ({ ...p, instrumentoId: v, ...(i ? { magnitud: i.magnitud, unidad: i.unidad } : {}) }));
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    const err: typeof errores = {};
    if (!f.titulo.trim()) err.titulo = "Escriba un título.";
    if (!f.fecha) err.fecha = "Indique la fecha.";
    if (!f.magnitud) err.magnitud = "Seleccione la magnitud.";
    if (!f.unidad.trim()) err.unidad = "Indique la unidad.";
    if (invalidos.length) err.lecturas = `Revise estos valores: ${invalidos.join(", ")}`;
    else if (!valores.length) err.lecturas = "Ingrese al menos una lectura.";
    if (Number.isNaN(referencia)) err.referencia = "Escriba un número.";
    setErrores(err);
    if (Object.keys(err).length) return;

    const comparar = f.compararCon === "promedio" ? "promedio" : Number(f.compararCon);
    const ensayo: Ensayo = {
      titulo: f.titulo.trim(),
      fecha: f.fecha,
      magnitud: f.magnitud,
      unidad: f.unidad.trim(),
      lecturas: valores,
      instrumentoId: f.instrumentoId ? Number(f.instrumentoId) : undefined,
      referencia,
      // With one reading the compared value is that reading; an out-of-range index falls back to the mean.
      compararCon: valores.length === 1 ? 0 : comparar === "promedio" || comparar >= valores.length ? "promedio" : comparar,
      condiciones: f.condiciones.trim(),
      observaciones: f.observaciones.trim(),
      origenId: desde,
      creado: new Date().toISOString(),
    };
    setGuardando(true);
    const id = await db.ensayos.add(ensayo);
    router.push(`/ensayos/ver?id=${id}`);
  }

  return (
    <form onSubmit={guardar} className="space-y-5" noValidate>
      <div>
        <Link href={desde ? `/ensayos/ver?id=${desde}` : "/ensayos"} className="link text-sm">
          ← Volver
        </Link>
        <h1 className="h1 mt-1">{desde ? "Modificar en una copia" : "Nuevo ensayo"}</h1>
        {desde && (
          <p className="muted mt-1">
            Los cambios se guardan como un ensayo nuevo. El ensayo original no se modifica.
          </p>
        )}
      </div>

      <section className="card grid gap-4 sm:grid-cols-2">
        <Field label="Título *" error={errores.titulo} className="sm:col-span-2">
          <input className="input" value={f.titulo} onChange={set("titulo")} aria-invalid={!!errores.titulo} placeholder="Ejemplo: Temperatura del baño termostático" />
        </Field>
        <Field label="Fecha *" error={errores.fecha}>
          <input type="date" className="input" value={f.fecha} onChange={set("fecha")} aria-invalid={!!errores.fecha} />
        </Field>
        <Field label="Magnitud *" error={errores.magnitud}>
          <select
            className="input"
            value={f.magnitud}
            aria-invalid={!!errores.magnitud}
            onChange={(e) => {
              const m = e.target.value;
              setF((p) => ({
                ...p,
                magnitud: m,
                unidad: MAGNITUDES[m] ?? p.unidad,
                instrumentoId: elegido && elegido.magnitud !== m ? "" : p.instrumentoId,
              }));
            }}
          >
            <option value="">Seleccione…</option>
            {Object.keys(MAGNITUDES).map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
        <Field label="Instrumento (opcional)" hint={f.magnitud ? `Se muestran los de ${f.magnitud.toLowerCase()}.` : undefined}>
          <select className="input" value={f.instrumentoId} onChange={(e) => elegirInstrumento(e.target.value)}>
            <option value="">Sin instrumento / datos del profesor</option>
            {disponibles.map((i) => (
              <option key={i.id} value={i.id}>
                {i.codigo} · {i.nombre}
                {i.estado !== "operativo" ? ` (${ESTADOS_OPERATIVOS[i.estado].toLowerCase()})` : ""}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Unidad *" error={errores.unidad}>
          <input className="input" value={f.unidad} onChange={set("unidad")} aria-invalid={!!errores.unidad} />
        </Field>
        {elegido && elegido.estado !== "operativo" && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 sm:col-span-2">
            Este instrumento figura como {ESTADOS_OPERATIVOS[elegido.estado].toLowerCase()}.
          </p>
        )}
      </section>

      <section className="card grid gap-4 sm:grid-cols-2">
        <Field
          label={`Lecturas en orden de adquisición *${f.unidad ? ` (${f.unidad})` : ""}`}
          error={errores.lecturas}
          hint="Una por línea, o separadas por espacio, «;» o «/». Puede pegar los datos del profesor."
          className="sm:col-span-2"
        >
          <textarea
            className="input font-mono"
            rows={6}
            value={f.lecturas}
            onChange={set("lecturas")}
            aria-invalid={!!errores.lecturas}
            placeholder={"28,1\n28,3\n28,2"}
          />
        </Field>
        <p className="-mt-2 text-sm text-slate-600 sm:col-span-2">
          {valores.length} {valores.length === 1 ? "lectura válida" : "lecturas válidas"}
          {invalidos.length > 0 && <span className="text-red-700"> · no válidas: {invalidos.join(", ")}</span>}
        </p>

        <Field label={`Valor de referencia (opcional)${f.unidad ? ` (${f.unidad})` : ""}`} error={errores.referencia} hint="Valor del patrón o valor convencional, si el ejercicio lo incluye.">
          <input className="input" inputMode="decimal" value={f.referencia} onChange={set("referencia")} aria-invalid={!!errores.referencia} />
        </Field>
        {referencia !== undefined && !Number.isNaN(referencia) && valores.length > 1 && (
          <Field label="Comparar con la referencia">
            <select className="input" value={f.compararCon} onChange={set("compararCon")}>
              <option value="promedio">El promedio</option>
              {valores.map((v, k) => (
                <option key={k} value={k}>
                  Lectura {k + 1} ({fmt(v)} {f.unidad})
                </option>
              ))}
            </select>
          </Field>
        )}
      </section>

      <section className="card grid gap-4 sm:grid-cols-2">
        <Field label="Condiciones ambientales (opcional)" hint="Ejemplo: 20 °C, 55 % HR">
          <input className="input" value={f.condiciones} onChange={set("condiciones")} />
        </Field>
        <Field label="Observaciones (opcional)">
          <input className="input" value={f.observaciones} onChange={set("observaciones")} />
        </Field>
      </section>

      <div className="flex gap-2">
        <button className="btn btn-primary" disabled={guardando}>
          Guardar ensayo
        </button>
        <Link href={desde ? `/ensayos/ver?id=${desde}` : "/ensayos"} className="btn">
          Cancelar
        </Link>
      </div>
    </form>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Nuevo />
    </Suspense>
  );
}
