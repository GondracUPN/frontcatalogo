// «Configuración > Experiencia de compra y SEO»: cuatro mejoras independientes
// que el administrador activa sin tocar código. Todas empiezan desactivadas y,
// si la configuración no se puede leer, se usa la presentación anterior.
// Funciones puras: se usan en el servidor, en el navegador y en las pruebas.

export const EXPERIENCE_FLAG_KEYS = ["pricing", "delivery", "home", "productPages"] as const;
export type ExperienceFlagKey = (typeof EXPERIENCE_FLAG_KEYS)[number];
export type ExperienceFlags = Record<ExperienceFlagKey, boolean>;

export const DEFAULT_EXPERIENCE: ExperienceFlags = { pricing: false, delivery: false, home: false, productPages: false };
export const ALL_EXPERIENCE: ExperienceFlags = { pricing: true, delivery: true, home: true, productPages: true };

/** Etiqueta de caché: guardar la configuración regenera todas las páginas públicas. */
export const EXPERIENCE_TAG = "site-experience";
/** Cookie (solo con Draft Mode del administrador) con las mejoras de la vista previa. */
export const EXPERIENCE_PREVIEW_COOKIE = "ms_exp_preview";

export const EXPERIENCE_LABELS: Record<ExperienceFlagKey, { title: string; description: string }> = {
  pricing: {
    title: "Nueva presentación de precios",
    description: "El precio con IGV pasa a ser el importe principal; el precio sin IGV queda como dato secundario. Ahorros y filtros de presupuesto con IGV.",
  },
  delivery: {
    title: "Información ampliada de entregas",
    description: "Bloque de opciones de entrega en fichas, carrito, contacto y preguntas frecuentes, con botón «Cotizar entrega» por WhatsApp.",
  },
  home: {
    title: "Nueva portada comercial",
    description: "Título y textos SEO, «MacBook a buen precio», búsqueda por presupuesto con IGV y beneficios de comprar en Macsomenos.",
  },
  productPages: {
    title: "Fichas de producto optimizadas",
    description: "Títulos y descripciones generados con los datos reales, «¿Para quién es recomendable?», preguntas frecuentes de la unidad y datos estructurados revisados.",
  },
};

/** Acepta solo booleanos verdaderos; cualquier otro valor cuenta como desactivado. */
export function normalizeExperience(raw: unknown): ExperienceFlags {
  const value = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const flags = { ...DEFAULT_EXPERIENCE };
  for (const key of EXPERIENCE_FLAG_KEYS) flags[key] = value[key] === true;
  return flags;
}

/** Código corto para analítica y para la cookie de vista previa: «p1d0h1f0». */
export function experienceCode(flags: ExperienceFlags) {
  return `p${flags.pricing ? 1 : 0}d${flags.delivery ? 1 : 0}h${flags.home ? 1 : 0}f${flags.productPages ? 1 : 0}`;
}

export function parseExperienceCode(code: unknown): ExperienceFlags | null {
  const match = /^p([01])d([01])h([01])f([01])$/.exec(String(code || ""));
  if (!match) return null;
  return { pricing: match[1] === "1", delivery: match[2] === "1", home: match[3] === "1", productPages: match[4] === "1" };
}

/** Las 16 combinaciones posibles de los cuatro interruptores (pruebas). */
export function allExperienceCombinations(): ExperienceFlags[] {
  return Array.from({ length: 16 }, (_, index) => ({
    pricing: Boolean(index & 1),
    delivery: Boolean(index & 2),
    home: Boolean(index & 4),
    productPages: Boolean(index & 8),
  }));
}
