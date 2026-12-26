"use client";

import { useCampaign } from "../theme/SiteThemeProvider";

// La hoja de la marca en los títulos de sección. En Navidad se convierte en una ramita
// de acebo (hoja verde con dos bayas rojas), sin perder la forma de la hoja del logo.
export default function SeasonalLeafMark({ className = "h-5 w-5" }: { className?: string }) {
  const campaign = useCampaign();
  if (campaign?.key === "ano_nuevo") {
    // Año Nuevo: la hoja se abre en tres, como un fuego artificial.
    return (
      <svg aria-hidden="true" viewBox="300 112 400 290" className={className} style={{ width: "1.3em" }}>
        {[["#d8152f", -90], ["#f2b200", -45], ["#d8152f", 0]].map(([fill, angle]) => (
          <path key={angle} fill={String(fill)} transform={`rotate(${angle} 507 384)`} d="M507 384 C500 295 560 205 680 188 C686 290 625 372 507 384 Z" />
        ))}
      </svg>
    );
  }
  if (campaign?.key !== "navidad") {
    // Misma hoja que LeafMark (BrandBits); copiada para no importar BrandBits desde el cliente.
    return (
      <svg aria-hidden="true" viewBox="495 180 200 215" className={className}>
        <path fill="var(--accent)" d="M507 384 C500 295 560 205 680 188 C686 290 625 372 507 384 Z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="495 180 200 215" className={className}>
      <path fill="#1f7a4d" d="M507 384 C500 295 560 205 680 188 C686 290 625 372 507 384 Z" />
      <path d="M515 376 C570 320 620 260 668 200" stroke="#0f5132" strokeWidth="7" fill="none" strokeLinecap="round" opacity=".55" />
      <circle cx="532" cy="352" r="24" fill="#c8102e" />
      <circle cx="566" cy="372" r="21" fill="#a50d26" />
      <circle cx="525" cy="344" r="7" fill="#fff" opacity=".45" />
    </svg>
  );
}
