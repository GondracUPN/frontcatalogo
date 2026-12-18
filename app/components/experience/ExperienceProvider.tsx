"use client";

import React from "react";
import { DEFAULT_EXPERIENCE, experienceCode, type ExperienceFlags } from "@/lib/experience";
import { setAnalyticsContext } from "@/lib/analytics";

type ExperienceContextValue = { flags: ExperienceFlags; preview: boolean };

const ExperienceContext = React.createContext<ExperienceContextValue>({ flags: DEFAULT_EXPERIENCE, preview: false });

/** Mejoras activas, resueltas en el servidor (sin parpadeo ni errores de hidratación). */
export function useExperience() {
  return React.useContext(ExperienceContext).flags;
}

export function useExperiencePreview() {
  return React.useContext(ExperienceContext).preview;
}

export default function ExperienceProvider({ flags, preview, children }: ExperienceContextValue & { children: React.ReactNode }) {
  const value = React.useMemo(() => ({ flags, preview }), [flags, preview]);
  // Antes del primer evento: la vista previa no cuenta visitas y cada evento
  // lleva qué versión de las mejoras estaba activa.
  if (typeof window !== "undefined") setAnalyticsContext({ experience: experienceCode(flags), paused: preview });
  return (
    <ExperienceContext.Provider value={value}>
      {preview && <PreviewBanner flags={flags} />}
      {children}
    </ExperienceContext.Provider>
  );
}

function PreviewBanner({ flags }: { flags: ExperienceFlags }) {
  const active = [flags.pricing && "Precios", flags.delivery && "Entregas", flags.home && "Portada", flags.productPages && "Fichas"].filter(Boolean).join(" · ") || "ninguna mejora";
  return (
    <div role="status" className="sticky top-0 z-[80] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-amber-300 px-3 py-1.5 text-center text-[13px] font-medium text-amber-950">
      <span>Vista previa privada · {active}. Solo tú la ves; no se indexa ni se publica.</span>
      <a href="/servmacso10/configuracion/experiencia" className="underline">Volver a la configuración</a>
      <a href="/api/experience-preview?exit=1" className="font-semibold underline">Salir de la vista previa</a>
    </div>
  );
}
