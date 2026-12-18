// Condiciones de entrega oficiales de Macsomenos («Información ampliada de
// entregas»). Única fuente para fichas, carrito, contacto, preguntas frecuentes,
// portada y datos estructurados: así ninguna página contradice a otra.
// No inventar tarifas ni plazos: el costo del delivery y del envío se cotiza.
import { publicSku } from "./catalog-display";
import { WHATSAPP_INTERNATIONAL, productUrl, type SellerContact } from "./store-config";

export const STORE_LOCATION = {
  streetAddress: "Jr. Ganimedes 245",
  district: "Santiago de Surco",
  region: "Lima",
  country: "Perú",
  countryCode: "PE",
  full: "Jr. Ganimedes 245, Santiago de Surco, Lima, Perú",
  mapUrl: "https://maps.app.goo.gl/ttGMLJEKx4LEwNet6",
  whatsapp: WHATSAPP_INTERNATIONAL,
  telephone: "+51976283856",
} as const;

export type DeliveryKey = "pickup" | "lima" | "mall" | "province" | "seller-pickup" | "seller";

export type DeliveryOption = {
  key: DeliveryKey;
  /** Título corto del bloque compacto. */
  title: string;
  /** Resumen de una línea junto al título. */
  summary: string;
  /** Condiciones completas (preguntas frecuentes, contacto, carrito). */
  details: string[];
};

export const MACSOMENOS_DELIVERY: DeliveryOption[] = [
  {
    key: "pickup",
    title: "Recojo en Surco",
    summary: "Gratis",
    details: [
      `Recojo gratuito en nuestro almacén de ${STORE_LOCATION.streetAddress}, ${STORE_LOCATION.district}.`,
      "Previa coordinación por WhatsApp.",
    ],
  },
  {
    key: "lima",
    title: "Delivery en Lima",
    summary: "Bajo cotización y pago al recibir",
    details: [
      "Delivery a domicilio en Lima disponible bajo cotización.",
      "El costo depende de tu ubicación y te lo confirmamos antes de coordinar la entrega.",
      "Pagas el equipo contraentrega, al recibirlo.",
    ],
  },
  {
    key: "mall",
    title: "Centros comerciales",
    summary: "Previa coordinación",
    details: [
      "Entrega en centros comerciales de Lima, como Jockey Plaza y Mall del Sur, previa coordinación.",
      "Pagas el equipo contraentrega, sin adelanto.",
      "El costo de la entrega se confirma antes.",
    ],
  },
  {
    key: "province",
    title: "Otros departamentos",
    summary: "Shalom con pago previo",
    details: [
      "Envíos a otros departamentos del Perú mediante Shalom.",
      "Requieren el pago total previo del equipo: no se realizan contraentrega.",
      "Coordinamos contigo la agencia de destino y el costo del envío.",
    ],
  },
];

/**
 * Opciones de entrega que corresponden a un producto. Un producto de otro
 * vendedor nunca ofrece el almacén de Surco ni las modalidades de Macsomenos:
 * solo su punto de recojo (si lo configuró) y la coordinación con el vendedor.
 */
export function deliveryOptionsFor(seller?: SellerContact | null): DeliveryOption[] {
  if (!seller) return MACSOMENOS_DELIVERY;
  const pickup = String(seller.pickup || "").trim();
  return [
    ...(pickup ? [{ key: "seller-pickup" as const, title: "Recojo", summary: `Gratis en ${pickup}`, details: [`Recojo gratuito en ${pickup}, previa coordinación con el vendedor.`] }] : []),
    { key: "seller", title: "Entrega", summary: "Se coordina con el vendedor", details: ["La entrega, su costo y la forma de pago se coordinan directamente con el vendedor de este equipo."] },
  ];
}

export type QuoteProduct = { title: string; sku?: string | null; slug?: string | null; variant?: string | null };

/** Mensaje de «Cotizar entrega»: equipo, SKU y enlace, sin datos personales. */
export function deliveryQuoteMessage(product?: QuoteProduct | null) {
  if (!product?.title) {
    return "Hola, quisiera cotizar el costo de entrega a domicilio en mi distrito. ¿Qué opciones tienen disponibles?";
  }
  const sku = product.sku ? publicSku(product.sku) : "";
  const name = [product.title, product.variant].filter(Boolean).join(" · ");
  const lines = [
    `Hola, estoy interesado en comprar ${name}${sku ? `, SKU ${sku}` : ""}. Quisiera consultar el costo de entrega a domicilio en mi distrito y confirmar su disponibilidad.`,
    product.slug ? productUrl(product.slug) : "",
  ];
  return lines.filter(Boolean).join("\n");
}

/** Mensaje de entrega para varios equipos del carrito (sin datos personales). */
export function cartDeliveryQuoteMessage(products: QuoteProduct[]) {
  const named = products.filter((product) => product?.title).slice(0, 10);
  if (!named.length) return deliveryQuoteMessage(null);
  if (named.length === 1) return deliveryQuoteMessage(named[0]);
  const list = named.map((product) => `• ${product.title}${product.sku ? ` (SKU ${publicSku(product.sku)})` : ""}`).join("\n");
  return `Hola, quisiera comprar estos equipos:\n${list}\n¿Me pueden cotizar el costo de entrega a domicilio en mi distrito y confirmar su disponibilidad?`;
}

/** Texto de una línea para metadatos de fichas (solo productos de Macsomenos). */
export const DELIVERY_META_LINE = "Recojo gratis en Surco, delivery cotizado en Lima con pago al recibir y envíos por Shalom con pago previo.";
