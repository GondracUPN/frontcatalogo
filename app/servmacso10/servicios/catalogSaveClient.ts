"use client";

// Equivalentes por fetch de updateStaged / publishStaged / createManualPreventaDraft / updatePromotionAction.
// Devuelven las mismas formas para que los modales no cambien su lógica, pero no pasan por la cola
// de server actions ni vuelven a renderizar el panel (ver app/api/admin/catalog-save/route.ts).

type SaveResult<T = unknown> = { ok: true; data: T } | { ok: false; error: string };

async function call<T>(op: string, id: string, body: unknown): Promise<SaveResult<T>> {
  try {
    const res = await fetch("/api/admin/catalog-save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ op, id, body }),
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    if (json?.ok) return { ok: true, data: json.data as T };
    return { ok: false, error: String(json?.error || "No se pudo guardar") };
  } catch {
    return { ok: false, error: "No se pudo contactar con el servidor" };
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- _options: compatibilidad con updateStaged(id, patch, { revalidate }); aquí editar nunca revalida.
export async function updateStagedFast(id: string, patch: unknown, _options?: { revalidate?: boolean }) {
  const result = await call(`update`, id, patch);
  return result.ok ? { ok: true as const } : { ok: false as const, error: result.error };
}

export async function publishStagedFast(id: string, data: { slug?: string; mergeStagedIds?: string[]; mergeStagedSkus?: string[] }) {
  const result = await call(`publish`, id, data || {});
  return result.ok ? { ok: true as const } : { ok: false as const, error: result.error };
}

export async function createManualDraftFast(seed?: {
  saleType?: "PREVENTA" | "VENTA_SIMPLE" | "PROMOCION" | "OFERTA";
  category?: string;
  sku?: string;
  title?: string;
  stock?: number;
  price?: number;
  accessoryState?: string;
  accessoryCosts?: { purchase: number; shipping: number };
  images?: string[];
}) {
  // Misma normalización que createManualPreventaDraft.
  const body = {
    accessoryState: seed?.accessoryState,
    accessoryCosts: seed?.accessoryCosts,
    images: seed?.images,
    saleType: String(seed?.saleType || "PREVENTA").toUpperCase(),
    category: String(seed?.category || "otros").toLowerCase(),
    sku: String(seed?.sku || "").trim(),
    title: String(seed?.title || "Preventa").trim() || "Preventa",
    stock: Math.max(1, Number(seed?.stock || 1) || 1),
    price: Number(seed?.price || 0) || 0,
  };
  const result = await call<{ ok: boolean; item: Record<string, unknown>; error?: string }>("create", "", body);
  if (!result.ok) return { ok: false, item: {} as Record<string, unknown>, error: result.error.replace(/^API \S+ \d+: ?/, "") || "No se pudo crear el producto" };
  return result.data;
}

export type PromotionSaved = {
  ok: boolean;
  finalPrice: number | null;
  finalPriceWithIgv: number | null;
  discount: number | null;
  mode: string | null;
  saleType: string;
  promotionSince?: string | null;
};

export async function savePromotionFast(productId: string, body: { discount?: number; mode?: "percent" | "amount"; remove?: boolean }) {
  const result = await call<PromotionSaved>("promotion", productId, body);
  if (result.ok) return { ok: true as const, data: result.data };
  return { ok: false as const, error: result.error.replace(/^API \S+ \d+: ?/, "") || "No se pudo guardar la promoción" };
}
