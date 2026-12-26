import { catalogRowSku } from "@/lib/accessories";
import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo-metadata";
import { listCatalog } from "../actions";
import WhatsAppProductLink from "../components/WhatsAppProductLink";
import PriceWithIgv from "../components/PriceWithIgv";
import { catalogFacts, compactSpecs, detailCountLabel } from "@/lib/catalog-display";

export const revalidate = 300;

// Sin preventas la página queda vacía: noindex para que Google no la marque como soft 404.
export async function generateMetadata(): Promise<Metadata> {
  const { items } = await listCatalog().catch(() => ({ items: null as any[] | null }));
  const empty = Array.isArray(items) && preventasFrom(items).length === 0;
  return pageMetadata({
    title: "Equipos Apple en camino (preventa) en Lima",
    description: "Equipos Apple en preventa en Macsomenos: sepáralos antes de su llegada a Lima y consulta la fecha estimada.",
    path: "/proximos",
    ...(empty ? { robots: { index: false, follow: true } } : {}),
  });
}

function preventasFrom(items: any[]) {
  return (items || []).filter((row: any) => row?.product?.status !== "sold" && saleTypeFromRow(row) === "PREVENTA");
}

function saleTypeFromRow(row: any) {
  try {
    const notes = row?.staged?.notes && typeof row.staged.notes === "string"
      ? JSON.parse(row.staged.notes)
      : row?.staged?.notes || {};
    return String(row?.product?.sale_type || row?.staged?.sale_type || notes?.saleType || "").toUpperCase();
  } catch {
    return String(row?.product?.sale_type || row?.staged?.sale_type || "").toUpperCase();
  }
}

function priceFromRow(row: any) {
  return Number(row?.product?.price ?? row?.staged?.price ?? 0) || 0;
}

export default async function ProximosPage() {
  const { items } = await listCatalog().catch(() => ({ items: [] as any[] }));
  const preventas = preventasFrom(items || []);

  return (
    <div className="px-3 pb-10 pt-4 sm:px-4 sm:pb-14 sm:pt-6">
      <div className="mx-auto max-w-7xl">
        <div className="surface-card-strong soft-outline overflow-hidden px-5 py-7 sm:px-8 sm:py-10">
          <div className="max-w-3xl">
            <div className="pill-chip text-[10px] font-semibold uppercase tracking-[0.28em] text-[color:var(--foreground-soft)]">
              Próximos
            </div>
            <h1 className="mt-5 text-4xl font-semibold tracking-[-0.06em] text-[color:var(--foreground)] sm:text-5xl">
              Equipos Apple en camino a Lima
            </h1>
            <p className="mt-4 text-base leading-7 text-[color:var(--foreground-soft)]">
              Equipos disponibles para separar antes de su llegada.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {preventas.length ? (
              preventas.map((row: any) => {
                const img = (row.images && row.images[0]) || row.staged?.images?.[0] || "/placeholder.svg";
                const title = String(row.product?.title || row.staged?.title || row.slug || "Producto");
                const facts = catalogFacts(row);
                const specLines = compactSpecs(facts);
                const aestheticLabel = detailCountLabel(facts.detailImages.length, Boolean(facts.conditionDescription));
                return (
                  <article
                    key={row.id}
                    className="catalog-card group relative rounded-[28px] border border-white/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(244,247,251,0.94))] p-4 shadow-[0_18px_42px_rgba(15,23,42,0.08)] hover:-translate-y-1 hover:shadow-[0_24px_60px_rgba(15,23,42,0.12)]"
                  >
                    <div className="relative overflow-hidden rounded-[22px] bg-[linear-gradient(145deg,#f5f7fa,#ebf0f6)]">
                      <span className="absolute left-3 top-3 z-10 rounded-full bg-black/85 px-3 py-1 text-[11px] font-semibold text-white">
                        preventa
                      </span>
                      <div className="relative aspect-[4/3] p-5">
                        <Image
                          src={img}
                          alt={title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                    </div>
                    <div className="mt-4 text-lg font-semibold leading-6 tracking-[-0.03em] text-[color:var(--foreground)] line-clamp-2">
                      <Link href={`/product/${row.slug}`} className="after:absolute after:inset-0 after:content-['']">{title}</Link>
                    </div>
                    {specLines.length > 0 && <div className="mt-2 space-y-1 text-xs font-medium leading-5 text-[color:var(--foreground-soft)]">{specLines.map((line) => <div key={line}>{line}</div>)}</div>}
                    {aestheticLabel && <div className="mt-2 inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-900">{aestheticLabel}</div>}
                    <PriceWithIgv price={priceFromRow(row)} wrapperClassName="mt-3" />
                    <div className="mt-3"><WhatsAppProductLink title={title} slug={row.slug} sku={catalogRowSku(row)} price={Number(row.product?.price ?? row.staged?.price ?? 0)} productId={row.product?.id || row.product_id} source="card" compact /></div>
                  </article>
                );
              })
            ) : (
              <div className="col-span-full rounded-[28px] border border-dashed border-black/12 bg-white/60 px-6 py-14 text-center text-sm text-[color:var(--foreground-soft)]">
                No hay productos en preventa por el momento.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
