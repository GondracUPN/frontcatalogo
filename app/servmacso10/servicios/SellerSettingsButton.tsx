"use client";

import React from "react";
import { productWhatsAppMessage } from "@/lib/store-config";
import {
  createTeamMemberAction,
  deleteTeamMemberAction,
  getSellerProfileAction,
  listTeamAction,
  saveSellerProfileAction,
  type TeamMember,
} from "./seller-actions";

type Tab = "perfil" | "equipo";

const PLACEHOLDERS = ["{producto}", "{sku}", "{precio}", "{enlace}"];

/** Configuración del vendedor externo: WhatsApp y mensaje de sus productos, código de SKU y cuentas de su equipo. */
export default function SellerSettingsButton() {
  const [open, setOpen] = React.useState(false);
  const [tab, setTab] = React.useState<Tab>("perfil");

  React.useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="rounded bg-gray-900 px-4 py-2 text-white hover:bg-black">
        Mi configuración
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Mi configuración" onClick={(event) => event.stopPropagation()} className="max-h-[92vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-2xl bg-white p-4 text-sm shadow-xl sm:rounded-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Mi configuración</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar" className="min-h-11 min-w-11 text-xl text-gray-500">×</button>
            </div>
            <div role="tablist" className="grid grid-cols-2 gap-2">
              {([["perfil", "WhatsApp y SKU"], ["equipo", "Mi equipo"]] as const).map(([value, label]) => (
                <button key={value} role="tab" aria-selected={tab === value} type="button" onClick={() => setTab(value)} className={`min-h-11 rounded-lg px-3 ${tab === value ? "bg-gray-900 font-semibold text-white" : "border border-gray-300 text-gray-700"}`}>
                  {label}
                </button>
              ))}
            </div>
            {tab === "perfil" ? <ProfileForm /> : <TeamPanel />}
          </div>
        </div>
      )}
    </>
  );
}

function ProfileForm() {
  const [form, setForm] = React.useState({ whatsappPhone: "", whatsappMessage: "", skuPrefix: "", pickupPoint: "" });
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    void (async () => {
      const result = await getSellerProfileAction();
      setLoading(false);
      if (result.ok) setForm({ whatsappPhone: result.data.whatsappPhone, whatsappMessage: result.data.whatsappMessage, skuPrefix: result.data.skuPrefix, pickupPoint: result.data.pickupPoint || "" });
      else setError(result.error);
    })();
  }, []);

  const field = (name: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setSaved(false);
    setForm((current) => ({ ...current, [name]: name === "skuPrefix" ? event.target.value.toUpperCase() : event.target.value }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const result = await saveSellerProfileAction(form);
    setSaving(false);
    if (!result.ok) return setError(result.error);
    setForm({ whatsappPhone: result.data.whatsappPhone, whatsappMessage: result.data.whatsappMessage, skuPrefix: result.data.skuPrefix, pickupPoint: result.data.pickupPoint || "" });
    setSaved(true);
  };

  const sample = { title: "iPhone 13 128GB", sku: `${form.skuPrefix || "CODIGO"}-12`, slug: "iphone-13-128gb", price: 1899 };
  const preview = productWhatsAppMessage(sample, { whatsapp: form.whatsappPhone, message: form.whatsappMessage || null });

  if (loading) return <div role="status" className="text-gray-500">Cargando…</div>;

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-gray-600">
        Los clientes que consulten por WhatsApp desde tus productos te escribirán a ti. Los botones generales de la tienda (inicio, cabecera, pie) siguen siendo de Macsomenos.
      </p>
      <label className="grid gap-1">Tu número de WhatsApp
        <input value={form.whatsappPhone} onChange={field("whatsappPhone")} inputMode="tel" maxLength={20} placeholder="987654321 o 51987654321" className="min-h-11 rounded-lg border px-3" />
      </label>
      <label className="grid gap-1">Mensaje que enviará el cliente (opcional)
        <textarea value={form.whatsappMessage} onChange={field("whatsappMessage")} maxLength={500} rows={3} placeholder="Hola, me interesa {producto} (SKU {sku}). ¿Sigue disponible? {enlace}" className="rounded-lg border px-3 py-2" />
        <span className="text-xs text-gray-500">Puedes usar {PLACEHOLDERS.join(", ")} ({"{precio}"} va sin IGV). Si lo dejas vacío se usa el mensaje estándar.</span>
      </label>
      <div className="rounded-lg bg-gray-50 p-2 text-xs text-gray-700">
        <div className="mb-1 font-semibold">Vista previa</div>
        <div className="whitespace-pre-line">{preview}</div>
      </div>
      <label className="grid gap-1">Punto de recojo gratis (opcional)
        <input value={form.pickupPoint} onChange={field("pickupPoint")} maxLength={200} placeholder="Ej. Av. Larco 123, Miraflores" className="min-h-11 rounded-lg border px-3" />
        <span className="text-xs text-gray-500">Se muestra en tus productos como «Recojo gratis en …». Si lo dejas vacío, tus productos no ofrecen recojo gratis (nunca se muestra el almacén de Macsomenos).</span>
      </label>
      <label className="grid gap-1">Código de tus SKU
        <input value={form.skuPrefix} onChange={field("skuPrefix")} maxLength={6} placeholder="Ej. JP" className="min-h-11 rounded-lg border px-3 font-mono uppercase" />
        <span className="text-xs text-gray-500">De 2 a 6 letras o números. Tus productos nuevos tendrán SKU {form.skuPrefix || "CODIGO"}-número (el que pongas o el siguiente libre). MS, PREV, SVC, ACC y REC están reservados.</span>
      </label>
      {error && <div role="alert" className="text-red-700">{error}</div>}
      {saved && <div role="status" className="text-green-700">Guardado.</div>}
      <button type="submit" disabled={saving} className="min-h-11 w-full rounded-lg bg-gray-900 px-4 font-semibold text-white disabled:opacity-50">{saving ? "Guardando…" : "Guardar"}</button>
    </form>
  );
}

function TeamPanel() {
  const [items, setItems] = React.useState<TeamMember[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [form, setForm] = React.useState({ username: "", password: "" });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  const load = React.useCallback(async () => {
    const result = await listTeamAction();
    setLoading(false);
    if (result.ok) setItems(result.data.items || []);
    else setError(result.error);
  }, []);

  React.useEffect(() => { void load(); }, [load]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = await createTeamMemberAction(form);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setForm({ username: "", password: "" });
    void load();
  };

  const remove = async (member: TeamMember) => {
    if (!confirm(`¿Eliminar la cuenta «${member.username}»? Ya no podrá entrar al panel.`)) return;
    setBusy(true);
    setError("");
    const result = await deleteTeamMemberAction(member.id);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setItems((current) => current.filter((row) => row.id !== member.id));
  };

  return (
    <div className="space-y-3">
      <p className="text-gray-600">
        Las cuentas de tu equipo son vendedores que trabajan con tu inventario, tus solicitudes y tus ventas. No ven nada de otros vendedores ni de Macsomenos, y para eliminar productos te envían una solicitud que apruebas tú.
      </p>
      {loading ? (
        <div role="status" className="text-gray-500">Cargando…</div>
      ) : items.length ? (
        <ul className="divide-y rounded-lg border">
          {items.map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-2 px-3 py-2">
              <span className="font-medium text-gray-900">{member.username}</span>
              <button type="button" disabled={busy} onClick={() => remove(member)} className="min-h-10 rounded-lg border border-red-200 px-3 text-red-700 disabled:opacity-50">Eliminar</button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-lg border border-dashed p-3 text-center text-gray-500">Aún no tienes cuentas en tu equipo.</div>
      )}
      <form onSubmit={create} className="space-y-2 rounded-lg border p-3">
        <div className="font-semibold text-gray-900">Crear cuenta de vendedor</div>
        <label className="grid gap-1">Usuario
          <input value={form.username} onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))} required minLength={3} maxLength={40} autoCapitalize="none" autoComplete="off" className="min-h-11 rounded-lg border px-3" />
        </label>
        <label className="grid gap-1">Contraseña (mínimo 10 caracteres)
          <input type="password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} required minLength={10} autoComplete="new-password" className="min-h-11 rounded-lg border px-3" />
        </label>
        {error && <div role="alert" className="text-red-700">{error}</div>}
        <button type="submit" disabled={busy} className="min-h-11 w-full rounded-lg bg-gray-900 px-4 font-semibold text-white disabled:opacity-50">{busy ? "Creando…" : "Crear cuenta"}</button>
      </form>
    </div>
  );
}
