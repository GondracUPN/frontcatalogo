"use client";
import { accessorySku, hasAccessorySku, isAccessory } from "@/lib/accessories";
import SaleQuantityField, { parseSaleQuantity, saleTotal } from "./SaleQuantityField";
import React from "react";
import SaleClientPhoto, { type ClientPhotoUpload } from "./SaleClientPhoto";
import SalePlaceField from "./SalePlaceField";
import DeliveryCostField from "./DeliveryCostField";
import IncludedStockAccessories, { initialStockSelection, isOtherUnitAccessoryConflict, isStockAccessoryConflict, stockSelectionPayload, type StockAccessorySelection } from "./IncludedStockAccessories";
import dynamic from "next/dynamic";
import { listAdminCatalog, listStaged, markProductSold, unpublishProduct } from "../../actions";
import { coalesceRefresh } from "./coalesceRefresh";
import { dateInputInPeru, formatPeruDate, hasMeaningfulPeruUpdate } from "../../utils/peruTime";
import { DeleteIcon, SellIcon } from "./ActionIcons";
import MarketplacePreviewModal from "./MarketplacePreviewModal";
import { generateMarketplaceData, type MarketplaceProduct } from "@/lib/marketplace";

const StagedPublishModal = dynamic(() => import("./PublishModal"), { ssr: false });

type CatalogRow = {
  id: string;
  product_id?: string | null;
  slug?: string | null;
  category?: string | null;
  is_published?: boolean;
  created_at?: string;
  updated_at?: string;
  images?: string[];
  product?: { id: string; sku: string; title: string; price: string; stock?: number; status?: string; variant_group?: string | null; product_condition?: string | null };
  staged?: any;
  linkedStaged?: any[];
  mainUnitSold?: boolean;
};

type SortMode = "upload" | "sku";
type CatalogDisplayRow =
  | { kind: "group"; key: string; rows: CatalogRow[]; unitCount: number }
  | { kind: "product"; row: CatalogRow; nested: boolean };

const CATEGORY_OPTIONS = [
  { value: "all", label: "Todos" },
  { value: "macbook", label: "MacBooks" },
  { value: "macmini", label: "Mac mini" },
  { value: "imac", label: "iMac" },
  { value: "ipad", label: "iPads" },
  { value: "iphone", label: "iPhones" },
  { value: "watch", label: "Apple Watch" },
  { value: "airpods", label: "AirPods" },
  { value: "accesorios", label: "Accesorios" },
  { value: "otros", label: "Otros" },
];

function normalizeCategory(value: unknown) {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return "";
  if (raw.includes("mini")) return "macmini";
  if (raw.includes("imac")) return "imac";
  if (raw.includes("mac")) return "macbook";
  if (raw.includes("ipad")) return "ipad";
  if (raw.includes("iphone")) return "iphone";
  if (raw.includes("watch")) return "watch";
  if (raw.includes("airpod")) return "airpods";
  if (raw.includes("accesorio")) return "accesorios";
  return raw;
}

function parseNotes(value: any) {
  try {
    return value && typeof value === "string" ? JSON.parse(value) : value || {};
  } catch {
    return {};
  }
}

function saleTypeOf(value: any) {
  const notes = parseNotes(value?.notes);
  return String(value?.sale_type || notes?.saleType || "").toUpperCase();
}

function conditionOf(value: CatalogRow | any) {
  const staged = value?.staged || value || {};
  const product = value?.product || {};
  const notes = parseNotes(staged?.notes);
  return String(product?.product_condition || staged?.product_condition || notes?.productCondition || notes?.estado || "").trim();
}

function conditionLabel(value: unknown) {
  const condition = String(value || "").trim();
  if (/^nuevo$/i.test(condition)) return "Sellado";
  if (/usad/i.test(condition)) return "Usado";
  return condition || "Sin estado";
}

function groupConditionSummary(rows: CatalogRow[]) {
  const units = rows.flatMap((row) => [...(row.mainUnitSold ? [] : [row]), ...linkedSkuRowsFor(row)]);
  const count = (pattern: RegExp) => units.filter((unit) => pattern.test(conditionOf(unit))).length;
  const sealed = count(/^nuevo$/i);
  const used = count(/usad/i);
  const openBox = count(/open box/i);
  return [
    sealed ? `${sealed} sellado${sealed === 1 ? "" : "s"}` : "",
    used ? `${used} usado${used === 1 ? "" : "s"}` : "",
    openBox ? `${openBox} open box` : "",
  ].filter(Boolean).join(" · ");
}

function linkedSkuRowsFor(row: CatalogRow) {
  if (Array.isArray(row.linkedStaged)) return row.linkedStaged;
  const staged = row.staged || {};
  const notes = parseNotes(staged?.notes);
  const skus = Array.isArray(notes?.linkedSkus) ? notes.linkedSkus : [];
  return skus.map((sku: unknown) => ({ sku: String(sku || "").trim() })).filter((linked: any) => linked.sku);
}

function isIndependentUnit(row: CatalogRow) {
  if (isAccessory(row)) return false;
  return !/^nuevo$/i.test(conditionOf(row));
}

function catalogRowPrices(row: CatalogRow) {
  const fallback = Number(row.product?.price || row.staged?.price || 0);
  const values = [
    fallback,
    ...linkedSkuRowsFor(row).map((linked: any) => Number(linked?.price ?? fallback)),
  ];
  return values.filter((price) => Number.isFinite(price) && price > 0);
}

function unitDetails(value: any) {
  const notes = parseNotes(value?.notes);
  return [
    value?.color || notes?.color ? `Color: ${value?.color || notes?.color}` : "",
    value?.includes || notes?.includes ? `Incluye: ${value?.includes || notes?.includes}` : "",
    value?.keyboard_layout || notes?.keyboardLayout ? `Teclado: ${value?.keyboard_layout || notes?.keyboardLayout}` : "",
    value?.battery_health || notes?.batteryHealth || notes?.bateria?.salud
      ? `Batería: ${value?.battery_health || notes?.batteryHealth || notes?.bateria?.salud}%`
      : "",
  ].filter(Boolean).join(" · ");
}

function displaySku(value: unknown) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const preventaLegacy = raw.match(/^prev[-_\s]*svc[-_\s]*(\d+)$/i);
  if (preventaLegacy) return `PREV-MS-${preventaLegacy[1]}`;
  const legacy = raw.match(/^svc[-_\s]*(\d+)$/i);
  if (legacy) return `MS-${legacy[1]}`;
  return raw;
}

function matchesSearch(value: unknown, search: string) {
  const text = String(value || "").toLowerCase();
  return search.toLowerCase().split(/\s+/).filter(Boolean).every((term) => text.includes(term));
}

function skuSortValue(row: CatalogRow) {
  return (hasAccessorySku(row) ? accessorySku(row) : displaySku(row.product?.sku || row.staged?.sku)).toUpperCase();
}

function skuSortParts(value: string) {
  const match = value.match(/(\d+)(?!.*\d)/);
  return {
    number: match ? Number(match[1]) : Number.POSITIVE_INFINITY,
    raw: value,
  };
}

function compareSkuRows(a: CatalogRow, b: CatalogRow) {
  const left = skuSortParts(skuSortValue(a));
  const right = skuSortParts(skuSortValue(b));
  if (left.number !== right.number) return left.number - right.number;
  return left.raw.localeCompare(right.raw);
}

export default function CatalogManager({ initialItems, inventoryItems = [], canDelete = true, deleteMode = "direct", search = "", onlyCategory }: { initialItems: CatalogRow[]; inventoryItems?: any[]; canDelete?: boolean; deleteMode?: "direct" | "request"; search?: string; onlyCategory?: string }) {
  /** Despublica o, si quien usa el panel no puede hacerlo directamente, envía la solicitud. Devuelve true si se despublicó. */
  const unpublishOrRequest = async (productId: string) => {
    if (deleteMode === "request" && !confirm("¿Solicitar que se retire este producto del catálogo? Se retirará cuando lo aprueben.")) return false;
    const result = await unpublishProduct(productId);
    if (result.requested) {
      alert(result.alreadyRequested ? "Ya hay una solicitud pendiente para este producto." : `Solicitud enviada. Se retirará cuando la apruebe ${result.approver === "seller" ? "el vendedor responsable" : "el administrador"}.`);
      return false;
    }
    return true;
  };
  const [items, setItems] = React.useState<CatalogRow[]>(initialItems || []);
  const [inventoryRows, setInventoryRows] = React.useState<any[]>(inventoryItems || []);
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [sortMode, setSortMode] = React.useState<SortMode>("upload");
  const [expandedGroups, setExpandedGroups] = React.useState<Set<string>>(new Set());
  const [open, setOpen] = React.useState<any | null>(null);
  // Productos recién guardados cuya fila aún muestra datos viejos: no se reabren hasta que llegue
  // la recarga, para no guardar encima un formulario desactualizado. El resto sigue editable.
  const [refreshingIds, setRefreshingIds] = React.useState<Set<string>>(() => new Set());
  const [marketplaceData, setMarketplaceData] = React.useState<ReturnType<typeof generateMarketplaceData> | null>(null);
  const [soldModal, setSoldModal] = React.useState<{
    row: CatalogRow;
    unit?: any;
    date: string;
    price: string;
    quantity: string;
    exchangeRate: string;
    customerName: string;
    customerPhone: string;
    customerKind: "tranquilo" | "medio" | "regateador";
    salePlaceType: "" | "almacen" | "otro";
    saleLocation: string;
    deliveryCost: string;
    clientPhotoUrl?: string;
    accesoriosStock?: StockAccessorySelection | null;
  } | null>(null);
  const [selling, setSelling] = React.useState(false);
  const clientPhotoUploadRef = React.useRef<ClientPhotoUpload | null>(null);
  const sellingRef = React.useRef(false);

  const refreshCatalog = React.useCallback(async () => {
    try {
      const { items } = await coalesceRefresh("admin-catalog", () => listAdminCatalog());
      setItems(items.filter((item: any) => !onlyCategory || (item.category || item.staged?.category) === onlyCategory) as any);
    } catch {}
  }, [onlyCategory]);

  React.useEffect(() => {
    window.addEventListener("catalog-products-updated", refreshCatalog);
    return () => window.removeEventListener("catalog-products-updated", refreshCatalog);
  }, [refreshCatalog]);

  React.useEffect(() => {
    const refreshInventory = async () => {
      try {
        const res = await coalesceRefresh("staged-all", () => listStaged({ pageSize: "all" }));
        setInventoryRows(Array.isArray(res?.items) ? res.items : []);
      } catch {}
    };
    window.addEventListener("staged-products-updated", refreshInventory);
    return () => window.removeEventListener("staged-products-updated", refreshInventory);
  }, []);

  const toStagedShape = (row: CatalogRow) => {
    const linkedRows = linkedSkuRowsFor(row);
    const linkedIds = linkedRows.map((linked: any) => String(linked?.id || "").trim()).filter(Boolean);
    const linkedSkus = linkedRows.map((linked: any) => String(linked?.sku || "").trim()).filter(Boolean);
    const currentSaleType = saleTypeOf(row.staged) || String((row.product as any)?.sale_type || "").toUpperCase();
    const replacementCandidates = currentSaleType === "PREVENTA"
      ? inventoryRows
          .filter((candidate: any) => !["published", "sold"].includes(String(candidate?.status || "").toLowerCase()))
          .filter((candidate: any) => String(candidate?.id || "") !== String(row.staged?.id || ""))
      : [];
    const productStock = Number(row.product?.stock);
    const hasProductStock = Number.isFinite(productStock);
    const fallbackStock = Math.max(1, Number(row.staged?.stock || 0) || linkedRows.length + 1);
    const currentStock = hasProductStock ? Math.max(0, productStock) : fallbackStock;
    const base = row.staged
      ? { ...row.staged }
      : {
          id: undefined as any,
          title: row.product?.title || "",
          price: row.product?.price || "0",
          stock: currentStock,
          images: row.images || [],
          notes: row.staged?.notes || null,
          sku: row.product?.sku || "",
          status: "published",
          variant_group: row.product?.variant_group || row.staged?.variant_group || "",
        };
    base.stock = currentStock;
    base.__mergeStock = base.stock;
    base.__mergeCandidates = linkedRows;
    base.__mergeStagedIds = linkedIds;
    base.__mergeInitialSkus = linkedSkus;
    base.__catalogProductId = row.product_id || row.product?.id || "";
    base.__catalogSlug = row.slug || "";
    base.__isPublishedPreventa = currentSaleType === "PREVENTA";
    base.__replacementCandidates = replacementCandidates;
    base.__sealedPresets = [...inventoryRows, ...items.map((catalogRow) => catalogRow.staged).filter(Boolean)];
    const baseNotes = (() => {
      try {
        return base?.notes && typeof base.notes === "string" ? JSON.parse(base.notes) : base?.notes || {};
      } catch {
        return {};
      }
    })();
    const noteSkus = Array.isArray(baseNotes?.linkedSkus)
      ? baseNotes.linkedSkus.map((sku: unknown) => String(sku || "").trim()).filter(Boolean)
      : [];
    if (!base.__mergeInitialSkus.length && noteSkus.length) {
      base.__mergeInitialSkus = noteSkus;
      if (!hasProductStock) {
        base.__mergeStock = Math.max(Number(base.__mergeStock || 1), noteSkus.length + 1);
        base.stock = Math.max(Number(base.stock || 1), noteSkus.length + 1);
      }
    }
    if (!base.variant_group) base.variant_group = row.product?.variant_group || row.staged?.variant_group || "";
    if ((!base.images || base.images.length === 0) && Array.isArray(row.images)) base.images = row.images;
    return base;
  };

  const rowCategory = (row: CatalogRow) => {
    const staged = row.staged || {};
    const notes = parseNotes(staged?.notes);
    const title = row.product?.title || staged.title || row.slug || "";
    return normalizeCategory(
      row.category ||
        staged.category ||
        notes?.category ||
        notes?.specs?.tipo ||
        notes?.tipo ||
        title
    );
  };

  const filteredItems = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    const rows = items
      .filter((row) => categoryFilter === "all" || rowCategory(row) === categoryFilter)
      .filter((row) => {
        if (!term) return true;
        const mainSku = (hasAccessorySku(row) ? accessorySku(row) : displaySku(row.product?.sku || row.staged?.sku)).toLowerCase();
        const title = String(row.product?.title || row.staged?.title || row.slug || "");
        return matchesSearch(title, term) || mainSku.includes(term) || linkedSkuRowsFor(row).some((linked: any) =>
          displaySku(linked?.sku).toLowerCase().includes(term) || matchesSearch(linked?.title, term)
        );
      });
    if (sortMode === "sku") return rows.slice().sort(compareSkuRows);
    return rows;
  }, [categoryFilter, items, search, sortMode]);

  const variantLabel = (row: CatalogRow) => {
    const staged = (row.staged || {}) as any;
    const product = (row.product || {}) as any;
    const notes = (() => {
      try {
        return staged?.notes && typeof staged.notes === "string" ? JSON.parse(staged.notes) : staged?.notes || {};
      } catch {
        return {};
      }
    })();
    return [
      product.variant_group || staged.variant_group ? `Grupo: ${product.variant_group || staged.variant_group}` : "",
      `Estado: ${conditionLabel(conditionOf(row))}`,
      product.sku || staged.sku ? `SKU: ${(hasAccessorySku(row) ? accessorySku(row) : displaySku(product.sku || staged.sku))}` : "",
      product.title || staged.title ? "" : "",
      !isIndependentUnit(row) && product.stock ? `Stock: ${product.stock}` : "",
      product.status === "sold" ? "Vendido" : "",
      staged.color || notes?.color ? `Color: ${staged.color || notes?.color}` : "",
      staged.battery_health || notes?.batteryHealth ? `Bateria: ${staged.battery_health || notes?.batteryHealth}%` : "",
      staged.includes || notes?.includes ? `Incluye: ${staged.includes || notes?.includes}` : "",
    ].filter(Boolean).join(" · ");
  };

  const catalogDisplayRows = React.useMemo<CatalogDisplayRow[]>(() => {
    const groups = new Map<string, CatalogRow[]>();
    filteredItems.forEach((row) => {
      const title = String(row.product?.title || row.staged?.title || row.slug || "Producto").trim();
      const group = title.toLowerCase();
      const key = group || `row:${row.id}`;
      groups.set(key, [...(groups.get(key) || []), row]);
    });
    return Array.from(groups.entries()).flatMap(([key, rows]) => {
      const unitCount = rows.reduce((total, row) => {
        if (isIndependentUnit(row)) return total + linkedSkuRowsFor(row).length + (row.mainUnitSold ? 0 : 1);
        return total + Math.max(1, Number(row.product?.stock || 0), linkedSkuRowsFor(row).length + 1);
      }, 0);
      const shouldGroup = rows.length > 1 || rows.some((row) => linkedSkuRowsFor(row).length > 0);
      if (!shouldGroup) return [{ kind: "product" as const, row: rows[0], nested: false }];
      const summary: CatalogDisplayRow = { kind: "group", key, rows, unitCount };
      return expandedGroups.has(key)
        ? [summary, ...rows.map((row) => ({ kind: "product" as const, row, nested: true }))]
        : [summary];
    });
  }, [expandedGroups, filteredItems]);

  const toggleGroup = (key: string) => {
    setExpandedGroups((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const prepareMarketplace = (row: CatalogRow, unit?: any) => {
    const source = unit || row.staged || {};
    const product: MarketplaceProduct = {
      ...(row.staged || {}),
      ...source,
      category: source.category || row.category || row.staged?.category,
      title: source.title || row.product?.title || row.staged?.title || row.slug || "",
      sku: source.sku || row.product?.sku || row.staged?.sku || "",
      price: source.price || row.product?.price || row.staged?.price || 0,
      product_condition: source.product_condition || row.product?.product_condition || row.staged?.product_condition,
      notes: source.notes || row.staged?.notes,
      images: Array.isArray(source.images) && source.images.length ? source.images : row.images || row.staged?.images || [],
    };
    setMarketplaceData(generateMarketplaceData(product));
  };

  return (
    <div className="overflow-auto">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-row">
          <div>
            <label className="block text-sm font-medium text-gray-700">Filtrar por tipo</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="mt-1 w-full sm:w-40 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
            >
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Orden</label>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="mt-1 w-full sm:min-w-[180px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
            >
              <option value="upload">Subida</option>
              <option value="sku">SKU</option>
            </select>
          </div>
        </div>
        <div className="text-sm text-gray-600">
          {filteredItems.length} de {items.length} productos
        </div>
      </div>

      <table className="m-cards min-w-full text-sm">
        <thead>
          <tr className="text-left text-gray-700">
            <th className="p-2">Título</th>
            <th className="p-2">SKU</th>
            <th className="p-2">Precio</th>
            <th className="p-2">Fechas</th>
            <th className="p-2">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {catalogDisplayRows.map((entry) => {
            if (entry.kind === "group") {
              const first = entry.rows[0];
              const expanded = expandedGroups.has(entry.key);
              const groupPrices = entry.rows.flatMap(catalogRowPrices);
              const groupMinPrice = groupPrices.length ? Math.min(...groupPrices) : 0;
              return (
                <tr key={`group-${entry.key}`} className="border-t bg-gray-50/80">
                  <td className="p-2 font-semibold text-gray-900">
                    {first.product?.title || first.staged?.title || first.slug}
                    <div className="mt-1 text-xs font-medium text-gray-500">
                      {entry.unitCount} equipos{entry.rows.some(isIndependentUnit) ? " independientes" : ""} · {entry.rows.reduce((total, row) => total + linkedSkuRowsFor(row).length + (row.mainUnitSold ? 0 : 1), 0)} SKU
                      {groupConditionSummary(entry.rows) ? ` · ${groupConditionSummary(entry.rows)}` : ""}
                    </div>
                  </td>
                  <td data-label="SKU" className="p-2 text-xs text-gray-600">
                    {entry.rows.map((row) => (hasAccessorySku(row) ? accessorySku(row) : displaySku(row.product?.sku || row.staged?.sku))).filter(Boolean).join(", ") || "-"}
                  </td>
                  <td data-label="Precio" className="p-2 text-gray-900">
                    Desde S/ {groupMinPrice.toFixed(2)}
                  </td>
                  <td data-label="Fechas" className="p-2 text-xs text-gray-500">Grupo automático</td>
                  <td className="p-2">
                    <button onClick={() => toggleGroup(entry.key)} className="rounded bg-gray-900 px-3 py-1 text-white">
                      {expanded ? "Ocultar equipos" : "Ver equipos"}
                    </button>
                  </td>
                </tr>
              );
            }
            const row = entry.row;
            const linkedRows = linkedSkuRowsFor(row);
            const showUpdated = hasMeaningfulPeruUpdate(row.created_at, row.updated_at);
            return (
              <React.Fragment key={row.id}>
                <tr className={`border-t ${entry.nested ? "bg-gray-200 max-sm:ml-4" : ""} ${row.mainUnitSold ? "hidden" : ""}`}>
                  <td className="p-2 text-gray-900 font-medium">
                    <div>{row.product?.title || row.staged?.title || row.slug}</div>
                    {variantLabel(row) && <div className="mt-1 text-xs font-normal text-gray-500">{variantLabel(row)}</div>}
                  </td>
                  <td data-label="SKU" className="p-2 text-gray-900">
                    <div>{(hasAccessorySku(row) ? accessorySku(row) : displaySku(row.product?.sku || row.staged?.sku)) || "-"}</div>
                    {isIndependentUnit(row) && <div className="mt-1 text-xs text-gray-500">Equipo independiente</div>}
                  </td>
                  <td data-label="Precio" className="p-2 text-gray-900">S/ {Number(row.product?.price || 0).toFixed(2)}</td>
                  <td data-label="Fechas" className="p-2 text-xs leading-5 text-gray-600">
                    <div>Subida: {formatPeruDate(row.created_at)}</div>
                    {showUpdated && <div>Actualizada: {formatPeruDate(row.updated_at)}</div>}
                  </td>
                  <td className="p-2">
                <div className="flex w-fit flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        if (!row.staged?.id) {
                          alert("No se puede editar: falta referencia de inventario");
                          return;
                        }
                        setOpen(toStagedShape(row));
                      }}
                      disabled={refreshingIds.has(String(row.staged?.id || ""))}
                      className="px-3 py-1 rounded bg-indigo-600 text-white disabled:cursor-wait disabled:opacity-60"
                    >
                      {refreshingIds.has(String(row.staged?.id || "")) ? "Actualizando…" : "Editar"}
                    </button>
                    {row.slug && row.is_published && (
                      <a
                        href={`/product/${row.slug}`}
                        className="px-3 py-1 rounded bg-gray-900 text-white"
                      >
                        Ver
                      </a>
                    )}
                  </div>
                  <button
                    onClick={() => prepareMarketplace(row)}
                    className="rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700"
                  >
                    Preparar Marketplace
                  </button>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setSoldModal({
                        row,
                        accesoriosStock: initialStockSelection(row.staged),
                        date: dateInputInPeru(),
                        price: String(row.product?.price || 0),
                        quantity: "1",
                        exchangeRate: "",
                        customerName: "",
                        customerPhone: "",
                        customerKind: "tranquilo",
                        salePlaceType: "",
                        saleLocation: "",
            deliveryCost: "",
                      })}
                      className="rounded bg-amber-600 p-2 text-white hover:bg-amber-700"
                      aria-label="Marcar producto como vendido"
                      title="Vendido"
                    >
                      <SellIcon />
                    </button>
                    {canDelete && <button
                      onClick={async () => {
                        try {
                          if (!(await unpublishOrRequest(row.product?.id || row.id))) return;
                          window.dispatchEvent(new Event("staged-products-updated"));
                          setItems((arr) => arr.filter((r) => r.id !== row.id));
                        } catch {
                          alert("No se pudo despublicar");
                        }
                      }}
                      className="rounded bg-red-600 p-2 text-white hover:bg-red-700"
                      aria-label={deleteMode === "request" ? "Solicitar retirar producto del catalogo" : "Eliminar producto del catalogo"}
                      title={deleteMode === "request" ? "Solicitar eliminación" : "Eliminar"}
                    >
                      <DeleteIcon />
                    </button>}
                  </div>
                </div>
                  </td>
                </tr>
                {linkedRows.map((linked: any) => (
                  <tr key={`linked-${row.id}-${linked.id || linked.sku}`} className="border-t bg-gray-300 max-sm:ml-4">
                    <td className="p-2 pl-6 text-gray-900">
                      <div className="text-sm font-medium">{linked.title || row.product?.title || row.staged?.title || row.slug}</div>
                      <div className="mt-1 text-xs text-gray-500">
                        {unitDetails(linked) || "Misma variante"}
                      </div>
                      {!/^nuevo$/i.test(conditionOf(linked)) && (
                        <div className="mt-1 text-xs font-medium text-gray-600">Equipo independiente</div>
                      )}
                    </td>
                    <td data-label="SKU" className="p-2 font-mono text-xs text-gray-900">{displaySku(linked.sku) || "-"}</td>
                    <td data-label="Precio" className="p-2 text-gray-900">S/ {Number(linked.price || row.product?.price || 0).toFixed(2)}</td>
                    <td data-label="Fechas" className="p-2 text-xs leading-5 text-gray-600">
                      <div>Subida: {formatPeruDate(linked.created_at)}</div>
                      {hasMeaningfulPeruUpdate(linked.created_at, linked.updated_at) && <div>Actualizada: {formatPeruDate(linked.updated_at)}</div>}
                    </td>
                    <td className="p-2">
                      <div className="flex flex-col items-start gap-2">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => setOpen({
                            ...linked,
                            __catalogProductId: linked.catalogProduct?.id || "",
                            __catalogSlug: linked.catalogPublic?.slug || "",
                            __mergeStock: 1,
                            __mergeCandidates: [],
                            __mergeStagedIds: [],
                            __mergeInitialSkus: [],
                            __sealedPresets: [...inventoryRows, ...items.map((catalogRow) => catalogRow.staged).filter(Boolean)],
                          })}
                          disabled={refreshingIds.has(String(linked.id || ""))}
                          className="rounded bg-indigo-600 px-3 py-1 text-white disabled:cursor-wait disabled:opacity-60"
                        >
                          {refreshingIds.has(String(linked.id || "")) ? "Actualizando…" : "Editar"}
                        </button>
                        {linked.catalogPublic?.slug && linked.catalogPublic?.is_published && (
                          <a
                            href={`/product/${linked.catalogPublic.slug}`}
                            className="rounded bg-gray-900 px-3 py-1 text-white"
                          >
                            Ver
                          </a>
                        )}
                      </div>
                      <button
                        onClick={() => prepareMarketplace(row, linked)}
                        className="rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700"
                      >
                        Preparar Marketplace
                      </button>
                      <button
                        onClick={() => setSoldModal({
                          row,
                          unit: linked,
                          accesoriosStock: initialStockSelection(linked),
                          date: dateInputInPeru(),
                          price: String(linked.price || row.product?.price || 0),
                          quantity: "1",
                          exchangeRate: "",
                          customerName: "",
                          customerPhone: "",
                          customerKind: "tranquilo",
                          salePlaceType: "",
                          saleLocation: "",
            deliveryCost: "",
                        })}
                        className="rounded bg-amber-600 p-2 text-white hover:bg-amber-700"
                        aria-label={`Marcar ${displaySku(linked.sku)} como vendido`}
                        title={`Vender ${displaySku(linked.sku)}`}
                      >
                        <SellIcon />
                      </button>
                      {canDelete && linked.catalogProduct?.id && (
                        <button
                          onClick={async () => {
                            try {
                              if (!(await unpublishOrRequest(linked.catalogProduct.id))) return;
                              window.dispatchEvent(new Event("staged-products-updated"));
                              await refreshCatalog();
                            } catch {
                              alert("No se pudo despublicar este equipo");
                            }
                          }}
                          className="rounded bg-red-600 p-2 text-white hover:bg-red-700"
                          aria-label={`Eliminar ${displaySku(linked.sku)} del catalogo`}
                          title={`Eliminar ${displaySku(linked.sku)}`}
                        >
                          <DeleteIcon />
                        </button>
                      )}
                      </div>
                    </td>
                  </tr>
                ))}
              </React.Fragment>
            );
          })}
          {!filteredItems.length && (
            <tr>
              <td className="p-3 text-gray-500" colSpan={5}>
                No hay productos publicados para este tipo.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {open && (
        <StagedPublishModal
          item={open}
          onClose={() => setOpen(null)}
          onSaved={(updated: any) => {
            // Se cierra en cuanto el servidor confirma el guardado; la lista se recarga detrás
            // sin bloquear la edición de otros productos.
            const ids = [updated?.id, open?.id, ...(Array.isArray(updated?.__mergeStagedIds) ? updated.__mergeStagedIds : [])]
              .map((value) => String(value || "").trim())
              .filter(Boolean);
            setRefreshingIds((prev) => new Set([...prev, ...ids]));
            setOpen(null);
            void refreshCatalog().finally(() => {
              setRefreshingIds((prev) => {
                const next = new Set(prev);
                ids.forEach((id) => next.delete(id));
                return next;
              });
            });
            window.dispatchEvent(new Event("staged-products-updated"));
          }}
        />
      )}
      {marketplaceData && (
        <MarketplacePreviewModal initialData={marketplaceData} onClose={() => setMarketplaceData(null)} />
      )}

      {soldModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-3 sm:p-5 text-gray-900">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-lg font-semibold">Marcar como vendido</h3>
                {soldModal.unit?.sku && (
                  <p className="text-sm text-gray-600">Unidad exacta: {displaySku(soldModal.unit.sku)}</p>
                )}
              </div>
              <button onClick={() => setSoldModal(null)} aria-label="Cerrar">
                ×
              </button>
            </div>
            <label className="block text-sm text-gray-700 mb-1">Fecha de venta</label>
            <input
              type="date"
              value={soldModal.date}
              onChange={(e) => setSoldModal({ ...soldModal, date: e.target.value })}
              className="w-full border rounded px-3 py-2 mb-3"
            />
            <label className="block text-sm text-gray-700 mb-1">Tipo de cambio (opcional)</label>
            <input
              type="number"
              min="0.0001"
              step="0.0001"
              value={soldModal.exchangeRate}
              onChange={(e) => setSoldModal({ ...soldModal, exchangeRate: e.target.value })}
              className="w-full border rounded px-3 py-2 mb-3"
              placeholder="Puedes completarlo luego en Servicios"
            />
            <label className="block text-sm text-gray-700 mb-1">Precio de venta (S/)</label>
            <input
              id="salePriceInput"
              type="number"
              value={soldModal.price}
              onChange={(e) => setSoldModal({ ...soldModal, price: e.target.value })}
              className="w-full border rounded px-3 py-2 mb-3"
            />
            <label className="block text-sm text-gray-700 mb-1">Nombre del cliente</label>
            <input
              value={soldModal.customerName}
              onChange={(e) => setSoldModal({ ...soldModal, customerName: e.target.value })}
              className="w-full border rounded px-3 py-2 mb-3"
              placeholder="Nombre"
            />
            <label className="block text-sm text-gray-700 mb-1">Número o usuario de WhatsApp</label>
            <input
              value={soldModal.customerPhone}
              onChange={(e) => setSoldModal({ ...soldModal, customerPhone: e.target.value })}
              className="w-full border rounded px-3 py-2 mb-3"
              placeholder="987654321 o @usuario"
              autoCapitalize="none"
            />
            <label className="block text-sm text-gray-700 mb-1">Tipo de cliente</label>
            <select
              value={soldModal.customerKind}
              onChange={(e) => setSoldModal({ ...soldModal, customerKind: e.target.value as any })}
              className="w-full border rounded px-3 py-2 mb-3 bg-white"
            >
              <option value="tranquilo">Tranquilo</option>
              <option value="medio">Medio</option>
              <option value="regateador">Regateador</option>
            </select>
            <label className="block text-sm text-gray-700 mb-1">Lugar de venta</label>
            <SalePlaceField
              placeType={soldModal.salePlaceType}
              location={soldModal.saleLocation}
              onChange={(salePlaceType, saleLocation) => setSoldModal({ ...soldModal, salePlaceType: salePlaceType as any, saleLocation })}
              selectClassName="w-full border rounded px-3 py-2 mb-3 bg-white"
              labelClassName="block text-sm text-gray-700 mb-1"
              inputClassName="w-full border rounded px-3 py-2 mb-4"
            />
            <DeliveryCostField
              value={soldModal.deliveryCost}
              onChange={(deliveryCost) => setSoldModal((m) => m ? { ...m, deliveryCost } : m)}
              contact={soldModal.customerPhone}
              productId={soldModal.row.product?.id}
              placeType={soldModal.salePlaceType}
              location={soldModal.saleLocation}
              disabled={selling}
              labelClassName="block text-sm text-gray-700 mb-1"
              inputClassName="w-full border rounded px-3 py-2"
            />
            {isAccessory(soldModal.row) && (
              <SaleQuantityField
                disabled={selling}
                quantity={soldModal.quantity}
                stock={Number(soldModal.row.product?.stock)}
                unitPrice={soldModal.price}
                total={saleTotal(soldModal.row, soldModal.price, parseSaleQuantity(soldModal.quantity, Number(soldModal.row.product?.stock)) ?? 0)}
                onChange={(quantity) => setSoldModal({ ...soldModal, quantity })}
              />
            )}
            <IncludedStockAccessories disabled={selling} value={soldModal.accesoriosStock} onChange={(accesoriosStock) => setSoldModal({ ...soldModal, accesoriosStock })} />
            <SaleClientPhoto disabled={selling} onChange={(upload) => { clientPhotoUploadRef.current = upload; }} />
            <div className="flex justify-end gap-2">
              <button disabled={selling} onClick={() => setSoldModal(null)} className="px-3 py-1 rounded border bg-white shadow-sm disabled:opacity-50">
                Cancelar
              </button>
                <button
                  disabled={selling}
                  className="px-3 py-1 rounded bg-amber-600 text-white shadow-sm disabled:cursor-wait disabled:opacity-60"
                  onClick={async () => {
                    if (sellingRef.current) return;
                    const looseAccessory = isAccessory(soldModal.row);
                    const quantity = looseAccessory ? parseSaleQuantity(soldModal.quantity, Number(soldModal.row.product?.stock)) : 1;
                    if (quantity === null) {
                      alert("Indica una cantidad entera entre 1 y el stock disponible");
                      return;
                    }
                    if (soldModal.salePlaceType === "otro" && !soldModal.saleLocation.trim()) {
                      alert("Elige a dónde se entregó");
                      return;
                    }
                    if (!soldModal.customerName.trim() || !soldModal.customerPhone.trim()) {
                      alert("Completa el nombre y el número o usuario de WhatsApp del cliente");
                      return;
                    }
                    // La foto se sube una sola vez: los reintentos reutilizan la URL.
                    const uploadedPhotoUrl = async () => {
                      if (soldModal.clientPhotoUrl || !clientPhotoUploadRef.current) return soldModal.clientPhotoUrl || undefined;
                      const url = await clientPhotoUploadRef.current();
                      if (url) setSoldModal((m) => m ? { ...m, clientPhotoUrl: url } : m);
                      return url;
                    };
                    try {
                      sellingRef.current = true;
                      setSelling(true);
                      const pid = soldModal.row.product?.id || soldModal.row.id;
                      const result = await markProductSold(pid, soldModal.date, looseAccessory ? saleTotal(soldModal.row, soldModal.price, quantity) : soldModal.price, {
                        name: soldModal.customerName,
                        phone: soldModal.customerPhone,
                        customerKind: soldModal.customerKind,
                        salePlaceType: soldModal.salePlaceType,
                        saleLocation: soldModal.salePlaceType === "otro" ? soldModal.saleLocation : "",
                        deliveryCost: soldModal.deliveryCost,
                        stagedId: soldModal.unit?.id || undefined,
                        ...stockSelectionPayload(soldModal.accesoriosStock),
                        ...(looseAccessory ? { cantidad: quantity } : {}),
                        exchangeRate: soldModal.exchangeRate || undefined,
                        clientPhotoUrl: await uploadedPhotoUrl(),
                      });
                      if (!result.ok && isOtherUnitAccessoryConflict(result.error)) {
                        // Otra unidad del grupo con accesorios distintos: se cierra el modal y se recarga, sin reintento.
                        alert(result.error);
                        setSoldModal(null);
                        try {
                          const { items: fresh } = await listAdminCatalog();
                          setItems(fresh as any);
                        } catch {}
                        return;
                      }
                      if (!result.ok && isStockAccessoryConflict(result.error)) {
                        // Recarga la unidad para mostrar los accesorios vigentes sin perder lo ya escrito.
                        const unitId = soldModal.accesoriosStock?.unitId;
                        try {
                          const { items: fresh } = await listAdminCatalog();
                          setItems(fresh as any);
                          const freshUnit = (fresh as any[]).flatMap((r: any) => [r.staged, ...(Array.isArray(r.linkedStaged) ? r.linkedStaged : [])])
                            .find((u: any) => u && unitId && String(u.id) === unitId);
                          setSoldModal((m) => m ? { ...m, accesoriosStock: freshUnit ? initialStockSelection(freshUnit) : m.accesoriosStock } : m);
                        } catch {}
                        alert(`${result.error} Revisa los accesorios marcados y pulsa Listo otra vez.`);
                        return;
                      }
                      if (!result.ok) throw new Error(result.error || "No se pudo marcar como vendido");
                      try {
                        const { items } = await listAdminCatalog();
                        setItems(items as any);
                      } catch {}
                      window.dispatchEvent(new Event("sales-updated"));
                      setSoldModal(null);
                    } catch (error) {
                      alert(error instanceof Error ? error.message : "No se pudo marcar como vendido");
                    } finally {
                      sellingRef.current = false;
                      setSelling(false);
                    }
                  }}
              >
                {selling ? "Registrando..." : "Listo"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
