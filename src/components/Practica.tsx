"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type Practica } from "@/lib/db";
import { PRACTICAS, type Evaluacion, type PlantillaId } from "@/lib/practicas";
import { Field, Icon, tono } from "./ui";

const nueva = (plantilla: PlantillaId): Practica => {
  const ahora = new Date().toISOString();
  return { plantilla, estudiante: "", respuestas: {}, revelado: false, conclusion: "", creado: ahora, actualizado: ahora };
};

/** Loads this browser's work on a practice and saves every change (debounced). */
export function usePractica(plantilla: PlantillaId) {
  const guardada = useLiveQuery(() => db.practicas.where("plantilla").equals(plantilla).first(), [plantilla], null);
  const [b, setB] = useState<Practica | null>(null);
  const [estado, setEstado] = useState<"" | "guardando" | "guardado">("");
  const listo = useRef(false);

  useEffect(() => {
    if (guardada === null || listo.current) return;
    listo.current = true;
    setB(guardada ?? nueva(plantilla));
  }, [guardada, plantilla]);

  const cambiar = (p: Partial<Practica>) => setB((x) => (x ? { ...x, ...p, actualizado: new Date().toISOString() } : x));
  const resp = (k: string, v: string) => setB((x) => (x ? { ...x, respuestas: { ...x.respuestas, [k]: v }, actualizado: new Date().toISOString() } : x));

  // Every change is written right away (keyed by practice, so writes simply overwrite each other).
  const primera = useRef(true);
  useEffect(() => {
    if (!b) return;
    if (primera.current) {
      primera.current = false;
      return;
    }
    let vivo = true;
    setEstado("guardando");
    db.practicas.put(b).then(() => vivo && setEstado("guardado"));
    return () => {
      vivo = false;
    };
  }, [b]);

  const reiniciar = async () => {
    if (!confirm("Se borrarán tus respuestas y tu conclusión de esta práctica en este navegador. ¿Empezar de nuevo?")) return;
    await db.practicas.delete(plantilla);
    primera.current = true;
    setB(nueva(plantilla));
    setEstado("");
  };

  return { p: b, cambiar, resp, reiniciar, estado };
}

/** Frame shared by every practice: title, student name, saving status, conclusion and restart. */
export function MarcoPractica({
  plantilla,
  practica,
  ejemplo,
  children,
}: {
  plantilla: PlantillaId;
  practica: ReturnType<typeof usePractica>;
  ejemplo: string;
  children: React.ReactNode;
}) {
  const def = PRACTICAS.find((x) => x.id === plantilla)!;
  const { p, cambiar, reiniciar, estado } = practica;
  if (!p) return <p className="muted">Cargando…</p>;
  return (
    <div className={`${tono(def.magnitud)} rise space-y-8`}>
      <Link href="/practicas" className="inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink">
        <Icon name="back" className="h-3.5 w-3.5" />
        Prácticas de clase
      </Link>
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <h1 className="h1">{def.titulo}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[14px] text-ink-3">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-tone" aria-hidden />
              {def.tema}
            </span>
            <span aria-live="polite">
              {estado === "guardando" ? "Guardando…" : estado === "guardado" ? "Guardado en este navegador" : "Tus respuestas se guardan en este navegador"}
            </span>
          </p>
        </div>
        <Field label="Tu nombre (opcional)" className="w-full sm:w-72">
          <input className="input" value={p.estudiante} onChange={(e) => cambiar({ estudiante: e.target.value })} placeholder="Para identificar tu informe" />
        </Field>
      </header>

      {children}

      <section className="panel p-5 sm:p-6">
        <h2 className="h2">Conclusión</h2>
        <p className="muted mt-1">Escribe con tus palabras qué encontraste y por qué. El profesor puede revisarla en este mismo equipo.</p>
        <textarea
          className="input mt-3 min-h-32 leading-relaxed"
          value={p.conclusion}
          onChange={(e) => cambiar({ conclusion: e.target.value })}
          aria-label="Conclusión"
          placeholder={ejemplo}
        />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-5">
        <p className="text-[12.5px] text-ink-3">Profesor y estudiantes abren la misma práctica en la misma dirección; cada navegador guarda sus propias respuestas.</p>
        <button type="button" className="btn btn-quiet text-bad" onClick={reiniciar}>
          <Icon name="reset" className="h-3.5 w-3.5" />
          Empezar de nuevo
        </button>
      </div>
    </div>
  );
}

const EV: Record<Evaluacion, { txt: string; cls: string } | null> = {
  vacia: null,
  correcta: { txt: "Coincide", cls: "border-[color-mix(in_oklab,var(--ok)_35%,white)] bg-[color-mix(in_oklab,var(--ok)_8%,white)] text-ok" },
  revisar: { txt: "Revisa este valor", cls: "border-[color-mix(in_oklab,var(--warn)_40%,white)] bg-[color-mix(in_oklab,var(--warn)_9%,white)] text-warn" },
};

export function BadgeRespuesta({ ev }: { ev: Evaluacion }) {
  const e = EV[ev];
  if (!e) return <span className="text-[12px] text-ink-3">Sin respuesta</span>;
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11.5px] font-medium ${e.cls}`}>{e.txt}</span>;
}
