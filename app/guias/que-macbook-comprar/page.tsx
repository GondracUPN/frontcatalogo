import type { Metadata } from "next";
import Link from "next/link";
import { listCatalog } from "@/app/actions";
import { catalogFacts, formatRam } from "@/lib/catalog-display";
import { isBuildPhase } from "@/lib/catalog-listing";
import { formatSoles } from "@/lib/catalog-price";
import { BUDGET_RANGES, inBudgetRange, isAvailableNow, rowTotalWithIgv } from "@/lib/home-deals";
import { shownCondition } from "@/lib/product-unit";
import { pageMetadata } from "@/lib/seo-metadata";
import GuidePage, { GUIDES, GuideSection } from "../GuidePage";

export const revalidate = 300;

const TITLE = "Qué MacBook comprar en Perú según tu presupuesto";
const DESCRIPTION = "Compara MacBook Air, Neo y Pro disponibles en Lima por presupuesto: precio con IGV, chip, memoria, almacenamiento, condición y batería de cada unidad.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: GUIDES.comprar.href });

const link = "font-semibold text-[color:var(--accent-strong)] underline-offset-4 hover:underline";

export default async function QueMacbookComprarPage() {
  let rows: any[] = [];
  try {
    rows = (await listCatalog({ category: "macbook" })).items;
  } catch (error) {
    // Como en las categorías: en ISR se conserva la última versión buena.
    if (!isBuildPhase()) throw error;
  }
  const units = rows.filter(isAvailableNow).map((row) => {
    const facts = catalogFacts(row);
    const health = facts.batteryHealth.replace(/%$/, "");
    const condition = shownCondition(row);
    return {
      slug: String(row.slug),
      title: facts.title,
      specs: [facts.ram && `${formatRam(facts.ram)} RAM`, facts.storage].filter(Boolean).join(" · "),
      condition,
      battery: /nuevo/i.test(condition) ? "" : [health && `${health}%`, facts.batteryCycles && `${facts.batteryCycles} ${facts.batteryCycles === "1" ? "ciclo" : "ciclos"}`].filter(Boolean).join(" · "),
      total: rowTotalWithIgv(row),
    };
  }).sort((a, b) => a.total - b.total);
  const ranges = BUDGET_RANGES.map((range) => ({ ...range, units: units.filter((unit) => inBudgetRange(unit.total, range)) })).filter((range) => range.units.length);

  return (
    <GuidePage
      path={GUIDES.comprar.href}
      title={TITLE}
      description={DESCRIPTION}
      lead="Para clases, oficina, navegación y videollamadas suele bastar una MacBook Air. Si trabajas con muchas aplicaciones abiertas o archivos grandes, prioriza 16 GB de memoria o más. Define tu tope con IGV y compara la condición y la batería de las unidades que entran en él."
    >
      <GuideSection id="disponibles" title="MacBook disponibles por presupuesto">
        <p>{units.length ? "Precios totales con IGV de las unidades publicadas ahora en Macsomenos, de menor a mayor. Cada fila es una unidad con su propia ficha y fotos." : <>Ahora no podemos mostrar unidades disponibles. Consulta <Link href="/c/macbook" className={link}>el catálogo de MacBook</Link> o escríbenos por WhatsApp.</>}</p>
      </GuideSection>
      {ranges.map((range) => (
        <section key={range.key} aria-labelledby={range.key} className="mt-6">
          <h3 id={range.key} className="text-[19px] font-semibold text-[color:var(--foreground)]">{range.label}</h3>
          <ul className="mt-2 divide-y divide-[color:var(--border)] rounded-[20px] bg-white px-4 sm:px-6">
            {range.units.map((unit) => (
              <li key={unit.slug} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3.5">
                <div className="min-w-0">
                  <Link href={`/product/${unit.slug}`} className={link}>{unit.title}</Link>
                  <p className="text-[15px] text-[color:var(--foreground-soft)]">{[unit.specs, unit.condition, unit.battery && `Batería ${unit.battery}`].filter(Boolean).join(" · ")}</p>
                </div>
                <p className="font-semibold text-[color:var(--foreground)]">{formatSoles(unit.total)} <span className="text-[13px] font-normal text-[color:var(--foreground-soft)]">con IGV</span></p>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <GuideSection id="memoria" title="¿8 GB o 16 GB de memoria?">
        <p>Con 8 GB puedes estudiar, navegar, usar documentos y hacer videollamadas. Con 16 GB o más tendrás margen para trabajar con varias aplicaciones y muchas pestañas a la vez, editar fotos o video y programar. La memoria no se puede ampliar después en las MacBook con chip Apple.</p>
        <p>Si usarás un programa concreto en tu carrera o trabajo, revisa antes sus requisitos y si tiene versión para Mac.</p>
      </GuideSection>
      <GuideSection id="condicion" title="¿Nueva, Open Box o usada?">
        <p>Una usada puede dejarte dentro del presupuesto un modelo con más memoria o una pantalla más grande. A cambio, puede tener marcas de uso y ciclos de batería. Open Box significa que el empaque está abierto: revisa las fotos y los accesorios de esa unidad.</p>
        <p>Antes de decidir, mira <Link href={GUIDES.revisar.href} className={link}>cómo revisar una MacBook usada</Link>.</p>
      </GuideSection>
      <GuideSection id="comprar" title="Dónde verla y cómo comprarla en Lima">
        <p>Puedes consultar cualquier unidad por WhatsApp desde su ficha y pedir más fotos. No pagas en la web: primero confirmamos que siga disponible. El recojo es gratis en nuestro almacén de Jr. Ganimedes 245, Surco, y también coordinamos entregas en centros comerciales de Lima y envíos por Shalom.</p>
        <p className="flex flex-wrap gap-x-5 gap-y-2"><Link href="/c/macbook" className={link}>Ver y filtrar todas las MacBook</Link><Link href="/ofertas" className={link}>Ver ofertas</Link><Link href="/preguntas-frecuentes" className={link}>Pagos, garantía y entregas</Link><Link href="/contact" className={link}>Cómo llegar</Link></p>
      </GuideSection>
    </GuidePage>
  );
}
