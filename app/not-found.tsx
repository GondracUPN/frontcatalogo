import type { Metadata } from "next";
import Link from "next/link";
import AvailablePicks from "./components/AvailablePicks";
import WhatsAppLink from "./components/WhatsAppLink";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-14 pt-10 sm:pt-16">
      <h1 className="max-w-2xl text-4xl font-semibold tracking-[-0.04em] text-[color:var(--foreground)] sm:text-5xl">No encontramos esta página.</h1>
      <p className="mt-4 max-w-xl text-base leading-7 text-[color:var(--foreground)]">Puede que el equipo ya se haya vendido o que el enlace haya cambiado. Busca otro o escríbenos y te ayudamos.</p>
      <form action="/buscar" role="search" className="mt-6 flex max-w-xl gap-2">
        <label htmlFor="not-found-search" className="sr-only">Buscar equipos</label>
        <input id="not-found-search" name="q" type="search" required placeholder="MacBook Air, iPhone 15…" className="min-h-12 min-w-0 flex-1 rounded-full border border-black/10 bg-white px-5 text-base" />
        <button type="submit" className="min-h-12 rounded-full bg-[color:var(--accent)] px-6 text-sm font-semibold text-white">Buscar</button>
      </form>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold">
        <WhatsAppLink source="no_results" message="Hola, no encuentro un equipo en la web. ¿Me ayudan?" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#167347] px-5 text-white">Preguntar por WhatsApp</WhatsAppLink>
        <Link href="/categorias" className="inline-flex min-h-11 items-center text-[color:var(--accent-strong)] underline-offset-4 hover:underline">Ver categorías</Link>
        <Link href="/ofertas" className="inline-flex min-h-11 items-center text-[color:var(--accent-strong)] underline-offset-4 hover:underline">Ver ofertas</Link>
      </div>
      <AvailablePicks title="Equipos disponibles ahora" className="mt-12" />
    </div>
  );
}
