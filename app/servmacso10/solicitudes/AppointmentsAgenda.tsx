"use client";

import React from "react";
import {
  Appointment,
  AppointmentInput,
  appointmentSummaryAction,
  changeAppointmentStatusAction,
  listAppointmentsAction,
  saveAppointmentAction,
  searchAppointmentProductsAction,
  type AppointmentOutcome,
  type AppointmentProduct,
  type AppointmentSummary,
  type AppointmentType,
  type SettableAppointmentStatus,
} from "./actions";
import { appointmentWhatsappLink, dayLabel, limaParts, limaTime, toLimaInput } from "./contact";

export type AppointmentPrefill = {
  customerName?: string;
  customerContact?: string;
  productTitle?: string;
  sku?: string;
  sourceRequestId?: string;
};

const REMINDER_LABELS: Record<string, string> = { day_before: "1 día antes (9:00)", same_day: "El mismo día (9:00)" };
const STATE_LABELS: Record<string, string> = { pending: "pendiente", processing: "enviando", accepted: "enviado", skipped: "omitido" };
const STATE_TONES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  processing: "bg-blue-100 text-blue-800",
  accepted: "bg-green-100 text-green-800",
  skipped: "bg-gray-200 text-gray-700",
};

// Resultado de la cita: mide qué porcentaje de citas se concreta en venta.
const OUTCOMES: [AppointmentOutcome, string][] = [["purchased", "Compra hecha"], ["no_purchase", "No compró"], ["no_response", "No respondió"]];
const OUTCOME_TONES: Record<string, string> = {
  purchased: "bg-green-100 text-green-800",
  no_purchase: "bg-orange-100 text-orange-800",
  no_response: "bg-gray-200 text-gray-800",
  done: "bg-yellow-100 text-yellow-900",
  cancelled: "bg-red-100 text-red-800",
};
const OUTCOME_BUTTONS: Record<AppointmentOutcome, string> = {
  purchased: "border-green-300 text-green-800",
  no_purchase: "border-orange-300 text-orange-800",
  no_response: "border-gray-300 text-gray-700",
};
// "Realizada" es un estado legado: esas citas no dicen si hubo compra; se muestran aparte y se pueden reclasificar.
const STATUS_LABELS: Record<string, string> = { ...Object.fromEntries(OUTCOMES), done: "Realizada (sin resultado)", cancelled: "Cancelada" };
type ResultFilter = "closed" | AppointmentOutcome | "done";

export const emptyForm = {
  customerName: "", customerContact: "", productId: "", productTitle: "", sku: "", scheduledAt: "", note: "", sourceRequestId: "",
  appointmentType: "almacen" as AppointmentType, deliveryLocation: "",
  // "Próximas semanas": la cita queda sin fecha hasta que el cliente la indique.
  undated: false,
};
type Form = typeof emptyForm;

const TYPE_OPTIONS: [AppointmentType, string][] = [["almacen", "Cita en almacén"], ["entrega", "Cita de entrega"]];

// Horas en punto y medias horas, de 07:00 a 22:00.
const TIME_SLOTS = Array.from({ length: 31 }, (_, i) => `${String(7 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

export default function AppointmentsAgenda({ prefill, onPrefillUsed }: { prefill: AppointmentPrefill | null; onPrefillUsed: () => void }) {
  const [items, setItems] = React.useState<Appointment[]>([]);
  const [view, setView] = React.useState<"scheduled" | "results" | "cancelled">("scheduled");
  const [resultFilter, setResultFilter] = React.useState<ResultFilter>("closed");
  const [summary, setSummary] = React.useState<AppointmentSummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [editing, setEditing] = React.useState<{ id: string | null; form: Form } | null>(null);
  const [busyId, setBusyId] = React.useState("");
  const [remindersEnabled, setRemindersEnabled] = React.useState(true);
  const status = view === "results" ? resultFilter : view;

  const load = React.useCallback(async (status: string) => {
    setLoading(true);
    setError("");
    const [result, totals] = await Promise.all([listAppointmentsAction({ status }), appointmentSummaryAction()]);
    setLoading(false);
    if (totals.ok) setSummary(totals.data);
    if (result.ok) {
      setItems(result.data.items);
      setRemindersEnabled(result.data.remindersEnabled !== false);
    } else setError(result.error);
  }, []);

  React.useEffect(() => { void load(status); }, [load, status]);

  React.useEffect(() => {
    if (!prefill) return;
    setView("scheduled");
    setEditing({
      id: null,
      form: {
        ...emptyForm,
        customerName: prefill.customerName || "",
        customerContact: prefill.customerContact || "",
        productTitle: prefill.productTitle || "",
        sku: prefill.sku || "",
        sourceRequestId: prefill.sourceRequestId || "",
      },
    });
    onPrefillUsed();
  }, [prefill, onPrefillUsed]);

  const changeStatus = async (item: Appointment, next: SettableAppointmentStatus) => {
    if (next === "cancelled" && !window.confirm("¿Cancelar esta cita? Se omitirán sus recordatorios.")) return;
    setBusyId(item.id);
    setError("");
    const result = await changeAppointmentStatusAction(item.id, next);
    setBusyId("");
    if (result.ok) void load(status);
    else setError(result.error);
  };

  const todayKey = limaParts(new Date()).key;
  // Citas "Próximas semanas": sin fecha hasta que el cliente la indique; van en su propia sección.
  const undated = React.useMemo(() => items.filter((item) => !item.scheduled_at), [items]);
  // Agendadas cuya hora ya pasó y siguen sin resultado: se muestran aparte.
  const overdue = React.useMemo(() => (view === "scheduled" ? items.filter((item) => item.scheduled_at && new Date(item.scheduled_at).getTime() < Date.now()) : []), [items, view]);
  const groups = React.useMemo(() => {
    const map = new Map<string, Appointment[]>();
    const overdueIds = new Set(overdue.map((item) => item.id));
    for (const item of items) {
      if (!item.scheduled_at || overdueIds.has(item.id)) continue;
      const key = limaParts(item.scheduled_at).key;
      map.set(key, [...(map.get(key) || []), item]);
    }
    return Array.from(map.entries());
  }, [items, overdue]);

  const button = "min-h-11 rounded-lg border px-3 disabled:opacity-50";
  const renderItem = (item: Appointment, showDay = false) => {
    const link = appointmentWhatsappLink(item.customer_contact, item.customer_name, item.product_title);
    const busy = busyId === item.id;
    return (
      <li key={item.id} className="space-y-2 rounded-2xl border border-gray-200 bg-white p-4 text-sm shadow-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-base font-semibold text-gray-900">
            {item.scheduled_at ? `${showDay ? `${dayLabel(limaParts(item.scheduled_at).key, todayKey)} · ` : ""}${limaTime(item.scheduled_at)}` : "Fecha por definir"}
          </span>
          <span className="font-medium text-gray-900">{item.customer_name || "Cliente sin nombre"}</span>
        </div>
        <div className="text-gray-700">{item.customer_contact.startsWith("@") ? `Usuario WhatsApp: ${item.customer_contact}` : `Número: ${item.customer_contact}`}</div>
        <div className="text-gray-700">{item.product_title} · SKU {item.sku || "-"}</div>
        <div className="flex flex-wrap items-center gap-2 text-gray-700">
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${item.appointment_type === "entrega" ? "bg-violet-100 text-violet-800" : "bg-sky-100 text-sky-800"}`}>
            {item.appointment_type === "entrega" ? "Entrega" : "Almacén"}
          </span>
          {item.status !== "scheduled" && (
            <span data-testid="appointment-outcome" className={`rounded-full px-2 py-0.5 text-xs font-semibold ${OUTCOME_TONES[item.status] || "bg-gray-100"}`}>{STATUS_LABELS[item.status] || item.status}</span>
          )}
          {item.appointment_type === "entrega" && item.delivery_location && <span>📍 {item.delivery_location}</span>}
        </div>
        {item.note && <div className="rounded-lg bg-gray-50 p-2 text-gray-700">{item.note}</div>}
        {item.status === "scheduled" && item.scheduled_at && (
          <div className="flex flex-wrap gap-1.5">
            {(["day_before", "same_day"] as const).map((kind) => {
              const reminder = item.reminders?.[kind];
              if (!reminder) return null;
              return (
                <span key={kind} title={reminder.lastError || reminder.reason || ""} className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATE_TONES[reminder.state] || "bg-gray-100"}`}>
                  {REMINDER_LABELS[kind]}: {STATE_LABELS[reminder.state] || reminder.state}
                </span>
              );
            })}
          </div>
        )}
        {item.status === "scheduled" && !item.scheduled_at && (
          <div className="text-xs text-gray-600">Sin avisos hasta que el cliente indique la fecha.</div>
        )}
        <div className="flex flex-wrap gap-2">
          {link && <a href={link} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-lg bg-green-600 px-3 font-semibold text-white">Abrir WhatsApp</a>}
          {item.status === "scheduled" && (
            <button type="button" disabled={busy} onClick={() => setEditing({ id: item.id, form: formFromAppointment(item) })} className={`${button} border-gray-300`}>Reprogramar / editar</button>
          )}
        </div>
        {item.status !== "cancelled" && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Resultado de la cita">
            <span className="text-xs font-medium text-gray-600">{item.status === "scheduled" ? "Resultado:" : item.status === "done" ? "Clasificar:" : "Cambiar a:"}</span>
            {OUTCOMES.filter(([value]) => value !== item.status).map(([value, label]) => (
              <button key={value} type="button" disabled={busy} onClick={() => changeStatus(item, value)} className={`${button} bg-white ${OUTCOME_BUTTONS[value]}`}>{label}</button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {item.status === "scheduled" ? (
            <button type="button" disabled={busy} onClick={() => changeStatus(item, "cancelled")} className={`${button} border-red-200 text-red-700`}>Cancelar</button>
          ) : (
            <button type="button" disabled={busy} onClick={() => changeStatus(item, "scheduled")} className={`${button} border-gray-300`}>Volver a agendar</button>
          )}
        </div>
      </li>
    );
  };

  const filters: [ResultFilter, string, number | null][] = [
    ["closed", "Todos", summary ? summary.withOutcome + summary.legacyDone : null],
    ...OUTCOMES.map(([value, label]): [ResultFilter, string, number | null] => [value, label, summary ? summary.outcomes[value].count : null]),
    ...(summary?.legacyDone || resultFilter === "done" ? [["done", "Realizada (sin resultado)", summary?.legacyDone ?? null] as [ResultFilter, string, number | null]] : []),
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {([["scheduled", "Próximas"], ["results", "Resultados"], ["cancelled", "Canceladas"]] as const).map(([value, label]) => (
            <button key={value} type="button" onClick={() => setView(value)} className={`min-h-11 shrink-0 rounded-full px-4 text-sm ${view === value ? "bg-gray-900 font-semibold text-white" : "border border-gray-300 bg-white text-gray-700"}`}>
              {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setEditing({ id: null, form: emptyForm })} className="min-h-11 rounded-lg bg-gray-900 px-4 text-sm font-semibold text-white">
          Agendar cita
        </button>
      </div>

      {view === "results" ? (
        <>
          {summary && (
            <section aria-label="Resumen de resultados" className="space-y-2 rounded-2xl border border-gray-200 bg-white p-4 text-sm shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-semibold text-gray-900">Conversión de citas a venta</h3>
                <span className="text-xs text-gray-600">{summary.withOutcome} {summary.withOutcome === 1 ? "cita" : "citas"} con resultado</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {OUTCOMES.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={resultFilter === value}
                    onClick={() => setResultFilter(resultFilter === value ? "closed" : value)}
                    className={`rounded-xl p-3 text-left ${OUTCOME_TONES[value]} ${resultFilter === value ? "ring-2 ring-gray-900" : ""}`}
                  >
                    <span className="block text-xs font-medium">{label}</span>
                    <span data-testid={`summary-${value}`} className="block text-2xl font-bold">{summary.outcomes[value].percent.toLocaleString("es-PE")}%</span>
                    <span className="block text-xs">{summary.outcomes[value].count} {summary.outcomes[value].count === 1 ? "cita" : "citas"}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-600">
                Porcentaje sobre las citas con resultado (compra hecha + no compró + no respondió).
                {summary.legacyDone > 0 && ` ${summary.legacyDone} ${summary.legacyDone === 1 ? "cita antigua marcada como \"Realizada\" no cuenta hasta que la clasifiques" : "citas antiguas marcadas como \"Realizada\" no cuentan hasta que las clasifiques"}.`}
                {summary.cancelled > 0 && ` Canceladas: ${summary.cancelled}.`}
              </p>
            </section>
          )}
          <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]" role="group" aria-label="Filtrar por resultado">
            {filters.map(([value, label, count]) => (
              <button key={value} type="button" aria-pressed={resultFilter === value} onClick={() => setResultFilter(value)} className={`min-h-9 shrink-0 rounded-full px-3 text-xs ${resultFilter === value ? "bg-gray-900 font-semibold text-white" : "border border-gray-300 bg-white text-gray-700"}`}>
                {label}{count !== null ? ` (${count})` : ""}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="text-xs text-gray-600">
          {remindersEnabled
            ? "Te avisamos por WhatsApp a las 9:00 (hora de Lima) del día anterior y del mismo día de cada cita."
            : "Los avisos por WhatsApp son solo para las citas de Macsomenos; tus citas no generan avisos automáticos."}
        </p>
      )}

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
      {loading && <div role="status" className="text-sm text-gray-500">Cargando…</div>}
      {!loading && items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-600">No hay citas en esta vista.</div>
      )}

      {overdue.length > 0 && (
        <section className="space-y-2" aria-label="Vencidas sin resultado">
          <h3 className="text-sm font-semibold text-amber-800">Vencidas sin resultado ({overdue.length})</h3>
          <ul className="grid gap-2">{overdue.map((item) => renderItem(item, true))}</ul>
        </section>
      )}

      {groups.map(([key, list]) => (
        <section key={key} className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-900">{dayLabel(key, todayKey)}</h3>
          <ul className="grid gap-2">
            {list.map((item) => renderItem(item))}
          </ul>
        </section>
      ))}

      {undated.length > 0 && (
        <section className="space-y-2" aria-label="Próximas semanas">
          <h3 className="text-sm font-semibold text-gray-900">{view === "scheduled" ? "Próximas semanas · sin fecha" : "Sin fecha"} ({undated.length})</h3>
          <ul className="grid gap-2">{undated.map((item) => renderItem(item))}</ul>
        </section>
      )}

      {editing && (
        <AppointmentForm
          id={editing.id}
          initial={editing.form}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); if (view === "scheduled") void load("scheduled"); else setView("scheduled"); }}
        />
      )}
    </div>
  );
}

function formFromAppointment(item: Appointment): Form {
  return {
    customerName: item.customer_name || "",
    customerContact: item.customer_contact,
    productId: item.product_id || "",
    productTitle: item.product_title,
    sku: item.sku || "",
    scheduledAt: item.scheduled_at ? toLimaInput(item.scheduled_at) : "",
    note: item.note || "",
    sourceRequestId: item.source_request_id || "",
    appointmentType: item.appointment_type === "entrega" ? "entrega" : "almacen",
    deliveryLocation: item.delivery_location || "",
    undated: !item.scheduled_at,
  };
}

export function AppointmentForm({ id, initial, onClose, onSaved }: { id: string | null; initial: Form; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = React.useState<Form>(initial);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const [results, setResults] = React.useState<AppointmentProduct[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [date = "", time = ""] = form.scheduledAt.split("T");
  // Una hora guardada fuera de las medias horas (citas antiguas) sigue apareciendo como opción.
  const timeSlots = time && !TIME_SLOTS.includes(time) ? [...TIME_SLOTS, time].sort() : TIME_SLOTS;
  const setDateTime = (nextDate: string, nextTime: string) => setForm((current) => ({ ...current, scheduledAt: nextDate || nextTime ? `${nextDate}T${nextTime}` : "" }));
  const field = (name: keyof Form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((current) => ({ ...current, [name]: event.target.value }));

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !saving) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  const search = async () => {
    setSearching(true);
    const result = await searchAppointmentProductsAction(form.productTitle);
    setSearching(false);
    setResults(result.ok ? result.data.items : []);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setError("");
    if (!form.undated && (!date || !time)) return setError("Elige fecha y hora de la cita, o marca «Próximas semanas».");
    if (form.appointmentType === "entrega" && !form.deliveryLocation.trim()) return setError("Indica dónde será la entrega.");
    const body: Partial<AppointmentInput> = {
      customerName: form.customerName,
      customerContact: form.customerContact,
      productId: form.productId || null,
      productTitle: form.productTitle,
      sku: form.sku,
      // Hora de Lima explícita: no depende de la zona del navegador.
      // null = "Próximas semanas": sin fecha hasta que el cliente la indique (sin avisos).
      scheduledAt: form.undated ? null : `${form.scheduledAt}${form.scheduledAt.length === 16 ? ":00" : ""}-05:00`,
      note: form.note,
      appointmentType: form.appointmentType,
      deliveryLocation: form.appointmentType === "entrega" ? form.deliveryLocation : "",
    };
    if (!id && form.sourceRequestId) body.sourceRequestId = form.sourceRequestId;
    setSaving(true);
    const result = await saveAppointmentAction(id, body);
    setSaving(false);
    if (result.ok) onSaved();
    else setError(result.error);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => !saving && onClose()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={id ? "Editar cita" : "Agendar cita"}
        onSubmit={submit}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[92vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-2xl bg-white p-4 text-sm shadow-xl sm:rounded-2xl"
      >
        <h2 className="text-lg font-semibold text-gray-900">{id ? "Reprogramar / editar cita" : "Agendar cita"}</h2>
        <label className="grid gap-1">Cliente (opcional)
          <input value={form.customerName} onChange={field("customerName")} maxLength={120} className="min-h-11 rounded-lg border px-3" />
        </label>
        <label className="grid gap-1">Número o usuario de WhatsApp
          <input value={form.customerContact} onChange={field("customerContact")} required maxLength={40} inputMode="text" placeholder="987654321 o @usuario" className="min-h-11 rounded-lg border px-3" />
        </label>
        <div className="grid gap-1">
          <label htmlFor="appointment-product">Producto</label>
          <div className="flex gap-2">
            <input
              id="appointment-product"
              value={form.productTitle}
              onChange={(event) => setForm((current) => ({ ...current, productTitle: event.target.value, productId: "" }))}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void search(); } }}
              required
              maxLength={200}
              placeholder="Escribe para buscar en el inventario o ingrésalo a mano"
              className="min-h-11 w-full rounded-lg border px-3"
            />
            <button type="button" onClick={search} disabled={searching || form.productTitle.trim().length < 2} className="min-h-11 shrink-0 rounded-lg border border-gray-300 px-3 disabled:opacity-50">{searching ? "…" : "Buscar"}</button>
          </div>
          {results.length > 0 && (
            <ul className="max-h-48 divide-y overflow-y-auto rounded-lg border">
              {results.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    className="min-h-11 w-full px-3 py-2 text-left hover:bg-gray-50"
                    onClick={() => { setForm((current) => ({ ...current, productId: product.catalogProductId || "", productTitle: product.title.slice(0, 200), sku: product.sku })); setResults([]); }}
                  >
                    <span className="block truncate font-medium">{product.title}</span>
                    <span className="block text-xs text-gray-500">SKU {product.sku || "-"}{product.status === "published" ? " · publicado" : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <label className="grid gap-1">SKU
          <input value={form.sku} onChange={field("sku")} maxLength={80} className="min-h-11 rounded-lg border px-3" />
        </label>
        <fieldset className="grid gap-1">
          <legend className="mb-1">Tipo de cita</legend>
          <div className="grid grid-cols-2 gap-2">
            {TYPE_OPTIONS.map(([value, label]) => (
              <label key={value} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-3 text-center ${form.appointmentType === value ? "border-gray-900 bg-gray-900 font-semibold text-white" : "border-gray-300 bg-white text-gray-700"}`}>
                <input type="radio" name="appointment-type" value={value} checked={form.appointmentType === value} onChange={() => setForm((current) => ({ ...current, appointmentType: value }))} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {form.appointmentType === "entrega" && (
          <label className="grid gap-1">Lugar de entrega
            <input value={form.deliveryLocation} onChange={field("deliveryLocation")} required maxLength={300} placeholder="Dirección, distrito o punto de encuentro" className="min-h-11 rounded-lg border px-3" />
          </label>
        )}
        <label className="flex min-h-11 cursor-pointer items-start gap-2 rounded-lg border border-gray-300 px-3 py-2">
          <input
            type="checkbox"
            checked={form.undated}
            onChange={(event) => setForm((current) => ({ ...current, undated: event.target.checked }))}
            className="mt-0.5 h-5 w-5 shrink-0"
          />
          <span>
            <span className="block font-medium">Próximas semanas</span>
            <span className="block text-xs text-gray-600">Queda sin fecha hasta que el cliente indique el día. No se envían avisos.</span>
          </span>
        </label>
        {!form.undated && (
        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-1">Fecha (Lima)
            <input type="date" value={date} onChange={(event) => setDateTime(event.target.value, time)} required className="min-h-11 rounded-lg border px-3" />
          </label>
          <label className="grid gap-1">Hora
            <select value={time} onChange={(event) => setDateTime(date, event.target.value)} required className="min-h-11 rounded-lg border bg-white px-3">
              <option value="" disabled>Elige hora</option>
              {timeSlots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
            </select>
          </label>
        </div>
        )}
        <label className="grid gap-1">Nota (opcional)
          <textarea value={form.note} onChange={field("note")} maxLength={500} rows={2} className="rounded-lg border px-3 py-2" />
        </label>
        {error && <div role="alert" className="text-red-700">{error}</div>}
        <div className="flex gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="min-h-11 flex-1 rounded-lg border border-gray-300 px-4">Cerrar</button>
          <button type="submit" disabled={saving} className="min-h-11 flex-1 rounded-lg bg-gray-900 px-4 font-semibold text-white disabled:opacity-50">{saving ? "Guardando…" : "Guardar cita"}</button>
        </div>
      </form>
    </div>
  );
}
