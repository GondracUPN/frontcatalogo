// Datos de los listados (categorías, búsqueda y ofertas) antes de pasarlos al
// navegador. CategoryBrowser es un componente cliente: todo lo que recibe se
// serializa dos veces en la página (HTML y carga RSC). Las tarjetas usan una
// sola foto y solo cuentan las fotos del estado estético, así que se envía la
// primera foto y el conteo, no las URL de toda la galería.

import { catalogPrice, totalWithIgv } from "./catalog-price";

type Row = Record<string, any>;

/** Título sin restos de escritura: «11 pulgadas”» → «11 pulgadas», espacios dobles. No toca «24"» ni «11”». */
export function cleanTitle(title: unknown) {
  return String(title ?? "").replace(/(pulgadas?)\s*["”″]+/gi, "$1").replace(/\s{2,}/g, " ").trim();
}

/** Fila pública con el título limpio. Solo cambia lo que se muestra, nunca lo guardado. */
export function withCleanTitles<T extends Row | null | undefined>(row: T): T {
  if (!row) return row;
  const fix = (part: any) => (part && typeof part.title === "string" ? { ...part, title: cleanTitle(part.title) } : part);
  return { ...fix(row), ...("product" in row ? { product: fix(row.product) } : {}), ...("staged" in row ? { staged: fix(row.staged) } : {}) };
}

/** Nada vendido, reservado o sin stock aparece en un listado público. */
export function isListed(row: Row) {
  return row?.product?.status !== "sold" && row?.staged?.status !== "sold" && row?.availability !== "sold" && row?.availability !== "reserved" && Number(row?.product?.stock ?? row?.staged?.stock ?? 1) > 0;
}

/** Orden «Recomendados»: primero las rebajas reales; el resto conserva el orden recibido. */
export function promoRank(item: { saleType?: unknown; compareAt?: unknown; price?: unknown }) {
  const compareAt = Number(item.compareAt || 0);
  const price = Number(item.price || 0);
  return String(item.saleType || "").toUpperCase() === "PROMOCION" || (compareAt > price && price > 0) ? 1 : 0;
}

/** Filas en el mismo orden en que el listado se muestra al abrir la página. */
export function defaultListing(rows: Row[]) {
  return rows.filter(isListed).map((row) => ({ row, rank: promoRank(catalogPrice(row)) })).sort((a, b) => b.rank - a.rank).map(({ row }) => row);
}

const rowTitle = (row: Row) => String(row?.product?.title || row?.staged?.title || row?.slug || "");

/** ItemList con las fichas visibles del listado. null si no hay ninguna. */
export function itemListJsonLd(rows: Row[], name: string) {
  const listed = defaultListing(rows).filter((row) => row.slug);
  if (!listed.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: listed.length,
    itemListElement: listed.map((row, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `https://www.macsomenos.com/product/${encodeURIComponent(String(row.slug))}`,
      name: rowTitle(row),
    })),
  };
}

/** Cuántas unidades se pueden comprar hoy y cuál es la de menor total con IGV (sin preventas). */
export function listingSummary(rows: Row[]) {
  const ready = rows.filter(isListed).map((row) => ({ row, ...catalogPrice(row) })).filter((entry) => entry.saleType !== "PREVENTA" && entry.price > 0);
  if (!ready.length) return null;
  const cheapest = ready.reduce((min, entry) => (entry.price < min.price ? entry : min));
  return { count: ready.length, minTotal: totalWithIgv(cheapest.price), slug: String(cheapest.row.slug), title: rowTitle(cheapest.row) };
}

function parseNotes(notes: unknown): Record<string, any> {
  if (!notes) return {};
  if (typeof notes === "string") {
    try {
      const parsed = JSON.parse(notes);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof notes === "object" ? (notes as Record<string, any>) : {};
}

function textList(value: unknown) {
  return Array.isArray(value) ? value.map((entry) => String(entry || "").trim()).filter(Boolean) : [];
}

/**
 * Fila para tarjetas y filtros. Conserva todos los campos de texto (filtros,
 * búsqueda, precio y especificaciones) y reemplaza:
 * - `images` por su primera foto (o la primera de la ficha staged);
 * - las listas de fotos del estado estético por marcadores cortos, uno por
 *   foto distinta, para que `catalogFacts` siga contando lo mismo.
 */
export function listingRow(row: Row): Row {
  const staged = row?.staged || null;
  const firstImage = textList(row?.images)[0] || textList(staged?.images)[0] || "";
  const notes = parseNotes(staged?.notes);
  const specs = notes?.specs || notes;
  const detail = specs?.detalle || notes?.detalle || {};
  const detailPhotos = Array.from(new Set([
    ...textList(notes?.detailImages),
    ...textList(notes?.detailPhotos),
    ...textList(detail?.detailImages),
  ]));

  const slimNotes: Record<string, any> = { ...notes, detailImages: detailPhotos.map((_, index) => `detalle-${index + 1}`) };
  delete slimNotes.detailPhotos;
  const slimDetail = (value: any) => {
    if (!value || typeof value !== "object" || !("detailImages" in value)) return value;
    const rest = { ...value };
    delete rest.detailImages;
    return rest;
  };
  if (slimNotes.detalle) slimNotes.detalle = slimDetail(slimNotes.detalle);
  if (slimNotes.specs && typeof slimNotes.specs === "object") slimNotes.specs = { ...slimNotes.specs, detalle: slimDetail(slimNotes.specs.detalle) };

  return {
    ...row,
    images: firstImage ? [firstImage] : [],
    staged: staged ? { ...staged, images: undefined, notes: slimNotes } : staged,
  };
}

export function listingRows(rows: Row[] | null | undefined) {
  return Array.isArray(rows) ? rows.map(listingRow) : [];
}

/**
 * En una regeneración ISR, lanzar el error conserva la última versión buena de
 * la página. Mostrar «catálogo no disponible» la reemplazaría durante 5 minutos
 * por un fallo momentáneo de la API. Solo en el build se muestra el aviso, para
 * no bloquear el despliegue si la API no está accesible.
 */
export function isBuildPhase() {
  return process.env.NEXT_PHASE === "phase-production-build";
}
