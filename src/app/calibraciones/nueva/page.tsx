"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, MAGNITUDES, type Calibracion } from "@/lib/db";
import { fmt, hoyISO, parseNum } from "@/lib/calc";
import { calibracion, type PuntoCal } from "@/lib/instrumentacion";
import { Field, Icon, tono } from "@/components/ui";
import { BadgeTolerancia, GraficasCalibracion, ResumenCalibracion } from "@/components/CalibracionVista";

type Fila = { ref: string; ind: string; sentido: "subida" | "bajada"; obs: string };
type Form = { titulo: string; fecha: string; instrumentoId: string; patron: string; magnitud: string; unidad: string; x0: string; x1: string; tolerancia: string; condiciones: string; observaciones: string };

const txt = (n?: number) => (n === undefined ? "" : fmt(n, 10).replace(/\./g, ""));
const vacia = (sentido: Fila["sentido"] = "subida"): Fila => ({ ref: "", ind: "", sentido, obs: "" });

const EJEMPLO: Fila[] = [
  { ref: "0", ind: "0", sentido: "subida", obs: "" },
  { ref: "5", ind: "5,10", sentido: "subida", obs: "" },
  { ref: "10", ind: "10,00", sentido: "subida", obs: "" },
  { ref: "10", ind: "10,00", sentido: "bajada", obs: "" },
  { ref: "5", ind: "5,04", sentido: "bajada", obs: "" },
  { ref: "0", ind: "0", sentido: "bajada", obs: "" },
];

function Nueva() {
  const router = useRouter();
  const params = useSearchParams();
  const desde = Number(params.get("desde")) || undefined;
  const instParam = params.get("instrumento") ?? "";
  const instrumentos = useLiveQuery(() => db.instrumentos.orderBy("codigo").toArray());
  const [f, setF] = useState<Form>({ titulo: "", fecha: hoyISO(), instrumentoId: instParam, patron: "", magnitud: "", unidad: "", x0: "", x1: "", tolerancia: "", condiciones: "", observaciones: "" });
  const [filas, setFilas] = useState<Fila[]>([vacia(), vacia(), vacia()]);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  const desdeInstrumento = (id: string) => {
    const i = instrumentos?.find((x) => String(x.id) === id);
    if (!i) return;
    setF((p) => ({ ...p, instrumentoId: id, magnitud: i.magnitud, unidad: i.unidad, x0: p.x0 || txt(i.rangoMin), x1: p.x1 || txt(i.rangoMax) }));
  };

  useEffect(() => {
    if (desde) {
      db.calibraciones.get(desde).then((c) => {
        if (!c) return;
        setF({ titulo: `${c.titulo} (copia)`, fecha: hoyISO(), instrumentoId: c.instrumentoId?.toString() ?? "", patron: c.patron, magnitud: c.magnitud, unidad: c.unidad, x0: txt(c.x0), x1: txt(c.x1), tolerancia: txt(c.tolerancia), condiciones: c.condiciones, observaciones: c.observaciones });
        setFilas(c.puntos.map((p) => ({ ref: txt(p.ref), ind: txt(p.ind), sentido: p.sentido, obs: p.obs })));
      });
    } else if (instParam && instrumentos) desdeInstrumento(instParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desde, instParam, instrumentos === undefined]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const setFila = (i: number, k: keyof Fila, v: string) => setFilas((fs) => fs.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  const tol = parseNum(f.tolerancia);
  const tolOk = tol !== undefined && !Number.isNaN(tol) && tol > 0 ? tol : undefined;
  const x0 = parseNum(f.x0);
  const x1 = parseNum(f.x1);
  const puntos: PuntoCal[] = filas.flatMap((x) => {
    const ref = parseNum(x.ref);
    const ind = parseNum(x.ind);
    return ref !== undefined && ind !== undefined && !Number.isNaN(ref) && !Number.isNaN(ind) ? [{ ref, ind, sentido: x.sentido, obs: x.obs }] : [];
  });
  const r = puntos.length && x0 !== undefined && x1 !== undefined && !Number.isNaN(x0) && !Number.isNaN(x1) ? calibracion(puntos, x0, x1, f.unidad) : undefined;

  function agregarBajada() {
    const refs = filas.filter((x) => x.sentido === "subida" && x.ref.trim()).map((x) => x.ref);
    setFilas((fs) => [...fs.filter((x) => x.ref.trim() || x.ind.trim()), ...[...refs].reverse().map((ref) => ({ ...vacia("bajada"), ref }))]);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!f.titulo.trim()) err.titulo = "Escribe un título.";
    if (!f.magnitud) err.magnitud = "Selecciona la magnitud.";
    if (!f.unidad.trim()) err.unidad = "Indica la unidad.";
    if (x0 === undefined || Number.isNaN(x0)) err.x0 = "Escribe un número.";
    if (x1 === undefined || Number.isNaN(x1)) err.x1 = "Escribe un número.";
    if (x0 !== undefined && x1 !== undefined && x0 === x1) err.x1 = "El intervalo no puede tener amplitud cero.";
    if (tol !== undefined && !(tol > 0)) err.tolerancia = "Escribe un número mayor que cero o deja el campo vacío.";
    const malas = filas.map((x, i) => ({ x, i })).filter(({ x }) => (x.ref.trim() || x.ind.trim()) && (Number.isNaN(parseNum(x.ref) ?? NaN) || Number.isNaN(parseNum(x.ind) ?? NaN)));
    if (malas.length) err.puntos = `Revisa las filas ${malas.map((m) => m.i + 1).join(", ")}: referencia e indicación deben ser números.`;
    else if (!puntos.length) err.puntos = "Registra al menos un punto con referencia e indicación.";
    setErrores(err);
    if (Object.keys(err).length) return;
    const cal: Calibracion = {
      titulo: f.titulo.trim(),
      fecha: f.fecha,
      instrumentoId: f.instrumentoId ? Number(f.instrumentoId) : undefined,
      patron: f.patron.trim(),
      magnitud: f.magnitud,
      unidad: f.unidad.trim(),
      x0: x0!,
      x1: x1!,
      tolerancia: tolOk,
      condiciones: f.condiciones.trim(),
      observaciones: f.observaciones.trim(),
      puntos: puntos.map((p) => ({ ...p, obs: p.obs ?? "" })),
      origenId: desde,
      creado: new Date().toISOString(),
    };
    setGuardando(true);
    const id = await db.calibraciones.add(cal);
    router.push(`/calibraciones/ver?id=${id}`);
  }

  const volver = desde ? `/calibraciones/ver?id=${desde}` : "/calibraciones";

  return (
    <form onSubmit={guardar} className={`${tono(f.magnitud)} rise space-y-8`} noValidate>
      <div>
        <Link href={volver} className="inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink">
          <Icon name="back" className="h-3.5 w-3.5" />
          Volver
        </Link>
        <h1 className="h1 mt-3">{desde ? "Modificar calibración en una copia" : "Nueva calibración"}</h1>
        <p className="muted mt-2 max-w-[62ch]">
          {desde ? "Los cambios se guardan como una calibración nueva; la original no se modifica." : "Registra cada punto con su referencia, la indicación del instrumento y el sentido del recorrido."}
        </p>
      </div>

      <section className="panel grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
        <Field label="Título *" error={errores.titulo} className="sm:col-span-2">
          <input className="input" value={f.titulo} onChange={set("titulo")} aria-invalid={!!errores.titulo} placeholder="Ejemplo: Calibración del manómetro MAN-001" />
        </Field>
        <Field label="Fecha *">
          <input type="date" className="input" value={f.fecha} onChange={set("fecha")} />
        </Field>
        <Field label="Instrumento calibrado">
          <select className="input" value={f.instrumentoId} onChange={(e) => (e.target.value ? desdeInstrumento(e.target.value) : setF((p) => ({ ...p, instrumentoId: "" })))}>
            <option value="">Sin instrumento</option>
            {instrumentos?.filter((i) => !i.archivado || String(i.id) === f.instrumentoId).map((i) => (
              <option key={i.id} value={i.id}>
                {i.codigo} · {i.nombre}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Patrón utilizado" className="sm:col-span-2">
          <input className="input" value={f.patron} onChange={set("patron")} placeholder="Ejemplo: balanza de pesos muertos" />
        </Field>
        <Field label="Magnitud *" error={errores.magnitud}>
          <select className="input" value={f.magnitud} aria-invalid={!!errores.magnitud} onChange={(e) => setF((p) => ({ ...p, magnitud: e.target.value, unidad: MAGNITUDES[e.target.value] ?? p.unidad }))}>
            <option value="">Selecciona…</option>
            {Object.keys(MAGNITUDES).map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
        <Field label="Unidad *" error={errores.unidad}>
          <input className="input" value={f.unidad} onChange={set("unidad")} aria-invalid={!!errores.unidad} />
        </Field>
        <Field label={`Intervalo calibrado: desde${f.unidad ? ` (${f.unidad})` : ""} *`} error={errores.x0}>
          <input className="input num" inputMode="decimal" value={f.x0} onChange={set("x0")} aria-invalid={!!errores.x0} />
        </Field>
        <Field label={`Hasta${f.unidad ? ` (${f.unidad})` : ""} *`} error={errores.x1}>
          <input className="input num" inputMode="decimal" value={f.x1} onChange={set("x1")} aria-invalid={!!errores.x1} />
        </Field>
        <Field
          label={`Tolerancia ±${f.unidad ? ` (${f.unidad})` : ""} (opcional)`}
          error={errores.tolerancia}
          hint="Error máximo que permite el ejercicio. Si lo dejas vacío, solo se muestra el error."
          className="sm:col-span-2"
        >
          <input className="input num" inputMode="decimal" value={f.tolerancia} onChange={set("tolerancia")} aria-invalid={!!errores.tolerancia} placeholder="Ejemplo: 0,10" />
        </Field>
        <Field label="Condiciones (opcional)" className="sm:col-span-2">
          <input className="input" value={f.condiciones} onChange={set("condiciones")} placeholder="Ejemplo: 21 °C, 50 % HR" />
        </Field>
        <Field label="Observaciones (opcional)" className="sm:col-span-2">
          <input className="input" value={f.observaciones} onChange={set("observaciones")} />
        </Field>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <section className="panel min-w-0 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="h2">Puntos de calibración</h2>
            <button type="button" className="btn btn-quiet h-8 text-[13px]" onClick={() => { setFilas(EJEMPLO); setF((p) => ({ ...p, magnitud: p.magnitud || "Presión", unidad: p.unidad || "bar", x0: p.x0 || "0", x1: p.x1 || "10", tolerancia: p.tolerancia || "0,10" })); }}>
              Cargar ejemplo del manómetro
            </button>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[30rem] text-[14px]">
              <thead>
                <tr className="text-left text-[12.5px] text-ink-3">
                  <th className="w-8 py-2 font-normal">#</th>
                  <th className="py-2 font-normal">Referencia x</th>
                  <th className="py-2 font-normal">Indicación y</th>
                  <th className="py-2 font-normal">Sentido</th>
                  <th className="py-2 pr-3 font-normal whitespace-nowrap">E = y − x</th>
                  {tolOk && <th className="py-2 font-normal">Tolerancia</th>}
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {filas.map((x, i) => {
                  const rr = parseNum(x.ref);
                  const ii = parseNum(x.ind);
                  const ok = rr !== undefined && ii !== undefined && !Number.isNaN(rr) && !Number.isNaN(ii);
                  return (
                    <tr key={i} className="border-t border-rule">
                      <td className="num py-1.5 text-ink-3">{i + 1}</td>
                      <td className="py-1.5 pr-2">
                        <input className="input num h-10 py-1" inputMode="decimal" value={x.ref} onChange={(e) => setFila(i, "ref", e.target.value)} aria-label={`Referencia del punto ${i + 1}`} />
                      </td>
                      <td className="py-1.5 pr-2">
                        <input className="input num h-10 py-1" inputMode="decimal" value={x.ind} onChange={(e) => setFila(i, "ind", e.target.value)} aria-label={`Indicación del punto ${i + 1}`} />
                      </td>
                      <td className="py-1.5 pr-2">
                        <select className="input h-10 min-w-[7.5rem] py-1" value={x.sentido} onChange={(e) => setFila(i, "sentido", e.target.value)} aria-label={`Sentido del punto ${i + 1}`}>
                          <option value="subida">Subida</option>
                          <option value="bajada">Bajada</option>
                        </select>
                      </td>
                      <td className="num py-1.5 text-tone">{ok ? fmt(ii! - rr!, 6, true) : "—"}</td>
                      {tolOk && <td className="py-1.5">{ok ? <BadgeTolerancia error={ii! - rr!} tolerancia={tolOk} /> : null}</td>}
                      <td className="py-1.5 text-right">
                        <button type="button" className="btn btn-quiet h-9 w-9 px-0 text-bad" aria-label={`Quitar punto ${i + 1}`} onClick={() => setFilas((fs) => fs.filter((_, j) => j !== i))}>
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {errores.puntos && <p className="mt-2 text-[13px] text-bad">{errores.puntos}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn h-9" onClick={() => setFilas((fs) => [...fs, vacia(fs.at(-1)?.sentido ?? "subida")])}>
              <Icon name="plus" className="h-3.5 w-3.5" />
              Agregar punto
            </button>
            <button type="button" className="btn h-9" onClick={agregarBajada} disabled={!filas.some((x) => x.sentido === "subida" && x.ref.trim())}>
              Agregar recorrido de bajada
            </button>
          </div>
        </section>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24" aria-label="Vista previa en vivo">
          <div className="panel p-4 sm:p-5">
            <h2 className="mb-3 text-[13px] font-medium text-ink-3">Vista previa en vivo</h2>
            {r ? (
              <>
                <GraficasCalibracion r={r} unidad={f.unidad || "—"} x0={x0!} x1={x1!} tolerancia={tolOk} alto={240} />
                <div className="mt-4 border-t border-rule pt-4">
                  <ResumenCalibracion r={r} unidad={f.unidad} tolerancia={tolOk} />
                </div>
              </>
            ) : (
              <div className="grid h-56 place-items-center rounded-xl border border-dashed border-rule-strong text-center text-sm text-ink-3">
                <span className="max-w-[28ch]">Indica el intervalo y registra puntos para ver la gráfica y la histéresis.</span>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button className="btn btn-primary h-11 flex-1 px-5 lg:flex-none" disabled={guardando}>
              Guardar calibración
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
      <Nueva />
    </Suspense>
  );
}
