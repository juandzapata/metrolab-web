"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, CATEGORIAS, ESTADOS_OPERATIVOS } from "@/lib/db";
import { estadoCalibracion, fmt } from "@/lib/calc";
import { CalBadge, EstadoBadge, fechaLarga } from "@/components/ui";

export default function Instrumentos() {
  const todos = useLiveQuery(() => db.instrumentos.orderBy("codigo").toArray());
  const [q, setQ] = useState("");
  const [categoria, setCategoria] = useState("");
  const [cal, setCal] = useState("");
  const [estado, setEstado] = useState("");
  const [archivados, setArchivados] = useState(false);

  const texto = q.trim().toLowerCase();
  const lista = (todos ?? []).filter(
    (i) =>
      (archivados || !i.archivado) &&
      (!categoria || i.categoria === categoria) &&
      (!estado || i.estado === estado) &&
      (!cal || estadoCalibracion(i.proximaCalibracion) === cal) &&
      (!texto ||
        [i.codigo, i.nombre, i.marca, i.modelo, i.serie, i.ubicacion].some((s) => s.toLowerCase().includes(texto))),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="h1">Instrumentos</h1>
        <Link href="/instrumentos/editar" className="btn btn-primary">
          Registrar instrumento
        </Link>
      </div>

      <div className="grid gap-2 sm:grid-cols-4">
        <input
          className="input sm:col-span-4"
          placeholder="Buscar por código, nombre, marca, serie o ubicación"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Buscar instrumentos"
        />
        <select className="input" value={categoria} onChange={(e) => setCategoria(e.target.value)} aria-label="Categoría">
          <option value="">Todas las categorías</option>
          {CATEGORIAS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select className="input" value={cal} onChange={(e) => setCal(e.target.value)} aria-label="Calibración">
          <option value="">Cualquier calibración</option>
          <option value="vigente">Vigente</option>
          <option value="hoy">Vence hoy</option>
          <option value="vencida">Vencida</option>
          <option value="sin_fecha">Sin fecha</option>
        </select>
        <select className="input" value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado operativo">
          <option value="">Cualquier estado</option>
          {Object.entries(ESTADOS_OPERATIVOS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={archivados} onChange={(e) => setArchivados(e.target.checked)} />
          Mostrar archivados
        </label>
      </div>

      {todos && lista.length === 0 && (
        <p className="muted">
          {todos.length ? "Ningún instrumento coincide con los filtros." : "Aún no hay instrumentos registrados."}
        </p>
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {lista.map((i) => (
          <li key={i.id}>
            <Link href={`/instrumentos/ficha?id=${i.id}`} className="card block h-full hover:border-teal-600">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-xs text-slate-500">{i.codigo}</div>
                  <div className="font-medium">{i.nombre}</div>
                </div>
                {i.archivado && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">Archivado</span>
                )}
              </div>
              <div className="mt-1 text-sm text-slate-600">
                {i.categoria} · {i.magnitud} ({i.unidad})
                {i.rangoMin !== undefined && i.rangoMax !== undefined && (
                  <>
                    {" "}
                    · {fmt(i.rangoMin)} a {fmt(i.rangoMax)} {i.unidad}
                  </>
                )}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <EstadoBadge estado={i.estado} />
                <CalBadge proxima={i.proximaCalibracion} />
                {i.proximaCalibracion && (
                  <span className="text-xs text-slate-500">Próxima: {fechaLarga(i.proximaCalibracion)}</span>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
