/**
 * Generador de reportes PDF (A4, una tabla) sin dependencias.
 *
 * Usa las tipografías Helvetica que todo lector de PDF ya incluye, así que
 * el archivo pesa pocos KB. El eje Y de PDF crece hacia arriba.
 */

/** Paleta de marca en RGB de 0 a 1, el formato que usa PDF. Equivale a css/tokens.css. */
const COLORS = Object.freeze({
  headerFill: '0.067 0.184 0.173',
  accent: '0.886 0.710 0.251',
  paper: '0.980 0.961 0.902',
  tableHead: '0.953 0.918 0.816',
  zebra: '1 0.992 0.965',
  rule: '0.86 0.83 0.74',
  ink: '0.063 0.129 0.122',
  muted: '0.329 0.404 0.384'
});

const PAGE = Object.freeze({ width: 595.28, height: 841.89, margin: 36, footerTop: 56 });
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;
const FONT_SIZE = 8.5;
const CELL_PADDING = 4;
const ROW_HEIGHT = 19;

/** Ancho de los caracteres 32 a 126 en milésimas del cuerpo (métricas oficiales de Adobe). */
const CHAR_WIDTHS = Object.freeze({
  F1: [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556,
    556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833,
    722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556,
    556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334,
    260, 334, 584
  ],
  F2: [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556,
    556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833,
    722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611,
    556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389,
    280, 389, 584
  ]
});

/** Signos fuera de Latin-1 que WinAnsi ubica entre 128 y 159. */
const WIN_ANSI_EXTRA = Object.freeze({
  '€': 128, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151
});

const cleanText = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

/** Codifica texto como cadena PDF en WinAnsi; lo que no existe en esa tabla pasa a `?`. */
export function encodePdfText(value) {
  return [...cleanText(value)]
    .map((char) => {
      const code = WIN_ANSI_EXTRA[char] ?? char.codePointAt(0);
      if ('()\\'.includes(char)) return `\\${char}`;
      if (code >= 32 && code <= 126) return char;
      return code >= 128 && code <= 255 ? `\\${code.toString(8)}` : '?';
    })
    .join('');
}

/** Mide el ancho de un texto en puntos. Las letras acentuadas miden igual que su letra base. */
function measureText(text, font, size) {
  const base = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const units = [...base].reduce((sum, char) => sum + (CHAR_WIDTHS[font][char.charCodeAt(0) - 32] ?? 556), 0);
  return (units * size) / 1000;
}

function fitText(value, maxWidth, font, size) {
  let text = cleanText(value);
  if (measureText(text, font, size) <= maxWidth) return text;
  while (text && measureText(`${text}…`, font, size) > maxWidth) text = text.slice(0, -1);
  return `${text.trimEnd()}…`;
}

const drawRect = (x, y, width, height, color) => `${color} rg ${x} ${y} ${width} ${height} re f`;

const drawText = (text, x, y, { font = 'F1', size = FONT_SIZE, color = COLORS.ink } = {}) =>
  `${color} rg BT /${font} ${size} Tf ${x.toFixed(2)} ${y.toFixed(2)} Td (${encodePdfText(text)}) Tj ET`;

/** Dibuja una fila de celdas; las columnas numéricas se alinean a la derecha. */
function drawCells(columns, texts, y, font) {
  let x = PAGE.margin;
  return columns.map((column, index) => {
    const text = fitText(texts[index], column.width - CELL_PADDING * 2, font, FONT_SIZE);
    const textX = column.numeric
      ? x + column.width - CELL_PADDING - measureText(text, font, FONT_SIZE)
      : x + CELL_PADDING;
    x += column.width;
    return drawText(text, textX, y, { font });
  });
}

/** Reparte filas en páginas y devuelve los comandos de dibujo de cada una. */
function layoutPages({ title, subtitle, rows, columns, summaryLines }) {
  const pages = [];
  let y = 0;

  const startPage = () => {
    const page = [
      drawRect(0, PAGE.height - 66, PAGE.width, 66, COLORS.headerFill),
      drawText(fitText(title, CONTENT_WIDTH, 'F2', 13), PAGE.margin, PAGE.height - 32, { font: 'F2', size: 13, color: COLORS.paper }),
      drawText(fitText(subtitle, CONTENT_WIDTH, 'F1', FONT_SIZE), PAGE.margin, PAGE.height - 50, { color: COLORS.accent })
    ];
    y = PAGE.height - 92;

    if (pages.length === 0 && summaryLines.length > 0) {
      const boxHeight = summaryLines.length * 14 + 14;
      page.push(drawRect(PAGE.margin, y - boxHeight + 10, CONTENT_WIDTH, boxHeight, COLORS.paper));
      summaryLines.forEach((line, i) => page.push(drawText(line, PAGE.margin + 10, y - i * 14 - 6, { size: 9 })));
      y -= boxHeight + 14;
    }

    page.push(drawRect(PAGE.margin, y - 14, CONTENT_WIDTH, 20, COLORS.tableHead));
    page.push(...drawCells(columns, columns.map((column) => column.label), y - 7, 'F2'));
    y -= 27;
    pages.push(page);
  };

  startPage();
  rows.forEach((row, index) => {
    if (y < PAGE.footerTop) startPage();
    const page = pages.at(-1);
    if (index % 2 === 1) page.push(drawRect(PAGE.margin, y - 6, CONTENT_WIDTH, ROW_HEIGHT, COLORS.zebra));
    const texts = columns.map(({ key, format }) => (format ? format(row[key], row) : row[key]));
    page.push(...drawCells(columns, texts, y, 'F1'));
    page.push(`${COLORS.rule} RG 0.5 w ${PAGE.margin} ${y - 6} m ${PAGE.margin + CONTENT_WIDTH} ${y - 6} l S`);
    y -= ROW_HEIGHT;
  });

  // El pie va al final porque recién acá se conoce el total de páginas.
  const footer = { size: 7.5, color: COLORS.muted };
  pages.forEach((page, index) => {
    const pageLabel = `Página ${index + 1} de ${pages.length}`;
    const labelX = PAGE.width - PAGE.margin - measureText(pageLabel, 'F1', footer.size);
    page.push(drawText('Generado en una demo de TALVEN — www.talven.com.ar', PAGE.margin, 24, footer));
    page.push(drawText(pageLabel, labelX, 24, footer));
  });
  return pages.map((page) => page.join('\n'));
}

/** Arma el archivo: objetos numerados y tabla `xref` con la posición de cada uno. */
function assemblePdf(pageStreams) {
  const FIRST_PAGE_OBJECT = 5;
  const pageObject = (index) => FIRST_PAGE_OBJECT + index * 2;
  const font = (name) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const kids = pageStreams.map((_, i) => `${pageObject(i)} 0 R`).join(' ');

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${kids}] /Count ${pageStreams.length} >>`,
    font('Helvetica'),
    font('Helvetica-Bold'),
    ...pageStreams.flatMap((stream, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageObject(i) + 1} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
    ])
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });

  const xrefStart = pdf.length;
  const xref = offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${xref}`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return new TextEncoder().encode(pdf); // Todo el contenido es ASCII: un carácter, un byte.
}

/**
 * Devuelve los bytes de un PDF con encabezado, resumen y tabla paginada.
 * Cada columna es `{ key, label, widthRatio?, numeric?, format? }`.
 */
export function buildPdf({ title, subtitle = '', rows, columns, summaryLines = [] }) {
  const totalRatio = columns.reduce((sum, { widthRatio = 1 }) => sum + widthRatio, 0);
  const sizedColumns = columns.map((column) => ({
    ...column,
    width: ((column.widthRatio ?? 1) / totalRatio) * CONTENT_WIDTH
  }));
  return assemblePdf(layoutPages({ title, subtitle, rows, columns: sizedColumns, summaryLines }));
}
