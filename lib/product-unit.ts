// Datos de una unidad publicada para títulos, descripciones y datos
// estructurados. Fuera de la página para poder comprobar que ningún título se
// repite en el catálogo.
import { accessorySku, accessoryState, hasAccessorySku, isAccessory } from "./accessories";
import { conditionInfo, formatRam, isUsedCondition, publicSku } from "./catalog-display";
import { catalogPrice } from "./catalog-price";
import { productSeoTitle, type ProductSeoInput } from "./product-seo";
import { formatStorageCompact, formatStorageDisplay } from "./storage";
import { buildAppleWatchTitle } from "./watch";

export function parseNotes(notes: any) {
  try {
    return typeof notes === "string" ? JSON.parse(notes) : notes || {};
  } catch {
    return {};
  }
}

export function buildIphoneTitle(number?: number | string | null, model?: string | null, storageGb?: number | string | null, color?: string | null) {
  const n = number ? String(number).trim() : "";
  const m = model ? String(model).trim() : "";
  const s = formatStorageCompact(storageGb);
  const c = color ? String(color).trim() : "";
  if (!n || !m || !s || !c) return "";
  const cap = c.charAt(0).toUpperCase() + c.slice(1);
  return `iPhone ${n} ${m} ${s} ${cap}`.trim();
}

// Datos de configuración que distinguen una unidad de otra del mismo modelo.
// Los usa la ficha y también el título SEO (sin ellos, varias MacBook iguales
// compartían título y Google las trataba como duplicadas).
export function unitSpecs(item: any) {
  const notes = parseNotes(item?.staged?.notes);
  const specsAny: any = notes?.specs || notes || {};
  const det: any = specsAny?.detalle || notes?.detalle || {};
  const product = item?.product || {};
  const staged = item?.staged || {};
  const colorRaw = notes?.color ? String(notes.color) : product?.color || staged?.color || "";
  const colorCap = colorRaw ? colorRaw.charAt(0).toUpperCase() + colorRaw.slice(1) : "";
  return {
    notes, specsAny, det, colorCap,
    ramVal: formatRam(det?.ram),
    almVal: formatStorageDisplay(det?.almacenamiento),
    iphoneModel: product?.iphone_model || staged?.iphone_model || notes?.iphoneModel || "",
    iphoneNumber: product?.iphone_number ?? staged?.iphone_number ?? notes?.iphoneNumber,
    storageGb: product?.storage_gb ?? staged?.storage_gb ?? notes?.storageGb ?? notes?.storage,
  };
}

/** Condición tal como la muestra la ficha («Sellado» en accesorios nuevos sellados). */
export function shownCondition(item: any): string {
  if (isAccessory(item)) return accessoryState(item);
  const notes = parseNotes(item?.staged?.notes);
  return String(item?.product?.product_condition || item?.staged?.product_condition || notes?.productCondition || notes?.estado || notes?.specs?.estado || "");
}

/**
 * Clave de condición para buscadores: «nuevo», «open», «usad» o null si la ficha
 * no la muestra. «Sellado» es nuevo: antes se declaraba como usado.
 */
export function conditionKey(shown: string): string | null {
  return /^sellado$/i.test(shown.trim()) ? "nuevo" : conditionInfo(shown)?.key || null;
}

const CONDITION_LABEL: Record<string, string> = { nuevo: "Nuevo", open: "Open Box", usad: "Usado" };

function itemCategory(item: any) {
  return String(item?.category || item?.staged?.category || item?.product?.category || "").toLowerCase();
}

/** Código visible en la ficha: ACC-16 en accesorios, el número de SKU en equipos. */
function visibleSku(item: any, notes: any) {
  if (hasAccessorySku(item)) return accessorySku(item);
  const sku = publicSku(item?.product?.sku || item?.staged?.sku || notes?.manualSku || notes?.sourceSku);
  return sku ? `SKU ${sku}` : "";
}

/** Datos reales que alimentan el título, la descripción, las preguntas y el JSON-LD de la ficha. */
export function seoInputFor(item: any): ProductSeoInput {
  const category = itemCategory(item);
  const specs = unitSpecs(item);
  const notes = specs.notes || {};
  const product = item.product || {};
  const staged = item.staged || {};
  const condition = shownCondition(item);
  const batteryApplies = isUsedCondition(condition) && ["macbook", "ipad", "iphone"].includes(category);
  const detailPhotos = new Set([
    ...(Array.isArray(notes?.detailImages) ? notes.detailImages : []),
    ...(Array.isArray(notes?.detailPhotos) ? notes.detailPhotos : []),
    ...(Array.isArray(specs.det?.detailImages) ? specs.det.detailImages : []),
  ].map((value: unknown) => String(value || "").trim()).filter(Boolean));
  const { price, saleType } = catalogPrice(item);
  const iphoneTitle = category === "iphone" ? buildIphoneTitle(specs.iphoneNumber, specs.iphoneModel, specs.storageGb, specs.colorCap) : "";
  const watchTitle = category === "watch" ? buildAppleWatchTitle({ type: notes?.watchType || "", series: notes?.watchSeries || "", version: notes?.watchVersion || "", size: notes?.watchSize || specs.det?.["tamaño"] || "", connection: notes?.watchConnection || "" }) : "";
  return {
    title: String(product?.title || staged?.title || "Equipo Apple"),
    builtTitle: iphoneTitle || watchTitle || undefined,
    category,
    processor: String(specs.det?.procesador || ""),
    ram: specs.ramVal,
    storage: specs.almVal || formatStorageDisplay(specs.storageGb),
    color: specs.colorCap,
    condition: CONDITION_LABEL[conditionKey(condition) || ""] || "",
    price,
    batteryHealth: product?.battery_health ?? staged?.battery_health ?? notes?.batteryHealth ?? notes?.bateria?.salud,
    batteryCycles: product?.battery_cycles ?? staged?.battery_cycles ?? notes?.batteryCycles ?? notes?.bateria?.ciclos,
    batteryApplies,
    cyclesApply: batteryApplies && (category !== "iphone" || Number(specs.iphoneNumber) >= 15),
    detailPhotoCount: detailPhotos.size,
    seller: item.seller || null,
    availability: String(item.availability || ""),
    isPreorder: saleType === "PREVENTA",
    isAccessory: isAccessory(item),
  };
}

/** Datos visibles que pueden distinguir dos unidades iguales, del más útil al menos útil. */
function distinctions(item: any, input: ProductSeoInput) {
  const health = String(input.batteryHealth ?? "").replace(/%$/, "").trim();
  const cycles = String(input.batteryCycles ?? "").trim();
  return [
    input.color || "",
    input.batteryApplies && health ? `batería ${health}%` : "",
    input.cyclesApply && cycles ? `${cycles} ${cycles === "1" ? "ciclo" : "ciclos"}` : "",
    visibleSku(item, parseNotes(item?.staged?.notes)),
  ];
}

/**
 * Título de la ficha, único en el catálogo. Solo cuando otra unidad publicada
 * tiene el mismo título se añade el primer dato que las distingue: color,
 * batería, ciclos o, si no hay otro, el código visible.
 */
export function uniqueProductTitle(item: any, catalog: any[] = []) {
  const input = seoInputFor(item);
  const title = productSeoTitle(input);
  const slug = String(item?.slug || "");
  const twins = catalog.filter((row) => row?.slug && String(row.slug) !== slug && productSeoTitle(seoInputFor(row)) === title);
  if (!twins.length) return title;
  const twinValues = twins.map((row) => distinctions(row, seoInputFor(row)));
  const own = distinctions(item, input);
  const index = own.findIndex((value, i) => value && !title.includes(value) && twinValues.every((values) => values[i] !== value));
  return index < 0 ? title : productSeoTitle(input, own[index]);
}
