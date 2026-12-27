import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvText } from '../js/demos/dataTransfer.js';
import { buildPdf, encodePdfText } from '../js/demos/pdf.js';
import { buildXlsx, columnLetter } from '../js/demos/xlsx.js';
import { readXlsxRows } from '../js/demos/xlsxReader.js';
import { formatDate } from '../js/utils/format.js';

const decode = (bytes) => new TextDecoder().decode(bytes);

test('lee CSV con punto y coma, comillas y tildes en los encabezados', () => {
  const [row] = parseCsvText('\uFEFFSKU;Categoría;Nombre\r\nA-1;Hogar;"Mesa ""Roble""; chica"');
  assert.deepEqual(row, { sku: 'A-1', categoria: 'Hogar', nombre: 'Mesa "Roble"; chica' });
});

test('muestra las fechas en formato argentino', () => {
  assert.equal(formatDate('2026-03-09'), '09/03/2026');
  assert.equal(formatDate('sin fecha'), 'sin fecha');
});

test('nombra las columnas de Excel', () => {
  assert.deepEqual([0, 25, 26, 701, 702].map(columnLetter), ['A', 'Z', 'AA', 'ZZ', 'AAA']);
});

test('guarda importes y fechas de Excel como valores, no como texto', () => {
  const columns = [
    { key: 'nombre', label: 'Nombre' },
    { key: 'fecha', label: 'Fecha', date: true },
    { key: 'total', label: 'Total', numeric: true, currency: true }
  ];
  const bytes = buildXlsx([{ nombre: 'Peña & <Hijos>', fecha: '2026-01-01', total: 1500 }], columns);
  const content = decode(bytes);
  assert.equal(content.slice(0, 2), 'PK');
  assert.match(content, /Peña &amp; &lt;Hijos&gt;/);
  assert.match(content, /<c r="B2" s="3"><v>46023<\/v>/);
  assert.match(content, /<c r="C2" s="2"><v>1500<\/v>/);
});

test('codifica en PDF los signos del español', () => {
  assert.equal(encodePdfText('Año (1) — fin'), 'A\\361o \\(1\\) \\227 fin');
});

test('numera las páginas del PDF y apunta bien su tabla interna', () => {
  const rows = Array.from({ length: 90 }, (_, i) => ({ id: i, nombre: `Artículo ${i}` }));
  const columns = [{ key: 'id', label: 'ID', numeric: true }, { key: 'nombre', label: 'Nombre' }];
  const pdf = decode(buildPdf({ title: 'Listado', rows, columns }));

  const pageCount = Number(pdf.match(/\/Count (\d+)/)[1]);
  assert.ok(pageCount > 1);
  assert.ok(pdf.includes(`gina ${pageCount} de ${pageCount}`));
  [...pdf.matchAll(/^(\d{10}) 00000 n $/gm)].forEach(([, offset], i) => {
    assert.ok(pdf.startsWith(`${i + 1} 0 obj`, Number(offset)));
  });
});

test('lee las planillas que genera, con números y fechas como valores', async () => {
  const columns = [{ key: 'sku', label: 'sku' }, { key: 'precio', label: 'precio', numeric: true }];
  const bytes = buildXlsx([{ sku: 'Ñ & 1', precio: 1250.5 }], columns);
  assert.deepEqual(await readXlsxRows(bytes.buffer), [['sku', 'precio'], ['Ñ & 1', 1250.5]]);
  await assert.rejects(readXlsxRows(new TextEncoder().encode('no es una planilla de Excel').buffer));
});
