"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { PRACTICAS } from "@/lib/practicas";
import { Icon, tono } from "@/components/ui";

export default function Practicas() {
  const guardadas = useLiveQuery(() => db.practicas.toArray());
  const de = (id: string) => guardadas?.find((p) => p.plantilla === id);

  return (
    <div className="rise space-y-8">
      <header>
        <h1 className="h1">Prácticas de clase</h1>
        <p className="muted mt-2 max-w-[64ch]">
          Ejercicios listos para usar en clase. Todos abren el mismo enunciado y los mismos datos, sin crear cuentas: cada estudiante escribe su respuesta antes de ver el resultado y deja su conclusión, que queda guardada en su navegador.
        </p>
      </header>

      <ul className="grid gap-x-10 md:grid-cols-2">
        {PRACTICAS.map((p, i) => {
          const g = de(p.id);
          const estado = !g ? "Sin empezar" : g.revelado ? (g.conclusion.trim() ? "Con conclusión" : "Resultado revelado") : "En curso";
          return (
            <li key={p.id} className={tono(p.magnitud)}>
              <Link href={`/practicas/${p.id}`} className="group block border-t-2 border-tone py-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xl font-semibold tracking-[-0.015em] group-hover:text-tone">{p.titulo}</div>
                    <div className="mt-0.5 text-[13px] text-ink-3">
                      Práctica {i + 1} · {p.tema}
                    </div>
                  </div>
                  <Icon name="arrow" className="mt-2 h-5 w-5 shrink-0 text-tone transition-transform duration-300 group-hover:translate-x-1" />
                </div>
                <p className="mt-2 max-w-[52ch] text-[14.5px] text-ink-2">{p.resumen}</p>
                <p className="mt-3 text-[12.5px] text-ink-3">
                  En este navegador: <span className="font-medium text-ink-2">{estado}</span>
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
