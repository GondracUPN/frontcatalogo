"use client";

import React from "react";
import { listDeleteRequestsAction, resolveDeleteRequestAction, type DeleteRequest } from "./seller-actions";

const ACTION_LABEL: Record<DeleteRequest["action"], string> = { delete: "Eliminar del inventario", unpublish: "Retirar del catálogo" };

/** Solicitudes de eliminación pendientes. Solo se muestra si hay alguna (admin o vendedor externo dueño). */
export default function DeleteRequestsPanel() {
  const [items, setItems] = React.useState<DeleteRequest[]>([]);
  const [busyId, setBusyId] = React.useState("");
  const [error, setError] = React.useState("");

  const load = React.useCallback(async () => {
    const result = await listDeleteRequestsAction();
    if (result.ok) setItems(result.data.items || []);
  }, []);

  React.useEffect(() => {
    void load();
    const refresh = () => void load();
    window.addEventListener("staged-products-updated", refresh);
    return () => window.removeEventListener("staged-products-updated", refresh);
  }, [load]);

  const resolve = async (item: DeleteRequest, decision: "approve" | "reject") => {
    if (decision === "approve" && !confirm(`¿Aprobar: ${ACTION_LABEL[item.action].toLowerCase()} «${item.product_title}»?`)) return;
    setBusyId(item.id);
    setError("");
    const result = await resolveDeleteRequestAction(item.id, decision);
    setBusyId("");
    if (!result.ok) return setError(result.error);
    setItems((current) => current.filter((row) => row.id !== item.id));
    if (decision === "approve") {
      window.dispatchEvent(new Event("staged-products-updated"));
      window.dispatchEvent(new Event("catalog-products-updated"));
    }
  };

  if (!items.length && !error) return null;

  return (
    <section aria-label="Solicitudes de eliminación" className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <h2 className="text-base font-semibold text-amber-900">Solicitudes de eliminación ({items.length})</h2>
      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-2 text-sm text-red-800">{error}</div>}
      <ul className="grid gap-2">
        {items.map((item) => (
          <li key={item.id} className="flex flex-col gap-2 rounded-xl border border-amber-100 bg-white p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-semibold text-gray-900">{item.product_title}</div>
              <div className="text-gray-600">
                {ACTION_LABEL[item.action]}{item.sku ? ` · SKU ${item.sku}` : ""} · pedido por {item.requested_by_name || "un vendedor"}
              </div>
              {item.reason && <div className="text-gray-600">Motivo: {item.reason}</div>}
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={busyId === item.id} onClick={() => resolve(item, "reject")} className="min-h-11 rounded-lg border border-gray-300 bg-white px-3 disabled:opacity-50">Rechazar</button>
              <button type="button" disabled={busyId === item.id} onClick={() => resolve(item, "approve")} className="min-h-11 rounded-lg bg-red-600 px-3 font-semibold text-white disabled:opacity-50">Aprobar</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
