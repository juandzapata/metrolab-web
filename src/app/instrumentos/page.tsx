"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, CATEGORIAS, ESTADOS_OPERATIVOS } from "@/lib/db";
import { estadoCalibracion, fmt, hoyISO, type EstadoCalibracion } from "@/lib/calc";
import { CalBadge, EstadoBadge, Icon, Magnitud, ReglaCalibracion, fechaLarga, tono } from "@/components/ui";

const CALS: [EstadoCalibracion | "", string][] = [
  ["", "Todas"],
  ["vencida", "Vencidas"],
  ["hoy", "Vencen hoy"],
  ["vigente", "Vigentes"],
  ["sin_fecha", "Sin fecha"],
];

export default function Instrumentos() {
  const todos = useLiveQuery(() => db.instrumentos.orderBy("codigo").toArray());
  const [q, setQ] = useState("");
  const [categoria, setCategoria] = useState("");
  const [cal, setCal] = useState("");
  const [estado, setEstado] = useState("");
  const [archivados, setArchivados] = useState(false);
  const hoy = hoyISO();

  const visibles = (todos ?? []).filter((i) => archivados || !i.archivado);
  const texto = q.trim().toLowerCase();
  const lista = visibles.filter(
    (i) =>
      (!categoria || i.categoria === categoria) &&
      (!estado || i.estado === estado) &&
      (!cal || estadoCalibracion(i.proximaCalibracion, hoy) === cal) &&
      (!texto ||
        [i.codigo, i.nombre, i.marca, i.modelo, i.serie, i.ubicacion].some((s) => s.toLowerCase().includes(texto))),
  );
  const cuenta = (c: string) => visibles.filter((i) => !c || estadoCalibracion(i.proximaCalibracion, hoy) === c).length;

  return (
    <div className="rise space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">Instrumentos</h1>
          <p className="muted mt-2">
            {todos ? `${visibles.length} ${visibles.length === 1 ? "instrumento" : "instrumentos"}` : "Cargando…"}
          </p>
        </div>
        <Link href="/instrumentos/editar" className="btn btn-primary">
          <Icon name="plus" className="h-3.5 w-3.5" />
          Registrar instrumento
        </Link>
      </header>

      <div className="space-y-3">
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <input
            className="input pl-10"
            placeholder="Buscar por código, nombre, marca, serie o ubicación"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Buscar instrumentos"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Calibración">
            {CALS.map(([k, l]) => (
              <button key={k} className="chip" aria-pressed={cal === k} onClick={() => setCal(k)}>
                {l}
                <span className="num text-[11.5px] opacity-60">{cuenta(k)}</span>
              </button>
            ))}
          </div>
          <span className="mx-1 hidden h-5 w-px bg-rule sm:block" aria-hidden />
          <select className="input h-8 w-auto rounded-full py-0 text-[13px]" value={categoria} onChange={(e) => setCategoria(e.target.value)} aria-label="Categoría">
            <option value="">Todas las categorías</option>
            {CATEGORIAS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select className="input h-8 w-auto rounded-full py-0 text-[13px]" value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado operativo">
            <option value="">Cualquier estado</option>
            {Object.entries(ESTADOS_OPERATIVOS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <label className="ml-1 flex items-center gap-2 text-[13px] text-ink-2">
            <input type="checkbox" className="h-4 w-4 accent-[var(--ink)]" checked={archivados} onChange={(e) => setArchivados(e.target.checked)} />
            Mostrar archivados
          </label>
        </div>
      </div>

      {todos && lista.length === 0 && (
        <p className="muted border-t border-rule pt-6">
          {todos.length ? "Ningún instrumento coincide con los filtros." : "Aún no hay instrumentos registrados."}
        </p>
      )}

      <ul className="grid gap-x-10 md:grid-cols-2">
        {lista.map((i) => (
          <li key={i.id} className={tono(i.categoria)}>
            <Link
              href={`/instrumentos/ficha?id=${i.id}`}
              className={`group block border-t border-rule py-5 ${i.archivado ? "opacity-60" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 truncate text-[17px] font-semibold tracking-[-0.01em] group-hover:underline">{i.nombre}</div>
                {i.archivado ? (
                  <span className="rounded-full bg-paper-2 px-2.5 py-0.5 text-xs text-ink-2">Archivado</span>
                ) : (
                  <Icon name="arrow" className="mt-1 h-4 w-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-tone" />
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="mono text-[12.5px] text-ink-3">{i.codigo}</span>
                <Magnitud nombre={i.magnitud} unidad={i.unidad} />
                {i.rangoMin !== undefined && i.rangoMax !== undefined && (
                  <span className="num text-[12.5px] text-ink-3">
                    {fmt(i.rangoMin)} … {fmt(i.rangoMax)}
                  </span>
                )}
              </div>
              <div className="mt-4">
                <ReglaCalibracion ultima={i.ultimaCalibracion} proxima={i.proximaCalibracion} hoy={hoy} />
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <CalBadge proxima={i.proximaCalibracion} />
                  <EstadoBadge estado={i.estado} />
                </div>
                {i.proximaCalibracion && (
                  <span className="text-xs text-ink-3">Próxima: {fechaLarga(i.proximaCalibracion)}</span>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
