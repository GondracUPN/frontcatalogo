"use client";

// Bloque principal SOLO para Año Nuevo (con la composición "typographic").
// Idea: rojo y blanco del Perú con las cábalas en amarillo (flores y pica pica) y el año en grande. El cero es una ventana por
// la que pasan equipos reales del inventario; el último dígito gira del año que se va al que
// llega y las hojas del logo se abren como una flor amarilla.
import Link from "next/link";
import React from "react";
import { campaignYear } from "@/lib/new-year";
import LeafBurst from "./LeafBurst";
import { Ctas, EmptyVisual, Headline, Price, ProductPhoto, vars, type HeroProduct, type LayoutProps } from "./parts";

const focus = "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[color:var(--c-ink)]";
const cover = "[&_img]:object-cover [&_img]:p-0";

/** Un equipo de cada categoría preferida primero, para que la ventana muestre variedad; luego se completa. */
function variedUnits(products: HeroProduct[], prefer: string[], max: number) {
  const seen = new Set<string>();
  const first = products.filter((p) => p.category && prefer.includes(p.category) && !seen.has(p.category) && Boolean(seen.add(p.category)));
  return [...first, ...products.filter((p) => !first.includes(p))].slice(0, max);
}

// Pica pica amarillo: posición, giro, ritmo y tamaño fijos para que servidor y navegador coincidan.
const CONFETTI = Array.from({ length: 26 }, (_, i) => ({
  left: 60 + ((i * 37) % 39), top: (i * 53) % 96, turn: (i * 71) % 360, wait: -((i * 13) % 12), time: 9 + (i % 5) * 1.6, size: 9 + (i % 4) * 4,
}));

export default function NewYearLayout({ c, products }: LayoutProps) {
  const year = campaignYear();
  const digits = String(year);
  const before = String(year - 1).slice(-1);
  const units = variedUnits(products, c.prefer ?? [], 3);
  const [index, setIndex] = React.useState(0);
  const [held, setHeld] = React.useState(false);
  const active = units[index] ? index : 0;

  React.useEffect(() => {
    if (held || units.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => { if (!document.hidden) setIndex((i) => (i + 1) % units.length); }, 4500);
    return () => window.clearInterval(timer);
  }, [held, units.length]);

  const hold = {
    onMouseEnter: () => setHeld(true), onMouseLeave: () => setHeld(false),
    onFocus: () => setHeld(true), onBlur: () => setHeld(false),
  };

  return (
    <section style={vars(c)} className="ms-ny-hero relative isolate overflow-hidden">
      <div aria-hidden="true" className="ms-ny-confetti">
        {CONFETTI.map((bit, i) => (
          <i key={i} style={{ left: `${bit.left}%`, "--top": `${bit.top}%`, "--turn": `${bit.turn}deg`, width: bit.size, height: bit.size, animationDelay: `${bit.wait}s`, animationDuration: `${bit.time}s` } as React.CSSProperties} />
        ))}
      </div>
      <div className="ms-ny-stage mx-auto max-w-[1480px] px-4 pb-10 pt-5 sm:px-6 sm:pb-12 sm:pt-6">
        <div className="ms-ny-year" {...hold}>
          <span aria-hidden="true" className="ms-ny-digit">{digits[0]}</span>
          <div className="ms-ny-zero">
            {units.length ? units.map((p, i) => (
              <Link key={p.slug} href={`/product/${p.slug}`} aria-label={`Ver ${p.title}`} tabIndex={-1} aria-hidden={i !== active} className="ms-ny-photo" data-active={i === active}>
                <ProductPhoto p={p} sizes="(max-width: 640px) 60vw, 640px" priority={i === 0} className={`h-full w-full ${cover}`} />
              </Link>
            )) : <LeafBurst colors={["var(--c-accent)", "var(--c-line)"]} className="absolute inset-0 m-auto h-[90%]" />}
          </div>
          <span aria-hidden="true" className="ms-ny-digit">{digits[2]}</span>
          <span aria-hidden="true" className="relative">
            <LeafBurst colors={["var(--c-line)", "#ffdf70"]} rays={16} delay={0.9} className="ms-ny-burst" />
            <span className="ms-ny-digit ms-ny-roll"><span><b>{before}</b><b>{digits[3]}</b></span></span>
          </span>
        </div>

        <div className="ms-ny-body mx-auto grid max-w-7xl gap-8 sm:mt-8 lg:grid-cols-[1.15fr_.85fr] lg:gap-14">
          <div>
            <Headline c={c} className="ms-ny-title !leading-[0.94]" />
            <p className="mt-3 max-w-[46ch] text-lg leading-normal">{c.copy.text}</p>
            <Ctas c={c} className="mt-5" />
          </div>
          {units.length > 0 ? (
            <ul aria-label="Equipos disponibles" className="ms-ny-list grid content-start gap-1.5" {...hold}>
              {units.map((p, i) => (
                <li key={p.slug}>
                  <Link href={`/product/${p.slug}`} onMouseEnter={() => setIndex(i)} onFocus={() => setIndex(i)} data-active={i === active} className={`ms-ny-unit flex items-center gap-4 rounded-[22px] p-2.5 pr-5 ${focus}`}>
                    <ProductPhoto p={p} sizes="88px" className={`h-[76px] w-[76px] shrink-0 rounded-[15px] ${cover}`} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-1 text-[17px] font-semibold leading-snug">{p.title}</span>
                      <Price p={p} className="text-[17px]" />
                    </span>
                    <span aria-hidden="true" className="ms-ny-arrow text-2xl">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyVisual c={c} className="min-h-[260px]" />}
        </div>
      </div>
    </section>
  );
}
