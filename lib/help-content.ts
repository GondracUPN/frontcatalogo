// Condiciones de compra de Macsomenos y preguntas frecuentes.
//
// Fuente única: la ficha de producto (PurchaseInformation), la portada y la
// página /preguntas-frecuentes leen de aquí, así una condición no puede decir
// cosas distintas en cada sitio. Son las condiciones ya publicadas por la
// tienda; no añadir reglas nuevas sin confirmación comercial.
import { HOME_DISTRICTS_TEXT, MALL_RATES_TEXT } from "./delivery-options";
import { CONDITION_INFO } from "./catalog-display";

export const WAREHOUSE_ADDRESS = "Jr. Ganimedes 245, Surco";

export const PURCHASE_STEPS = [
  "Selecciona el equipo.",
  "Envía una solicitud sin pago.",
  "Macsomenos confirma la disponibilidad por WhatsApp.",
  "Se coordinan el pago y la entrega o recojo.",
] as const;

export const MACSOMENOS_WARRANTY =
  "Durante 6 meses cubre únicamente que el equipo no sea bloqueado por una cuenta de iCloud ajena.";

/** Garantía de los equipos nuevos: la registra cada ficha como «1 año de garantía». */
export const SEALED_WARRANTY = "Los equipos Apple nuevos y sellados tienen 1 año de garantía limitada de Apple.";

export function warrantyExclusion(category = "") {
  return `No cubre bloqueos ocasionados por la cuenta o las credenciales del propio comprador, como olvidar su contraseña${category === "macbook" ? ", ni problemas relacionados con FileVault" : ""}.`;
}

export const MACBOOK_INSPECTION = [
  "Limpiamos el equipo con alcohol isopropílico y retiramos stickers, suciedad y polvo del teclado, la pantalla y la carcasa externa.",
  "Para comprobar el estado interno utilizamos la herramienta de diagnóstico de Apple.",
] as const;

export const PAYMENT_METHODS = [
  "Aceptamos transferencias a BCP, Interbank y BBVA.",
  "También aceptamos tarjeta de crédito con una comisión de 4%. La comisión se coordina antes del pago y no está incluida automáticamente en los precios mostrados.",
] as const;

export const WAREHOUSE_MAP_URL = "https://maps.app.goo.gl/ttGMLJEKx4LEwNet6";

export const DELIVERY_RULES: { label?: string; text: string }[] = [
  { label: "Recojo en almacén:", text: `siempre gratis, en nuestro almacén de ${WAREHOUSE_ADDRESS}.` },
  { label: "Entrega en centros comerciales:", text: `puedes recibir tu equipo, previa coordinación, en ${MALL_RATES_TEXT}. En otros puntos el costo es por calcular. Es contraentrega: no pagas ningún adelanto y pagas el equipo al recibirlo.` },
  { label: "Envío por Shalom:", text: "se realiza previo pago total del equipo. Coordinamos la agencia de destino y el costo del envío por WhatsApp según tu ciudad y distrito." },
];

export const RETURNS_POLICY =
  "No se aceptan devoluciones después de que el comprador prueba completamente el equipo y confirma su conformidad. Cualquier observación debe comunicarse durante esa revisión.";

export type FaqTopic = { id: string; label: string };

export const FAQ_TOPICS: FaqTopic[] = [
  { id: "compra", label: "Compra y solicitudes" },
  { id: "estado", label: "Estado de los equipos" },
  { id: "bateria", label: "Batería y ciclos" },
  { id: "garantia", label: "Garantías" },
  { id: "precios", label: "Precios, IGV y comprobantes" },
  { id: "pagos", label: "Métodos de pago" },
  { id: "entrega", label: "Envíos y entregas" },
  { id: "disponibilidad", label: "Disponibilidad y próximos ingresos" },
];

export type FaqItem = {
  id: string;
  topic: string;
  question: string;
  /** Párrafos de la respuesta. */
  answer: string[];
  link?: { href: string; label: string };
};

const conditionAnswer = CONDITION_INFO.map((info) => `${info.label}: ${info.description}`);

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "donde-comprar-macbook",
    topic: "compra",
    question: "¿Dónde comprar una MacBook a buen precio en Lima?",
    answer: [
      "En Macsomenos puedes comparar las MacBook nuevas, Open Box y usadas disponibles. Cada ficha muestra el precio con IGV, la memoria, el almacenamiento, la condición y fotos reales. El recojo es gratis en nuestro almacén de Surco.",
      "Si nos dices tu presupuesto y para qué la usarás, te ayudamos a elegir por WhatsApp.",
    ],
    link: { href: "/guias/que-macbook-comprar", label: "Ver MacBook según tu presupuesto" },
  },
  {
    id: "revisar-usada",
    topic: "estado",
    question: "¿Qué reviso antes de comprar una MacBook usada?",
    answer: [
      "Que no esté vinculada a la cuenta de otra persona, la salud y los ciclos de la batería, la pantalla, el teclado, los puertos y los accesorios que incluye.",
      "En nuestras fichas verás la batería registrada y las fotos de los detalles estéticos. Puedes pedir más fotos por WhatsApp.",
    ],
    link: { href: "/guias/revisar-macbook-usada", label: "Ver la guía paso a paso" },
  },
  {
    id: "como-comprar",
    topic: "compra",
    question: "¿Cómo solicito un equipo?",
    answer: [
      "Puedes consultar directamente desde «Consultar por WhatsApp» en la tarjeta o la ficha. Si prefieres solicitar uno o varios equipos, agrégalos al carrito y envía tu solicitud. Coordinamos la disponibilidad, el pago y la entrega por WhatsApp.",
      ...PURCHASE_STEPS.map((step, index) => `${index + 1}. ${step}`),
    ],
  },
  {
    id: "solicitud-sin-pago",
    topic: "compra",
    question: "¿Enviar la solicitud significa que ya pagué?",
    answer: [
      "No. Agregar al carrito y enviar la solicitud no realiza ningún pago. Primero confirmamos contigo por WhatsApp que el equipo siga disponible y después se coordinan el pago y la entrega o el recojo.",
    ],
  },
  {
    id: "mas-fotos",
    topic: "compra",
    question: "¿Puedo pedir más fotos o hacer una consulta sobre un equipo?",
    answer: [
      "Sí. Desde la ficha usa «Consultar por WhatsApp»: el mensaje incluye el equipo y su código para que te respondamos sobre esa unidad.",
    ],
    link: { href: "/contact", label: "Ver contacto" },
  },
  {
    id: "estados",
    topic: "estado",
    question: "¿Qué diferencia hay entre nuevo, open box y usado?",
    answer: conditionAnswer,
  },
  {
    id: "fotos-reales",
    topic: "estado",
    question: "¿Dónde veo el estado real del equipo?",
    answer: [
      "En la ficha: la condición, la batería, los accesorios que incluye y las fotografías de los detalles estéticos registrados. Puedes ampliar cada foto para revisarla de cerca.",
      "En equipos en camino (preventa) las fotos son referenciales hasta que llegue la unidad.",
    ],
  },
  {
    id: "accesorios",
    topic: "estado",
    question: "¿Cómo sé qué accesorios incluye?",
    answer: ["Cada ficha indica lo que incluye esa unidad, por ejemplo caja, cargador (cubo) o cable. Dos equipos del mismo modelo pueden incluir accesorios distintos."],
  },
  {
    id: "inspeccion",
    topic: "estado",
    question: "¿Cómo revisan las MacBook?",
    answer: [...MACBOOK_INSPECTION],
  },
  {
    id: "bateria",
    topic: "bateria",
    question: "¿Dónde veo la salud de la batería y los ciclos?",
    answer: [
      "En los equipos usados y open box la ficha muestra la salud de la batería y, cuando está registrado, el número de ciclos. Si un dato no aparece, pregúntanos antes de solicitar el equipo.",
    ],
  },
  {
    id: "garantia-macsomenos",
    topic: "garantia",
    question: "¿Qué garantía tienen los equipos?",
    answer: [SEALED_WARRANTY, `En los usados y Open Box, la garantía es de Macsomenos: ${MACSOMENOS_WARRANTY.charAt(0).toLowerCase()}${MACSOMENOS_WARRANTY.slice(1)}`, warrantyExclusion(), "En MacBook tampoco cubre problemas relacionados con FileVault."],
  },
  {
    id: "garantia-apple",
    topic: "garantia",
    question: "¿El equipo tiene garantía de Apple?",
    answer: ["Sí, en los equipos Apple nuevos y sellados: 1 año. En los usados y Open Box depende de cada unidad: si conserva la garantía de Apple, su ficha lo indica con la fecha de vencimiento."],
  },
  {
    id: "devoluciones",
    topic: "garantia",
    question: "¿Puedo devolver un equipo?",
    answer: [RETURNS_POLICY],
  },
  {
    id: "igv",
    topic: "precios",
    question: "¿El precio incluye IGV?",
    answer: [
      "Cada equipo muestra su precio sin IGV y, más grande, el total con IGV (18%), que es el precio del equipo. La entrega a un punto con costo y la comisión por pago con tarjeta se confirman contigo antes del pago.",
    ],
  },
  {
    id: "descuentos",
    topic: "precios",
    question: "¿Cuándo aparece un precio rebajado?",
    answer: ["Solo cuando el equipo tiene una promoción activa: verás el precio anterior tachado y el ahorro. Encuentra todos en Ofertas."],
    link: { href: "/ofertas", label: "Ver ofertas" },
  },
  {
    id: "comprobante",
    topic: "precios",
    question: "¿Entregan boleta o factura?",
    answer: ["Indícanos por WhatsApp el comprobante que necesitas antes de pagar y te confirmamos cómo se emitirá para tu compra."],
  },
  {
    id: "pagos",
    topic: "pagos",
    question: "¿Qué métodos de pago aceptan?",
    answer: [...PAYMENT_METHODS],
  },
  {
    id: "pago-web",
    topic: "pagos",
    question: "¿Puedo pagar en la web?",
    answer: ["No. La web solo recibe tu solicitud. El pago se coordina por WhatsApp después de confirmar la disponibilidad."],
  },
  {
    id: "recojo",
    topic: "entrega",
    question: "¿Dónde recojo mi equipo?",
    answer: [`En nuestro almacén de ${WAREHOUSE_ADDRESS}. El recojo siempre es gratis; coordina el horario por WhatsApp.`],
    link: { href: WAREHOUSE_MAP_URL, label: "Ver ubicación en Google Maps" },
  },
  {
    id: "entregas",
    topic: "entrega",
    question: "¿Hacen entregas en centros comerciales de Lima?",
    answer: DELIVERY_RULES.map((rule) => (rule.label ? `${rule.label} ${rule.text}` : rule.text)),
  },
  {
    id: "disponible",
    topic: "disponibilidad",
    question: "¿Cómo sé si un equipo sigue disponible?",
    answer: ["Cada ficha muestra si está disponible, en camino o vendido. Antes de coordinar el pago confirmamos que siga libre."],
  },
  {
    id: "en-camino",
    topic: "disponibilidad",
    question: "¿Qué pasa con un equipo en camino?",
    answer: [
      "Son equipos en preventa que se pueden separar antes de su llegada. La fecha de llegada es estimada; si la fecha publicada ya pasó, pídenos una actualización antes de solicitarlo.",
      "Consulta las condiciones de separación y reserva antes de enviar la solicitud.",
    ],
    link: { href: "/proximos", label: "Ver próximos ingresos" },
  },
];

/** Preguntas que se muestran en la portada, en este orden. */
export const HOME_FAQ_IDS = ["como-comprar", "fotos-reales", "igv", "pagos", "recojo", "entregas", "garantia-macsomenos"] as const;

// ---------------------------------------------------------------------------
// «Experiencia de compra y SEO»: variantes que solo se usan con su interruptor.
// Sin interruptores activos, todo lo anterior queda exactamente igual.

type HelpFlags = { pricing?: boolean; delivery?: boolean };

/** Condiciones de entrega oficiales (con «Información ampliada de entregas»). */
export const DELIVERY_RULES_EXTENDED: { label?: string; text: string }[] = [
  { label: "Recojo en almacén:", text: "gratis, en nuestro almacén de Jr. Ganimedes 245, Santiago de Surco, previa coordinación por WhatsApp." },
  { label: "Delivery a domicilio en Lima:", text: `solo en ${HOME_DISTRICTS_TEXT}. El costo se calcula según tu dirección y se confirma antes. Pagas el equipo contraentrega, al recibirlo.` },
  { label: "Centros comerciales de Lima:", text: `entrega previa coordinación en ${MALL_RATES_TEXT}. En otros puntos el costo es por calcular. Pago contraentrega, sin adelanto.` },
  { label: "Otros departamentos:", text: "envíos por Shalom con el pago total previo del equipo; no se realizan contraentrega. Coordinamos la agencia de destino y el costo del envío." },
];

export function deliveryRulesFor(flags: HelpFlags = {}) {
  return flags.delivery ? DELIVERY_RULES_EXTENDED : DELIVERY_RULES;
}

const DELIVERY_FAQ: FaqItem[] = [
  {
    id: "recojo",
    topic: "entrega",
    question: "¿Puedo recoger mi compra en Surco?",
    answer: ["Sí. El recojo es gratis en nuestro almacén de Jr. Ganimedes 245, Santiago de Surco, Lima. Coordina el horario por WhatsApp antes de venir."],
    link: { href: WAREHOUSE_MAP_URL, label: "Ver ubicación en Google Maps" },
  },
  {
    id: "domicilio-lima",
    topic: "entrega",
    question: "¿Hacen delivery a domicilio en Lima con pago contraentrega?",
    answer: [`Sí, solo en ${HOME_DISTRICTS_TEXT}. El costo se calcula según tu dirección: te lo confirmamos antes de coordinar la entrega y pagas el equipo al recibirlo.`],
  },
  {
    id: "entregas",
    topic: "entrega",
    question: "¿Puedo recibirlo en un centro comercial de Lima?",
    answer: [`Sí, previa coordinación. Costo de la entrega: ${MALL_RATES_TEXT}.`, "En otros puntos de Lima el costo es por calcular. Pagas el equipo al recibirlo, sin adelanto."],
  },
  {
    id: "otros-departamentos",
    topic: "entrega",
    question: "¿Envían a otros departamentos del Perú?",
    answer: ["Sí, por Shalom. Debes pagar el total del equipo antes del despacho: estos envíos no son contraentrega. Indícanos tu ciudad y distrito para coordinar la agencia de destino y el costo del envío."],
  },
];

const IGV_FAQ_PRICING: FaqItem = {
  id: "igv",
  topic: "precios",
  question: "¿El precio incluye IGV?",
  answer: [
    "Sí. El importe principal de cada equipo es el total con IGV (18%). Debajo verás el precio sin IGV como dato informativo. La entrega con costo y la comisión por pago con tarjeta se confirman contigo antes del pago.",
  ],
};

/** Preguntas frecuentes según las mejoras activas (el marcado FAQPage usa la misma lista). */
export function faqItemsFor(flags: HelpFlags = {}): FaqItem[] {
  let items = FAQ_ITEMS.map((item) => (flags.pricing && item.id === "igv" ? IGV_FAQ_PRICING : item));
  if (flags.delivery) {
    const firstDelivery = items.findIndex((item) => item.topic === "entrega");
    const rest = items.filter((item) => item.topic !== "entrega");
    items = [...rest.slice(0, firstDelivery), ...DELIVERY_FAQ, ...rest.slice(firstDelivery)];
  }
  return items;
}

/** Preguntas de la portada según las mejoras activas. */
export function homeFaqIdsFor(flags: HelpFlags = {}): readonly string[] {
  return flags.delivery
    ? ["como-comprar", "fotos-reales", "igv", "recojo", "domicilio-lima", "otros-departamentos", "garantia-macsomenos"]
    : HOME_FAQ_IDS;
}
