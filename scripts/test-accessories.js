const assert = require('node:assert/strict');
const path = require('node:path');
const { build } = require('esbuild');
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

async function main() {
  const result = await build({ entryPoints: [path.join(__dirname, '../lib/marketplace.ts')], bundle: true, platform: 'node', format: 'cjs', write: false });
  const mod = { exports: {} };
  new Function('module', 'exports', result.outputFiles[0].text)(mod, mod.exports);
  const { generateMarketplaceData } = mod.exports;
  const displayBuild = await build({ entryPoints: [path.join(__dirname, '../lib/catalog-display.ts')], bundle: true, platform: 'node', format: 'cjs', write: false });
  const display = { exports: {} };
  new Function('module', 'exports', displayBuild.outputFiles[0].text)(display, display.exports);
  // Caso real: «otros» es el grupo público, 509 es el lote y 16 es el código.
  const legacyAccessory = { category: 'otros', product: { sku: 'acc-lot-509' }, staged: { category: 'accesorios', sku: 'acc-lot-509', notes: { accessoryCode: 16 } } };
  assert.equal(display.exports.catalogFacts(legacyAccessory).sku, 'ACC-16');
  assert.equal(display.exports.catalogFacts({ ...legacyAccessory, staged: { ...legacyAccessory.staged, notes: JSON.stringify({ accessoryCode: 16 }) } }).sku, 'ACC-16');
  const bundle = async (file) => {
    const out = await build({ entryPoints: [path.join(__dirname, file)], bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': path.join(__dirname, '..') } });
    const m = { exports: {} }; new Function('module', 'exports', out.outputFiles[0].text)(m, m.exports); return m.exports;
  };
  const { catalogRowSku } = await bundle('../lib/accessories.ts');
  const { searchableText, searchTerms, matchesTerms } = await bundle('../lib/catalog-search.ts');
  const { productWhatsAppMessage } = await bundle('../lib/store-config.ts');
  const { cartDeliveryQuoteMessage } = await bundle('../lib/delivery-options.ts');
  assert.equal(catalogRowSku(legacyAccessory), 'ACC-16');
  // Caso real: Beats sincronizados y guardados en «Otros».
  const other = { category: 'otros', product: { sku: 'acc-lot-510' }, staged: { category: 'otros', sku: 'acc-lot-510', notes: { accessoryCode: 17 } } };
  assert.equal(catalogRowSku(other), 'ACC-17');
  assert.equal(display.exports.catalogFacts(other).sku, 'ACC-17');
  assert.equal(generateMarketplaceData({ ...other, sku: 'acc-lot-510', title: 'Beats Solo 4', price: 10 }).sku, 'ACC-17');
  assert.equal(catalogRowSku({ category: 'macbook', product: { sku: 'MS-374' } }), 'MS-374');
  for (const q of ['ACC-16', 'acc 16', 'acc16', 'SKU ACC-16']) assert.ok(matchesTerms(searchableText(legacyAccessory), searchTerms(q)), q);
  for (const q of ['ACC-509', 'acc-lot-509']) assert.ok(!matchesTerms(searchableText(legacyAccessory), searchTerms(q)), q);
  assert.match(productWhatsAppMessage({ title: 'Cable', slug: 'cable', price: 10, sku: catalogRowSku(legacyAccessory) }), /SKU: ACC-16\n/);
  assert.match(cartDeliveryQuoteMessage([{ title: 'Cable', sku: catalogRowSku(legacyAccessory) }, { title: 'Mac', sku: 'MS-374' }]), /SKU ACC-16[\s\S]*SKU 374/);
  const lotPublication = generateMarketplaceData({ ...legacyAccessory, sku: 'acc-lot-509', title: 'Cable USB-C', price: 10 });
  assert.equal(lotPublication.sku, 'ACC-16', 'Facebook recibe el código comercial, no el lote de sincronización');
  assert.equal(JSON.parse(JSON.stringify(lotPublication)).sku, lotPublication.displaySku, 'el envío usa el mismo SKU que la vista previa');
  assert.equal(legacyAccessory.staged.sku, 'acc-lot-509', 'el código de inventario interno no cambia');
  assert.equal(display.exports.catalogFacts({ category: 'macbook', product: { sku: 'MS-374' }, staged: { category: 'macbook' } }).sku, '374');
  for (const state of ['Sellado', 'Usado', 'Open Box']) {
    const data = generateMarketplaceData({
      sku: 'MS-ACC', title: 'Cargador MagSafe Apple', category: 'accesorios', price: '65.50',
      product_condition: state === 'Sellado' ? 'Nuevo' : state,
      presentation: state === 'Sellado' ? 'sellado' : null,
      notes: JSON.stringify({ accessoryCode: 374, valor: { costoProducto: 35, costoEnvio: 5, costoTotal: 40 }, includes: 'Ninguno', warrantyEnabled: false }),
      images: ['https://example.com/a.jpg', ' https://example.com/b.jpg ', 'https://example.com/a.jpg', ''],
    });
    assert.equal(data.titulo, 'Remato Cargador MagSafe Apple');
    assert.equal(data.etiquetas.length, 10);
    assert.equal(new Set(data.etiquetas.map(tag => tag.toLowerCase())).size, 10);
    assert.ok(data.etiquetas.includes('Cargador MagSafe Apple'));
    assert.ok(data.descripcion.startsWith(`Se remata Cargador MagSafe Apple\n\nEstado: ${state}\n\n`));
    assert.match(data.descripcion, /Se entrega boleta de compra USA/);
    assert.match(data.descripcion, /No Mercado Pago/);
    assert.deepEqual(data.images, ['https://example.com/a.jpg', 'https://example.com/b.jpg'], 'las fotos del accesorio se envían a Marketplace');
    assert.equal(data.precio, '65.5');
    assert.equal(data.displaySku, 'ACC-374');
    assert.equal(data.sku, 'ACC-374', 'envía el código comercial a Facebook');
    assert.equal(data.estadoMarketplace, state === 'Sellado' ? 'Nuevo' : 'Usado: como nuevo');
    assert.match(data.descripcion, /tarjeta de crédito \+4% de comisión/);
    assert.match(data.descripcion, /Contraentrega GRATIS en Almacén en Surco/);
    const deliveryCost = 'Contraentrega en Centros Comerciales u otros puntos tiene costo adicional';
    assert.ok(data.descripcion.includes(deliveryCost));
    // Fuera de esa línea, «costo» sigue prohibido: no debe filtrarse el costo de compra.
    assert.doesNotMatch(JSON.stringify(data).replace(deliveryCost, ''), /costo|garantía|No incluye|No cuenta|No incluye: caja/i);
  }
  // El nombre del accesorio puede mencionar equipos sin activar su plantilla.
  const charger = generateMarketplaceData({ sku: 'a', category: 'accesorios', title: 'Cargador MacBook Pro', price: 65, product_condition: 'Usado' });
  assert.equal(charger.titulo, 'Remato Cargador MacBook Pro');
  assert.ok(charger.descripcion.startsWith('Se remata Cargador MacBook Pro\n\nEstado: Usado\n\n'));
  assert.doesNotMatch(charger.descripcion, /color|garantía|Accesorios:|No incluye/i);
  const normal = generateMarketplaceData({ sku: 'b', category: 'macbook', title: 'MacBook Pro', price: '2699.99', product_condition: 'Open Box' });
  assert.equal(normal.precio, '2699');
  assert.equal(normal.sku, 'b');
  assert.match(normal.descripcion, /Garantía:/);
  assert.notEqual(normal.titulo, 'REMATO - MacBook Pro');
  for (const title of ['', 'Accesorios', 'ELECTRÓNICA']) {
    const data = generateMarketplaceData({ category: 'accesorios', title, price: 5 });
    assert.equal(data.etiquetas.length, 10);
    assert.equal(new Set(data.etiquetas.map(tag => tag.toLowerCase())).size, 10);
  }
  const packed = generateMarketplaceData({category:'accesorios',title:'Cable',price:5,notes:{accessoryPack:{units:6,price:25.99,label:'Caja'}}});
  assert.ok(packed.descripcion.includes("Caja de 6 unidades: S/ 25.99"));
  assert.ok(packed.descripcion.includes("Precio por unidad: S/ 5"));

  const editorBuild = await build({
    entryPoints: [path.join(__dirname, '../app/servmacso10/servicios/PublishModal.tsx')],
    bundle: true, platform: 'node', format: 'cjs', packages: 'external', write: false,
    external: ['../../actions', '*.css'], jsx: 'automatic',
  });
  const editor = { exports: {} };
  new Function('module', 'exports', 'require', editorBuild.outputFiles[0].text)(
    editor, editor.exports, (name) => name === '../../actions' || name.endsWith('.css') ? {} : require(name),
  );
  for (const [sku, stock, condition] of [['acc-lot-433', 16, 'Usado'], ['acc-lot-435', 30, 'Open Box'], ['acc-lot-436', 0, 'Nuevo']]) {
    const markup = renderToStaticMarkup(createElement(editor.exports.default, {
      item: { id: sku, sku, title: 'Cable de prueba', category: 'accesorios', product_condition: condition,
        price: 25, sale_type: 'VENTA_SIMPLE', status: 'draft', stock, __mergeStock: 1 },
      onClose() {},
    }));
    assert.match(markup, new RegExp(`<input[^>]*id="publish-stock"[^>]*value="${stock}"`));
  }
  console.log('Accesorios: Marketplace, estados, centavos y stock de publicación OK');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
