"use client";

// Bloque principal SOLO para la temática de Navidad (con la composición "split").
// Idea: el bloque es un regalo. De las luces que cruzan el borde superior cuelgan, como
// etiquetas de regalo, equipos reales del inventario con su precio; una cinta con lazo
// cierra el bloque por abajo. Las demás temáticas siguen con su composición de siempre.
import Link from "next/link";
import type { CSSProperties } from "react";
import { formatSoles, withIgv } from "@/lib/catalog-price";
import { CATEGORY_LABELS } from "@/lib/catalog-display";
import { Garland } from "../theme/decor";
import { Ctas, EmptyVisual, hasDiscount, Headline, ProductPhoto, vars, type HeroProduct, type LayoutProps } from "./parts";
import { Trust } from "./layouts";

const wrap = "mx-auto w-full max-w-7xl px-4 sm:px-6";

function discountPct(p: HeroProduct) {
  return hasDiscount(p) ? Math.round((1 - Number(p.price) / Number(p.compareAt)) * 100) : 0;
}

/** Etiqueta de regalo que cuelga de un hilo: foto real, nombre y precio con IGV. */
function GiftTag({ p, drop, tilt, delay, left, leftLg, priority = false, className = "" }: { p: HeroProduct; drop: number; tilt: number; delay: number; left?: string; leftLg?: string; priority?: boolean; className?: string }) {
  const pct = discountPct(p);
  const label = [p.category && CATEGORY_LABELS[p.category], p.condition].filter(Boolean).join(" · ");
  return (
    <Link
      href={`/product/${p.slug}`}
      className={`ms-gift-tag group block ${className}`}
      style={{ "--drop": `${drop}px`, "--tilt": `${tilt}deg`, animationDelay: `${delay}s`, "--left-xl": left, "--left-lg": leftLg ?? left } as CSSProperties}
    >
      <span className="ms-gift-card relative block rounded-[20px] bg-[#fbf8f2] p-2.5 pt-8 text-[#10231a] sm:p-3 sm:pt-9">
        <span aria-hidden="true" className="absolute left-1/2 top-3 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-[color:var(--c-bg)] ring-[3px] ring-[color:var(--c-line)]" />
        <span className="relative block">
          <ProductPhoto p={p} sizes="(max-width: 1024px) 46vw, 260px" priority={priority} className="aspect-square rounded-[14px]" />
          {pct > 0 && (
            <span className="absolute left-2 top-2 rounded-full bg-[color:var(--c-accent)] px-2.5 py-1 text-[13px] font-bold text-white">-{pct}%</span>
          )}
        </span>
        <span className="mt-3 block px-1 text-[13px] font-semibold text-[#4a5b52]">{label}</span>
        <span className="mt-0.5 line-clamp-2 block px-1 text-[15px] font-semibold leading-snug sm:text-base">{p.title}</span>
        <span className="mt-1.5 flex flex-wrap items-baseline gap-x-2 px-1 pb-1">
          <span className="text-lg font-bold tracking-[-0.01em] sm:text-xl">{formatSoles(withIgv(p.price))}</span>
          {hasDiscount(p) && <span className="text-[13px] text-[#6b7a72] line-through"><span className="sr-only">Antes </span>{formatSoles(withIgv(Number(p.compareAt)))}</span>}
        </span>
      </span>
    </Link>
  );
}

/** Lazo que se apoya sobre la cinta inferior. */
function Bow({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 70" className={`pointer-events-none drop-shadow-[0_6px_8px_rgba(0,0,0,.3)] ${className}`}>
      <path d="M58 40 L40 68 L48 63 L52 70 Z M62 40 L80 68 L72 63 L68 70 Z" fill="#a50d26" />
      <path d="M60 36 C46 6 10 2 12 26 C14 44 44 42 60 36 Z" fill="#c8102e" />
      <path d="M60 36 C74 6 110 2 108 26 C106 44 76 42 60 36 Z" fill="#c8102e" />
      <path d="M57 33 C46 18 26 15 22 22 C32 22 46 26 57 33 Z M63 33 C74 18 94 15 98 22 C88 22 74 26 63 33 Z" fill="#000" opacity=".22" />
      <path d="M52 26 C44 14 26 10 18 18 M68 26 C76 14 94 10 102 18" stroke="#e3b85c" strokeWidth="2" fill="none" strokeLinecap="round" />
      <rect x="51" y="27" width="18" height="17" rx="6" fill="#c8102e" stroke="#e3b85c" strokeWidth="2" />
    </svg>
  );
}

export default function ChristmasLayout({ c, products }: LayoutProps) {
  const tags = products.slice(0, 3);
  // Alturas y giros distintos para que cuelguen como de verdad.
  const desktop = [
    // left: pantallas de 1280px o más · leftLg: de 1024 a 1279px (solo caben dos etiquetas).
    { drop: 92, tilt: -2.5, left: "6%", leftLg: "8%" },
    { drop: 168, tilt: 1.8, left: "38%", leftLg: "54%" },
    { drop: 64, tilt: -1.2, left: "70%", leftLg: "70%" },
  ];
  return (
    <section style={vars(c)} className="ms-xmas-hero relative overflow-hidden pb-24 sm:pb-28 lg:min-h-[720px]">
      <Garland preset="navidad" accent="var(--c-accent)" />

      {/* Escritorio: etiquetas colgando de las luces, a la derecha. */}
      {tags.length > 0 && (
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[54%] max-w-[800px] lg:block xl:right-[max(0px,calc((100vw-1280px)/2-24px))]">
          {tags.map((p, i) => (
            <GiftTag
              key={p.slug}
              p={p}
              drop={desktop[i].drop}
              tilt={desktop[i].tilt}
              delay={i * -1.3}
              left={desktop[i].left}
              leftLg={desktop[i].leftLg}
              priority={i === 0}
              className={`pointer-events-auto absolute top-0 w-[clamp(200px,16vw,250px)] ${i === 2 ? "max-xl:hidden" : ""}`}
            />
          ))}
        </div>
      )}

      <div className={`${wrap} relative pt-20 sm:pt-24 lg:flex lg:min-h-[640px] lg:items-center lg:pt-16`}>
        <div className="lg:max-w-[46%]">
          <Headline c={c} className="text-[clamp(58px,7.4vw,112px)] leading-[0.92]" />
          <p className="mt-6 max-w-[34ch] text-[19px] leading-relaxed text-[color:var(--c-ink)] sm:text-xl">{c.copy.text}</p>
          <Ctas c={c} className="mt-8" />
          <Trust className="mt-8" />
        </div>
      </div>

      {/* Móvil y tablet: dos etiquetas colgando de su propio hilo. */}
      {tags.length > 0 ? (
        <div className={`${wrap} relative mt-10 lg:hidden`}>
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] rounded-full bg-[color:var(--c-line)]/70" />
          <div className="grid grid-cols-2 gap-4 sm:gap-6">
            {tags.slice(0, 2).map((p, i) => (
              <GiftTag key={p.slug} p={p} drop={i ? 46 : 18} tilt={i ? 1.6 : -1.8} delay={i * -1.1} priority={i === 0} />
            ))}
          </div>
        </div>
      ) : (
        <div className={`${wrap} relative mt-10`}><EmptyVisual c={c} className="aspect-[5/4] lg:hidden" /></div>
      )}

      {/* La cinta que cierra el regalo. */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-10 h-5 border-y-2 border-[color:var(--c-line)] bg-[color:var(--c-accent)]" />
      <Bow className="absolute bottom-[19px] left-1/2 h-16 w-28 -translate-x-1/2 sm:bottom-[11px] sm:h-20 sm:w-36" />
    </section>
  );
}
