import type { ReactNode } from "react";
import Link from "next/link";
import { jsonLdHtml } from "@/lib/seo-metadata";

// Guías de compra. Pocas y con datos propios: nada de páginas casi iguales por
// modelo o distrito, ni precios escritos a mano.
export const GUIDES = {
  comprar: { href: "/guias/que-macbook-comprar", label: "Qué MacBook comprar según tu presupuesto" },
  revisar: { href: "/guias/revisar-macbook-usada", label: "Cómo revisar una MacBook usada" },
} as const;

const linkClass = "font-semibold text-[color:var(--accent-strong)] underline-offset-4 hover:underline";

export function GuideLinks({ className = "" }: { className?: string }) {
  return (
    <p className={`flex flex-wrap gap-x-5 gap-y-1 text-[15px] ${className}`}>
      {Object.values(GUIDES).map((guide) => <Link key={guide.href} href={guide.href} className={`inline-flex min-h-8 items-center ${linkClass}`}>{guide.label}</Link>)}
    </p>
  );
}

export function GuideSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="text-[24px] font-semibold leading-tight tracking-[-0.03em] text-[color:var(--foreground)] sm:text-[30px]">{title}</h2>
      <div className="mt-3 max-w-[70ch] space-y-3 text-[17px] leading-relaxed text-[color:var(--foreground-soft)]">{children}</div>
    </section>
  );
}

export default function GuidePage({ path, title, description, lead, children }: { path: string; title: string; description: string; lead: string; children: ReactNode }) {
  const url = `https://www.macsomenos.com${path}`;
  const store = { "@type": "Organization", "@id": "https://www.macsomenos.com/#store", name: "Macsomenos", url: "https://www.macsomenos.com" };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", headline: title, description, url, mainEntityOfPage: url, inLanguage: "es-PE", image: "https://www.macsomenos.com/logo.png", author: store, publisher: store },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: "https://www.macsomenos.com/" },
          { "@type": "ListItem", position: 2, name: "MacBook", item: "https://www.macsomenos.com/c/macbook" },
          { "@type": "ListItem", position: 3, name: title, item: url },
        ],
      },
    ],
  };
  return (
    <div className="px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
      <article className="mx-auto max-w-5xl">
        <nav aria-label="Ruta de navegación" className="text-sm text-[color:var(--foreground-soft)]">
          <Link href="/" className="hover:text-[color:var(--foreground)]">Inicio</Link> / <Link href="/c/macbook" className="hover:text-[color:var(--foreground)]">MacBook</Link> / <span aria-current="page">{title}</span>
        </nav>
        <header className="mt-6 max-w-3xl sm:mt-10">
          <p className="text-[15px] font-semibold text-[color:var(--accent-strong)]">Guía de compra</p>
          <h1 className="mt-2 text-[34px] font-semibold leading-[1.05] tracking-[-0.04em] text-[color:var(--foreground)] sm:text-[48px]">{title}</h1>
          <p className="mt-4 max-w-[62ch] text-[17px] leading-relaxed text-[color:var(--foreground-soft)] sm:text-lg">{lead}</p>
        </header>
        {children}
      </article>
    </div>
  );
}
