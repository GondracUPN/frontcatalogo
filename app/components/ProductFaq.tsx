import type { FaqEntry } from "@/lib/product-seo";

/** Preguntas de la ficha en desplegables nativos (accesibles con teclado, sin JS). */
export default function ProductFaq({ entries, title = "Preguntas frecuentes sobre este equipo" }: { entries: FaqEntry[]; title?: string }) {
  if (!entries.length) return null;
  return (
    <section aria-labelledby="product-faq-title" className="mt-6 rounded-[24px] border border-black/6 bg-white/80 p-4 sm:p-5">
      <h2 id="product-faq-title" className="text-lg font-semibold text-[color:var(--foreground)]">{title}</h2>
      <div className="mt-3 divide-y divide-[color:var(--border)]">
        {entries.map((entry) => (
          <details key={entry.question} className="group py-1">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold text-[color:var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent)] [&::-webkit-details-marker]:hidden">
              <h3 className="text-[15px] font-semibold">{entry.question}</h3>
              <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-[color:var(--foreground-soft)] transition-transform group-open:rotate-180"><path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </summary>
            <p className="pb-3 pr-6 text-sm leading-6 text-[color:var(--foreground-soft)]">{entry.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function RecommendedFor({ text }: { text: string }) {
  if (!text) return null;
  return (
    <section aria-labelledby="recommended-title" className="mt-6 rounded-[24px] border border-black/6 bg-[color:var(--brand-tint)] p-4 sm:p-5">
      <h2 id="recommended-title" className="text-lg font-semibold text-[color:var(--foreground)]">¿Para quién es recomendable este equipo?</h2>
      <p className="mt-2 text-[15px] leading-7 text-[color:var(--foreground)]">{text}</p>
    </section>
  );
}
