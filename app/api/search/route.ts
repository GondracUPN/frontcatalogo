import { NextRequest, NextResponse } from "next/server";
import { listCatalog } from "@/app/actions";
import { catalogFacts, compactSpecs, formatRam } from "@/lib/catalog-display";
import { catalogPrice, withIgv } from "@/lib/catalog-price";
import { correctTerms, matchesTerms, searchTerms, searchableText } from "@/lib/catalog-search";

// Sugerencias del buscador de la cabecera. Filtra en el servidor sobre la
// lista pública ya cacheada (5 min, etiqueta catalog-products) y devuelve
// como máximo 5 equipos con los campos que se muestran: el navegador no
// descarga el inventario.
const MAX_SUGGESTIONS = 5;

function isAvailable(row: any) {
  const sold = row?.product?.status === "sold" || row?.staged?.status === "sold";
  const stock = Number(row?.product?.stock ?? row?.staged?.stock ?? 0);
  return !sold && stock > 0;
}

function toSuggestion(row: any) {
  const facts = catalogFacts(row);
  const { price } = catalogPrice(row);
  const condition = String(row?.product?.product_condition || row?.staged?.product_condition || facts.notes?.productCondition || "");
  return {
    slug: String(row.slug),
    title: facts.title,
    image: String(row?.images?.[0] || row?.staged?.images?.[0] || ""),
    // El color distingue dos unidades del mismo modelo y configuración.
    specs: [compactSpecs({ ...facts, ram: formatRam(facts.ram) })[0], String(row?.product?.color || row?.staged?.color || "").trim()].filter(Boolean).join(" · "),
    condition,
    priceWithIgv: +withIgv(price).toFixed(2),
  };
}

// Equipos para comprar hoy, uno por categoría mientras alcance. Los piden la
// página 404 y el carrito vacío (?sugeridos=1).
const PICK_ORDER = ["macbook", "iphone", "ipad", "watch"];
function availablePicks(rows: any[], count = 4) {
  const ready = rows.filter((row) => isAvailable(row) && row.slug && row.availability !== "reserved" && (row?.images?.[0] || row?.staged?.images?.[0]) && catalogPrice(row).saleType !== "PREVENTA" && catalogPrice(row).price > 0);
  const main = ready.filter((row) => PICK_ORDER.includes(String(row.category || "").toLowerCase()));
  const picks = PICK_ORDER.map((key) => main.find((row) => String(row.category).toLowerCase() === key)).filter(Boolean);
  for (const row of [...main, ...ready]) if (picks.length < count && !picks.includes(row)) picks.push(row);
  return picks.slice(0, count);
}

export async function GET(req: NextRequest) {
  if (req.nextUrl.searchParams.get("sugeridos") === "1") {
    const { items } = await listCatalog().catch(() => ({ items: [] as any[] }));
    return NextResponse.json({ items: availablePicks(Array.isArray(items) ? items : []).map(toSuggestion) }, { headers: { "Cache-Control": "public, max-age=30, s-maxage=60" } });
  }
  const terms = searchTerms(String(req.nextUrl.searchParams.get("q") || "").slice(0, 80));
  if (!terms.length) return NextResponse.json({ items: [], total: 0 });
  try {
    const { items } = await listCatalog();
    const rows = (Array.isArray(items) ? items : []).filter(isAvailable).map((row: any) => ({ row, text: searchableText(row) }));
    const fixed = correctTerms(rows.map((entry) => entry.text), terms);
    const matches = rows.filter((entry) => matchesTerms(entry.text, fixed.terms)).map((entry) => entry.row);
    const suggestions = matches.slice(0, MAX_SUGGESTIONS).map(toSuggestion);
    return NextResponse.json(
      { items: suggestions, total: matches.length, corrected: matches.length ? fixed.corrected : null },
      { headers: { "Cache-Control": "public, max-age=30, s-maxage=60" } },
    );
  } catch {
    return NextResponse.json({ items: [], total: 0, unavailable: true }, { status: 503 });
  }
}
