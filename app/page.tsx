import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import DeliveryPreview from "./components/home/DeliveryPreview";
import { WAREHOUSE_ADDRESS, WAREHOUSE_MAP_URL } from "@/lib/help-content";
import { getClientPurchases, getHomeCatalog, listCatalog } from "./actions";
import { ClientDeliveriesHome } from "./components/ClientDeliveries";
import { FaqEntry } from "./preguntas-frecuentes/FaqBrowser";
import { FAQ_ITEMS, HOME_FAQ_IDS, faqItemsFor, homeFaqIdsFor } from "@/lib/help-content";
import { getExperienceFlags } from "@/lib/experience.server";
import { budgetRangeCounts, macbookDeals } from "@/lib/home-deals";
import { pageMetadata } from "@/lib/seo-metadata";
import BudgetRanges from "./components/home/BudgetRanges";
import { LocationSection, MacbookDealsSection, OffersSection, WhySection, rowToUnit } from "./components/home/HomeCommercial";
import HomeViewTracker from "./components/HomeViewTracker";
import CampaignHero from "./components/campaign/CampaignHero";
import type { HeroProduct } from "./components/campaign/parts";
import HeroVitrina, { type VitrinaUnit } from "./components/home/HeroVitrina";
import ChristmasCountdown from "./components/home/ChristmasCountdown";
import NewYearGrapes from "./components/home/NewYearGrapes";
import NewYearBlock from "./components/home/NewYearBlock";

// Ficha del negocio para Google: dirección completa, sin priceRange genérico
// («S/»), horarios, coordenadas ni reseñas no verificadas.
const STORE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://www.macsomenos.com/#website",
      name: "Macsomenos",
      alternateName: ["MACSOMENOS", "macsomenos.com"],
      url: "https://www.macsomenos.com/",
      inLanguage: "es-PE",
      publisher: { "@id": "https://www.macsomenos.com/#store" },
    },
    {
      "@type": "ElectronicsStore",
      "@id": "https://www.macsomenos.com/#store",
      name: "Macsomenos",
      url: "https://www.macsomenos.com",
      logo: "https://www.macsomenos.com/logo.png",
      image: "https://www.macsomenos.com/logo.png",
      description: "Tienda de equipos Apple en Perú: MacBook, iPhone, iPad, Apple Watch, Mac mini, AirPods y accesorios nuevos, Open Box y usados, con fotos reales y precios con IGV.",
      telephone: "+51976283856",
      currenciesAccepted: "PEN",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Jr. Ganimedes 245",
        addressLocality: "Santiago de Surco",
        addressRegion: "Lima",
        addressCountry: "PE",
      },
      hasMap: WAREHOUSE_MAP_URL,
      areaServed: { "@type": "Country", name: "Perú" },
      contactPoint: { "@type": "ContactPoint", telephone: "+51976283856", contactType: "sales", areaServed: "PE", availableLanguage: "es" },
    },
  ],
};
import StoreProductCard, { batteryLine, specLine, type StoreUnit } from "./components/home/StoreProductCard";
import Reveal from "./components/home/Reveal";
import { BrandHeading, LeafMark } from "./components/home/BrandBits";
import GoogleReviews from "./components/home/GoogleReviews";
import { CATEGORY_LABELS } from "@/lib/catalog-display";
import { formatSoles, withIgv } from "@/lib/catalog-price";
import WhatsAppIcon from "./components/WhatsAppIcon";
import { WHATSAPP_DISPLAY, whatsappUrl, GENERAL_WHATSAPP_MESSAGE } from "@/lib/store-config";

export const revalidate = 300;

// Canonical solo para el home: en el layout raíz lo heredaban todas las páginas sin canonical propio.
const COMMERCIAL_TITLE = "MacBook y equipos Apple a buen precio en Perú | MACSOMENOS";
const COMMERCIAL_DESCRIPTION = "MacBook, iPhone, iPad y Apple Watch usados, Open Box y sellados con 1 año de garantía. Fotos reales, precios con IGV, recojo en Surco y entregas en Lima.";

export const metadata: Metadata = pageMetadata({ title: COMMERCIAL_TITLE, absolute: true, description: COMMERCIAL_DESCRIPTION, path: "/" });

type HomeRow = Awaited<ReturnType<typeof getHomeCatalog>>["items"][number];

const CATEGORY_ROW = [
  { key: "macbook", icon: "/imagenestipos/mac.webp" },
  { key: "iphone", icon: "/imagenestipos/iphone.webp" },
  { key: "ipad", icon: "/imagenestipos/ipad.webp" },
  { key: "watch", icon: "/imagenestipos/watch.webp" },
  { key: "otros", icon: "/imagenestipos/accesorios.webp" },
  { key: "accesorios", icon: "/imagenestipos/accesorios.webp" },
];

// Datos reales de la tienda (página de contacto e información de compra).
const WAREHOUSE = WAREHOUSE_ADDRESS;
const WAREHOUSE_MAP = "https://maps.app.goo.gl/ttGMLJEKx4LEwNet6";

const STEPS = [
  ["Consulta por WhatsApp", "Abre la ficha y pregúntanos por ese equipo. El mensaje ya incluye su nombre, SKU y enlace."],
  ["O solicita desde el carrito", "Reúne uno o varios equipos y envía tu solicitud. Confirmamos disponibilidad, pago y entrega por WhatsApp."],
];


function toUnit(row: HomeRow): StoreUnit {
  return {
    slug: row.slug,
    sku: row.sku,
    productId: row.product_id,
    seller: row.seller || null,
    title: row.title,
    image: row.image,
    condition: row.condition,
    availabilityLabel: row.availabilityLabel,
    processor: row.processor,
    ram: row.ram,
    storage: row.storage,
    batteryHealth: row.batteryHealth,
    batteryCycles: row.batteryCycles,
    price: Number(row.price || 0),
    compareAt: row.compareAt,
    promoLabel: row.promoLabel,
  };
}


export default async function Home() {
  const flags = await getExperienceFlags();
  let catalogUnavailable = false;
  const clientPurchasesPromise = getClientPurchases();
  const fullCatalogPromise = flags.home ? listCatalog().then((res) => res?.items ?? []).catch(() => [] as any[]) : null;
  const { items: available, featured, promotions, categories, budgets } = await getHomeCatalog().catch(() => {
    catalogUnavailable = true;
    return {
      items: [] as HomeRow[],
      promotions: [] as HomeRow[],
      featured: [] as Awaited<ReturnType<typeof getHomeCatalog>>["featured"],
      categories: [] as Awaited<ReturnType<typeof getHomeCatalog>>["categories"],
      budgets: [] as Awaited<ReturnType<typeof getHomeCatalog>>["budgets"],
    };
  });
  const featuredUnits = (featured || []).filter((row) => row.image).map((row) => toUnit(row as HomeRow));
  const categoryRow = CATEGORY_ROW
    .map((cat) => ({ ...cat, total: 0, minPrice: null as number | null, ...categories.find((summary) => summary.key === cat.key) }))
    .filter((cat) => catalogUnavailable || cat.total > 0);
  // Datos reales para la composición de campaña (solo lo necesario para el cliente).
  const toHero = (row: { slug: string; title: string; image: string; category: string | null; condition: string; price: number; compareAt: number | null }): HeroProduct => ({
    slug: row.slug, title: row.title, image: row.image, category: row.category, condition: row.condition, price: Number(row.price || 0), compareAt: row.compareAt,
  });
  const heroProducts = [...(featured || []), ...available].filter((row) => row.image).slice(0, 8).map(toHero);
  const heroPromotions = (promotions ?? []).filter((row) => row.image).map(toHero);
  // Un equipo por categoría: solo lo usa el bloque de Año Nuevo, para mostrar variedad.
  const heroVariety = CATEGORY_ROW.flatMap(({ key }) => [...(featured || []), ...available].find((row) => row.image && row.category === key) ?? []).map(toHero);
  const clientPurchases = await clientPurchasesPromise;
  // Vitrina: las unidades más recientes (las primeras de `available`), de 3 en 3
  // y rotando de una en una en el navegador. Solo unidades vendibles con foto
  // propia; si faltan recientes, completan los destacados.
  const VITRINA_POOL = 9;
  const vitrinaRows: HomeRow[] = [];
  for (const row of [...available, ...(featured || [])] as HomeRow[]) {
    if (vitrinaRows.length >= VITRINA_POOL) break;
    if (!row.image || Number(row.stock) <= 0 || row.status === "sold") continue;
    if (!vitrinaRows.some((picked) => picked.slug === row.slug)) vitrinaRows.push(row);
  }
  const vitrina: VitrinaUnit[] = vitrinaRows.map((row) => {
    const unit = toUnit(row);
    return { slug: row.slug, title: row.title, image: row.image, condition: row.condition, saleType: row.saleType, detail: (/usad|open/i.test(row.condition) && batteryLine(unit)) || specLine(unit), price: Number(row.price || 0), compareAt: row.compareAt };
  });
  // Recién llegados conserva el orden real del catálogo aunque repita la vitrina.
  // Lo más visto muestra hasta 4 equipos: primero los que no salen ya arriba
  // ni en recién llegados y, si faltan, se completa con los más vistos repetidos.
  // Con pocos equipos vistos, se muestran solo los disponibles.
  const recentUnits = available.slice(0, 4).map(toUnit);
  const shownSlugs = new Set([...vitrina.slice(0, 3), ...recentUnits].map((unit) => unit.slug));
  const shelfCandidates = [
    ...featuredUnits.filter((unit) => !shownSlugs.has(unit.slug)),
    ...featuredUnits.filter((unit) => shownSlugs.has(unit.slug)),
  ].slice(0, 4);
  const shelfUnits = shelfCandidates;
  const homeFaq = HOME_FAQ_IDS.map((id) => FAQ_ITEMS.find((item) => item.id === id)).filter((item): item is (typeof FAQ_ITEMS)[number] => Boolean(item));
  const whatsapp = whatsappUrl(GENERAL_WHATSAPP_MESSAGE);

  const categoriesSection = (
      <section className="ms-home-cats px-4 pt-8 sm:px-6">

        <nav id="equipos" aria-label="Categorías" className="mx-auto max-w-7xl scroll-mt-24">
          <ul className="ms-shelf -mx-4 flex gap-3 overflow-x-auto px-4 pb-6 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-7 lg:gap-4 lg:overflow-visible lg:px-0">
            {categoryRow.map((cat) => (
              <li key={cat.key} className="shrink-0">
                <Link href={`/c/${cat.key}`} className="ms-store-card group flex h-full w-[144px] flex-col lg:w-auto items-center rounded-[24px] bg-white px-3 pb-4 pt-3 text-center sm:w-[156px]">
                  <span className="ms-leaf-sm relative block h-[84px] w-full bg-[color:var(--brand-tint)] lg:h-[110px]">
                    <Image src={cat.icon} alt="" fill sizes="156px" className="object-contain p-2 transition duration-300 group-hover:scale-105" priority />
                  </span>
                  <span className="mt-3 text-[17px] font-semibold text-[color:var(--foreground)]">{CATEGORY_LABELS[cat.key]}</span>
                  {cat.minPrice ? <span className="mt-0.5 whitespace-nowrap text-[13px] text-[color:var(--foreground-soft)]">Desde {formatSoles(withIgv(cat.minPrice)).replace(/\.00$/, "")}</span> : null}
                </Link>
              </li>
            ))}
            <li className="shrink-0">
              <Link href="/ofertas" className="ms-store-card group flex h-full w-[144px] flex-col lg:w-auto items-center rounded-[24px] bg-[color:var(--foreground)] px-3 pb-4 pt-3 text-center sm:w-[156px]">
                <span className="ms-leaf-sm flex h-[84px] w-full items-center lg:h-[110px] justify-center bg-[color:var(--accent)] text-3xl font-bold text-white" aria-hidden="true">%</span>
                <span className="mt-3 text-[17px] font-semibold text-white">Ofertas</span>
                <span className="mt-0.5 text-[13px] text-white/80">Precios rebajados</span>
              </Link>
            </li>
          </ul>
        </nav>
      </section>
  );
  const featuredShelf = (
    shelfUnits.length > 0 ? (
        <Reveal aria-labelledby="featured-title" className="ms-home-featured px-4 pt-12 sm:px-6 sm:pt-16">
          <div className="mx-auto max-w-7xl">
            <BrandHeading id="featured-title" title="Los más vistos" note="Los equipos que más están mirando nuestros clientes este mes, con su condición y su batería a la vista." />
            <ul aria-label="Equipos más vistos" className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {shelfUnits.map((unit, index) => (
                <li key={unit.slug} data-reveal style={{ "--reveal-order": index % 4 } as React.CSSProperties}>
                  <StoreProductCard unit={unit} />
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
    ) : null
  );
  const latestShelf = (
    <Reveal aria-labelledby="latest-title" className="ms-home-latest px-4 pt-14 sm:px-6 sm:pt-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <BrandHeading id="latest-title" title="Recién llegados al almacén" />
            <Link href="/novedades" className="inline-flex min-h-11 items-center text-[17px] font-semibold text-[color:var(--accent)] hover:underline">Ver todas las novedades →</Link>
          </div>
          {recentUnits.length ? (
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {recentUnits.map((unit, index) => (
                <li key={unit.slug} data-reveal style={{ "--reveal-order": index % 4 } as React.CSSProperties}>
                  <StoreProductCard unit={unit} />
                </li>
              ))}
            </ul>
          ) : (
            <p role={catalogUnavailable ? "alert" : undefined} className="mt-8 rounded-[24px] bg-white p-8 text-[17px]">
              {catalogUnavailable ? "El catálogo no está disponible temporalmente." : "Por ahora no hay equipos para mostrar."}{" "}
              <Link className="font-semibold text-[color:var(--accent)] hover:underline" href="/contact">Consulta por WhatsApp</Link>.
            </p>
          )}
        </div>
      </Reveal>
  );

  if (flags.home) {
    const fullCatalog = (await fullCatalogPromise) ?? [];
    const dealUnits = macbookDeals(fullCatalog, 4).map(rowToUnit).filter((unit) => unit.image);
    const offerUnits = (promotions ?? []).filter((row) => row.image).slice(0, 4).map((row) => toUnit(row as HomeRow));
    const budgetRanges = budgetRangeCounts(fullCatalog);
    const faqIds = homeFaqIdsFor(flags);
    const faqItems = faqItemsFor(flags);
    const commercialFaq = faqIds.map((id) => faqItems.find((item) => item.id === id)).filter((item): item is (typeof FAQ_ITEMS)[number] => Boolean(item));
    return (
      <div className="ms-home pb-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(STORE_JSON_LD).replace(/</g, "\\u003c") }} />
        <HomeViewTracker />

        <CampaignHero products={heroProducts} promotions={heroPromotions} variety={heroVariety}>
          <HeroVitrina units={vitrina} inventory={categories} />
        </CampaignHero>

        {categoriesSection}

        <ChristmasCountdown whatsapp={whatsapp} />
        <NewYearGrapes />
        <NewYearBlock />

        <MacbookDealsSection units={dealUnits} />
        <OffersSection units={offerUnits} />
        <BudgetRanges ranges={budgetRanges.map(({ key, label, count, href }) => ({ key, label, count, href }))} />
        {featuredShelf}
        {latestShelf}
        <WhySection />

        <DeliveryPreview items={clientPurchases.slice(0, 3)} />
        <GoogleReviews />
        <ClientDeliveriesHome items={clientPurchases} />

        <section aria-labelledby="faq-title" className="ms-home-faq px-4 pt-14 sm:px-6 sm:pt-20">
          <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <BrandHeading id="faq-title" title="Antes de comprar" note="Las dudas más comunes sobre el estado, el precio y la entrega de los equipos." />
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link href="/preguntas-frecuentes" className="inline-flex min-h-12 items-center rounded-full bg-[color:var(--foreground)] px-6 font-semibold text-white hover:bg-[color:var(--accent-strong)]">Ver todas las preguntas</Link>
              </div>
            </div>
            <div className="rounded-[24px] bg-white px-5 sm:px-7">
              {commercialFaq.map((item, index) => <FaqEntry key={item.id} item={item} defaultOpen={index === 0} />)}
            </div>
          </div>
        </section>

        <LocationSection delivery={flags.delivery} />
      </div>
    );
  }

  return (
    <div className="ms-home pb-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(STORE_JSON_LD).replace(/</g, "\\u003c") }} />
      <HomeViewTracker />

      <CampaignHero products={heroProducts} promotions={heroPromotions} variety={heroVariety}>
        <HeroVitrina units={vitrina} inventory={categories} />
      </CampaignHero>

      {categoriesSection}

      <ChristmasCountdown whatsapp={whatsapp} />
        <NewYearGrapes />
        <NewYearBlock />

      {featuredShelf}

      <DeliveryPreview items={clientPurchases.slice(0, 3)} />
      <GoogleReviews />

      <Reveal aria-labelledby="about-title" className="ms-home-about px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="ms-leaf relative mx-auto max-w-7xl overflow-hidden bg-[color:var(--foreground)] px-7 py-12 text-white sm:px-14 sm:py-16">
          <LeafMark className="pointer-events-none absolute -right-10 -top-12 h-64 w-64 opacity-[0.12] sm:h-96 sm:w-96" color="#ffffff" />
          <div className="relative grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div data-reveal>
              <h2 id="about-title" className="ms-h2">Hola, somos Macsomenos.</h2>
              <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-white/90">
                Nuestro nombre lo dice: más Apple, menos gasto. Publicamos cada equipo con sus fotos, su batería y su precio para que elijas con calma, y te atendemos por WhatsApp.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-base font-semibold text-[color:var(--foreground)] hover:bg-[color:var(--brand-tint)]">
                  <WhatsAppIcon className="h-5 w-5 text-[#1f9d55]" />
                  {WHATSAPP_DISPLAY}
                </a>
                <a href={WAREHOUSE_MAP} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center rounded-full bg-white/12 px-6 text-base font-semibold text-white hover:bg-white/20">
                  Cómo llegar al almacén
                </a>
              </div>
            </div>
            <dl data-reveal style={{ "--reveal-order": 1 } as React.CSSProperties} className="grid content-start gap-3">
              {[
                ["Almacén", `${WAREHOUSE}. El recojo aquí es gratis.`],
                ["Entregas", "En centros comerciales de Lima, según el precio del equipo."],
                ["Atención", "Por WhatsApp, antes y después de tu compra."],
              ].map(([label, text]) => (
                <div key={label} className="ms-leaf-sm bg-white/10 px-5 py-4">
                  <dt className="text-[15px] font-semibold text-[#9ec1ff]">{label}</dt>
                  <dd className="mt-1 text-[17px] leading-snug text-white">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Reveal>

      {latestShelf}

      <Reveal aria-labelledby="steps-title" className="ms-home-steps px-4 pt-14 sm:px-6 sm:pt-20">
        <div className="mx-auto max-w-7xl">
          <BrandHeading id="steps-title" title="Así compras en Macsomenos" note="Sin pagos en la web: primero confirmamos contigo por WhatsApp." />
          <ol className="mt-8 grid gap-4 sm:grid-cols-2">
            {STEPS.map(([title, text], index) => (
              <li key={title} data-reveal style={{ "--reveal-order": index + 1 } as React.CSSProperties} className="ms-leaf-sm bg-white p-7">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[color:var(--brand-tint)] text-lg font-bold text-[color:var(--accent)]" aria-hidden="true">{index + 1}</span>
                <h3 className="mt-5 text-[21px] font-semibold leading-tight tracking-[-0.02em]">{title}</h3>
                <p className="mt-2 text-[17px] leading-relaxed text-[color:var(--foreground-soft)]">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </Reveal>

      {budgets?.length > 0 && (
        <Reveal aria-labelledby="budget-title" className="ms-home-budget px-4 pt-14 sm:px-6 sm:pt-20">
          <div className="mx-auto max-w-7xl">
            <BrandHeading id="budget-title" title="Según tu presupuesto" note="Rangos con IGV, armados con el inventario de hoy." />
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {budgets.map((band, index) => {
                const params = new URLSearchParams();
                if (band.min) params.set("min", String(band.min));
                if (band.max) params.set("max", String(band.max));
                return (
                  <li key={band.key} data-reveal style={{ "--reveal-order": index + 1 } as React.CSSProperties}>
                    <Link href={`${band.category ? `/c/${band.category}` : "/buscar"}?${params.toString()}`} className="ms-store-card flex h-full flex-col justify-between gap-3 rounded-[24px] bg-white px-6 py-5">
                      <span className="text-[21px] font-semibold leading-tight tracking-[-0.02em]">{band.label}</span>
                      <span className="text-[17px] font-semibold text-[color:var(--accent)]">{band.count} {band.count === 1 ? "equipo" : "equipos"} →</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </Reveal>
      )}

      <ClientDeliveriesHome items={clientPurchases} />

      <section aria-labelledby="faq-title" className="ms-home-faq px-4 pt-14 sm:px-6 sm:pt-20">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <BrandHeading id="faq-title" title="Antes de comprar" note="Las dudas más comunes sobre el estado, el precio y la entrega de los equipos." />
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/preguntas-frecuentes" className="inline-flex min-h-12 items-center rounded-full bg-[color:var(--foreground)] px-6 font-semibold text-white hover:bg-[color:var(--accent-strong)]">Ver todas las preguntas</Link>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold text-[color:var(--accent-strong)] hover:underline">
                <WhatsAppIcon className="h-5 w-5 text-[#1f9d55]" />
                Preguntar por WhatsApp
              </a>
            </div>
          </div>
          <div className="rounded-[24px] bg-white px-5 sm:px-7">
            {homeFaq.map((item, index) => <FaqEntry key={item.id} item={item} defaultOpen={index === 0} />)}
          </div>
        </div>
      </section>
    </div>
  );
}
