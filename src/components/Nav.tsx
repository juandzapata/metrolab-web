"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/ensayos", label: "Ensayos" },
  { href: "/instrumentos", label: "Instrumentos" },
  { href: "/disponibilidad", label: "Disponibilidad" },
];

export default function Nav() {
  const path = usePathname();
  const activo = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2">
        <Link href="/" className="py-1 font-semibold tracking-tight text-teal-800">
          MetroLab
        </Link>
        <nav className="-mx-2 flex overflow-x-auto text-sm">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={activo(l.href) ? "page" : undefined}
              className={`whitespace-nowrap rounded-md px-2 py-1.5 ${
                activo(l.href) ? "bg-teal-50 font-medium text-teal-800" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
