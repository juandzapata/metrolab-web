"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db } from "@/lib/db";
import { fmt } from "@/lib/calc";
import { fechaLarga } from "@/components/ui";

export default function Ensayos() {
  const ensayos = useLiveQuery(() => db.ensayos.orderBy("fecha").reverse().toArray());
  const instrumentos = useLiveQuery(() => db.instrumentos.toArray());
  const [q, setQ] = useState("");
  const nombre = new Map((instrumentos ?? []).map((i) => [i.id, i.codigo]));
  const texto = q.trim().toLowerCase();
  const lista = (ensayos ?? []).filter(
    (e) =>
      !texto ||
      [e.titulo, e.magnitud, nombre.get(e.instrumentoId) ?? ""].some((s) => s.toLowerCase().includes(texto)),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="h1">Ensayos</h1>
        <Link href="/ensayos/nuevo" className="btn btn-primary">
          Nuevo ensayo
        </Link>
      </div>
      <input
        className="input"
        placeholder="Buscar por título, magnitud o código de instrumento"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Buscar ensayos"
      />
      {ensayos && lista.length === 0 && (
        <p className="muted">{ensayos.length ? "Ningún ensayo coincide con la búsqueda." : "Aún no hay ensayos guardados."}</p>
      )}
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {lista.map((e) => (
          <li key={e.id}>
            <Link href={`/ensayos/ver?id=${e.id}`} className="block px-4 py-3 hover:bg-slate-50">
              <div className="flex flex-wrap justify-between gap-x-3">
                <span className="font-medium">{e.titulo}</span>
                <span className="text-sm text-slate-500">{fechaLarga(e.fecha)}</span>
              </div>
              <div className="mt-0.5 text-sm text-slate-600">
                {e.magnitud} · {e.lecturas.length} {e.lecturas.length === 1 ? "lectura" : "lecturas"} · promedio{" "}
                {fmt(e.lecturas.reduce((a, b) => a + b, 0) / e.lecturas.length)} {e.unidad}
                {e.instrumentoId && nombre.get(e.instrumentoId) ? ` · ${nombre.get(e.instrumentoId)}` : ""}
                {e.origenId ? " · copia" : ""}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
