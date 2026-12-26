import Reveal from "./Reveal";
import { BrandHeading } from "./BrandBits";
import StoreProductCard, { type StoreUnit } from "./StoreProductCard";
import { TrackedAnchor, TrackedLink } from "./HomeCta";
import DeliveryOptions from "../DeliveryOptions";
import WhatsAppLink from "../WhatsAppLink";
import { catalogFacts } from "@/lib/catalog-display";
import { catalogPrice } from "@/lib/catalog-price";
import { STORE_LOCATION } from "@/lib/delivery-options";

/** Convierte una fila completa de listCatalog() en la tarjeta de la portada. */
export function rowToUnit(row: any): StoreUnit {
  const facts = catalogFacts(row);
  const price = catalogPrice(row);
  return {
    slug: row.slug,
    sku: facts.sku || undefined,
    productId: row.product_id,
    seller: row.seller || null,
    title: facts.title,
    image: row.images?.[0] || "",
    condition: String(row.product?.product_condition || row.staged?.product_condition || ""),
    processor: facts.processor || null,
    ram: facts.ram || null,
    storage: facts.storage || null,
    batteryHealth: facts.batteryHealth || null,
    batteryCycles: facts.batteryCycles || null,
    price: Number(price.price || 0),
    compareAt: price.compareAt,
    promoLabel: price.promoLabel,
  };
}

function UnitGrid({ units, label }: { units: StoreUnit[]; label: string }) {
  return (
    <ul aria-label={label} className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {units.map((unit, index) => (
        <li key={unit.slug} data-reveal style={{ "--reveal-order": index % 4 } as React.CSSProperties}>
          <StoreProductCard unit={unit} />
        </li>
      ))}
    </ul>
  );
}

/** «MacBook a buen precio»: las MacBook disponibles de menor precio. */
export function MacbookDealsSection({ units }: { units: StoreUnit[] }) {
  if (!units.length) return null;
  return (
    <Reveal aria-labelledby="macbook-deals-title" className="ms-home-macbooks px-4 pt-12 sm:px-6 sm:pt-16">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <BrandHeading id="macbook-deals-title" title="MacBook a buen precio" note="Algunas de las MacBook disponibles hoy, con su condición y su batería a la vista." />
          <TrackedLink href="/c/macbook" track={{ event: "click_cta", cta: "view_macbooks", source: "home_deals" }} className="inline-flex min-h-11 items-center text-[17px] font-semibold text-[color:var(--accent)] hover:underline">Ver todas las MacBook →</TrackedLink>
        </div>
        <UnitGrid units={units} label="MacBook disponibles" />
      </div>
    </Reveal>
  );
}

/** «Ofertas disponibles»: equipos con rebaja real (las promociones que ya publica el catálogo). */
export function OffersSection({ units }: { units: StoreUnit[] }) {
  if (!units.length) return null;
  return (
    <Reveal aria-labelledby="home-offers-title" className="ms-home-offers px-4 pt-14 sm:px-6 sm:pt-20">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <BrandHeading id="home-offers-title" title="Ofertas disponibles" />
          <TrackedLink href="/ofertas" track={{ event: "click_cta", cta: "view_offers", source: "home_deals" }} className="inline-flex min-h-11 items-center text-[17px] font-semibold text-[color:var(--accent)] hover:underline">Ver todas las ofertas →</TrackedLink>
        </div>
        <UnitGrid units={units} label="Equipos en oferta" />
      </div>
    </Reveal>
  );
}

const WHY = [
  ["1 año de garantía", "En todos los equipos Apple sellados. En usados y Open Box, la ficha indica su cobertura."],
  ["Fotos reales", "Revisa el estado estético del equipo que recibirás."],
  ["Información transparente", "Consulta las características, condición y accesorios incluidos."],
  ["Recojo en Surco", "Coordina el recojo gratuito de tu compra en nuestro almacén."],
  ["Facilidades de entrega", "Entregas en centros comerciales desde S/ 10 y envíos a otros departamentos."],
] as const;

export function WhySection() {
  return (
    <Reveal aria-labelledby="why-title" className="ms-home-why px-4 pt-14 sm:px-6 sm:pt-20">
      <div className="mx-auto max-w-7xl">
        <BrandHeading id="why-title" title="¿Por qué comprar en MACSOMENOS?" />
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {WHY.map(([title, text], index) => (
            <li key={title} data-reveal style={{ "--reveal-order": index } as React.CSSProperties} className="ms-leaf-sm bg-white p-5">
              <h3 className="text-[18px] font-semibold leading-tight tracking-[-0.02em]">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[color:var(--foreground-soft)]">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}

/** «Ubicación y contacto»; las modalidades de entrega solo se listan con el interruptor de entregas. */
export function LocationSection({ delivery }: { delivery: boolean }) {
  return (
    <Reveal aria-labelledby="location-title" className="ms-home-location px-4 pt-14 sm:px-6 sm:pt-20">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-2 lg:gap-10">
        <div>
          <BrandHeading id="location-title" title="Ubicación y contacto" note={STORE_LOCATION.full} />
          <div className="mt-6 flex flex-wrap gap-3">
            <TrackedAnchor href={STORE_LOCATION.mapUrl} track={{ event: "click_map", source: "home_location" }} className="inline-flex min-h-12 items-center rounded-full bg-[color:var(--foreground)] px-6 font-semibold text-white hover:bg-[color:var(--accent-strong)]">Ver en Google Maps</TrackedAnchor>
            <WhatsAppLink source="home_location" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#167344] px-6 font-semibold text-white hover:bg-[#105c35]" />
          </div>
        </div>
        {delivery && <DeliveryOptions expanded source="home_location" heading="Opciones de entrega" />}
      </div>
    </Reveal>
  );
}
