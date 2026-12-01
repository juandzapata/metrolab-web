"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, MAGNITUDES, ESTADOS_OPERATIVOS, type Ensayo } from "@/lib/db";
import { estadisticas, fmt, hoyISO, mensajeLecturas, parseLecturas, parseNum } from "@/lib/calc";
import { Field, Icon, Magnitud, tono } from "@/components/ui";
import SeriesPlot from "@/components/SeriesPlot";
import Ledger from "@/components/Ledger";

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
  // Errors are derived from the current values, so fixing a field clears its message immediately.
  const [intentado, setIntentado] = useState(false);
  const [original, setOriginal] = useState<Ensayo>();
  const [guardando, setGuardando] = useState(false);

  // Prefill: copy of an existing test, or magnitude/unit of the chosen instrument.
  useEffect(() => {
    if (desde) {
      db.ensayos.get(desde).then((e) => {
        if (!e) return;
        setOriginal(e);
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

  const validacion: Partial<Record<keyof Form, string>> = {};
  if (!f.titulo.trim()) validacion.titulo = "Escribe un título.";
  if (!f.fecha) validacion.fecha = "Indica la fecha.";
  if (!f.magnitud) validacion.magnitud = "Selecciona la magnitud.";
  if (!f.unidad.trim()) validacion.unidad = "Indica la unidad.";
  if (invalidos.length) validacion.lecturas = mensajeLecturas(invalidos);
  else if (!valores.length) validacion.lecturas = "Ingresa al menos una lectura.";
  if (Number.isNaN(referencia)) validacion.referencia = "Escribe un número.";
  // Before the first save attempt only typing mistakes in the readings are flagged.
  const errores: typeof validacion = intentado ? validacion : { lecturas: invalidos.length ? validacion.lecturas : undefined };

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setIntentado(true);
    if (Object.values(validacion).some(Boolean)) return;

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
      presupuesto: original?.presupuesto,
      creado: new Date().toISOString(),
    };
    setGuardando(true);
    const id = await db.ensayos.add(ensayo);
    router.push(`/ensayos/ver?id=${id}`);
  }

  const st = valores.length ? estadisticas(valores) : undefined;
  const refOk = referencia !== undefined && !Number.isNaN(referencia) ? referencia : undefined;
  const volver = desde ? `/ensayos/ver?id=${desde}` : "/ensayos";

  return (
    <form onSubmit={guardar} className={`${tono(f.magnitud)} rise space-y-8`} noValidate>
      <div>
        <Link href={volver} className="inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink">
          <Icon name="back" className="h-3.5 w-3.5" />
          Volver
        </Link>
        <h1 className="h1 mt-3">{desde ? "Modificar en una copia" : "Nuevo ensayo"}</h1>
        <p className="muted mt-2 max-w-[60ch]">
          {desde
            ? "Los cambios se guardan como un ensayo nuevo. El ensayo original no se modifica."
            : "Escribe o pega las lecturas: la gráfica y los cálculos se actualizan mientras escribes."}
        </p>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="min-w-0 space-y-6">
          <section className="panel grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:grid-cols-2 sm:p-6">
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
                <option value="">Selecciona…</option>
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
              <p className="flex items-start gap-2 rounded-xl bg-[color-mix(in_oklab,var(--warn)_10%,white)] px-3.5 py-2.5 text-sm text-[color-mix(in_oklab,var(--warn)_70%,black)] sm:col-span-2">
                <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
                Este instrumento figura como {ESTADOS_OPERATIVOS[elegido.estado].toLowerCase()}.
              </p>
            )}
          </section>

          <section className="panel grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:grid-cols-2 sm:p-6">
            <Field
              label={`Lecturas en orden de adquisición *${f.unidad ? ` (${f.unidad})` : ""}`}
              error={errores.lecturas}
              hint="Una por línea, o separadas por espacio, «;» o «/». Puedes pegar los datos del profesor."
              className="sm:col-span-2"
            >
              <textarea
                className="input mono min-h-40 leading-relaxed"
                rows={6}
                value={f.lecturas}
                onChange={set("lecturas")}
                aria-invalid={!!errores.lecturas}
                placeholder={"28,1\n28,3\n28,2"}
              />
            </Field>
            <p className="-mt-2 flex flex-wrap items-center gap-2 text-[13px] text-ink-2 sm:col-span-2" aria-live="polite">
              <span className="inline-flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${valores.length ? "bg-tone" : "bg-rule-strong"}`} aria-hidden />
                {valores.length} {valores.length === 1 ? "lectura válida" : "lecturas válidas"}
              </span>
              {invalidos.length > 0 && (
                <span className="text-bad">
                  · {invalidos.length === 1 ? "por corregir: lectura" : "por corregir: lecturas"} {invalidos.map((x) => x.pos).join(", ")}
                </span>
              )}
            </p>

            <Field label={`Valor de referencia (opcional)${f.unidad ? ` (${f.unidad})` : ""}`} error={errores.referencia} hint="Valor del patrón o valor convencional, si el ejercicio lo incluye.">
              <input className="input num" inputMode="decimal" value={f.referencia} onChange={set("referencia")} aria-invalid={!!errores.referencia} />
            </Field>
            {refOk !== undefined && valores.length > 1 && (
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

          <section className="panel grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:grid-cols-2 sm:p-6">
            <Field label="Condiciones ambientales (opcional)" hint="Ejemplo: 20 °C, 55 % HR">
              <input className="input" value={f.condiciones} onChange={set("condiciones")} />
            </Field>
            <Field label="Observaciones (opcional)">
              <input className="input" value={f.observaciones} onChange={set("observaciones")} />
            </Field>
          </section>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24" aria-label="Vista previa en vivo">
          <div className="panel p-4 sm:p-5">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-[13px] font-medium text-ink-3">Vista previa en vivo</h2>
              {f.magnitud && <Magnitud nombre={f.magnitud} unidad={f.unidad} />}
            </div>
            {valores.length ? (
              <>
                <SeriesPlot lecturas={valores} unidad={f.unidad || "—"} referencia={refOk} alto={220} />
                <Ledger st={st} unidad={f.unidad} />
              </>
            ) : (
              <div className="grid h-56 place-items-center rounded-xl border border-dashed border-rule-strong text-center text-sm text-ink-3">
                <span className="max-w-[26ch]">Las lecturas aparecerán aquí como puntos, con su promedio y su dispersión.</span>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button className="btn btn-primary h-11 flex-1 px-5 lg:flex-none" disabled={guardando}>
              Guardar ensayo
            </button>
            <Link href={volver} className="btn h-11 px-5">
              Cancelar
            </Link>
          </div>
        </aside>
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
