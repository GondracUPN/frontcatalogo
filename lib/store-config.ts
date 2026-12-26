import { publicSku } from "./catalog-display";
import { formatSoles, totalWithIgv } from "./catalog-price";

// Configuración comercial pública de Macsomenos: un único lugar para el
// número de WhatsApp y los textos de marca de la portada.

/** Número para enlaces wa.me: código de país sin «+» ni espacios. */
export const WHATSAPP_NUMBER = "51976283856";
/** Número tal como se muestra en Perú. */
export const WHATSAPP_DISPLAY = "976 283 856";
/** Formato internacional legible. */
export const WHATSAPP_INTERNATIONAL = "+51 976 283 856";

/** Titular legal de la tienda. PENDIENTE: completar ambos campos y se muestran en /privacidad y en el pie. */
export const LEGAL_ENTITY: { name: string; ruc: string } = { name: "", ruc: "" };

/** Enlace de WhatsApp a la tienda (o al número indicado, p. ej. el de un vendedor), opcionalmente con un mensaje inicial. */
export function whatsappUrl(text?: string, phone?: string | null) {
  const target = String(phone || "").replace(/\D/g, "") || WHATSAPP_NUMBER;
  return `https://wa.me/${target}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/**
 * Textos de la portada. El eslogan está sujeto a revisión legal y marcaria:
 * cambiarlo aquí basta. Cada línea se muestra en su propia fila; `accent`
 * indica qué línea va en el azul de la marca.
 */
export const HERO_COPY = {
  slogan: [
    { text: "Más Apple,", accent: false },
    { text: "menos gasto.", accent: true },
  ],
  /** Segunda línea del H1 de la portada, también durante las campañas: dice qué se vende y dónde. */
  descriptor: "MacBook, iPhone y iPad a buen precio en Lima",
  location: "Almacén en Surco, Lima",
  description: "MacBook, iPhone, iPad y más. Nuevos, open box y usados, con fotos reales y la información de cada equipo.",
} as const;

export const GENERAL_WHATSAPP_MESSAGE = "Hola, quisiera consultar por los equipos disponibles en Macsomenos.";
/**
 * Vendedor externo dueño del producto; null/ausente = producto de Macsomenos.
 * whatsapp vacío = la consulta va al WhatsApp de Macsomenos. pickup: punto de recojo gratis del vendedor (vacío = no ofrece).
 */
export type SellerContact = { whatsapp: string; message?: string | null; pickup?: string | null };
export type WhatsAppProduct = { title: string; sku?: string; slug: string; price: number; variant?: string; condition?: string; seller?: SellerContact | null };

export function productUrl(slug: string) {
  return `https://www.macsomenos.com/product/${encodeURIComponent(slug)}`;
}

/**
 * Mensaje de consulta de un producto. Si su vendedor configuró una plantilla, se usa con {producto}, {sku}, {precio} y {enlace}.
 * priceWithIgv (nueva presentación de precios): {precio} es el total con IGV, el mismo importe principal que ve el cliente.
 */
export function productWhatsAppMessage(product: WhatsAppProduct, sellerOverride?: SellerContact | null, options: { priceWithIgv?: boolean } = {}) {
  const { title, sku, slug, variant, condition, price } = product;
  const template = String((sellerOverride ?? product.seller)?.message || "").trim();
  if (template) {
    const values: Record<string, string> = {
      producto: [title, variant].filter(Boolean).join(" · "),
      sku: sku ? publicSku(sku) : "",
      precio: Number(price) > 0
        ? options.priceWithIgv
          ? `${formatSoles(totalWithIgv(Number(price)))} con IGV`
          : `S/ ${Number(price).toLocaleString("es-PE", { maximumFractionDigits: 2 })}`
        : "",
      enlace: productUrl(slug),
    };
    return template.replace(/\{(producto|sku|precio|enlace)\}/gi, (_, key: string) => values[key.toLowerCase()] || "");
  }
  return ["Hola, estoy interesado en este equipo:", "", title, variant ? `Configuración: ${variant}` : "", condition ? `Condición: ${condition}` : "", sku ? `SKU: ${publicSku(sku)}` : "", productUrl(slug), "", "¿Sigue disponible?"].join("\n").replace(/\n{3,}/g, "\n\n");
}
