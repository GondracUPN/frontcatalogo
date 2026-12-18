"use client";
// Dos importes visibles con el cálculo comercial compartido.
// Con «Nueva presentación de precios» el total con IGV es el importe principal;
// sin ella se conserva la presentación anterior (precio sin IGV primero).
import { savingsWithIgv, totalWithIgv, withIgv } from "@/lib/catalog-price";
import { useExperience } from "./experience/ExperienceProvider";

type PriceWithIgvProps = {
  price: number;
  compareAt?: number | null;
  wrapperClassName?: string;
  rowClassName?: string;
  priceClassName?: string;
  labelClassName?: string;
  compareAtClassName?: string;
  igvClassName?: string;
  /** Fuerza una presentación (pruebas o vistas que ya decidieron en el servidor). */
  variant?: "classic" | "igv-first";
};

function money(value: number) {
  return Number(value || 0).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function PriceWithIgv({
  price,
  compareAt,
  wrapperClassName = "",
  rowClassName = "flex flex-wrap items-baseline gap-x-2 gap-y-0.5",
  priceClassName = "text-xl font-bold tracking-[-0.03em] text-[color:var(--foreground)]",
  labelClassName = "text-[11px] font-semibold uppercase tracking-wide text-[color:var(--foreground-soft)]",
  compareAtClassName = "text-sm text-[color:var(--foreground-soft)] line-through",
  igvClassName = "mt-1",
  variant,
}: PriceWithIgvProps) {
  const { pricing } = useExperience();
  const cleanPrice = Number(price || 0);
  const hasDiscount = Boolean(compareAt && compareAt > cleanPrice);
  const discountPct = hasDiscount ? Math.round((1 - cleanPrice / Number(compareAt)) * 100) : 0;

  if ((variant || (pricing ? "igv-first" : "classic")) === "igv-first") {
    const savings = hasDiscount ? savingsWithIgv(cleanPrice, compareAt) : 0;
    return (
      <div className={wrapperClassName} data-price-variant="igv-first">
        {savings > 0 && (
          <div className="flex flex-wrap items-baseline gap-x-2 text-[13px] text-[color:var(--foreground-soft)]">
            <span>Antes <span className="line-through">S/ {money(totalWithIgv(Number(compareAt)))}</span></span>
            {discountPct > 0 && <span className="rounded-full bg-red-50 px-1.5 py-0.5 text-[11px] font-bold text-red-700">-{discountPct}%</span>}
          </div>
        )}
        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <span className={priceClassName}>S/ {money(totalWithIgv(cleanPrice))}</span>
          <span className="text-[13px] font-semibold text-[color:var(--foreground-soft)]">con IGV</span>
        </div>
        {savings > 0 && <div className="text-[13px] font-semibold text-emerald-700">Ahorras S/ {money(savings)}</div>}
        <div className="mt-0.5 text-[12px] text-[color:var(--foreground-soft)]">Precio sin IGV S/ {money(cleanPrice)}</div>
      </div>
    );
  }

  return (
    <div className={wrapperClassName}>
      <div className={rowClassName}>
        <span className={labelClassName}>Precio sin IGV</span>
        <span className="text-sm font-semibold text-[color:var(--foreground)]">S/ {money(cleanPrice)}</span>
        {hasDiscount && (
          <>
            <span className={compareAtClassName}>S/ {money(Number(compareAt))}</span>
            {discountPct > 0 && <span className="rounded-full bg-red-50 px-1.5 py-0.5 text-[11px] font-bold text-red-700">-{discountPct}%</span>}
          </>
        )}
      </div>
      <div className={igvClassName}>
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[color:var(--foreground-soft)]">Precio con IGV</div>
        <div className={priceClassName}>S/ {money(withIgv(cleanPrice))}</div>
      </div>
    </div>
  );
}
