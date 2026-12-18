// «Nueva portada comercial»: secciones calculadas con el inventario real.
// Funciones puras: se prueban sin servidor y no dependen de precios escritos a mano.
import { catalogFacts } from "./catalog-display";
import { catalogPrice, totalWithIgv } from "./catalog-price";

type Row = Record<string, any>;

/**
 * Rangos de presupuesto con IGV, sin solapamientos: cada total pertenece a un
 * único rango (mínimo exclusivo, máximo inclusivo). S/ 2,000.00 está en
 * «Hasta S/ 2,000»; S/ 2,000.01 en «De S/ 2,000 a S/ 3,000».
 */
export const BUDGET_RANGES = [
  { key: "hasta-2000", label: "Hasta S/ 2,000", min: null, max: 2000 },
  { key: "2000-3000", label: "De S/ 2,000 a S/ 3,000", min: 2000, max: 3000 },
  { key: "3000-4000", label: "De S/ 3,000 a S/ 4,000", min: 3000, max: 4000 },
  { key: "desde-4000", label: "Más de S/ 4,000", min: 4000, max: null },
] as const satisfies ReadonlyArray<{ key: string; label: string; min: number | null; max: number | null }>;

export type BudgetRange = (typeof BUDGET_RANGES)[number];

export function inBudgetRange(total: number, range: { min: number | null; max: number | null }) {
  return (range.min === null || total > range.min) && (range.max === null || total <= range.max);
}

/**
 * Enlace a resultados reales del catálogo. «igv=1» indica que los importes ya
 * incluyen IGV (el filtro lo respeta aunque la nueva presentación de precios
 * esté desactivada). /buscar no se indexa: no crea páginas de filtros indexables.
 */
export function budgetRangeHref(range: { min: number | null; max: number | null }) {
  const params = new URLSearchParams();
  if (range.min !== null) params.set("min", (range.min + 0.01).toFixed(2));
  if (range.max !== null) params.set("max", String(range.max));
  params.set("igv", "1");
  params.set("sort", "price_asc");
  return `/buscar?${params.toString()}`;
}

function saleTypeOf(row: Row) {
  return catalogPrice(row).saleType;
}

/**
 * Disponible para entrega inmediata: publicado, con stock, sin vender ni
 * reservar, con precio, y que no sea una preventa.
 */
export function isAvailableNow(row: Row) {
  if (!row) return false;
  if (row.availability === "sold" || row.availability === "reserved" || row.availability === "preorder") return false;
  if (row.product?.status === "sold" || row.staged?.status === "sold") return false;
  if (row.is_published === false || row.hidden === true) return false;
  const stock = Number(row.product?.stock ?? row.staged?.stock ?? 0);
  if (!(stock > 0)) return false;
  if (saleTypeOf(row) === "PREVENTA") return false;
  return catalogPrice(row).price > 0;
}

/** Total con IGV que ve el cliente (precio vigente, promociones incluidas). */
export function rowTotalWithIgv(row: Row) {
  return totalWithIgv(catalogPrice(row).price);
}

/** Rangos con su número de equipos disponibles; los rangos vacíos se omiten. */
export function budgetRangeCounts(rows: Row[]) {
  const totals = rows.filter(isAvailableNow).map(rowTotalWithIgv);
  return BUDGET_RANGES.map((range) => ({ ...range, count: totals.filter((total) => inBudgetRange(total, range)).length, href: budgetRangeHref(range) }))
    .filter((range) => range.count > 0);
}

function modelKey(row: Row) {
  const facts = catalogFacts(row);
  const detail = facts.detail || {};
  const gama = String(detail.gama || "").trim().toLowerCase();
  const size = String(detail["tamaño"] || detail.tamanio || detail.tamano || "").replace(/["”″\s]|pulgadas/gi, "");
  const chip = facts.processor.toLowerCase();
  const key = [gama, chip, size].filter(Boolean).join("|");
  return key || facts.title.toLowerCase().replace(/\b(\d+\s*gb|\d+\s*tb|space gray|gris espacial|silver|plata|gold|dorado|midnight|medianoche|starlight|blanco estelar)\b/g, "").replace(/\s+/g, " ").trim();
}

/**
 * «MacBook a buen precio»: las MacBook disponibles con menor total con IGV.
 * Primero una por modelo (variedad); si faltan, se completa con las siguientes.
 */
export function macbookDeals(rows: Row[], limit = 4) {
  const macbooks = rows
    .filter((row) => String(row.category || row.product?.category || row.staged?.category || "").toLowerCase() === "macbook" && isAvailableNow(row))
    .map((row) => ({ row, total: rowTotalWithIgv(row), model: modelKey(row) }))
    .sort((a, b) => a.total - b.total || String(a.row.slug).localeCompare(String(b.row.slug)));
  const picked: typeof macbooks = [];
  const models = new Set<string>();
  for (const entry of macbooks) {
    if (picked.length >= limit) break;
    if (models.has(entry.model)) continue;
    models.add(entry.model);
    picked.push(entry);
  }
  for (const entry of macbooks) {
    if (picked.length >= limit) break;
    if (!picked.includes(entry)) picked.push(entry);
  }
  return picked.sort((a, b) => a.total - b.total).map((entry) => entry.row);
}
