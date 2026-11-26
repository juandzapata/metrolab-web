"use client";
import type { Estadisticas } from "@/lib/calc";
import { fmt } from "@/lib/calc";
import { Num } from "./ui";
import { Frac, I, Sqrt } from "./Math";

/** A math row: symbol, name, live value, unit, and the formula it came from. */
export function Fila({
  simbolo,
  nombre,
  valor,
  unidad,
  formula,
  dec = 4,
  signo = false,
  destacado = false,
}: {
  simbolo: React.ReactNode;
  nombre: string;
  valor: number | undefined;
  unidad?: string;
  formula?: React.ReactNode;
  dec?: number;
  signo?: boolean;
  destacado?: boolean;
}) {
  return (
    <div className="grid grid-cols-[2.4rem_minmax(0,1fr)_auto] items-center gap-x-3 border-t border-rule py-3 first:border-t-0">
      <span className={`font-serif text-lg italic ${destacado ? "text-tone" : "text-ink-2"}`}>{simbolo}</span>
      <div className="min-w-0">
        <div className="text-[13.5px] text-ink-2">{nombre}</div>
        {formula && <div className="mt-1 text-[14px] leading-snug text-ink-3">{formula}</div>}
      </div>
      <div className="text-right whitespace-nowrap">
        <Num
          value={valor}
          format={(v) => fmt(v, dec, signo)}
          className={`${destacado ? "text-2xl text-tone" : "text-xl"} font-medium`}
        />
        {unidad && valor !== undefined && Number.isFinite(valor) ? (
          <span className="ml-1 text-sm text-ink-3">{unidad}</span>
        ) : null}
      </div>
    </div>
  );
}

export const UA = () => (
  <>
    u<sub className="text-[0.65em]">A</sub>
  </>
);

/** Live statistics ledger. */
export default function Ledger({ st, unidad, className = "" }: { st?: Estadisticas; unidad: string; className?: string }) {
  return (
    <div className={className}>
      <Fila simbolo="n" nombre="Lecturas (n)" valor={st?.n} dec={0} formula="número de datos" />
      <Fila
        simbolo="x̄"
        nombre="Promedio"
        valor={st?.media}
        unidad={unidad}
        formula={<Frac num={<>Σ<I>x</I>ᵢ</>} den={<I>n</I>} />}
        destacado
      />
      <Fila simbolo="s" nombre="Desviación estándar" valor={st?.s} unidad={unidad} formula={<Sqrt><I>s</I>²</Sqrt>} />
      <Fila
        simbolo={<UA />}
        nombre={"Incertidumbre tipo\u00a0A"}
        valor={st?.uA}
        unidad={unidad}
        formula={<Frac num={<I>s</I>} den={<Sqrt><I>n</I></Sqrt>} />}
      />
    </div>
  );
}
