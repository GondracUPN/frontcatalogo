"use client";

import React from "react";
import {
  cancelReservationAction,
  listReservationsAction,
  saveReservationAction,
  searchReservableProductsAction,
  type Reservation,
  type ReservationInput,
  type ReservationView,
  type ReservableProduct,
} from "./actions";
import { limaParts } from "./contact";

export type ReservationPrefill = { customerName?: string; customerContact?: string; productQuery?: string };

const VIEWS: [ReservationView, string][] = [["active", "Activas"], ["overdue", "Atrasadas"], ["paid", "Pagadas"], ["cancelled", "Canceladas"], ["released", "Liberadas"]];
const STATUS_LABELS: Record<string, string> = { paid: "Pagada", cancelled: "Cancelada", released: "Liberada" };

const money = (value: unknown) => `S/ ${Number(value || 0).toFixed(2)}`;
/** Texto del adelanto: "sin adelanto" para clientes de confianza que reservan sin dejar dinero. */
export const depositLabel = (value: unknown) => (Number(value || 0) > 0 ? money(value) : "sin adelanto");
const shortDay = (key: string | null) => (key ? `${key.slice(8, 10)}/${key.slice(5, 7)}/${key.slice(0, 4)}` : "");
const datesLabel = (item: { from_date: string | null; until_date: string }) =>
  item.from_date ? `Del ${shortDay(item.from_date)} al ${shortDay(item.until_date)}` : `Hasta el ${shortDay(item.until_date)}`;

type Form = {
  stagedId: string;
  productLabel: string;
  query: string;
  customerName: string;
  customerContact: string;
  amount: string;
  /** Reserva sin dinero (cliente frecuente de confianza): el monto se guarda como 0. */
  noDeposit: boolean;
  mode: "day" | "range";
  fromDate: string;
  untilDate: string;
  note: string;
};

export const emptyReservationForm: Form = { stagedId: "", productLabel: "", query: "", customerName: "", customerContact: "", amount: "", noDeposit: false, mode: "day", fromDate: "", untilDate: "", note: "" };

export default function ReservationsPanel({ prefill, onPrefillUsed }: { prefill: ReservationPrefill | null; onPrefillUsed: () => void }) {
  const [view, setView] = React.useState<ReservationView>("active");
  const [items, setItems] = React.useState<Reservation[]>([]);
  const [counts, setCounts] = React.useState({ active: 0, overdue: 0 });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [busyId, setBusyId] = React.useState("");
  const [editing, setEditing] = React.useState<{ id: string | null; form: Form } | null>(null);

  const load = React.useCallback(async (status: ReservationView) => {
    setLoading(true);
    setError("");
    const result = await listReservationsAction(status);
    setLoading(false);
    if (result.ok) {
      setItems(result.data.items);
      setCounts(result.data.counts || { active: 0, overdue: 0 });
    } else setError(result.error);
  }, []);

  React.useEffect(() => { void load(view); }, [load, view]);

  React.useEffect(() => {
    if (!prefill) return;
    setEditing({ id: null, form: { ...emptyReservationForm, customerName: prefill.customerName || "", customerContact: prefill.customerContact || "", query: prefill.productQuery || "" } });
    onPrefillUsed();
  }, [prefill, onPrefillUsed]);

  const cancel = async (item: Reservation) => {
    if (!window.confirm(`¿Cancelar la reserva de ${item.product_title}? El equipo queda libre en Inventario para venderlo o publicarlo.`)) return;
    setBusyId(item.id);
    setError("");
    const result = await cancelReservationAction(item.id);
    setBusyId("");
    if (result.ok) void load(view);
    else setError(result.error);
  };

  const edit = (item: Reservation) => setEditing({
    id: item.id,
    form: {
      ...emptyReservationForm,
      stagedId: item.staged_id,
      productLabel: `${item.product_title}${item.sku ? ` · SKU ${item.sku}` : ""}`,
      customerName: item.customer_name || "",
      customerContact: item.customer_contact,
      amount: Number(item.deposit_amount || 0) > 0 ? String(Number(item.deposit_amount)) : "",
      noDeposit: !(Number(item.deposit_amount || 0) > 0),
      mode: item.from_date ? "range" : "day",
      fromDate: item.from_date || "",
      untilDate: item.until_date,
      note: item.note || "",
    },
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {VIEWS.map(([value, label]) => {
            const count = value === "active" ? counts.active : value === "overdue" ? counts.overdue : 0;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setView(value)}
                className={`min-h-11 shrink-0 rounded-full px-4 text-sm ${view === value ? (value === "overdue" ? "bg-red-600 font-semibold text-white" : "bg-gray-900 font-semibold text-white") : value === "overdue" && count > 0 ? "border border-red-300 bg-red-50 font-semibold text-red-700" : "border border-gray-300 bg-white text-gray-700"}`}
              >
                {label}{count > 0 ? ` (${count})` : ""}
              </button>
            );
          })}
        </div>
        <button type="button" onClick={() => setEditing({ id: null, form: emptyReservationForm })} className="min-h-11 rounded-lg bg-gray-900 px-4 text-sm font-semibold text-white">
          Reservar equipo
        </button>
      </div>
      <p className="text-xs text-gray-600">
        El equipo reservado sale del catálogo y queda en espera en Inventario. Cuando el cliente pague, véndelo desde Inventario y la reserva se cierra como pagada. Si pasa la fecha límite sin pagar, queda como atrasada y ya se puede volver a publicar.
      </p>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
      {loading && <div role="status" className="text-sm text-gray-500">Cargando…</div>}
      {!loading && items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-600">No hay reservas en esta vista.</div>
      )}

      <ul className="grid gap-2">
        {items.map((item) => (
          <li key={item.id} className={`space-y-2 rounded-2xl border bg-white p-4 text-sm shadow-sm ${item.overdue ? "border-red-300" : "border-gray-200"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-base font-semibold text-gray-900">{item.product_title}</span>
              {item.status === "active" ? (
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${item.overdue ? "bg-red-100 text-red-800" : "bg-violet-100 text-violet-800"}`}>{item.overdue ? "Atrasada" : "En espera de pago"}</span>
              ) : (
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">{STATUS_LABELS[item.status] || item.status}</span>
              )}
            </div>
            <div className="text-gray-700">SKU {item.sku || "-"} · {Number(item.deposit_amount || 0) > 0 ? <>Reservado con <strong>{money(item.deposit_amount)}</strong></> : <strong>Reservado sin adelanto</strong>}</div>
            <div className={item.overdue ? "font-semibold text-red-700" : "text-gray-700"}>{datesLabel(item)}</div>
            <div className="text-gray-700">
              {item.customer_name || "Cliente sin nombre"} · {item.customer_contact.startsWith("@") ? `Usuario WhatsApp: ${item.customer_contact}` : item.customer_contact}
            </div>
            {item.note && <div className="rounded-lg bg-gray-50 p-2 text-gray-700">{item.note}</div>}
            {item.status !== "active" && item.closed_at && <div className="text-xs text-gray-500">Cerrada el {shortDay(limaParts(item.closed_at).key)}</div>}
            {item.status === "active" && (
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busyId === item.id} onClick={() => edit(item)} className="min-h-11 rounded-lg border border-gray-300 px-3 disabled:opacity-50">Editar / ampliar plazo</button>
                <button type="button" disabled={busyId === item.id} onClick={() => cancel(item)} className="min-h-11 rounded-lg border border-red-200 px-3 text-red-700 disabled:opacity-50">Cancelar reserva</button>
              </div>
            )}
          </li>
        ))}
      </ul>

      {editing && (
        <ReservationForm
          id={editing.id}
          initial={editing.form}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setView("active");
            void load("active");
            window.dispatchEvent(new Event("staged-products-updated"));
          }}
        />
      )}
    </div>
  );
}

export function ReservationForm({ id, initial, onClose, onSaved }: { id: string | null; initial: Form; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = React.useState<Form>(initial);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const [results, setResults] = React.useState<ReservableProduct[] | null>(null);
  const [searching, setSearching] = React.useState(false);
  const field = (name: keyof Form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((current) => ({ ...current, [name]: event.target.value }));

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !saving) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  const search = React.useCallback(async (term: string) => {
    if (term.trim().length < 2) return;
    setSearching(true);
    const result = await searchReservableProductsAction(term);
    setSearching(false);
    setResults(result.ok ? result.data.items : []);
  }, []);

  // Desde una solicitud: busca de inmediato el equipo pedido.
  const initialQuery = initial.query;
  React.useEffect(() => { if (!id && initialQuery) void search(initialQuery); }, [id, initialQuery, search]);

  const pick = (product: ReservableProduct) => {
    setForm((current) => ({ ...current, stagedId: product.id, productLabel: `${product.title} · SKU ${product.sku || "-"}`, query: "" }));
    setResults(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setError("");
    if (!form.stagedId) return setError("Busca y elige el equipo a reservar.");
    if (!form.untilDate) return setError(form.mode === "range" ? "Indica hasta qué fecha dura la reserva." : "Indica el día límite de pago.");
    if (form.mode === "range" && !form.fromDate) return setError("Indica desde qué fecha empieza la reserva.");
    if (form.mode === "range" && form.fromDate > form.untilDate) return setError("La fecha de inicio no puede ser posterior a la fecha límite.");
    if (!form.noDeposit && !(Number(form.amount) > 0)) return setError("Indica con cuánto dinero se reservó o marca «Sin adelanto».");
    const body: Partial<ReservationInput> = {
      customerName: form.customerName,
      customerContact: form.customerContact,
      amount: form.noDeposit ? "0" : form.amount,
      fromDate: form.mode === "range" ? form.fromDate : "",
      untilDate: form.untilDate,
      note: form.note,
    };
    if (!id) body.stagedId = form.stagedId;
    setSaving(true);
    const result = await saveReservationAction(id, body);
    setSaving(false);
    if (result.ok) onSaved();
    else setError(result.error);
  };

  const today = limaParts(new Date()).key;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => !saving && onClose()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={id ? "Editar reserva" : "Reservar equipo"}
        onSubmit={submit}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[92vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-2xl bg-white p-4 text-sm shadow-xl sm:rounded-2xl"
      >
        <h2 className="text-lg font-semibold text-gray-900">{id ? "Editar reserva" : "Reservar equipo"}</h2>

        <div className="grid gap-1">
          <span>Equipo</span>
          {form.stagedId ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2">
              <span className="font-medium text-gray-900">{form.productLabel}</span>
              {!id && <button type="button" onClick={() => setForm((current) => ({ ...current, stagedId: "", productLabel: "" }))} className="min-h-10 shrink-0 rounded-lg border border-gray-300 bg-white px-3">Cambiar</button>}
            </div>
          ) : (
            <>
              <div className="flex gap-2">
                <input
                  aria-label="Buscar equipo"
                  value={form.query}
                  onChange={field("query")}
                  onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void search(form.query); } }}
                  maxLength={100}
                  placeholder="Busca por modelo o SKU"
                  className="min-h-11 w-full rounded-lg border px-3"
                />
                <button type="button" onClick={() => search(form.query)} disabled={searching || form.query.trim().length < 2} className="min-h-11 shrink-0 rounded-lg border border-gray-300 px-3 disabled:opacity-50">{searching ? "…" : "Buscar"}</button>
              </div>
              {results && results.length === 0 && <div className="text-gray-500">No se encontraron equipos disponibles.</div>}
              {results && results.length > 0 && (
                <ul className="max-h-56 divide-y overflow-y-auto rounded-lg border">
                  {results.map((product) => (
                    <li key={product.id}>
                      <button type="button" disabled={product.reserved} onClick={() => pick(product)} className="min-h-11 w-full px-3 py-2 text-left hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50">
                        <span className="block truncate font-medium">{product.title}</span>
                        <span className="block text-xs text-gray-500">
                          SKU {product.sku || "-"}{product.price > 0 ? ` · ${money(product.price)}` : ""}{product.status === "published" ? " · publicado (se retirará del catálogo)" : " · en inventario"}{product.reserved ? " · ya reservado" : ""}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        <label className="grid gap-1">Cliente (opcional)
          <input value={form.customerName} onChange={field("customerName")} maxLength={120} className="min-h-11 rounded-lg border px-3" />
        </label>
        <label className="grid gap-1">Número o usuario de WhatsApp
          <input value={form.customerContact} onChange={field("customerContact")} required maxLength={40} placeholder="987654321 o @usuario" className="min-h-11 rounded-lg border px-3" />
        </label>
        <div className="grid gap-1">
          <label className="flex min-h-11 cursor-pointer items-center gap-2">
            <input type="checkbox" checked={form.noDeposit} onChange={(event) => setForm((current) => ({ ...current, noDeposit: event.target.checked }))} className="h-5 w-5" />
            Sin adelanto (cliente de confianza, reserva sin dinero)
          </label>
          {!form.noDeposit && (
            <label className="grid gap-1">Monto de la reserva (S/)
              <input type="number" inputMode="decimal" min="0.01" step="0.01" value={form.amount} onChange={field("amount")} required placeholder="Ej. 200" className="min-h-11 rounded-lg border px-3" />
            </label>
          )}
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-1">Plazo para pagar</legend>
          <div className="grid grid-cols-2 gap-2">
            {([["day", "Un día concreto"], ["range", "Rango de fechas"]] as const).map(([value, label]) => (
              <label key={value} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-3 text-center ${form.mode === value ? "border-gray-900 bg-gray-900 font-semibold text-white" : "border-gray-300 bg-white text-gray-700"}`}>
                <input type="radio" name="reservation-mode" value={value} checked={form.mode === value} onChange={() => setForm((current) => ({ ...current, mode: value, fromDate: value === "range" ? current.fromDate || today : "" }))} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
          {form.mode === "range" ? (
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1">Desde
                <input type="date" value={form.fromDate} onChange={field("fromDate")} required className="min-h-11 rounded-lg border px-3" />
              </label>
              <label className="grid gap-1">Hasta
                <input type="date" value={form.untilDate} min={form.fromDate || today} onChange={field("untilDate")} required className="min-h-11 rounded-lg border px-3" />
              </label>
            </div>
          ) : (
            <label className="grid gap-1">Pagar hasta el día
              <input type="date" value={form.untilDate} min={today} onChange={field("untilDate")} required className="min-h-11 rounded-lg border px-3" />
            </label>
          )}
        </fieldset>

        <label className="grid gap-1">Nota (opcional)
          <textarea value={form.note} onChange={field("note")} maxLength={500} rows={2} className="rounded-lg border px-3 py-2" />
        </label>
        {error && <div role="alert" className="text-red-700">{error}</div>}
        <div className="flex gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="min-h-11 flex-1 rounded-lg border border-gray-300 px-4">Cerrar</button>
          <button type="submit" disabled={saving} className="min-h-11 flex-1 rounded-lg bg-gray-900 px-4 font-semibold text-white disabled:opacity-50">{saving ? "Guardando…" : id ? "Guardar cambios" : "Reservar"}</button>
        </div>
      </form>
    </div>
  );
}
