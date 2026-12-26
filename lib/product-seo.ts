// «Fichas de producto optimizadas»: títulos, descripciones, recomendaciones,
// preguntas frecuentes y datos estructurados generados SOLO con datos reales de
// la unidad. Plantillas controladas: sin IA, sin rendimientos, autonomía, años
// de soporte ni capacidades que no consten. Si falta información, se omite.
import { MACSOMENOS_WARRANTY } from "./help-content";
import { HOME_DISTRICTS_TEXT, STORE_LOCATION } from "./delivery-options";
import { formatSoles, totalWithIgv } from "./catalog-price";

export const SITE_URL = "https://www.macsomenos.com";
export const STORE_ID = `${SITE_URL}/#store`;
export const BRAND_SUFFIX = " | MACSOMENOS";
const MAX_TITLE = 70; // sin la marca

export type ProductSeoInput = {
  /** Título publicado («MacBook Air M1 13″»). */
  title: string;
  /** Título armado de iPhone/Watch cuando existe (ya incluye capacidad y color). */
  builtTitle?: string;
  category: string;
  processor?: string;
  ram?: string;
  storage?: string;
  color?: string;
  /** Etiqueta de condición: «Nuevo», «Open Box», «Usado». */
  condition?: string;
  price: number;
  batteryHealth?: string | number | null;
  batteryCycles?: string | number | null;
  batteryApplies?: boolean;
  cyclesApply?: boolean;
  detailPhotoCount?: number;
  /** Vendedor externo (null = Macsomenos). */
  seller?: { pickup?: string | null } | null;
  availability?: string;
  isPreorder?: boolean;
  isAccessory?: boolean;
};

const FEMININE = new Set(["macbook"]);

function lower(value: unknown) {
  return String(value ?? "").toLowerCase();
}

/** «usada» para MacBook, «usado» para el resto; Open Box no cambia. */
export function conditionWord(condition: string | undefined, category: string) {
  const value = lower(condition);
  const feminine = FEMININE.has(category);
  if (value.includes("usad")) return feminine ? "usada" : "usado";
  if (value.includes("nuev")) return feminine ? "nueva" : "nuevo";
  if (value.includes("open")) return "Open Box";
  return "";
}

function includesToken(haystack: string, token: string) {
  const clean = lower(token).replace(/\s+/g, " ").trim();
  return clean ? lower(haystack).replace(/\s+/g, " ").includes(clean) : true;
}

function ramText(ram?: string) {
  const value = String(ram || "").trim();
  if (!value) return "";
  return `${value.replace(/\s*GB$/i, "")} GB RAM`;
}

function storageText(storage?: string) {
  return String(storage || "").replace(/(\d)(GB|TB)\b/i, "$1 $2").trim();
}

/**
 * Título SEO: modelo, configuración, color, condición y ubicación, sin repetir
 * lo que el título publicado ya dice. Se recorta quitando lo menos importante.
 * `distinction` es el dato que la separa de otra unidad igual (batería, ciclos…).
 */
export function productSeoTitle(input: ProductSeoInput, distinction = "") {
  const base = String(input.builtTitle || input.title || "Equipo Apple").trim();
  const extras: string[] = [];
  if (!input.builtTitle && !input.isAccessory) {
    const ram = ramText(input.ram);
    const storage = storageText(input.storage);
    if (ram && !includesToken(base, ram.replace(/ RAM$/, ""))) extras.push(ram);
    if (storage && !includesToken(base, storage)) extras.push(storage);
  }
  // Apple Watch: su título armado no incluye el color.
  if (!input.isAccessory && input.color && !includesToken(base, input.color)) extras.push(input.color);
  const condition = conditionWord(input.condition, input.category);
  const tail = [condition && !includesToken(base, condition) ? condition : "", input.seller ? "" : "en Lima"].filter(Boolean).join(" ");
  const compose = (parts: string[]) => [base, ...parts, tail].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  let parts = [...extras];
  let title = compose(parts);
  // Recorte progresivo: color, luego la palabra «RAM».
  if (title.length > MAX_TITLE && input.color) { parts = parts.filter((part) => part !== input.color); title = compose(parts); }
  if (title.length > MAX_TITLE) { parts = parts.map((part) => part.replace(/ RAM$/, "")); title = compose(parts); }
  if (distinction) title = / en Lima$/.test(title) ? title.replace(/ en Lima$/, `, ${distinction}, en Lima`) : `${title}, ${distinction}`;
  return `${title}${BRAND_SUFFIX}`;
}

/** Descripción con precio con IGV, batería y entrega, solo con datos existentes. */
export function productSeoDescription(input: ProductSeoInput) {
  const shownName = String(input.builtTitle || input.title).trim();
  const name = [shownName, input.color && !includesToken(shownName, input.color) ? input.color : ""].filter(Boolean).join(" ");
  const condition = conditionWord(input.condition, input.category);
  if (input.availability === "sold") {
    return `${name}${condition ? ` ${condition}` : ""}: esta unidad ya se vendió. Revisa en MACSOMENOS las alternativas disponibles con fotos reales y precios con IGV.`;
  }
  const sentences: string[] = [];
  sentences.push(`${name}${condition ? ` ${condition}` : ""}${input.price > 0 ? ` por ${formatSoles(totalWithIgv(input.price))} con IGV` : ""}.`);
  const health = String(input.batteryHealth ?? "").replace(/%$/, "").trim();
  const cycles = String(input.batteryCycles ?? "").trim();
  if (input.batteryApplies && health) {
    sentences.push(`Batería al ${health}%${input.cyclesApply && cycles ? ` y ${cycles} ciclos` : ""}.`);
  }
  if (input.isPreorder) sentences.push("Preventa: fotos referenciales hasta la llegada.");
  else sentences.push(input.detailPhotoCount ? "Revisa fotos reales y detalles estéticos." : "Revisa fotos reales y detalles.");
  if (!input.seller) sentences.push("Recojo en Surco.");
  else if (input.seller.pickup) sentences.push(`Recojo en ${String(input.seller.pickup).trim()}.`);
  return sentences.join(" ").replace(/\s+/g, " ").trim();
}

function chipOf(processor?: string, title?: string) {
  const source = `${processor || ""} ${title || ""}`;
  const match = source.match(/\bM([1-9])(?:\s*(Pro|Max|Ultra))?\b/i);
  if (!match) return null;
  return { generation: Number(match[1]), tier: (match[2] || "").toLowerCase() as "" | "pro" | "max" | "ultra", label: `M${match[1]}${match[2] ? ` ${match[2][0].toUpperCase()}${match[2].slice(1).toLowerCase()}` : ""}` };
}

function gb(value?: string | null) {
  const text = String(value || "").toUpperCase();
  const n = Number(text.match(/\d+(?:\.\d+)?/)?.[0] || 0);
  return /TB/.test(text) ? n * 1024 : n;
}

/**
 * «¿Para quién es recomendable este equipo?». Plantillas por tipo y memoria
 * registrada. Devuelve "" cuando no hay datos para una recomendación responsable
 * (procesadores Intel, accesorios, relojes u otros productos).
 */
export function recommendedFor(input: ProductSeoInput) {
  if (input.isAccessory || input.availability === "sold") return "";
  const ram = gb(input.ram);
  if (input.category === "macbook") {
    const chip = chipOf(input.processor, input.title);
    if (!chip || !ram) return "";
    const isPro = /\bpro\b/i.test(input.title);
    if (chip.tier === "pro" || chip.tier === "max") {
      return `Una opción para quienes buscan una MacBook Pro con chip ${chip.label} y ${ram} GB de memoria para trabajar con varias aplicaciones abiertas, archivos grandes y proyectos que requieren más memoria.`;
    }
    if (ram >= 16) {
      return `Una alternativa para estudiantes y profesionales que trabajan con varias aplicaciones y pestañas abiertas a la vez, documentos, navegación y videollamadas, con ${ram} GB de memoria${isPro ? " en formato MacBook Pro" : ""}.`;
    }
    return "Una alternativa para estudiantes, trabajo de oficina, navegación, videollamadas y tareas cotidianas que buscan una MacBook a un precio accesible.";
  }
  if (input.category === "ipad") {
    return "Una alternativa para clases, lectura, toma de notas, navegación, videollamadas y entretenimiento.";
  }
  if (input.category === "iphone") {
    const storage = gb(input.storage);
    if (!storage) return "";
    return storage >= 256
      ? `Una opción para quienes guardan muchas fotos, videos y aplicaciones en el teléfono, con ${storage >= 1024 ? `${storage / 1024} TB` : `${storage} GB`} de almacenamiento.`
      : "Una opción para el uso diario: mensajería, redes sociales, fotos, videollamadas y navegación.";
  }
  return "";
}

const NOUNS: Record<string, { this: string; it: string; receive: string }> = {
  macbook: { this: "esta MacBook", it: "recogerla", receive: "recibirla" },
  iphone: { this: "este iPhone", it: "recogerlo", receive: "recibirlo" },
  ipad: { this: "este iPad", it: "recogerlo", receive: "recibirlo" },
  watch: { this: "este Apple Watch", it: "recogerlo", receive: "recibirlo" },
};

export type ProductFaqInput = ProductSeoInput & {
  accessoriesText?: string;
  warrantyText?: string;
  hasAppleWarranty?: boolean;
  usedUnit?: boolean;
};

export type FaqEntry = { question: string; answer: string };

/** Preguntas de la ficha, adaptadas al tipo de producto y solo con datos suficientes. */
export function productFaq(input: ProductFaqInput): FaqEntry[] {
  const noun = NOUNS[input.category] || { this: input.isAccessory ? "este producto" : "este equipo", it: "recogerlo", receive: "recibirlo" };
  const out: FaqEntry[] = [];
  const available = input.availability !== "sold" && input.availability !== "reserved";
  if (available && input.price > 0) {
    out.push({ question: `¿Cuánto cuesta ${noun.this}?`, answer: `Cuesta ${formatSoles(totalWithIgv(input.price))} con IGV (${formatSoles(input.price)} sin IGV). La entrega con costo y la comisión por pago con tarjeta se confirman antes del pago.` });
  }
  const health = String(input.batteryHealth ?? "").replace(/%$/, "").trim();
  const cycles = String(input.batteryCycles ?? "").trim();
  if (input.batteryApplies && health) out.push({ question: "¿Cuál es el estado de su batería?", answer: `La batería tiene una salud del ${health}%, según el registro de esta unidad.` });
  if (input.cyclesApply && cycles) out.push({ question: "¿Cuántos ciclos de carga tiene?", answer: `Tiene ${cycles} ciclos de carga registrados.` });
  if (input.usedUnit && !input.isPreorder) {
    out.push({ question: "¿Las fotografías corresponden a esta unidad?", answer: `Sí. Las fotos publicadas corresponden a esta unidad${input.detailPhotoCount ? `, incluidas ${input.detailPhotoCount} ${input.detailPhotoCount === 1 ? "foto" : "fotos"} de sus detalles estéticos` : ""}. Puedes pedir más fotos por WhatsApp.` });
  }
  if (input.accessoriesText) out.push({ question: "¿Qué accesorios incluye?", answer: input.accessoriesText });
  if (!input.seller) {
    out.push({ question: `¿Puedo ${noun.it} en Surco?`, answer: `Sí. El recojo es gratis en nuestro almacén de ${STORE_LOCATION.streetAddress}, ${STORE_LOCATION.district}, previa coordinación por WhatsApp.` });
    out.push({ question: `¿Puedo ${noun.receive} a domicilio?`, answer: `Sí, solo en ${HOME_DISTRICTS_TEXT}. Calculamos el costo según tu dirección, te lo confirmamos antes de coordinar y pagas el equipo al recibirlo.` });
    out.push({ question: "¿Realizan envíos a otros departamentos?", answer: "Sí, por Shalom, con el pago total previo del equipo; no se realizan contraentrega. Coordinamos la agencia de destino y el costo del envío." });
  } else {
    const pickup = String(input.seller.pickup || "").trim();
    if (pickup) out.push({ question: `¿Dónde puedo ${noun.it}?`, answer: `Recojo gratis en ${pickup}, previa coordinación con el vendedor.` });
    out.push({ question: "¿Cómo se coordina la entrega?", answer: "Este equipo es de otro vendedor: la entrega, su costo y la forma de pago se coordinan directamente con él por WhatsApp." });
  }
  if (!input.isAccessory) {
    const parts = [input.hasAppleWarranty && input.warrantyText ? `Conserva garantía de Apple: ${input.warrantyText}.` : "", !input.seller ? `Garantía de MACSOMENOS: ${MACSOMENOS_WARRANTY.charAt(0).toLowerCase()}${MACSOMENOS_WARRANTY.slice(1)}` : ""].filter(Boolean);
    if (parts.length) out.push({ question: "¿Qué garantía tiene este equipo?", answer: parts.join(" ") });
  }
  return out;
}

const OTHER_BRANDS = ["Logitech", "Beats", "Brydge", "Speck", "Rapoo", "Anker", "Belkin", "Samsung", "Baseus", "Ugreen", "Spigen", "ESR", "Satechi", "OtterBox", "JBL", "Sony", "Xiaomi", "Lenovo", "HP", "Dell", "SanDisk", "Kingston", "Razer", "Mophie", "Zagg", "Nomad", "Twelve South", "Native Union"];
const APPLE_DEVICES = /\b(apple|mac\s?book|imac|mac\s?mini|mac\s?studio|iphone|ipad|airpods|apple\s?watch|magic\s?(mouse|keyboard|trackpad)|apple\s?pencil|airtag|homepod)\b/i;
// En accesorios, «para MacBook» no indica la marca: solo cuenta un accesorio de Apple.
const APPLE_ACCESSORIES = /\b(apple|airpods|magic\s?(mouse|keyboard|trackpad)|apple\s?pencil|airtag|homepod)\b/i;

/**
 * Marca real: otra marca nombrada en el título tiene prioridad; equipos y
 * accesorios Apple llevan Apple; si no se puede saber, se omite.
 */
export function productBrand(title: string, category: string, isAccessory: boolean): string | null {
  const other = OTHER_BRANDS.find((brand) => new RegExp(`\\b${brand.replace(/\s+/g, "\\s*")}\\b`, "i").test(title));
  if (other) return other;
  if ((isAccessory ? APPLE_ACCESSORIES : APPLE_DEVICES).test(title)) return "Apple";
  if (!isAccessory && ["macbook", "iphone", "ipad", "watch", "macmini", "imac", "airpods"].includes(category)) return "Apple";
  return null;
}

export type ProductJsonLdInput = {
  name: string;
  url: string;
  images: string[];
  sku?: string;
  description?: string;
  brand: string | null;
  price: number;
  availability: string;
  conditionKey?: string | null;
  seller?: unknown | null;
};

/** Product + Offer coherentes con lo visible: precio con IGV, PEN, disponibilidad y vendedor reales. */
export function productJsonLd(input: ProductJsonLdInput) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    image: input.images,
    sku: input.sku || undefined,
    description: input.description || undefined,
    url: input.url,
    ...(input.brand ? { brand: { "@type": "Brand", name: input.brand } } : {}),
    ...(input.price > 0 ? {
      offers: {
        "@type": "Offer",
        url: input.url,
        price: totalWithIgv(input.price).toFixed(2),
        priceCurrency: "PEN",
        availability: input.availability === "sold" ? "https://schema.org/SoldOut"
          : input.availability === "reserved" ? "https://schema.org/OutOfStock"
          : input.availability === "preorder" ? "https://schema.org/PreOrder"
          : "https://schema.org/InStock",
        // Open Box y usados no se declaran como nuevos.
        // Si la ficha no muestra la condición, tampoco se declara.
        ...(input.conditionKey ? { itemCondition: input.conditionKey === "nuevo" ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition" } : {}),
        // Productos de otros vendedores: no se atribuyen a Macsomenos.
        ...(input.seller ? {} : { seller: { "@type": "Store", "@id": STORE_ID, name: "Macsomenos" } }),
        hasMerchantReturnPolicy: {
          "@type": "MerchantReturnPolicy",
          applicableCountry: "PE",
          returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
        },
      },
    } : {}),
  };
}

export function faqJsonLd(entries: FaqEntry[]) {
  if (!entries.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({ "@type": "Question", name: entry.question, acceptedAnswer: { "@type": "Answer", text: entry.answer } })),
  };
}
