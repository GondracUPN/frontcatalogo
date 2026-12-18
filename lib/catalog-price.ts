// Única fuente del precio público de un equipo publicado. Antes había cinco
// copias (catálogo, ficha, comparador, novedades, carrito) con pequeñas
// diferencias, p. ej. en la etiqueta «Ahorra S/…». El backend sigue siendo el
// que fija los precios; aquí solo se interpreta la fila que devuelve.

export const IGV_RATE = 0.18;

export function withIgv(price: number) {
  return Number(price || 0) * (1 + IGV_RATE);
}

/** Redondeo comercial a céntimos (evita 1533.9882 frente a 1533.99). */
export function roundSoles(value: number) {
  return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
}

/** Total con IGV tal como se muestra al cliente (redondeado a céntimos). */
export function totalWithIgv(price: number) {
  return roundSoles(withIgv(price));
}

/**
 * Ahorro sobre importes equivalentes con IGV: diferencia de los dos totales
 * redondeados que ve el cliente (1,592.99 − 1,533.99 = 59.00). 0 sin rebaja real.
 */
export function savingsWithIgv(price: number, compareAt?: number | null) {
  const now = Number(price || 0);
  const before = Number(compareAt || 0);
  if (!(now > 0) || !(before > now)) return 0;
  return roundSoles(totalWithIgv(before) - totalWithIgv(now));
}

/**
 * Importe con el que se comparan presupuestos y se ordena. Con la nueva
 * presentación de precios es el total con IGV; si no, el precio sin IGV de siempre.
 */
export function budgetAmount(price: number, withIgvMode: boolean) {
  return withIgvMode ? totalWithIgv(price) : Number(price || 0);
}

/**
 * Etiqueta de promoción coherente con la nueva presentación: «Ahorra S/ …» se
 * recalcula con IGV; «X% OFF» no cambia (el porcentaje es el mismo).
 */
export function promoLabelFor(label: string | null | undefined, price: number, compareAt: number | null | undefined, withIgvMode: boolean) {
  const text = String(label || "");
  if (!withIgvMode || !/^Ahorra S\//i.test(text)) return text;
  const savings = savingsWithIgv(price, compareAt);
  return savings > 0 ? `Ahorra ${formatSoles(savings)}` : "";
}

/** Importe en soles con separador de miles peruano: 6,000.00 */
export function formatSoles(value: number) {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function notesOf(row: any) {
  const raw = row?.staged?.notes;
  if (raw && typeof raw === "string") {
    try { return JSON.parse(raw); } catch { return {}; }
  }
  return raw || {};
}

export type CatalogPrice = {
  /** Precio vigente sin IGV. */
  price: number;
  /** Precio anterior (tachado) cuando hay promoción o precio de lista. */
  compareAt: number | null;
  saleType: string;
  /** «X% OFF» o «Ahorra S/ …» solo en promociones. */
  promoLabel: string;
};

export function catalogPrice(row: any): CatalogPrice {
  const notes = notesOf(row);
  const product = row?.product || {};
  const staged = row?.staged || {};
  const saleType = String(product.sale_type || staged.sale_type || notes?.saleType || "").toUpperCase();
  const salePrice = Number(product.price ?? staged.price ?? 0) || 0;
  const discount = Number(product.discount ?? staged.discount ?? notes?.discount ?? notes?.descuentoPorc ?? 0) || 0;
  const finalPrice = product.final_price ?? staged.final_price ?? notes?.finalPrice ?? null;

  if (saleType === "PROMOCION") {
    const mode = String(notes?.discountMode || notes?.discountType || "percent").toLowerCase();
    const computed = finalPrice !== null && finalPrice !== undefined && finalPrice !== ""
      ? Number(finalPrice)
      : +(mode === "amount" ? Math.max(0, salePrice - discount) : salePrice * (1 - discount / 100)).toFixed(2);
    const price = Number.isFinite(computed) && computed > 0 ? computed : salePrice;
    const compareAt = salePrice || null;
    const savings = compareAt && compareAt > price ? +(compareAt - price).toFixed(2) : 0;
    const promoLabel = mode === "amount" && savings > 0
      ? `Ahorra S/ ${savings.toFixed(2)}`
      : discount > 0
        ? `${discount}% OFF`
        : savings > 0
          ? `Ahorra S/ ${savings.toFixed(2)}`
          : "";
    return { price, compareAt, saleType, promoLabel };
  }

  let price = salePrice;
  let compareAt: number | null = null;
  if (!saleType && typeof notes?.precioLista !== "undefined") {
    const listPrice = Number(notes.precioLista || 0);
    compareAt = listPrice || null;
    if (price <= 0 && listPrice > 0) {
      const computed = +(listPrice * (1 - Number(notes?.descuentoPorc || 0) / 100)).toFixed(2);
      if (Number.isFinite(computed) && computed > 0) price = computed;
    }
  }
  return { price, compareAt, saleType, promoLabel: "" };
}
