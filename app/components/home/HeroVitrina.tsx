import VitrinaRotator from "./VitrinaRotator";
import { HERO_COPY } from "@/lib/store-config";
import WhatsAppLink from "../WhatsAppLink";
import { TrackedLink } from "./HomeCta";

// Portada «La vitrina Macsomenos»: el eslogan hecho escala («Más Apple» enorme, «menos
// gasto» pequeño) sobre el azul de la marca y, a la derecha, una vitrina en forma de hoja con unidades reales del inventario. Foto, condición, dato breve,
// precio y enlace salen de la MISMA fila del inventario: nada de ejemplo.

export type VitrinaUnit = {
  slug: string;
  title: string;
  image: string;
  condition: string;
  saleType?: string;
  /** Dato breve de esa unidad: batería en usados, configuración en el resto. */
  detail: string;
  price: number;
  compareAt: number | null;
};

export default function HeroVitrina({
  units,
  inventory,
}: {
  units: VitrinaUnit[];
  inventory: Array<{ key: string; total: number }>;
}) {
  const main = units[0];
  const total = inventory.reduce((sum, row) => sum + row.total, 0);
  const button = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold transition active:scale-[.98]";
  return (
    <section aria-labelledby="hero-title" className="ms-brand-hero relative isolate overflow-hidden px-4 sm:px-6">
      {/* La hoja del logo, enorme, detrás de la vitrina. */}
      <svg aria-hidden="true" viewBox="495 180 200 215" className="ms-brand-leaf pointer-events-none absolute -bottom-[12%] right-[-22%] -z-10 h-[88%] sm:-right-[6%] lg:h-[125%]">
        <path fill="var(--accent-strong)" d="M507 384 C500 295 560 205 680 188 C686 290 625 372 507 384 Z" />
      </svg>
      <div className="mx-auto grid max-w-7xl items-center gap-8 pb-8 pt-7 sm:pb-12 sm:pt-12 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-10">
        <div>
          <h1 id="hero-title" className="ms-brand-title">
            {HERO_COPY.slogan.map((line, index) => (
              <span key={line.text} className={`block whitespace-nowrap ${index ? "ms-brand-less" : "ms-brand-more"}`}>{line.text}</span>
            ))}{" "}
            <small className="mt-5 block max-w-[34ch] text-balance text-[19px] font-semibold leading-snug tracking-[-0.015em] sm:text-2xl">{HERO_COPY.descriptor}</small>
          </h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2.5 sm:mt-8">
            {/* El borde blanco separa el verde de WhatsApp del azul de la marca. */}
            <WhatsAppLink data-contact-primary source="hero" className={`${button} border-2 border-white bg-[#167347] text-white hover:bg-[#0f5c38]`} />
            <TrackedLink href="/categorias" track={{ event: "click_cta", cta: "view_catalog", source: "hero" }} className={`${button} bg-[#0c1a3d] text-white hover:bg-black`}>Ver equipos</TrackedLink>
            <TrackedLink href="/ofertas" track={{ event: "click_cta", cta: "view_offers", source: "hero" }} className="inline-flex min-h-12 items-center px-2 text-[15px] font-semibold underline decoration-2 underline-offset-[6px] hover:decoration-4">Ver ofertas</TrackedLink>
          </div>
          <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[14px] font-medium">
            <li className="flex items-center gap-1.5">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-none stroke-current stroke-[2.2]"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" strokeLinejoin="round" /><circle cx="12" cy="9.5" r="2.5" /></svg>
              <span>{HERO_COPY.location}</span>
            </li>
            <li>Pago contraentrega en Lima</li>
          </ul>
        </div>

        {main ? (
          <div>
            <VitrinaRotator units={units} />
            {total > 0 && (
              <p className="mt-4 text-[15px] font-semibold">{total} {total === 1 ? "equipo publicado" : "equipos publicados"}</p>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
