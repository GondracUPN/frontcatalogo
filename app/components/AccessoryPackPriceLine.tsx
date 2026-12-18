"use client";
import { formatSoles, withIgv } from "@/lib/catalog-price";
import { useExperience } from "./experience/ExperienceProvider";

/** Precio de la presentación de un accesorio. Con la nueva presentación, primero el importe con IGV. */
export default function AccessoryPackPriceLine({ label, units, price }: { label: string; units: number; price: number }) {
  const { pricing } = useExperience();
  return (
    <p className="mt-2 text-xs leading-5 text-[color:var(--foreground-soft)]">
      {label} de {units}: {pricing ? `${formatSoles(withIgv(price))} con IGV · ${formatSoles(price)} sin IGV` : `${formatSoles(price)} sin IGV · ${formatSoles(withIgv(price))} con IGV`}
    </p>
  );
}
