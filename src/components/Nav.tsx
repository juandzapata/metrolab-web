"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./ui";

const LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/practicas", label: "Prácticas" },
  { href: "/ensayos", label: "Ensayos" },
  { href: "/calibraciones", label: "Calibraciones" },
  { href: "/instrumentos", label: "Instrumentos" },
  { href: "/senales", label: "Señales" },
  { href: "/disponibilidad", label: "Disponibilidad" },
];

/** Wordmark: a scale with ticks and one reading on it. */
function Marca() {
  return (
    <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden>
      <rect width="28" height="28" rx="8" fill="var(--ink)" />
      <path d="M6 19h16" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M8 19v-3M11 19v-2M14 19v-4M17 19v-2M20 19v-3" stroke="white" strokeOpacity=".55" strokeWidth="1.25" strokeLinecap="round" />
      <circle cx="15.5" cy="10" r="2.6" fill="var(--m-temperatura)" />
      <path d="M15.5 12.6V15" stroke="var(--m-temperatura)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export default function Nav() {
  const path = usePathname();
  const activo = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-[color-mix(in_oklab,var(--paper)_88%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 sm:h-16 sm:flex-nowrap sm:px-6">
        <Link href="/" className="flex h-14 items-center gap-2.5 sm:h-auto" aria-label="MetroLab, inicio">
          <Marca />
          <span className="text-[17px] font-semibold tracking-[-0.02em]">MetroLab</span>
        </Link>
        <nav className="-mx-4 order-last flex w-[calc(100%+2rem)] overflow-x-auto border-t border-rule px-2 sm:order-none sm:mx-0 sm:w-auto sm:border-0 sm:px-0">
          {LINKS.map((l) => {
            const on = activo(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={on ? "page" : undefined}
                className={`relative px-3 py-3 text-[14.5px] whitespace-nowrap transition-colors sm:py-5 ${
                  on ? "font-medium text-ink" : "text-ink-3 hover:text-ink"
                }`}
              >
                {l.label}
                <span
                  className={`absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-ink transition-transform duration-300 ${
                    on ? "scale-x-100" : "scale-x-0"
                  }`}
                  aria-hidden
                />
              </Link>
            );
          })}
        </nav>
        <Link href="/ensayos/nuevo" className="btn btn-primary ml-auto hidden h-9 sm:inline-flex">
          <Icon name="plus" className="h-3.5 w-3.5" />
          Nuevo ensayo
        </Link>
      </div>
    </header>
  );
}
