"use client";
import { accessorySku, hasAccessorySku, isAccessory } from "@/lib/accessories";
import { accessoryUnitCost } from "@/lib/services-accessories";
import SaleQuantityField, { parseSaleQuantity, saleTotal } from "./SaleQuantityField";
import React from "react";
import SaleClientPhoto, { type ClientPhotoUpload } from "./SaleClientPhoto";
import SalePlaceField from "./SalePlaceField";
import DeliveryCostField from "./DeliveryCostField";
import IncludedStockAccessories, { initialStockSelection, isOtherUnitAccessoryConflict, isStockAccessoryConflict, stockSelectionPayload, type StockAccessorySelection } from "./IncludedStockAccessories";
import dynamic from "next/dynamic";
import { deleteStaged, listAdminCatalog, listStaged, markStagedProductSold } from "../../actions";
import { coalesceRefresh } from "./coalesceRefresh";
import { dateInputInPeru } from "../../utils/peruTime";
import { DeleteIcon, PublishIcon, SellIcon } from "./ActionIcons";
import { depositLabel, emptyReservationForm, ReservationForm } from "../solicitudes/ReservationsPanel";
import { cancelReservationAction } from "../solicitudes/actions";

const StagedPublishModal = dynamic(() => import("./PublishModal"), { ssr: false });

/** "2026-12-05" → "05/12". */
const reservationDay = (key: unknown) => {
  const text = String(key || "");
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? `${text.slice(8, 10)}/${text.slice(5, 7)}` : "-";
};

export default function StagedManager({ initialItems, sealedPresets = [], canDelete = true, deleteMode = "direct", search = "", onlyCategory }: { initialItems: any[]; sealedPresets?: any[]; canDelete?: boolean; deleteMode?: "direct" | "request"; search?: string; onlyCategory?: string }) {
  const [items, setItems] = React.useState<any[]>(initialItems || []);
  // Presets de sellados: empiezan con los de la carga de la página y se recalculan cuando cambia el
  // catálogo (antes se refrescaban porque cada publicación volvía a renderizar toda la página).
  const [livePresets, setLivePresets] = React.useState<any[]>(sealedPresets);
  const [open, setOpen] = React.useState<null | any>(null);
  const [expandedGroups, setExpandedGroups] = React.useState<Set<string>>(new Set());
  const [soldModal, setSoldModal] = React.useState<null | {
    item: any;
    accesoriosStock?: StockAccessorySelection | null;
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
  }>(null);
  const [selling, setSelling] = React.useState(false);
  // Editar (fechas, monto, cliente) o anular la reserva directamente desde Inventario.
  const [reservationEdit, setReservationEdit] = React.useState<null | { id: string; form: typeof emptyReservationForm }>(null);
  const [reservationBusy, setReservationBusy] = React.useState("");
  const clientPhotoUploadRef = React.useRef<ClientPhotoUpload | null>(null);
  const sellingRef = React.useRef(false);

  const displaySku = (value: unknown) => String(value || "").trim().replace(/^svc(?=[-_\s]*\d)/i, "MS");
  const timeOf = (it: any) => new Date(it?.created_at || it?.updated_at || 0).getTime() || 0;
  const matchesSearch = (value: unknown, term: string) => {
    const text = String(value || "").toLowerCase();
    return term.toLowerCase().split(/\s+/).filter(Boolean).every((part) => text.includes(part));
  };

  React.useEffect(() => {
    const refreshStaged = async () => {
      try {
        const res = await coalesceRefresh("staged-all", () => listStaged({ pageSize: "all" }));
        setItems((Array.isArray(res?.items) ? res.items : []).filter((item: any) => !onlyCategory || item.category === onlyCategory));
      } catch {}
    };
    window.addEventListener("staged-products-updated", refreshStaged);
    return () => window.removeEventListener("staged-products-updated", refreshStaged);
  }, [onlyCategory]);

  React.useEffect(() => {
    const refreshPresets = async () => {
      try {
        const [staged, catalog] = await Promise.all([
          coalesceRefresh("staged-all", () => listStaged({ pageSize: "all" })),
          coalesceRefresh("admin-catalog", () => listAdminCatalog()),
        ]);
        const stagedItems = Array.isArray(staged?.items) ? staged.items : [];
        const catalogItems = Array.isArray(catalog?.items) ? catalog.items : [];
        setLivePresets([...stagedItems, ...catalogItems.map((row: any) => row?.staged).filter(Boolean)]);
      } catch {}
    };
    window.addEventListener("catalog-products-updated", refreshPresets);
    return () => window.removeEventListener("catalog-products-updated", refreshPresets);
  }, []);

  const costoCompra = (it: any) => {
    try {
      const notes = it?.notes && typeof it.notes === "string" ? JSON.parse(it.notes) : (it?.notes || {});
      if (isAccessory(it)) {
        // Accesorios: costo UNITARIO (el total histórico del lote no se reescribe).
        const unit = accessoryUnitCost(notes);
        return unit === null ? "-" : `S/ ${unit.toFixed(2)}`;
      }
      const v = notes?.valor || notes?.specs?.valor || {};
      const c = Number(v?.costoTotal ?? v?.valorSoles ?? 0);
      if (!isFinite(c) || c <= 0) return "-";
      return `S/ ${c.toFixed(2)}`;
    } catch {
      return "-";
    }
  };

  const normalizeGroupTitle = (value: unknown) =>
    String(value || "Sin titulo")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}+/gu, "")
      .replace(/\s+/g, " ");

  const parseNotes = (it: any) => {
    try {
      return it?.notes && typeof it.notes === "string" ? JSON.parse(it.notes) : it?.notes || {};
    } catch {
      return {};
    }
  };

  const groupKeyFor = (it: any) => {
    const notes = parseNotes(it);
    const variantGroup = String(it?.variant_group || notes?.variantGroup || notes?.variant_group || "").trim();
    return variantGroup ? `variant:${variantGroup.toLowerCase()}` : `title:${normalizeGroupTitle(it?.title)}`;
  };

  const priceValue = (it: any) => {
    const n = Number(it?.price || 0);
    return Number.isFinite(n) ? n : 0;
  };

  const costValue = (it: any) => {
    const n = Number(costoCompra(it).replace(/[^\d.]/g, ""));
    return Number.isFinite(n) ? n : 0;
  };

  const formatRange = (values: number[], prefix = "") => {
    const clean = values.filter((v) => Number.isFinite(v) && v > 0);
    if (!clean.length) return "-";
    const min = Math.min(...clean);
    const max = Math.max(...clean);
    if (Math.abs(min - max) < 0.001) return `${prefix}${min.toFixed(2)}`;
    return `${prefix}${min.toFixed(2)} - ${prefix}${max.toFixed(2)}`;
  };

  const groupedItems = (() => {
    const map = new Map<string, any[]>();
    const term = search.trim().toLowerCase();
    items
      .filter((it) => !term || (hasAccessorySku(it) ? accessorySku(it) : displaySku(it?.sku)).toLowerCase().includes(term) || matchesSearch(it?.title, term))
      .forEach((it) => {
      const key = groupKeyFor(it);
      map.set(key, [...(map.get(key) || []), it]);
    });
    return Array.from(map.entries())
      .map(([key, rows]) => ({ key, rows: rows.slice().sort((a, b) => timeOf(b) - timeOf(a)) }))
      .sort((a, b) => timeOf(b.rows[0]) - timeOf(a.rows[0]));
  })();

  const toggleGroup = (key: string) => {
    setExpandedGroups((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const deleteItem = async (it: any) => {
    const asRequest = deleteMode === "request";
    if (!confirm(asRequest ? "¿Solicitar que se elimine este producto del inventario? Se eliminará cuando lo aprueben." : "¿Eliminar este borrador del inventario?")) return;
    try {
      const result = await deleteStaged(it.id);
      if (result.requested) {
        alert(result.alreadyRequested ? "Ya hay una solicitud pendiente para eliminar este producto." : `Solicitud enviada. Se eliminará cuando la apruebe ${result.approver === "seller" ? "el vendedor responsable" : "el administrador"}.`);
        return;
      }
      setItems((arr) => arr.filter((a) => a.id !== it.id));
      window.dispatchEvent(new Event("staged-products-updated"));
    } catch (error) {
      alert(error instanceof Error ? error.message : "No se pudo eliminar el borrador");
    }
  };

  const editReservation = (it: any) => {
    const r = it.reservation;
    const amount = Number(r?.amount || 0);
    setReservationEdit({
      id: r.id,
      form: {
        ...emptyReservationForm,
        stagedId: it.id,
        productLabel: `${it.title || "Equipo"} · SKU ${displaySku(it.sku) || "-"}`,
        customerName: r.customerName || "",
        customerContact: r.customerContact || "",
        amount: amount > 0 ? String(amount) : "",
        noDeposit: !(amount > 0),
        mode: r.fromDate ? "range" : "day",
        fromDate: String(r.fromDate || "").slice(0, 10),
        untilDate: String(r.untilDate || "").slice(0, 10),
        note: r.note || "",
      },
    });
  };

  const cancelReservation = async (it: any) => {
    if (!confirm(`¿Anular la reserva de ${it.title || "este equipo"}? El equipo queda libre en Inventario para venderlo o publicarlo.`)) return;
    setReservationBusy(it.id);
    const result = await cancelReservationAction(it.reservation.id);
    setReservationBusy("");
    if (!result.ok) return alert(result.error);
    window.dispatchEvent(new Event("staged-products-updated"));
  };

  const openForPublish = (it: any) => {
    setOpen({
      ...it,
      __sealedPresets: livePresets,
      __mergeStock: isAccessory(it) ? undefined : 1,
      __mergeStagedIds: [],
      __mergeInitialSkus: [],
      __mergeCandidates: items.filter((candidate) => String(candidate?.id || "") !== String(it?.id || "")),
    });
  };

  const renderItemRow = (it: any, nested = false) => (
    <tr key={it.id} className={`border-t ${nested ? "bg-white max-sm:ml-4" : ""}`}>
      <td className={`p-2 text-gray-900 font-medium ${nested ? "pl-6" : ""}`}>
        {it.title}
        {isAccessory(it) && <div className="text-xs font-normal text-gray-600">{Number(it.stock || 0)} disponibles</div>}
      </td>
      <td data-label="SKU" className="p-2 text-gray-900">{(hasAccessorySku(it) ? accessorySku(it) : displaySku(it.sku))}</td>
      <td data-label="Costo compra" className="p-2 text-gray-900">{costoCompra(it)}</td>
      <td data-label="Precio" className="p-2 text-gray-900">{it.price}</td>
      <td data-label="Estado" className="p-2">
        {it.reservation ? (
          <span
            className={`inline-block rounded px-2 py-1 text-xs font-semibold ${it.reservation.overdue ? "bg-red-100 text-red-800" : "bg-violet-100 text-violet-800"}`}
            title={`${it.reservation.customerName || "Cliente"} · ${it.reservation.customerContact}`}
          >
            {it.reservation.overdue ? "Reserva atrasada" : "Reservado"} · {depositLabel(it.reservation.amount)} · hasta {reservationDay(it.reservation.untilDate)}
          </span>
        ) : (
          <span className="px-2 py-1 rounded bg-gray-100 text-gray-900">{it.status}</span>
        )}
      </td>
      <td className="p-2 flex flex-wrap gap-2">
        {/* Reservado: no se publica hasta que la reserva venza; entonces el botón sale en rojo. */}
        {(!it.reservation || it.reservation.overdue) && (
          <button
            onClick={() => openForPublish(it)}
            className={`rounded p-2 text-white ${it.reservation ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700"}`}
            aria-label={it.reservation ? "Publicar producto (reserva vencida)" : "Publicar producto"}
            title={it.reservation ? "Publicar (la reserva venció sin pago)" : "Publicar"}
          >
            <PublishIcon />
          </button>
        )}
        <button
          onClick={() => setSoldModal({
            item: it,
            accesoriosStock: initialStockSelection(it),
            date: dateInputInPeru(),
            price: String(it?.price || 0),
            quantity: "1",
            exchangeRate: "",
            customerName: it.reservation?.customerName || "",
            customerPhone: it.reservation?.customerContact || "",
            customerKind: "tranquilo",
            salePlaceType: "",
            saleLocation: "",
            deliveryCost: "",
          })}
          className={`rounded p-2 text-white ${it.reservation ? "bg-violet-600 hover:bg-violet-700" : "bg-amber-600 hover:bg-amber-700"}`}
          aria-label={it.reservation ? "Vender producto reservado" : "Vender producto"}
          title={it.reservation ? "Vender al cliente que reservó" : "Vender"}
        >
          <SellIcon />
        </button>
        {it.reservation && (
          <>
            <button
              type="button"
              disabled={reservationBusy === it.id}
              onClick={() => editReservation(it)}
              className="rounded border border-violet-300 px-2 py-1 text-xs font-semibold text-violet-800 hover:bg-violet-50 disabled:opacity-50"
              title="Cambiar la fecha, el monto o el cliente de la reserva"
            >
              Editar reserva
            </button>
            <button
              type="button"
              disabled={reservationBusy === it.id}
              onClick={() => cancelReservation(it)}
              className="rounded border border-red-300 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
              title="Anular la reserva: el equipo queda libre en Inventario"
            >
              {reservationBusy === it.id ? "Anulando…" : "Anular reserva"}
            </button>
          </>
        )}
        {canDelete && !it.reservation && (
          <button
            onClick={() => deleteItem(it)}
            className="rounded bg-red-600 p-2 text-white hover:bg-red-700"
            aria-label={deleteMode === "request" ? "Solicitar eliminar producto" : "Eliminar producto"}
            title={deleteMode === "request" ? "Solicitar eliminación" : "Eliminar"}
          >
            <DeleteIcon />
          </button>
        )}
      </td>
    </tr>
  );

  return (
    <div className="overflow-auto">
      <table className="m-cards min-w-full text-sm">
        <thead>
          <tr className="text-left text-gray-700">
            <th className="p-2">Titulo</th>
            <th className="p-2">SKU</th>
            <th className="p-2">Costo compra</th>
            <th className="p-2">Precio</th>
            <th className="p-2">Estado</th>
            <th className="p-2">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {groupedItems.map(({ key, rows }) => {
            const first = rows[0];
            const isGrouped = rows.length > 1;
            const expanded = expandedGroups.has(key);
            if (!isGrouped) return renderItemRow(first, false);

            // Los accesorios muestran su código comercial (ACC-n), nunca el identificador de lote.
            const skus = Array.from(new Set(rows.map((it) => (hasAccessorySku(it) ? accessorySku(it) : displaySku(it.sku))).filter(Boolean)));
            const statuses = Array.from(new Set(rows.map((it) => String(it.status || "").trim()).filter(Boolean))).join(", ");
            const accessoryStock = rows.every(isAccessory) ? rows.reduce((total, it) => total + Number(it.stock || 0), 0) : null;

            return (
              <React.Fragment key={key}>
                <tr className="border-t bg-gray-50/80">
                  <td className="p-2 text-gray-900 font-semibold">
                    {first.title}
                    <div className="mt-1 text-xs font-medium text-gray-500">
                      {accessoryStock == null ? `${rows.length} unidades agrupadas` : `${accessoryStock} disponibles`}
                    </div>
                  </td>
                  <td data-label="SKU" className="p-2 text-gray-900">
                    <div className="flex sm:min-w-40 flex-wrap gap-1">
                      {skus.length
                        ? skus.map((sku, index) => (
                            <span key={`${sku}-${index}`} className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs">
                              {sku}
                            </span>
                          ))
                        : "-"}
                    </div>
                  </td>
                  <td data-label="Costo compra" className="p-2 text-gray-900">{formatRange(rows.map(costValue), "S/ ")}</td>
                  <td data-label="Precio" className="p-2 text-gray-900">{formatRange(rows.map(priceValue))}</td>
                  <td data-label="Estado" className="p-2"><span className="px-2 py-1 rounded bg-gray-100 text-gray-900">{statuses || "-"}</span></td>
                  <td className="p-2">
                    <button onClick={() => toggleGroup(key)} className="px-3 py-1 rounded bg-gray-900 text-white">
                      {expanded ? "Ocultar" : "Ver unidades"}
                    </button>
                  </td>
                </tr>
                {expanded && rows.map((it) => renderItemRow(it, true))}
              </React.Fragment>
            );
          })}
          {!groupedItems.length && (
            <tr><td className="p-3 text-gray-500" colSpan={6}>No se encontraron productos.</td></tr>
          )}
        </tbody>
      </table>

      {open && (
        <StagedPublishModal
          item={open}
          onClose={() => setOpen(null)}
          onSaved={(updated) => {
            const merged = new Set([String(updated.id), ...(Array.isArray(updated.__mergeStagedIds) ? updated.__mergeStagedIds.map(String) : [])]);
            setItems((arr) => arr.filter((a) => !merged.has(String(a.id))));
            setOpen(null);
            window.dispatchEvent(new Event("staged-products-updated"));
            window.dispatchEvent(new Event("catalog-products-updated"));
          }}
        />
      )}

      {soldModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-3 sm:p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Vender desde inventario</h3>
                <p className="text-sm text-gray-600">{soldModal.item?.title} · {(hasAccessorySku(soldModal.item || {}) ? accessorySku(soldModal.item) : displaySku(soldModal.item?.sku))}</p>
              </div>
              <button disabled={selling} onClick={() => setSoldModal(null)} aria-label="Cerrar" className="text-xl text-gray-500 disabled:opacity-40">×</button>
            </div>
            <label className="mb-1 block text-sm text-gray-700">Fecha de venta</label>
            <input type="date" value={soldModal.date} onChange={(e) => setSoldModal({ ...soldModal, date: e.target.value })} className="mb-3 w-full rounded border px-3 py-2" />
            <label className="mb-1 block text-sm text-gray-700">Precio de venta</label>
            <input type="number" min="0" step="0.01" value={soldModal.price} onChange={(e) => setSoldModal({ ...soldModal, price: e.target.value })} className="mb-3 w-full rounded border px-3 py-2" />
            <label className="mb-1 block text-sm text-gray-700">Tipo de cambio (opcional)</label>
            <input type="number" min="0.0001" step="0.0001" value={soldModal.exchangeRate} onChange={(e) => setSoldModal({ ...soldModal, exchangeRate: e.target.value })} className="mb-3 w-full rounded border px-3 py-2" placeholder="Puedes completarlo luego en Servicios" />
            <label className="mb-1 block text-sm text-gray-700">Nombre del cliente</label>
            <input value={soldModal.customerName} onChange={(e) => setSoldModal({ ...soldModal, customerName: e.target.value })} className="mb-3 w-full rounded border px-3 py-2" placeholder="Nombre y apellido" />
            <label className="mb-1 block text-sm text-gray-700">Número o usuario de WhatsApp</label>
            <input value={soldModal.customerPhone} onChange={(e) => setSoldModal({ ...soldModal, customerPhone: e.target.value })} className="mb-3 w-full rounded border px-3 py-2" placeholder="999 999 999 o @usuario" autoCapitalize="none" />
            <label className="mb-1 block text-sm text-gray-700">Tipo de cliente</label>
            <select value={soldModal.customerKind} onChange={(e) => setSoldModal({ ...soldModal, customerKind: e.target.value as any })} className="mb-3 w-full rounded border px-3 py-2">
              <option value="tranquilo">Tranquilo</option>
              <option value="medio">Medio</option>
              <option value="regateador">Regateador</option>
            </select>
            <label className="mb-1 block text-sm text-gray-700">Lugar de venta</label>
            <SalePlaceField
              placeType={soldModal.salePlaceType}
              location={soldModal.saleLocation}
              onChange={(salePlaceType, saleLocation) => setSoldModal({ ...soldModal, salePlaceType: salePlaceType as any, saleLocation })}
              emptyLabel="Seleccionar"
              otherLabel="Otro lugar"
              selectClassName="mb-3 w-full rounded border px-3 py-2"
              labelClassName="mb-1 block text-sm text-gray-700"
              inputClassName="mb-4 w-full rounded border px-3 py-2"
            />
            <DeliveryCostField
              value={soldModal.deliveryCost}
              onChange={(deliveryCost) => setSoldModal((m) => m ? { ...m, deliveryCost } : m)}
              contact={soldModal.customerPhone}
              productId={soldModal.item?.source_id}
              placeType={soldModal.salePlaceType}
              location={soldModal.saleLocation}
              disabled={selling}
              labelClassName="mb-1 block text-sm text-gray-700"
              inputClassName="w-full rounded border px-3 py-2"
            />
            {isAccessory(soldModal.item || {}) && (
              <SaleQuantityField
                disabled={selling}
                quantity={soldModal.quantity}
                stock={Number(soldModal.item?.stock)}
                unitPrice={soldModal.price}
                total={saleTotal(soldModal.item, soldModal.price, parseSaleQuantity(soldModal.quantity, Number(soldModal.item?.stock)) ?? 0)}
                onChange={(quantity) => setSoldModal({ ...soldModal, quantity })}
              />
            )}
            <IncludedStockAccessories disabled={selling} value={soldModal.accesoriosStock} onChange={(accesoriosStock) => setSoldModal({ ...soldModal, accesoriosStock })} />
            <SaleClientPhoto disabled={selling} onChange={(upload) => { clientPhotoUploadRef.current = upload; }} />
            <div className="flex justify-end gap-2">
              <button disabled={selling} onClick={() => setSoldModal(null)} className="rounded border px-3 py-1 disabled:opacity-50">Cancelar</button>
              <button
                disabled={selling}
                className="rounded bg-amber-600 px-3 py-1 text-white disabled:cursor-wait disabled:opacity-60"
                onClick={async () => {
                  if (sellingRef.current) return;
                  if (!soldModal.date || !soldModal.price || Number(soldModal.price) < 0) {
                    alert("Completa la fecha y el precio de venta");
                    return;
                  }
                  if (soldModal.salePlaceType === "otro" && !soldModal.saleLocation.trim()) {
                    alert("Elige a dónde se entregó");
                    return;
                  }
                  const looseAccessory = isAccessory(soldModal.item || {});
                  const quantity = looseAccessory ? parseSaleQuantity(soldModal.quantity, Number(soldModal.item?.stock)) : 1;
                  if (quantity === null) {
                    alert("Indica una cantidad entera entre 1 y el stock disponible");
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
                  sellingRef.current = true;
                  setSelling(true);
                  try {
                    const result = await markStagedProductSold(soldModal.item.id, soldModal.date, looseAccessory ? saleTotal(soldModal.item, soldModal.price, quantity) : soldModal.price, {
                      name: soldModal.customerName,
                      phone: soldModal.customerPhone,
                      customerKind: soldModal.customerKind,
                      salePlaceType: soldModal.salePlaceType,
                      saleLocation: soldModal.salePlaceType === "otro" ? soldModal.saleLocation : "",
                        deliveryCost: soldModal.deliveryCost,
                      exchangeRate: soldModal.exchangeRate || undefined,
                      clientPhotoUrl: await uploadedPhotoUrl(),
                      ...stockSelectionPayload(soldModal.accesoriosStock),
                      ...(looseAccessory ? { cantidad: quantity } : {}),
                    });
                    if (!result.ok && isOtherUnitAccessoryConflict(result.error)) {
                      // Otra unidad del grupo con accesorios distintos: se cierra el modal y se recarga, sin reintento.
                      alert(result.error);
                      setSoldModal(null);
                      try {
                        const res = await listStaged({ pageSize: "all" });
                        setItems(Array.isArray(res?.items) ? res.items : []);
                      } catch {}
                      return;
                    }
                    if (!result.ok && isStockAccessoryConflict(result.error)) {
                      // Recarga la unidad para mostrar los accesorios vigentes sin perder lo ya escrito.
                      try {
                        const res = await listStaged({ pageSize: "all" });
                        const fresh = Array.isArray(res?.items) ? res.items : [];
                        setItems(fresh);
                        const freshUnit = fresh.find((u: any) => String(u?.id) === String(soldModal.item?.id));
                        setSoldModal((m) => m ? { ...m, accesoriosStock: freshUnit ? initialStockSelection(freshUnit) : m.accesoriosStock } : m);
                      } catch {}
                      alert(`${result.error} Revisa los accesorios marcados y pulsa Registrar venta otra vez.`);
                      return;
                    }
                    if (!result.ok) throw new Error(result.error || "No se pudo registrar la venta");
                    const res = await listStaged({ pageSize: "all" });
                    setItems(Array.isArray(res?.items) ? res.items : []);
                    window.dispatchEvent(new Event("staged-products-updated"));
                    window.dispatchEvent(new Event("sales-updated"));
                    setSoldModal(null);
                  } catch (error) {
                    alert(error instanceof Error ? error.message : "No se pudo registrar la venta");
                  } finally {
                    sellingRef.current = false;
                    setSelling(false);
                  }
                }}
              >
                {selling ? "Registrando..." : "Registrar venta"}
              </button>
            </div>
          </div>
        </div>
      )}
      {reservationEdit && (
        <ReservationForm
          id={reservationEdit.id}
          initial={reservationEdit.form}
          onClose={() => setReservationEdit(null)}
          onSaved={() => {
            setReservationEdit(null);
            window.dispatchEvent(new Event("staged-products-updated"));
          }}
        />
      )}
    </div>
  );
}
