import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState,
  ensureValidState,
  generateNextId,
  getAllCategories,
  mergeImportedProducts,
  parseNumericInput,
  restoreStockFromSale
} from '../js/demos/gestionCore.js';

const buildRubro = () => ({
  categories: ['Herramientas'],
  products: [
    { id: 'PRD-701', sku: 'TAL-1', nombre: 'Taladro percutor 750W', categoria: 'Herramientas', precio: 1000, costo: 600, stock: 5, minimo: 2 }
  ]
});

test('interpreta importes con formato argentino', () => {
  assert.equal(parseNumericInput('$ 1.250,50'), 1250.5);
  assert.equal(parseNumericInput('98.500'), 98500);
  assert.equal(parseNumericInput('12.5'), 12.5);
  assert.equal(parseNumericInput('', 7), 7);
  assert.equal(parseNumericInput('abc', 3), 3);
});

test('recupera los rubros dañados y conserva los válidos', () => {
  const state = createInitialState();
  state.activeRubro = 'gastronomia';
  state.rubros.gastronomia.products = [];
  state.rubros.ferreteria = { products: 'dañado' };

  const result = ensureValidState(state);
  assert.equal(result.activeRubro, 'gastronomia');
  assert.deepEqual(result.rubros.gastronomia.products, []);
  assert.ok(result.rubros.ferreteria.products.length > 0);
  assert.equal(ensureValidState(null).activeRubro, 'ferreteria');
});

test('genera identificadores correlativos', () => {
  assert.equal(generateNextId([{ id: 'VTA-1042' }, { id: 'VTA-9' }], 'VTA', 1000), 'VTA-1043');
  assert.equal(generateNextId([], 'VTA', 1000), 'VTA-1001');
});

test('reúne categorías sin repetir', () => {
  const rubro = buildRubro();
  rubro.products.push({ categoria: 'Pinturería' }, { categoria: 'Herramientas' });
  assert.deepEqual(getAllCategories(rubro), ['Herramientas', 'Pinturería']);
});

test('repone stock desde ítems y desde el detalle en texto', () => {
  const rubro = buildRubro();
  assert.equal(restoreStockFromSale(rubro, { items: [{ productId: 'PRD-701', cantidad: 2 }] }), 2);
  assert.equal(restoreStockFromSale(rubro, { detalle: 'Taladro percutor (x3), Inexistente (x1)' }), 3);
  assert.equal(rubro.products[0].stock, 10);
});

test('importa productos: actualiza por SKU, agrega nuevos y omite vacíos', () => {
  const rubro = buildRubro();
  const result = mergeImportedProducts(rubro, [
    { sku: 'tal-1', precio: '', stock: '9' },
    { nombre: 'Rodillo', categoria: 'Pinturería', precio: '2.000' },
    { stock: '4' }
  ]);

  assert.deepEqual([result.added, result.updated, result.skipped], [1, 1, 1]);
  const [created, updated] = rubro.products;
  assert.equal(created.nombre, 'Rodillo');
  assert.equal(created.costo, 1300);
  assert.equal(created.id, 'PRD-702');
  assert.equal(updated.nombre, 'Taladro percutor 750W');
  assert.equal(updated.precio, 1000);
  assert.equal(updated.stock, 9);
  assert.ok(rubro.categories.includes('Pinturería'));
});

test('importar una lista de precios no toca el stock ni la categoría', () => {
  const rubro = buildRubro();
  const before = { ...rubro.products.find((p) => p.sku === 'TAL-1') };
  mergeImportedProducts(rubro, [{ sku: 'TAL-1', precio: 1500 }]);
  assert.deepEqual(rubro.products.find((p) => p.sku === 'TAL-1'), { ...before, precio: 1500 });
});
