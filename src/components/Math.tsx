// Small typeset-math kit: italic serif variables, real fractions, radicals.
// Equations wrap only at "=" signs.

/** Variable (italic serif). */
export const I = ({ children }: { children: React.ReactNode }) => (
  <span className="font-serif italic">{children}</span>
);

/** Substituted value, tinted with the magnitude's hue. */
export const V = ({ children }: { children: React.ReactNode }) => (
  <span className="num font-medium text-tone">{children}</span>
);

export function Frac({ num, den }: { num: React.ReactNode; den: React.ReactNode }) {
  return (
    <span className="mx-0.5 inline-flex flex-col items-center align-middle leading-tight">
      <span className="border-b border-current px-1 pb-0.5">{num}</span>
      <span className="px-1 pt-0.5">{den}</span>
    </span>
  );
}

export function Sqrt({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-stretch">
      <span className="pr-px">√</span>
      <span className="border-t border-current pt-px">{children}</span>
    </span>
  );
}

/** lhs = t1 = t2 …, breaking lines only before "=". */
export function Eq({ terms, grande = false }: { terms: React.ReactNode[]; grande?: boolean }) {
  const [lhs, ...rest] = terms;
  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-2 py-1 text-ink ${grande ? "text-[17px]" : "text-[15.5px]"}`}>
      <span className="whitespace-nowrap">{lhs}</span>
      {rest.map((t, i) => (
        <span key={i} className="inline-flex items-center gap-2 whitespace-nowrap">
          <span className="text-ink-3">=</span>
          <span>{t}</span>
        </span>
      ))}
    </div>
  );
}
