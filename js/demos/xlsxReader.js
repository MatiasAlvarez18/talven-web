/**
 * Lector de planillas Excel (.xlsx) sin dependencias.
 * Devuelve la primera hoja como una lista de filas; cada fila es una lista de valores.
 */

const decoder = new TextDecoder();

const unescapeXml = (text) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (match, hex, dec, name) => {
    if (hex || dec) return String.fromCodePoint(parseInt(hex || dec, hex ? 16 : 10));
    return { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[name] ?? match;
  });

async function inflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Lee el índice que todo ZIP guarda al final y devuelve una función para abrir cada archivo. */
function openZip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('El archivo no es una planilla .xlsx válida.');

  const entries = new Map();
  let position = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i -= 1) {
    const nameLength = view.getUint16(position + 28, true);
    entries.set(decoder.decode(bytes.subarray(position + 46, position + 46 + nameLength)), {
      compressed: view.getUint16(position + 10, true) === 8,
      size: view.getUint32(position + 20, true),
      header: view.getUint32(position + 42, true)
    });
    position += 46 + nameLength + view.getUint16(position + 30, true) + view.getUint16(position + 32, true);
  }

  return async (path) => {
    const entry = entries.get(path);
    if (!entry) return '';
    const start = entry.header + 30 + view.getUint16(entry.header + 26, true) + view.getUint16(entry.header + 28, true);
    const data = bytes.subarray(start, start + entry.size);
    return decoder.decode(entry.compressed ? await inflate(data) : data);
  };
}

/** Une los fragmentos `<t>` de un texto; Excel lo parte cuando tiene varios formatos. */
const readText = (xml) =>
  [...xml.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)]
    .map(([, text]) => unescapeXml(text))
    .join('');

/** Convierte la letra de una columna en su índice: A → 0, AA → 26. */
const columnIndex = (ref) =>
  [...ref.replace(/\d/g, '')].reduce((index, letter) => index * 26 + letter.charCodeAt(0) - 64, 0) - 1;

function readCell(attributes, content, sharedTexts) {
  const type = attributes.match(/\bt="(\w+)"/)?.[1];
  if (type === 'inlineStr') return readText(content);
  const raw = content.match(/<v[^>]*>([\s\S]*?)<\/v>/)?.[1] ?? '';
  if (type === 's') return sharedTexts[Number(raw)] ?? '';
  if (type || raw === '') return unescapeXml(raw);
  return Number(raw);
}

async function findFirstSheet(readFile) {
  const id = (await readFile('xl/workbook.xml')).match(/<sheet\s[^>]*?r:id="([^"]+)"/)?.[1];
  const links = (await readFile('xl/_rels/workbook.xml.rels')).match(/<Relationship\s[^>]*>/g) ?? [];
  const target = links.find((link) => link.includes(`Id="${id}"`))?.match(/Target="([^"]+)"/)?.[1];
  if (!target) return 'xl/worksheets/sheet1.xml';
  return target.startsWith('/') ? target.slice(1) : `xl/${target}`;
}

export async function readXlsxRows(arrayBuffer) {
  const readFile = openZip(new Uint8Array(arrayBuffer));
  const sheet = await readFile(await findFirstSheet(readFile));
  const sharedXml = await readFile('xl/sharedStrings.xml');
  const sharedTexts = [...sharedXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map(([, item]) => readText(item));

  return [...sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map(([, rowXml]) => {
    const row = [];
    let next = 0;
    for (const [, attributes, content = ''] of rowXml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = attributes.match(/\br="([A-Z]+)\d+"/)?.[1];
      const index = ref ? columnIndex(ref) : next;
      row[index] = readCell(attributes, content, sharedTexts);
      next = index + 1;
    }
    return Array.from(row, (value) => value ?? '');
  });
}
