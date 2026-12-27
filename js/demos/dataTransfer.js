/**
 * Entrada y salida de archivos de las demos: importa Excel, CSV y JSON; descarga CSV, Excel, JSON y PDF.
 * El formato de Excel y de PDF se resuelve en `xlsx.js`, `xlsxReader.js` y `pdf.js`.
 */

import { buildPdf } from './pdf.js';
import { buildXlsx } from './xlsx.js';
import { readXlsxRows } from './xlsxReader.js';

/**
 * Analiza texto CSV soportando delimitadores coma (`,`) o punto y coma (`;`), comillas escapadas y BOM UTF-8.
 *
 * Precondiciones:
 * - `text` es una cadena con al menos una fila de encabezados y una fila de datos.
 *
 * Postcondiciones:
 * - Devuelve un arreglo de objetos indexados por nombre de columna normalizado en minúsculas.
 */
export function parseCsvText(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '').trim();
  if (!clean) return [];

  const firstLine = clean.split(/\r?\n/)[0] || '';
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const delimiter = semicolonCount > commaCount ? ';' : ',';

  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1;
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  return rowsToRecords(rows);
}

/** Usa la primera fila con datos como encabezado y convierte las demás en objetos. */
function rowsToRecords(rows) {
  const [header, ...body] = rows.filter((row) => row.some((cell) => String(cell).trim() !== ''));
  if (!header) return [];

  const keys = header.map(normalizeHeaderKey);
  return body.map((row) => Object.fromEntries(keys.map((key, i) => [key, row[i] ?? '']).filter(([key]) => key)));
}

function normalizeHeaderKey(header) {
  return String(header || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_');
}

/**
 * Lee un archivo Excel, CSV o JSON seleccionado por el usuario y normaliza sus registros.
 *
 * Precondiciones:
 * - `file` es un objeto `File` válido con extensión `.xlsx`, `.csv` o `.json`.
 *
 * Postcondiciones:
 * - Devuelve una promesa resuelta con `{ records, format }` donde `records` es un arreglo de objetos planos.
 * - Rechaza la promesa con un mensaje claro si el formato no es válido o el archivo está vacío.
 */
export async function importRecordsFromFile(file) {
  if (!file) {
    throw new Error('No se seleccionó ningún archivo.');
  }

  const ext = (file.name.split('.').pop() || '').toLowerCase();

  if (ext === 'xlsx') {
    const records = rowsToRecords(await readXlsxRows(await file.arrayBuffer()));
    if (records.length === 0) {
      throw new Error('La planilla no contiene filas debajo del encabezado.');
    }
    return { records, format: 'Excel' };
  }

  const text = await file.text();

  if (ext === 'json') {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('El archivo JSON no tiene una sintaxis válida.');
    }
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.productos)
        ? parsed.productos
        : Array.isArray(parsed.records)
          ? parsed.records
          : null;
    if (!list || list.length === 0) {
      throw new Error('El JSON debe contener una lista de registros no vacía.');
    }
    const normalized = list.map((item) => {
      const out = {};
      Object.entries(item || {}).forEach(([k, v]) => {
        out[normalizeHeaderKey(k)] = v;
      });
      return out;
    });
    return { records: normalized, format: 'JSON' };
  }

  if (ext === 'csv' || ext === 'txt') {
    const records = parseCsvText(text);
    if (records.length === 0) {
      throw new Error('El archivo CSV no contiene filas válidas debajo del encabezado.');
    }
    return { records, format: 'CSV' };
  }

  throw new Error('Formato no soportado. Usá archivos .xlsx, .csv o .json.');
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Exporta registros tabulares a CSV con BOM UTF-8 compatible con Excel en español.
 *
 * Precondiciones:
 * - `rows` es un arreglo de objetos y `columns` define `{ key, label }`.
 *
 * Postcondiciones:
 * - Inicia la descarga de `<filename>.csv` en el navegador.
 */
export function exportToCsv(rows, columns, filename = 'reporte-talven') {
  const escapeCell = (val) => {
    const str = String(val ?? '');
    return /[;"\n\r,]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };

  const headerLine = columns.map((c) => escapeCell(c.label)).join(';');
  const bodyLines = rows.map((row) =>
    columns.map((c) => escapeCell(typeof c.format === 'function' ? c.format(row[c.key], row) : row[c.key])).join(';')
  );
  const content = '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');

  triggerBlobDownload(
    new Blob([content], { type: 'text/csv;charset=utf-8;' }),
    `${filename}.csv`
  );
}

/** Descarga `<filename>.xlsx`. Las opciones de columna están documentadas en `buildXlsx`. */
export function exportToExcel(rows, columns, filename = 'reporte-talven', sheetName = 'Datos') {
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  triggerBlobDownload(new Blob([buildXlsx(rows, columns, sheetName)], { type }), `${filename}.xlsx`);
}

/**
 * Exporta registros en formato JSON legible.
 *
 * Precondiciones:
 * - `data` es serializable a JSON.
 *
 * Postcondiciones:
 * - Inicia la descarga de `<filename>.json`.
 */
export function exportToJson(data, filename = 'reporte-talven') {
  const json = JSON.stringify(data, null, 2);
  triggerBlobDownload(
    new Blob([json], { type: 'application/json;charset=utf-8;' }),
    `${filename}.json`
  );
}

/** Descarga `<filename>.pdf`. `report` es el objeto que recibe `buildPdf`. */
export function exportToPdf({ filename = 'reporte-talven', ...report }) {
  triggerBlobDownload(new Blob([buildPdf(report)], { type: 'application/pdf' }), `${filename}.pdf`);
}

/**
 * Descarga una plantilla lista para completar y probar la carga desde archivos.
 *
 * Precondiciones:
 * - `format` es `'xlsx'`, `'csv'` o `'json'`.
 *
 * Postcondiciones:
 * - Descarga un archivo modelo con ejemplos compatibles con el importador de gestión.
 */
export function downloadImportTemplate(format = 'csv') {
  const sample = [
    { sku: 'IMP-901', nombre: 'Artículo importado de prueba A', categoria: 'General', precio: 24500, costo: 15000, stock: 18, minimo: 5, proveedor: 'Proveedor Demo S.A.' },
    { sku: 'IMP-902', nombre: 'Artículo importado de prueba B', categoria: 'General', precio: 41200, costo: 26800, stock: 4, minimo: 10, proveedor: 'Proveedor Demo S.A.' }
  ];

  if (format === 'json') {
    exportToJson(sample, 'plantilla-importacion-talven');
    return;
  }

  const columns = [
    { key: 'sku', label: 'sku' },
    { key: 'nombre', label: 'nombre' },
    { key: 'categoria', label: 'categoria' },
    { key: 'precio', label: 'precio', numeric: true },
    { key: 'costo', label: 'costo', numeric: true },
    { key: 'stock', label: 'stock', numeric: true },
    { key: 'minimo', label: 'minimo', numeric: true },
    { key: 'proveedor', label: 'proveedor' }
  ];
  if (format === 'xlsx') exportToExcel(sample, columns, 'plantilla-importacion-talven', 'Artículos');
  else exportToCsv(sample, columns, 'plantilla-importacion-talven');
}
