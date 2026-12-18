import Reveal from "./Reveal";
import { BrandHeading } from "./BrandBits";
import { TrackedLink } from "./HomeCta";

export type BudgetItem = { key: string; label: string; count: number; href: string };

/** «Encuentra tu equipo según tu presupuesto»: rangos con IGV calculados del inventario. */
export default function BudgetRanges({ ranges }: { ranges: BudgetItem[] }) {
  if (!ranges.length) return null;
  return (
    <Reveal aria-labelledby="budget-title" className="ms-home-budget px-4 pt-14 sm:px-6 sm:pt-20">
      <div className="mx-auto max-w-7xl">
        <BrandHeading id="budget-title" title="Encuentra tu equipo según tu presupuesto" note="Precios con IGV, con el inventario de hoy." />
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {ranges.map((range, index) => (
            <li key={range.key} data-reveal style={{ "--reveal-order": index + 1 } as React.CSSProperties}>
              <TrackedLink href={range.href} track={{ event: "click_budget", budget: range.key, source: "home_budget" }} className="ms-store-card flex h-full flex-col justify-between gap-3 rounded-[24px] bg-white px-6 py-5">
                <span className="text-[21px] font-semibold leading-tight tracking-[-0.02em]">{range.label}</span>
                <span className="text-[17px] font-semibold text-[color:var(--accent)]">{range.count} {range.count === 1 ? "equipo" : "equipos"} →</span>
              </TrackedLink>
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}
