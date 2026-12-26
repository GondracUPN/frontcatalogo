// Pruebas de «Experiencia de compra y SEO»: cálculos de precio, presupuesto,
// entregas, portada y fichas, en las 16 combinaciones de interruptores.
// Uso: npm run test:experience
import assert from "node:assert/strict";
import { allExperienceCombinations, experienceCode, normalizeExperience, parseExperienceCode, DEFAULT_EXPERIENCE } from "../lib/experience";
import { budgetAmount, catalogPrice, promoLabelFor, savingsWithIgv, totalWithIgv, withIgv } from "../lib/catalog-price";
import { BUDGET_RANGES, budgetRangeCounts, budgetRangeHref, inBudgetRange, isAvailableNow, macbookDeals } from "../lib/home-deals";
import { HOME_DELIVERY_DISTRICTS, MALL_RATES, deliveryOptionsFor, deliveryQuoteMessage, MACSOMENOS_DELIVERY, cartDeliveryQuoteMessage } from "../lib/delivery-options";
import { DELIVERY_RULES, FAQ_ITEMS, HOME_FAQ_IDS, deliveryRulesFor, faqItemsFor, homeFaqIdsFor } from "../lib/help-content";
import { productBrand, productFaq, productJsonLd, productSeoDescription, productSeoTitle, recommendedFor, type ProductSeoInput } from "../lib/product-seo";
import { productWhatsAppMessage } from "../lib/store-config";
import { cleanTitle, defaultListing, itemListJsonLd, listingSummary } from "../lib/catalog-listing";
import { conditionKey, seoInputFor, shownCondition, uniqueProductTitle } from "../lib/product-unit";
import { pageMetadata } from "../lib/seo-metadata";
import { correctTerms, matchesTerms, searchTerms } from "../lib/catalog-search";

let checks = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); checks++; };
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); checks++; };

// --- Interruptores -----------------------------------------------------------
eq(normalizeExperience(undefined), DEFAULT_EXPERIENCE, "sin configuración: todo desactivado");
eq(normalizeExperience({ pricing: "true", home: 1 }), DEFAULT_EXPERIENCE, "valores no booleanos = desactivado");
const combos = allExperienceCombinations();
eq(combos.length, 16, "16 combinaciones");
eq(new Set(combos.map(experienceCode)).size, 16, "códigos únicos");
for (const flags of combos) eq(parseExperienceCode(experienceCode(flags)), flags, `ida y vuelta ${experienceCode(flags)}`);
eq(parseExperienceCode("p1d1h1f1;x"), null, "código manipulado rechazado");

// --- Mejora 1: precios -------------------------------------------------------
eq(totalWithIgv(1299.99), 1533.99, "1,299.99 + IGV = 1,533.99");
eq(totalWithIgv(1349.99), 1592.99, "precio anterior con IGV");
eq(savingsWithIgv(1299.99, 1349.99), 59, "ahorro con IGV = 59.00 (no 50 sin IGV)");
eq(savingsWithIgv(1299.99, null), 0, "sin precio anterior no hay ahorro");
eq(savingsWithIgv(1299.99, 1200), 0, "precio anterior menor no genera descuento ficticio");
eq(totalWithIgv(totalWithIgv(1299.99) / 1.18), 1533.99, "sin doble IGV");
eq(budgetAmount(1299.99, false), 1299.99, "presentación anterior: presupuesto sin IGV");
eq(budgetAmount(1299.99, true), 1533.99, "nueva presentación: presupuesto con IGV");
ok(!(budgetAmount(1299.99, true) <= 1500), "presupuesto máx. 1,500: no aparece");
ok(budgetAmount(1299.99, true) <= 1533.99, "presupuesto máx. 1,533.99: sí aparece");
eq(promoLabelFor("Ahorra S/ 50.00", 1299.99, 1349.99, true), "Ahorra S/ 59.00", "etiqueta de ahorro con IGV");
eq(promoLabelFor("Ahorra S/ 50.00", 1299.99, 1349.99, false), "Ahorra S/ 50.00", "etiqueta anterior intacta");
eq(promoLabelFor("10% OFF", 900, 1000, true), "10% OFF", "porcentaje no cambia");
const promoRow = { product: { sale_type: "PROMOCION", price: 1349.99, final_price: 1299.99 }, staged: { notes: JSON.stringify({ discountMode: "amount", discount: 50 }) } };
eq(catalogPrice(promoRow).price, 1299.99, "catalogPrice sin cambios en el precio almacenado");
eq(catalogPrice(promoRow).compareAt, 1349.99, "precio anterior almacenado sin cambios");
const waProduct = { title: "MacBook Air M1", sku: "MS-517", slug: "macbook-air-m1-13-6", price: 1299.99, seller: { whatsapp: "999", message: "Me interesa {producto} a {precio}" } };
ok(productWhatsAppMessage(waProduct, undefined, { priceWithIgv: true }).includes("S/ 1,533.99 con IGV"), "{precio} con IGV");
ok(productWhatsAppMessage(waProduct).includes("S/ 1,299.99"), "{precio} anterior sin IGV");
ok(!productWhatsAppMessage({ ...waProduct, seller: null }, undefined, { priceWithIgv: true }).includes("S/"), "mensaje general sin precios");
eq(withIgv(100), 118, "withIgv intacto");

// --- Portada: rangos de presupuesto ----------------------------------------
const mk = (slug: string, price: number, extra: Record<string, unknown> = {}) => ({ slug, category: "macbook", availability: "available", images: ["/x.jpg"], product: { title: `MacBook Air M1 ${slug}`, price, stock: 1, ...(extra.product as object || {}) }, staged: { notes: JSON.stringify({ specs: { detalle: { gama: "Air", procesador: (extra.chip as string) || "M1", ram: "8" } } }) }, ...extra });
// Totales exactos en los límites: 2,000.00 → «Hasta 2,000»; 2,000.01 → siguiente.
const atLimit = mk("limite", 2000 / 1.18);
eq(totalWithIgv(catalogPrice(atLimit).price), 2000, "total en el límite");
ok(inBudgetRange(2000, BUDGET_RANGES[0]) && !inBudgetRange(2000, BUDGET_RANGES[1]), "2,000 solo en «Hasta 2,000»");
ok(!inBudgetRange(2000.01, BUDGET_RANGES[0]) && inBudgetRange(2000.01, BUDGET_RANGES[1]), "2,000.01 solo en el segundo rango");
for (const total of [1, 1999.99, 2000, 2000.01, 3000, 3000.01, 4000, 4000.01, 99999]) {
  eq(BUDGET_RANGES.filter((range) => inBudgetRange(total, range)).length, 1, `sin solapes en ${total}`);
}
ok(budgetRangeHref(BUDGET_RANGES[1]).includes("min=2000.01") && budgetRangeHref(BUDGET_RANGES[1]).includes("igv=1"), "enlace exacto del rango");
ok(budgetRangeHref(BUDGET_RANGES[0]).startsWith("/buscar?"), "resultados en /buscar (noindex)");
const rows = [
  mk("a", 1299.99), mk("b", 1100, { chip: "M2" }), mk("c", 3000, { chip: "M3" }),
  mk("vendida", 900, { availability: "sold" }), mk("reservada", 900, { availability: "reserved" }),
  mk("preventa", 900, { product: { sale_type: "PREVENTA", price: 900, stock: 1 } }), mk("agotada", 900, { product: { price: 900, stock: 0 } }),
];
eq(rows.filter(isAvailableNow).map((r) => r.slug), ["a", "b", "c"], "solo disponibles para entrega inmediata");
const counts = budgetRangeCounts(rows);
eq(counts.map((r) => [r.key, r.count]), [["hasta-2000", 2], ["3000-4000", 1]], "conteos con IGV y rangos vacíos omitidos");
eq(budgetRangeCounts([]), [], "catálogo vacío: sin rangos");
const deals = macbookDeals([...rows, mk("a2", 1250)], 4);
eq(deals.map((r) => r.slug).slice(0, 2), ["b", "a2"], "más baratas primero");
ok(!deals.some((r) => ["vendida", "reservada", "preventa", "agotada"].includes(r.slug)), "nunca vendidas/reservadas/preventa");
eq(macbookDeals([mk("x1", 1000), mk("x2", 1001), mk("y", 2000, { chip: "M2" })], 2).map((r) => r.slug), ["x1", "y"], "variedad de modelos");

// --- Mejora 2: entregas -----------------------------------------------------
eq(deliveryOptionsFor(null).map((o) => o.key), ["pickup", "lima", "mall", "province"], "cuatro modalidades propias");
eq(MALL_RATES.map((m) => `${m.name}=${m.cost}`), ["Real Plaza Centro Cívico=10", "Plaza Lima Sur=20", "Mall del Sur=25", "Mallplaza Angamos=25", "Real Plaza Primavera=30", "Jockey Plaza=40", "Larcomar=40", "La Rambla San Borja=60"], "costo por centro comercial");
eq(HOME_DELIVERY_DISTRICTS.length, 10, "domicilio solo en diez distritos");
for (const flags of [{}, { delivery: true }]) ok(deliveryRulesFor(flags).some((r) => r.text.includes("Jockey Plaza (S/ 40)")), "las reglas citan el costo por centro comercial");
const province = MACSOMENOS_DELIVERY.find((o) => o.key === "province")!;
ok(province.details.join(" ").includes("pago total previo") && /no se realizan contraentrega/i.test(province.details.join(" ")), "Shalom con pago previo, nunca contraentrega");
ok(!JSON.stringify(MACSOMENOS_DELIVERY).match(/delivery gratis|env[ií]o gratis/i), "sin delivery gratis general");
const sellerOpts = deliveryOptionsFor({ whatsapp: "999", pickup: "Miraflores" });
ok(!sellerOpts.some((o) => ["pickup", "lima", "mall", "province"].includes(o.key)), "terceros: sin almacén ni modalidades propias");
ok(sellerOpts[0].summary.includes("Miraflores"), "terceros: su punto de recojo");
const quote = deliveryQuoteMessage({ title: "MacBook Air M1 de 13 pulgadas", sku: "MS-517", slug: "macbook-air-m1-13-6" });
ok(quote.includes("SKU 517") && quote.includes("https://www.macsomenos.com/product/macbook-air-m1-13-6") && quote.includes("costo de entrega a domicilio"), "mensaje de cotización");
ok(cartDeliveryQuoteMessage([{ title: "A", sku: "1" }, { title: "B" }]).includes("• B"), "cotización del carrito");
eq(deliveryRulesFor({}), DELIVERY_RULES, "sin interruptor: reglas anteriores");
ok(deliveryRulesFor({ delivery: true }).some((r) => /domicilio/i.test(`${r.label} ${r.text}`)), "con interruptor: domicilio");

// --- FAQ en las 16 combinaciones ---------------------------------------------
for (const flags of combos) {
  const items = faqItemsFor(flags);
  const code = experienceCode(flags);
  eq(new Set(items.map((i) => i.id)).size, items.length, `${code}: ids únicos`);
  for (const id of homeFaqIdsFor(flags)) ok(items.some((i) => i.id === id), `${code}: pregunta de portada ${id} existe`);
  const text = JSON.stringify(items);
  if (!flags.pricing && !flags.delivery) eq(items, FAQ_ITEMS, "todo apagado: FAQ idénticas a las anteriores");
  if (flags.delivery) ok(/Shalom/.test(text) && !/Shalom[^"]*contraentrega(?! )/.test(text.replace(/no son contraentrega|no se realizan contraentrega/g, "")), `${code}: Shalom sin contraentrega`);
  ok(!/garant[ií]a total|m[aá]s barat|precios m[aá]s bajos|certificad/i.test(text), `${code}: sin afirmaciones no demostrables`);
}
eq(homeFaqIdsFor({}), HOME_FAQ_IDS, "portada anterior sin cambios");

// --- Mejora 4: fichas -------------------------------------------------------
const air: ProductSeoInput = { title: "MacBook Air M1 13″", category: "macbook", processor: "M1", ram: "8", storage: "256 GB", color: "Silver", condition: "Usado", price: 1299.99, batteryHealth: "91", batteryCycles: "155", batteryApplies: true, cyclesApply: true, detailPhotoCount: 4, seller: null, availability: "available" };
eq(productSeoTitle(air), "MacBook Air M1 13″ 8 GB RAM 256 GB Silver usada en Lima | MACSOMENOS", "título del ejemplo");
eq(productSeoDescription(air), "MacBook Air M1 13″ Silver usada por S/ 1,533.99 con IGV. Batería al 91% y 155 ciclos. Revisa fotos reales y detalles estéticos. Recojo en Surco.", "descripción del ejemplo");
ok(!productSeoTitle({ ...air, title: "MacBook Air M1 13″ 8GB 256GB Silver" }).match(/Silver.*Silver/), "sin repeticiones");
ok(productSeoTitle({ ...air, title: "MacBook Pro 16 pulgadas M3 Max con pantalla Liquid Retina XDR" }).length <= 70 + " | MACSOMENOS".length + 20, "título acotado");
ok(!productSeoDescription({ ...air, batteryHealth: "", batteryCycles: "" }).includes("Batería"), "sin batería registrada: se omite");
ok(!productSeoDescription({ ...air, seller: { pickup: null } }).includes("Surco"), "terceros: sin Surco");
ok(productSeoDescription({ ...air, availability: "sold" }).includes("ya se vendió") && !productSeoDescription({ ...air, availability: "sold" }).includes("S/"), "vendida: sin precio");
ok(recommendedFor(air).startsWith("Una alternativa para estudiantes"), "recomendación M1 8 GB");
eq(recommendedFor({ ...air, processor: "Intel Core i5", title: "MacBook Pro 2019" }), "", "Intel: se omite");
eq(recommendedFor({ ...air, category: "accesorios", isAccessory: true }), "", "accesorio: se omite");
eq(recommendedFor({ ...air, category: "watch" }), "", "reloj: se omite");
const faq = productFaq({ ...air, accessoriesText: "Incluye cargador.", usedUnit: true });
ok(faq.some((f) => f.question === "¿Cuánto cuesta esta MacBook?" && f.answer.includes("S/ 1,533.99")), "FAQ precio");
ok(faq.some((f) => /ciclos/.test(f.question)), "FAQ ciclos en MacBook");
const accFaq = productFaq({ ...air, category: "accesorios", isAccessory: true, batteryApplies: false, cyclesApply: false, usedUnit: false, accessoriesText: "" });
ok(!accFaq.some((f) => /bater|ciclos|garant/i.test(f.question)), "accesorio: sin batería, ciclos ni garantía de equipo");
const sellerFaq = productFaq({ ...air, seller: { pickup: "" } });
ok(!sellerFaq.some((f) => /Surco|Shalom/.test(f.answer)), "terceros: sin modalidades propias");
ok(!productFaq({ ...air, availability: "sold" }).some((f) => /cuesta/.test(f.question)), "vendida: sin pregunta de precio");
eq(productBrand("Mouse Logitech MX Master 3S para Mac", "accesorios", true), "Logitech", "marca Logitech");
eq(productBrand("Funda para MacBook Air", "accesorios", true), null, "accesorio sin marca: se omite");
eq(productBrand("Apple Pencil Pro", "accesorios", true), "Apple", "accesorio Apple");
eq(productBrand("MacBook Air M1", "macbook", false), "Apple", "equipo Apple");
const ld = productJsonLd({ name: "x", url: "u", images: [], brand: null, price: 1299.99, availability: "available", conditionKey: "open", seller: null }) as any;
eq(ld.offers.price, "1533.99", "Offer con IGV");
eq(ld.offers.priceCurrency, "PEN", "PEN");
eq(ld.offers.itemCondition, "https://schema.org/UsedCondition", "Open Box no se declara nuevo");
ok(!("brand" in ld), "sin marca inventada");
ok(!("aggregateRating" in ld) && !("review" in ld) && !("gtin" in ld), "sin reseñas ni GTIN");
eq((productJsonLd({ name: "x", url: "u", images: [], brand: "Apple", price: 10, availability: "sold", seller: { whatsapp: "1" } }) as any).offers.availability, "https://schema.org/SoldOut", "vendida = SoldOut");
ok(!("seller" in (productJsonLd({ name: "x", url: "u", images: [], brand: "Apple", price: 10, availability: "available", seller: { whatsapp: "1" } }) as any).offers), "terceros: no se atribuyen a Macsomenos");

// --- SEO: títulos únicos, condición, marca y listados ----------------------
const pro = (slug: string, cycles: number, sku: string, health = 100) => ({ slug, category: "macbook", availability: "available", product: { title: "MacBook Pro M5 14 pulgadas", sku, price: 100, stock: 1, product_condition: "Usado", battery_health: health, battery_cycles: cycles }, staged: { notes: { color: "Space Black", specs: { detalle: { procesador: "M5", ram: "16", almacenamiento: "512" } } } } });
const twins = [pro("p6", 18, "MS-495"), pro("p7", 4, "MS-524")];
ok(uniqueProductTitle(twins[0], twins).includes("18 ciclos, en Lima"), "unidades iguales: se distinguen por ciclos");
ok(!uniqueProductTitle(twins[0], [twins[0]]).includes("ciclos"), "sin repetidas: título sin añadidos");
const same = [pro("s1", 5, "MS-1"), pro("s2", 5, "MS-2")];
eq(new Set(same.map((row) => uniqueProductTitle(row, same))).size, 2, "sin otro dato distinto: código visible");
const acc = (slug: string, code: number, condition: string, presentation: string | null) => ({ slug, category: "accesorios", availability: "available", product: { title: "Case Brydge iPad Pro 11 pulgadas", sku: `acc-lot-${code}`, price: 100, stock: 1, product_condition: condition, presentation }, staged: { notes: { accessoryCode: code } } });
const cases = [acc("b1", 7, "Open Box", null), acc("b2", 513, "Open Box", null)];
ok(uniqueProductTitle(cases[0], cases).includes("ACC-7"), "accesorios iguales: código ACC visible");
const sealed = acc("n1", 2, "Nuevo", "sellado");
eq(conditionKey(shownCondition(sealed)), "nuevo", "accesorio sellado = nuevo, no usado");
eq(seoInputFor(sealed).condition, "Nuevo", "accesorio sellado: condición en el título");
ok(!("itemCondition" in (productJsonLd({ name: "x", url: "u", images: [], brand: null, price: 10, availability: "available", conditionKey: null }) as any).offers), "condición no mostrada: no se declara");
for (const [title, brand] of [["Case Brydge iPad Pro 11", "Brydge"], ["Case Speck iPad Pro", "Speck"], ["Beats Solo 4", "Beats"], ["Rapoo XK330S Case teclado iPad", "Rapoo"], ["Case Teclado iPad 11", null]] as const) eq(productBrand(title, "accesorios", true), brand, `marca de ${title}`);
ok(productSeoTitle({ ...air, builtTitle: "Apple Watch Ultra 3 49 mm GPS + Cellular", category: "watch", color: "Natural" }).includes("Natural"), "Apple Watch con color");
eq(cleanTitle("Case Zagg  iPad Pro 11 pulgadas”"), "Case Zagg iPad Pro 11 pulgadas", "título limpio");
eq(cleanTitle('iMac M1 24"'), 'iMac M1 24"', "las comillas de pulgadas se conservan");
const listing = [mk("l1", 1000), mk("vendido", 900, { availability: "sold" }), mk("l2", 800, { product: { sale_type: "PROMOCION", price: 900, final_price: 800, stock: 1 } }), mk("l3", 500, { product: { sale_type: "PREVENTA", price: 500, stock: 1 } })];
eq(defaultListing(listing).map((row) => row.slug), ["l2", "l1", "l3"], "listado: rebajas primero y sin vendidos");
eq(itemListJsonLd(listing, "x")!.itemListElement.map((entry) => entry.url.split("/").pop()), ["l2", "l1", "l3"], "ItemList igual al listado");
eq(itemListJsonLd([], "x"), null, "sin equipos no hay ItemList");
eq([listingSummary(listing)!.count, listingSummary(listing)!.minTotal], [2, 944], "resumen sin preventas y con IGV");
const meta = pageMetadata({ title: "T", description: "D", path: "/ofertas" }) as any;
eq([meta.openGraph.title, meta.openGraph.url, meta.alternates.canonical, Boolean(meta.openGraph.images.length)], ["T", "/ofertas", "/ofertas", true], "Open Graph propio de cada página");

// --- Buscador: errores al escribir ------------------------------------------
const stock = ["macbook air m1 13 8gb 256gb silver usado", "macbook pro m5 14 16gb 512gb black nuevo", "iphone 15 128gb pink usado", "ipad pro 13 wifi sellado", "watch serie 10 46mm midnight usado"];
const fixedSearch = (query: string) => correctTerms(stock, searchTerms(query));
for (const [typed, expected] of [["macbok", "macbook"], ["mackbook air", "macbook air"], ["ipone 15", "iphone 15"], ["ihpone", "iphone"], ["mcbok", "macbook"], ["midnigth", "midnight"], ["macbok 16/512", "macbook 16 512"]]) eq(fixedSearch(typed).corrected, expected, `«${typed}» → «${expected}»`);
for (const typed of ["macbook", "macb", "iphone 15", "airpods", "naranja", "zzzz", "samsung", "xiaomi", "lenovo", "512", "ms255", "m9"]) eq(fixedSearch(typed).corrected, null, `«${typed}» no se cambia`);
eq(searchTerms("iphone15"), ["iphone", "15"], "«iphone15» separado");
eq(searchTerms("aifon 15"), ["iphone", "15"], "«aifon» de oído");
eq(stock.filter((text) => matchesTerms(text, fixedSearch("ipone").terms)).length, 1, "«ipone» encuentra el iPhone");

console.log(`test-experience ok (${checks} comprobaciones)`);
