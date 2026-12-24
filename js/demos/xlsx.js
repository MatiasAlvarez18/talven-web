/**
 * Generador de planillas Excel (.xlsx) sin dependencias.
 *
 * Un .xlsx es un ZIP con varios XML adentro. Acá se arma el mínimo que Excel,
 * LibreOffice y Google Sheets necesitan: una hoja con encabezado fijo, filtros,
 * importes con formato de moneda y fechas reales.
 */

const encoder = new TextEncoder();
const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const OFFICE_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const SHEET_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const PACKAGE_NS = 'http://schemas.openxmlformats.org/package/2006';
const MIN_COLUMN_WIDTH = 10;
const MAX_COLUMN_WIDTH = 48;

/** Posición de cada formato dentro de `<cellXfs>` en `STYLES_XML`. */
const STYLE = Object.freeze({ text: 0, header: 1, currency: 2, date: 3 });

const STYLES_XML = `${XML_HEAD}<styleSheet xmlns="${SHEET_NS}">
<numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;$&quot;\\ #,##0"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFAF5E6"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF112F2C"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>
</styleSheet>`;

/** Escapa texto para XML y descarta los caracteres de control que Excel rechaza. */
const escapeXml = (value) =>
  String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Convierte un índice de columna en su letra: 0 → A, 26 → AA. */
export function columnLetter(index) {
  let letters = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letters = String.fromCharCode(65 + ((n - 1) % 26)) + letters;
  }
  return letters;
}

/** Convierte `AAAA-MM-DD` al número de serie con que Excel guarda las fechas. */
function toExcelDate(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate ?? ''));
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  return Date.UTC(year, month - 1, day) / 86400000 + 25569;
}

function buildCell(ref, value, column) {
  if (column.numeric && Number.isFinite(value)) {
    return `<c r="${ref}" s="${column.currency ? STYLE.currency : STYLE.text}"><v>${value}</v></c>`;
  }
  const serial = column.date ? toExcelDate(value) : null;
  if (serial !== null) return `<c r="${ref}" s="${STYLE.date}"><v>${serial}</v></c>`;
  return buildTextCell(ref, value, STYLE.text);
}

const buildTextCell = (ref, value, style) =>
  `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;

function buildSheetXml(rows, columns) {
  const lastCell = `${columnLetter(columns.length - 1)}${rows.length + 1}`;

  const widths = columns.map(({ key, label, currency }, index) => {
    const extra = currency ? 6 : 2; // Lugar para el signo $ y los puntos de miles.
    const longest = Math.max(label.length + 4, ...rows.map((row) => String(row[key] ?? '').length + extra));
    const width = Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, longest));
    return `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`;
  });

  const header = columns.map(({ label }, i) => buildTextCell(`${columnLetter(i)}1`, label, STYLE.header));
  const body = rows.map((row, r) => {
    const cells = columns.map((column, c) => buildCell(`${columnLetter(c)}${r + 2}`, row[column.key], column));
    return `<row r="${r + 2}">${cells.join('')}</row>`;
  });

  return `${XML_HEAD}<worksheet xmlns="${SHEET_NS}">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${widths.join('')}</cols>
<sheetData><row r="1">${header.join('')}</row>${body.join('')}</sheetData>
<autoFilter ref="A1:${lastCell}"/>
</worksheet>`;
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let bit = 0; bit < 8; bit += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes) {
  let crc = 0xffffffff;
  bytes.forEach((byte) => {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  });
  return (crc ^ 0xffffffff) >>> 0;
}

/** Escribe enteros en little-endian; cada campo es `[valor, cantidadDeBytes]`. */
const packFields = (fields) =>
  Uint8Array.from(fields.flatMap(([value, size]) => Array.from({ length: size }, (_, i) => (value >>> (8 * i)) & 0xff)));

function concatBytes(chunks) {
  const out = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.length, 0));
  let offset = 0;
  chunks.forEach((chunk) => {
    out.set(chunk, offset);
    offset += chunk.length;
  });
  return out;
}

/** Empaqueta `{ ruta: texto }` en un ZIP sin compresión. */
function buildZip(files) {
  const DOS_DATE_1980 = 0x21;
  const localParts = [];
  const directoryParts = [];
  let offset = 0;

  Object.entries(files).forEach(([path, text]) => {
    const name = encoder.encode(path);
    const data = encoder.encode(text);
    // Campos que comparten el encabezado local y el directorio central.
    const shared = [
      [20, 2], [0, 2], [0, 2], [0, 2], [DOS_DATE_1980, 2],
      [crc32(data), 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]
    ];
    const local = concatBytes([packFields([[0x04034b50, 4], ...shared]), name, data]);
    localParts.push(local);
    directoryParts.push(
      packFields([[0x02014b50, 4], [20, 2], ...shared, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]]),
      name
    );
    offset += local.length;
  });

  const directory = concatBytes(directoryParts);
  const count = Object.keys(files).length;
  const end = packFields([
    [0x06054b50, 4], [0, 2], [0, 2], [count, 2], [count, 2], [directory.length, 4], [offset, 4], [0, 2]
  ]);
  return concatBytes([...localParts, directory, end]);
}

/**
 * Devuelve los bytes de un `.xlsx` con una hoja.
 *
 * Cada columna es `{ key, label, numeric?, currency?, date? }`:
 * `numeric` permite sumar en Excel, `currency` agrega el formato `$ 1.234`
 * y `date` convierte `AAAA-MM-DD` en una fecha real.
 */
export function buildXlsx(rows, columns, sheetName = 'Datos') {
  const mainType = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return buildZip({
    '[Content_Types].xml': `${XML_HEAD}<Types xmlns="${PACKAGE_NS}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${mainType}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${mainType}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${mainType}.styles+xml"/></Types>`,
    '_rels/.rels': `${XML_HEAD}<Relationships xmlns="${PACKAGE_NS}/relationships"><Relationship Id="rId1" Type="${OFFICE_NS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${XML_HEAD}<workbook xmlns="${SHEET_NS}" xmlns:r="${OFFICE_NS}"><sheets><sheet name="${escapeXml(sheetName.slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${XML_HEAD}<Relationships xmlns="${PACKAGE_NS}/relationships"><Relationship Id="rId1" Type="${OFFICE_NS}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${OFFICE_NS}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': STYLES_XML,
    'xl/worksheets/sheet1.xml': buildSheetXml(rows, columns)
  });
}
