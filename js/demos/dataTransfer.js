/**
 * Motor unificado de importación (CSV / JSON) y exportación (CSV / Excel XLS / JSON / PDF nativo).
 * Sin dependencias externas para funcionar de forma autónoma y predecible en cualquier entorno.
 */

/** Paleta de marca en RGB de 0 a 1, el formato que usa PDF. Equivale a css/tokens.css. */
const PDF_COLORS = Object.freeze({
  headerFill: '0.067 0.184 0.173',
  accent: '0.886 0.710 0.251',
  paper: '0.980 0.961 0.902',
  tableHead: '0.953 0.918 0.816',
  zebra: '1 0.992 0.965',
  rule: '0.86 0.83 0.74',
  ink: '0.063 0.129 0.122',
  muted: '0.329 0.404 0.384'
});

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

  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => normalizeHeaderKey(h));
  return rows.slice(1).map((values) => {
    const obj = {};
    headers.forEach((key, idx) => {
      obj[key] = values[idx] !== undefined ? values[idx] : '';
    });
    return obj;
  });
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
 * Lee un archivo CSV o JSON seleccionado por el usuario y normaliza sus registros.
 *
 * Precondiciones:
 * - `file` es un objeto `File` válido con extensión `.csv` o `.json`.
 *
 * Postcondiciones:
 * - Devuelve una promesa resuelta con `{ records, format }` donde `records` es un arreglo de objetos planos.
 * - Rechaza la promesa con un mensaje claro si el formato no es válido o el archivo está vacío.
 */
export async function importRecordsFromFile(file) {
  if (!file) {
    throw new Error('No se seleccionó ningún archivo.');
  }

  const text = await file.text();
  const ext = (file.name.split('.').pop() || '').toLowerCase();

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

  throw new Error('Formato no soportado. Utilizá archivos .csv o .json.');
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

/**
 * Exporta registros a una planilla Excel XML (SpreadsheetML `.xls`) con encabezados y tipos numéricos.
 *
 * Precondiciones:
 * - `rows` es un arreglo de objetos y `columns` contiene `{ key, label, numeric? }`.
 *
 * Postcondiciones:
 * - Inicia la descarga de `<filename>.xls` compatible con Microsoft Excel y LibreOffice Calc.
 */
export function exportToExcel(rows, columns, filename = 'reporte-talven', sheetName = 'Datos') {
  const xmlEscape = (val) =>
    String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const headerCells = columns
    .map((c) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${xmlEscape(c.label)}</Data></Cell>`)
    .join('');

  const dataRows = rows
    .map((row) => {
      const cells = columns
        .map((c) => {
          const raw = row[c.key];
          const isNum = c.numeric && typeof raw === 'number' && Number.isFinite(raw);
          const display = isNum ? raw : typeof c.format === 'function' ? c.format(raw, row) : raw;
          const type = isNum ? 'Number' : 'String';
          return `<Cell><Data ss:Type="${type}">${xmlEscape(display)}</Data></Cell>`;
        })
        .join('');
      return `<Row>${cells}</Row>`;
    })
    .join('');

  const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Header">
      <Font ss:Bold="1" ss:Color="#faf5e6"/>
      <Interior ss:Color="#112f2c" ss:Pattern="Solid"/>
    </Style>
  </Styles>
  <Worksheet ss:Name="${xmlEscape(sheetName.slice(0, 30))}">
    <Table>
      <Row>${headerCells}</Row>
      ${dataRows}
    </Table>
  </Worksheet>
</Workbook>`;

  triggerBlobDownload(
    new Blob([workbook], { type: 'application/vnd.ms-excel;charset=utf-8;' }),
    `${filename}.xls`
  );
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

/**
 * Genera y descarga un archivo PDF 1.4 binario nativo con tabla estructurada, encabezado TALVEN y resumen.
 *
 * Precondiciones:
 * - `title` es una cadena descriptiva, `rows` es un arreglo de objetos y `columns` incluye `{ key, label, widthRatio? }`.
 *
 * Postcondiciones:
 * - Construye un PDF multipágina válido con codificación WinAnsi (soporta acentos y ñ) y descarga `<filename>.pdf`.
 */
export function exportToPdf({ title, subtitle = '', rows, columns, filename = 'reporte-talven', summaryLines = [] }) {
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const marginX = 36;
  const usableWidth = pageWidth - marginX * 2;
  const totalRatio = columns.reduce((acc, col) => acc + (col.widthRatio || 1), 0);
  const colWidths = columns.map((col) => ((col.widthRatio || 1) / totalRatio) * usableWidth);

  const encodePdfText = (input) => {
    const str = String(input ?? '').replace(/\s+/g, ' ').trim();
    let out = '';
    for (let i = 0; i < str.length; i += 1) {
      const code = str.charCodeAt(i);
      if (code === 40 || code === 41 || code === 92) {
        out += '\\' + str[i];
      } else if (code >= 32 && code <= 126) {
        out += str[i];
      } else if (code >= 160 && code <= 255) {
        out += '\\' + code.toString(8).padStart(3, '0');
      } else {
        out += ' ';
      }
    }
    return out;
  };

  const truncateForWidth = (text, widthPt, fontSize) => {
    const maxChars = Math.max(4, Math.floor((widthPt - 8) / (fontSize * 0.54)));
    const str = String(text ?? '');
    return str.length > maxChars ? `${str.slice(0, maxChars - 2)}..` : str;
  };

  const pages = [];
  let commands = [];
  let cursorY = pageHeight - 40;

  const startPage = (isFirst) => {
    commands = [];
    // Encabezado superior
    commands.push(`${PDF_COLORS.headerFill} rg`);
    commands.push(`0 ${pageHeight - 66} ${pageWidth} 66 re f`);
    commands.push(`${PDF_COLORS.paper} rg`);
    commands.push(`BT /F2 13 Tf ${marginX} ${pageHeight - 32} Td (${encodePdfText(title)}) Tj ET`);
    const metaRight = `TALVEN | ${new Date().toLocaleDateString('es-AR')}`;
    commands.push(`${PDF_COLORS.accent} rg`);
    commands.push(`BT /F1 8.5 Tf ${marginX} ${pageHeight - 50} Td (${encodePdfText(subtitle || metaRight)}) Tj ET`);

    cursorY = pageHeight - 92;

    if (isFirst && summaryLines.length > 0) {
      commands.push(`${PDF_COLORS.paper} rg`);
      const boxHeight = summaryLines.length * 14 + 14;
      commands.push(`${marginX} ${cursorY - boxHeight + 10} ${usableWidth} ${boxHeight} re f`);
      commands.push(`${PDF_COLORS.ink} rg`);
      summaryLines.forEach((line, idx) => {
        commands.push(`BT /F1 9 Tf ${marginX + 10} ${cursorY - idx * 14 - 4} Td (${encodePdfText(line)}) Tj ET`);
      });
      cursorY -= boxHeight + 14;
    }

    // Fila de encabezado de tabla
    commands.push(`${PDF_COLORS.tableHead} rg`);
    commands.push(`${marginX} ${cursorY - 14} ${usableWidth} 20 re f`);
    commands.push(`${PDF_COLORS.ink} rg`);
    let x = marginX;
    columns.forEach((col, idx) => {
      const label = truncateForWidth(col.label, colWidths[idx], 8.5);
      commands.push(`BT /F2 8.5 Tf ${x + 4} ${cursorY - 8} Td (${encodePdfText(label)}) Tj ET`);
      x += colWidths[idx];
    });
    cursorY -= 26;
  };

  startPage(true);

  rows.forEach((row, rowIndex) => {
    if (cursorY < 56) {
      pages.push(commands.join('\n'));
      startPage(false);
    }

    if (rowIndex % 2 === 1) {
      commands.push(`${PDF_COLORS.zebra} rg`);
      commands.push(`${marginX} ${cursorY - 6} ${usableWidth} 18 re f`);
    }

    commands.push(`${PDF_COLORS.ink} rg`);
    let x = marginX;
    columns.forEach((col, idx) => {
      const val = typeof col.format === 'function' ? col.format(row[col.key], row) : row[col.key];
      const cellText = truncateForWidth(val, colWidths[idx], 8.5);
      commands.push(`BT /F1 8.5 Tf ${x + 4} ${cursorY} Td (${encodePdfText(cellText)}) Tj ET`);
      x += colWidths[idx];
    });

    commands.push(`${PDF_COLORS.rule} RG 0.5 w`);
    commands.push(`${marginX} ${cursorY - 6} m ${marginX + usableWidth} ${cursorY - 6} l S`);
    cursorY -= 19;
  });

  // Pie de página
  commands.push(`${PDF_COLORS.muted} rg`);
  commands.push(`BT /F1 7.5 Tf ${marginX} 24 Td (${encodePdfText('Generado desde entorno de demostracion TALVEN — Arquitectura digital para tu negocio')}) Tj ET`);
  pages.push(commands.join('\n'));

  // Ensamblaje de objetos PDF 1.4 con xref válido
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = addObj('');
  const pagesId = addObj('');
  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  const pageIds = pages.map((streamText) => {
    const contentId = addObj(`<< /Length ${streamText.length} >>\nstream\n${streamText}\nendstream`);
    return addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
  });

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((body, idx) => {
    offsets.push(pdf.length);
    pdf += `${idx + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  offsets.slice(1).forEach((off) => {
    pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i += 1) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }

  triggerBlobDownload(new Blob([bytes], { type: 'application/pdf' }), `${filename}.pdf`);
}

/**
 * Descarga una plantilla lista para completar y probar la carga desde archivos.
 *
 * Precondiciones:
 * - `format` es `'csv'` o `'json'`.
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
    { key: 'precio', label: 'precio' },
    { key: 'costo', label: 'costo' },
    { key: 'stock', label: 'stock' },
    { key: 'minimo', label: 'minimo' },
    { key: 'proveedor', label: 'proveedor' }
  ];
  exportToCsv(sample, columns, 'plantilla-importacion-talven');
}
