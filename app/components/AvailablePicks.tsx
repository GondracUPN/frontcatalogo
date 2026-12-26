"use client";

import Image from "next/image";
import Link from "next/link";
import React from "react";
import { formatSoles } from "@/lib/catalog-price";

type Pick = { slug: string; title: string; image: string; specs: string; condition: string; priceWithIgv: number };

// Equipos que se pueden comprar hoy, para no dejar al cliente en una pantalla
// sin salida (404 y carrito vacío). Si la API falla, no ocupa espacio.
export default function AvailablePicks({ title, className = "" }: { title: string; className?: string }) {
  const [items, setItems] = React.useState<Pick[] | null>(null);
  React.useEffect(() => {
    const controller = new AbortController();
    fetch("/api/search?sugeridos=1", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data) => setItems(Array.isArray(data?.items) ? data.items : []))
      .catch(() => { if (!controller.signal.aborted) setItems([]); });
    return () => controller.abort();
  }, []);
  if (items && !items.length) return null;
  return (
    <section aria-label={title} aria-busy={!items} className={`min-w-0 ${className}`}>
      <h2 className="text-xl font-semibold tracking-tight text-[color:var(--foreground)]">{title}</h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {(items || Array.from({ length: 4 }, () => null)).map((item, index) => (
          <li key={item?.slug || index} className="min-w-0">
            {item ? (
              <Link href={`/product/${item.slug}`} className="group flex h-full flex-col rounded-[22px] bg-white p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]">
                <span className="relative block aspect-square overflow-hidden rounded-[16px] bg-[color:var(--surface-muted)]">
                  <Image src={item.image} alt="" fill sizes="(min-width: 1024px) 280px, 45vw" className="object-contain transition-transform duration-300 group-hover:scale-[1.03]" />
                </span>
                <span className="mt-3 text-sm font-semibold leading-5 text-[color:var(--foreground)]">{item.title}</span>
                <span className="mt-1 text-xs leading-5 text-[color:var(--foreground-soft)]">{[item.specs, item.condition].filter(Boolean).join(" · ")}</span>
                <span className="mt-auto pt-2 text-base font-bold text-emerald-700">{formatSoles(item.priceWithIgv)} <span className="text-xs font-medium text-[color:var(--foreground-soft)]">con IGV</span></span>
              </Link>
            ) : <span aria-hidden="true" className="block aspect-[3/4] rounded-[22px] bg-white" />}
          </li>
        ))}
      </ul>
    </section>
  );
}
