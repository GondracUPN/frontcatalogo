// Textos SEO de las páginas de categoría (/c/[category]). Se apoyan solo en
// hechos publicados en Preguntas frecuentes: fotos reales, batería registrada,
// precios con IGV, recojo gratis en Surco y contraentrega en Lima.

export type CategorySeo = { title: string; h1: string; description: string; intro: string };

const SHARED = "Cada ficha muestra fotos reales de la unidad, su condición y el precio total con IGV. Recojo gratis en Surco o contraentrega en centros comerciales de Lima.";

/** No va en accesorios: también hay de otras marcas. */
const SEALED = "Los equipos Apple nuevos y sellados tienen 1 año de garantía.";

const CATEGORY_SEO: Record<string, CategorySeo> = {
  macbook: {
    h1: "MacBook nuevas, Open Box y usadas en Lima",
    title: "MacBook usadas, Open Box y nuevas en Lima, Perú",
    description: "MacBook Air y Pro usadas, Open Box y selladas con 1 año de garantía en Lima. Fotos reales, batería y ciclos registrados, precio con IGV y recojo en Surco.",
    intro: `MacBook Air y MacBook Pro nuevas, Open Box y usadas en Lima. Revisamos cada MacBook con la herramienta de diagnóstico de Apple y registramos la salud de la batería y los ciclos. ${SEALED} ${SHARED}`,
  },
  macmini: {
    h1: "Mac mini nuevos, Open Box y usados en Lima",
    title: "Mac mini usados, Open Box y nuevos en Lima, Perú",
    description: "Mac mini nuevos, Open Box y usados en Lima. Fotos reales, configuración detallada y precio con IGV. Recojo en Surco o contraentrega en Lima.",
    intro: `Mac mini nuevos, Open Box y usados en Lima, con su procesador, memoria y almacenamiento detallados. ${SEALED} ${SHARED}`,
  },
  imac: {
    h1: "iMac nuevos, Open Box y usados en Lima",
    title: "iMac usados, Open Box y nuevos en Lima, Perú",
    description: "iMac nuevos, Open Box y usados en Lima. Fotos reales, configuración detallada y precio con IGV. Recojo en Surco o contraentrega en Lima.",
    intro: `iMac nuevos, Open Box y usados en Lima, con su configuración detallada. ${SEALED} ${SHARED}`,
  },
  ipad: {
    h1: "iPad nuevos, Open Box y usados en Lima",
    title: "iPad usados, Open Box y nuevos en Lima, Perú",
    description: "iPad, iPad Air, iPad Pro y iPad mini usados, Open Box y sellados con 1 año de garantía en Lima. Fotos reales, batería registrada y precio con IGV.",
    intro: `iPad, iPad Air, iPad Pro y iPad mini nuevos, Open Box y usados en Lima. En los usados y Open Box se indica la salud de la batería. ${SEALED} ${SHARED}`,
  },
  iphone: {
    h1: "iPhone nuevos, Open Box y usados en Lima",
    title: "iPhone usados, Open Box y nuevos en Lima, Perú",
    description: "iPhone usados, Open Box y sellados con 1 año de garantía en Lima. Fotos reales, salud de batería, precio con IGV y recojo en Surco.",
    intro: `iPhone nuevos, Open Box y usados en Lima, con su almacenamiento, color, tipo de SIM y salud de la batería indicados en cada ficha. ${SEALED} ${SHARED}`,
  },
  watch: {
    h1: "Apple Watch nuevos, Open Box y usados en Lima",
    title: "Apple Watch usados, Open Box y nuevos en Lima, Perú",
    description: "Apple Watch Series, SE y Ultra usados, Open Box y sellados con 1 año de garantía en Lima. Fotos reales, tamaño, conectividad y precio con IGV.",
    intro: `Apple Watch Series, SE y Ultra nuevos, Open Box y usados en Lima, con su tamaño y conectividad (GPS o GPS + Cellular). ${SEALED} ${SHARED}`,
  },
  airpods: {
    h1: "AirPods nuevos, Open Box y usados en Lima",
    title: "AirPods usados, Open Box y nuevos en Lima, Perú",
    description: "AirPods, AirPods Pro y AirPods Max nuevos, Open Box y usados en Lima. Fotos reales y precio con IGV.",
    intro: `AirPods, AirPods Pro y AirPods Max nuevos, Open Box y usados en Lima. ${SEALED} ${SHARED}`,
  },
  otros: {
    h1: "Mac mini, iMac, AirPods y más en Lima",
    title: "Mac mini, iMac, AirPods y más en Lima, Perú",
    description: "Mac mini, iMac, AirPods y otros equipos Apple nuevos, Open Box y usados en Lima. Fotos reales y precio con IGV.",
    intro: `Mac mini, iMac, AirPods y otros equipos Apple nuevos, Open Box y usados en Lima. ${SEALED} ${SHARED}`,
  },
  accesorios: {
    h1: "Accesorios para iPad, Mac y iPhone en Lima",
    title: "Accesorios para iPad, Mac y iPhone en Lima, Perú",
    description: "Teclados, fundas, Apple Pencil y accesorios para iPad, Mac y iPhone en Lima. Fotos reales y precio con IGV.",
    intro: `Teclados, fundas, Apple Pencil y otros accesorios para iPad, Mac y iPhone. ${SHARED}`,
  },
};

export function categorySeo(category: string, fallbackTitle: string): CategorySeo {
  return CATEGORY_SEO[category] || {
    title: `${fallbackTitle} en Lima, Perú`,
    h1: `${fallbackTitle} en Lima`,
    description: `${fallbackTitle} en Lima. Fotos reales, condición y precio con IGV.`,
    intro: SHARED,
  };
}
