"use client";

import React from "react";
import { ALL_EXPERIENCE, DEFAULT_EXPERIENCE, EXPERIENCE_FLAG_KEYS, EXPERIENCE_LABELS, experienceCode, normalizeExperience, type ExperienceFlags } from "@/lib/experience";
import { saveExperienceSettingsAction, type ExperienceSettings } from "./actions";

const PREVIEW_PAGES = [
  { value: "/", label: "Portada" },
  { value: "/c/macbook", label: "MacBook" },
  { value: "/ofertas", label: "Ofertas" },
  { value: "/cart", label: "Carrito" },
  { value: "/contact", label: "Contacto" },
  { value: "/preguntas-frecuentes", label: "Preguntas frecuentes" },
];

function formatDate(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "medium", timeStyle: "short" });
}

export default function ExperienceManager({ initial, loadError }: { initial: ExperienceSettings | null; loadError: string }) {
  const [saved, setSaved] = React.useState<ExperienceFlags>(initial ? normalizeExperience(initial) : DEFAULT_EXPERIENCE);
  const [draft, setDraft] = React.useState<ExperienceFlags>(saved);
  const [meta, setMeta] = React.useState({ updatedAt: initial?.updatedAt || null, updatedBy: initial?.updatedBy || null });
  const [message, setMessage] = React.useState<{ tone: "ok" | "error"; text: string } | null>(loadError ? { tone: "error", text: `${loadError} Mientras tanto, la web muestra la presentación anterior.` } : null);
  const [pending, startTransition] = React.useTransition();
  const [previewPage, setPreviewPage] = React.useState("/");
  const [productSlug, setProductSlug] = React.useState("");
  const dirty = EXPERIENCE_FLAG_KEYS.some((key) => draft[key] !== saved[key]);

  const save = (flags: ExperienceFlags, note: string) => {
    setMessage(null);
    startTransition(async () => {
      const result = await saveExperienceSettingsAction(flags);
      if (!result.ok) { setMessage({ tone: "error", text: result.error }); return; }
      const next = normalizeExperience(result.data);
      setSaved(next);
      setDraft(next);
      setMeta({ updatedAt: result.data.updatedAt, updatedBy: result.data.updatedBy });
      setMessage({ tone: "ok", text: note });
    });
  };

  const previewHref = () => {
    const slug = productSlug.trim().replace(/^.*\/product\//, "").replace(/[?#].*$/, "");
    const next = slug ? `/product/${encodeURIComponent(slug)}` : previewPage;
    return `/api/experience-preview?flags=${experienceCode(draft)}&next=${encodeURIComponent(next)}`;
  };

  const button = "inline-flex min-h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold disabled:opacity-50";

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6" aria-labelledby="flags-title">
        <h2 id="flags-title" className="text-lg font-semibold text-gray-900">Mejoras</h2>
        <ul className="mt-3 divide-y divide-gray-100">
          {EXPERIENCE_FLAG_KEYS.map((key) => {
            const id = `flag-${key}`;
            return (
              <li key={key} className="flex items-start gap-3 py-4">
                <input
                  id={id}
                  type="checkbox"
                  role="switch"
                  aria-checked={draft[key]}
                  checked={draft[key]}
                  onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.checked }))}
                  className="mt-1 h-5 w-5 shrink-0 accent-gray-900"
                />
                <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
                  <span className="flex flex-wrap items-center gap-2 font-semibold text-gray-900">
                    {EXPERIENCE_LABELS[key].title}
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${saved[key] ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"}`}>
                      {saved[key] ? "Publicada" : "Desactivada para el público"}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm text-gray-600">{EXPERIENCE_LABELS[key].description}</span>
                </label>
              </li>
            );
          })}
        </ul>
        <div className="mt-2 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
          <button type="button" className={`${button} border border-gray-300 bg-white text-gray-900 hover:bg-gray-50`} onClick={() => setDraft(ALL_EXPERIENCE)}>Activar todas las mejoras</button>
          <button type="button" className={`${button} border border-gray-300 bg-white text-gray-900 hover:bg-gray-50`} onClick={() => setDraft(DEFAULT_EXPERIENCE)}>Desactivar todas las mejoras</button>
          <button
            type="button"
            disabled={pending}
            className={`${button} border border-red-200 bg-red-50 text-red-800 hover:bg-red-100`}
            onClick={() => {
              if (window.confirm("¿Restaurar la presentación anterior para el público? Se desactivan las cuatro mejoras. No se borra ningún dato ni producto.")) save(DEFAULT_EXPERIENCE, "Presentación anterior restaurada para el público.");
            }}
          >
            Restaurar presentación anterior
          </button>
          <button type="button" disabled={pending || !dirty} className={`${button} ml-auto bg-gray-900 text-white hover:bg-black`} onClick={() => save(draft, "Configuración guardada. Las páginas públicas se actualizan en la siguiente visita.")}>
            {pending ? "Guardando…" : "Guardar configuración"}
          </button>
        </div>
        <div aria-live="polite" className="mt-3 min-h-5 text-sm">
          {message && <p className={message.tone === "ok" ? "text-emerald-700" : "text-red-700"}>{message.text}</p>}
          {!message && dirty && <p className="text-amber-700">Hay cambios sin guardar. El público sigue viendo la configuración publicada.</p>}
        </div>
        {meta.updatedAt && <p className="mt-1 text-xs text-gray-500">Último cambio: {formatDate(meta.updatedAt)}{meta.updatedBy ? ` · ${meta.updatedBy}` : ""}</p>}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6" aria-labelledby="preview-title">
        <h2 id="preview-title" className="text-lg font-semibold text-gray-900">Vista previa de las mejoras</h2>
        <p className="mt-1 text-sm text-gray-600">
          Abre la web con las mejoras marcadas arriba, aunque no estén guardadas. Solo la ves tú (sesión de administrador),
          no se indexa, no cuenta visitas y no cambia la versión pública ni su caché.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="block text-sm">
            <span className="font-medium text-gray-800">Página</span>
            <select value={previewPage} onChange={(event) => setPreviewPage(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3">
              {PREVIEW_PAGES.map((page) => <option key={page.value} value={page.value}>{page.label}</option>)}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-gray-800">O una ficha (slug o enlace)</span>
            <input value={productSlug} onChange={(event) => setProductSlug(event.target.value)} placeholder="macbook-air-m1-13-6" className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-3" />
          </label>
          <a href={previewHref()} target="_blank" rel="noopener" className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>Vista previa de las mejoras</a>
        </div>
        <p className="mt-3 text-xs text-gray-500">Para volver a la versión pública en este navegador, pulsa «Salir de la vista previa» en la franja amarilla.</p>
      </section>
    </div>
  );
}
