"use client";

import { trackCatalogEvent } from "@/lib/analytics";
import { STORE_LOCATION, deliveryOptionsFor, deliveryQuoteMessage, type DeliveryKey, type QuoteProduct } from "@/lib/delivery-options";
import { whatsappUrl, type SellerContact } from "@/lib/store-config";
import WhatsAppIcon from "./WhatsAppIcon";

function DeliveryIcon({ kind }: { kind: DeliveryKey }) {
  const common = { "aria-hidden": true, viewBox: "0 0 24 24", className: "mt-0.5 h-[18px] w-[18px] shrink-0 fill-none stroke-current stroke-[1.8] text-[color:var(--accent-strong)]" } as const;
  if (kind === "pickup" || kind === "seller-pickup") return <svg {...common}><path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11Z" strokeLinejoin="round" /><circle cx="12" cy="10" r="2.3" /></svg>;
  if (kind === "lima" || kind === "seller") return <svg {...common}><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" strokeLinejoin="round" /><circle cx="7" cy="17.5" r="1.6" /><circle cx="17" cy="17.5" r="1.6" /></svg>;
  if (kind === "mall") return <svg {...common}><path d="M4 9h16l-1 11H5L4 9Z" strokeLinejoin="round" /><path d="M9 9V7a3 3 0 0 1 6 0v2" /></svg>;
  return <svg {...common}><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z" strokeLinejoin="round" /><path d="m3.5 7.5 8.5 4.5 8.5-4.5M12 12v9" /></svg>;
}

/**
 * «Opciones de entrega»: bloque compacto bajo el precio o cerca de la compra.
 * Un producto de otro vendedor solo muestra sus propias condiciones y su WhatsApp.
 */
export default function DeliveryOptions({
  product,
  seller = null,
  source = "product_delivery",
  className = "",
  heading = "Opciones de entrega",
  message: messageOverride,
  expanded = false,
}: {
  product?: QuoteProduct | null;
  seller?: SellerContact | null;
  source?: string;
  className?: string;
  heading?: string;
  /** Mensaje de «Cotizar entrega» ya preparado (p. ej. varios equipos del carrito). */
  message?: string;
  /** Muestra abiertas las listas de costos y distritos. */
  expanded?: boolean;
}) {
  const options = deliveryOptionsFor(seller);
  const message = messageOverride || deliveryQuoteMessage(product);
  const analytics = { source, product_title: product?.title, sku: product?.sku || undefined, product_slug: product?.slug || undefined };
  return (
    <section aria-label={heading} className={`rounded-[18px] border border-[color:var(--border)] bg-white/80 p-4 ${className}`} data-delivery-options>
      <h2 className="text-[15px] font-semibold text-[color:var(--foreground)]">{heading}</h2>
      <ul className="mt-2.5 space-y-2 text-sm leading-5">
        {options.map((option) => (
          <li key={option.key} className="flex gap-2.5" data-delivery={option.key}>
            <DeliveryIcon kind={option.key} />
            <span className="min-w-0 flex-1">
              <span className="font-semibold text-[color:var(--foreground)]">{option.title}</span>
              <span className="text-[color:var(--foreground-soft)]"> · {option.summary}</span>
              {option.list && (
                <details open={expanded} className="mt-0.5">
                  <summary className="inline-flex min-h-8 cursor-pointer items-center font-semibold text-[color:var(--accent-strong)] underline-offset-4 hover:underline">{option.list.label}</summary>
                  <ul className={`mb-2 mt-1 text-[color:var(--foreground)] ${option.list.items.some((entry) => entry.cost) ? "space-y-1.5" : "flex flex-wrap gap-x-4 gap-y-1"}`}>
                    {option.list.items.map((entry) => (
                      <li key={entry.name} className="flex justify-between gap-4">
                        <span>{entry.name}</span>
                        {entry.cost !== undefined && <span className="shrink-0 font-semibold tabular-nums">S/ {entry.cost}</span>}
                      </li>
                    ))}
                  </ul>
                  <p className="mb-1 text-[color:var(--foreground-soft)]">{option.list.note}</p>
                </details>
              )}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {!seller && (
          <a
            href={STORE_LOCATION.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackCatalogEvent("click_map", analytics)}
            className="inline-flex min-h-10 items-center rounded-full border border-[color:var(--border-strong)] px-4 text-sm font-semibold text-[color:var(--foreground)] hover:border-[color:var(--accent)]"
          >
            Ver ubicación
          </a>
        )}
        <a
          href={whatsappUrl(message, seller?.whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          data-whatsapp-tracked
          onClick={() => trackCatalogEvent("click_delivery_quote", analytics)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-emerald-200 px-4 text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
        >
          <WhatsAppIcon className="h-4 w-4 shrink-0" />
          Cotizar entrega
        </a>
      </div>
    </section>
  );
}
