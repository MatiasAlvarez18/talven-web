/**
 * Servidor local para ver el sitio: `npm start`.
 * Si el puerto está ocupado prueba el siguiente, así nunca falla por dejar otro abierto.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FIRST_PORT = Number(process.env.PORT) || 8080;
const LAST_PORT = FIRST_PORT + 20;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8'
};

/** Traduce la dirección pedida a un archivo del proyecto, sin salir de su carpeta. */
function resolveFile(url) {
  const { pathname } = new URL(url, 'http://localhost');
  const path = normalize(decodeURIComponent(pathname));
  return join(ROOT, path.endsWith('/') ? `${path}index.html` : path);
}

const server = createServer(async (request, response) => {
  // `no-cache`: al recargar siempre se ve la última versión guardada.
  const send = (status, body, extension) => {
    response.writeHead(status, {
      'Content-Type': MIME_TYPES[extension] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    response.end(body);
  };

  try {
    const file = resolveFile(request.url);
    send(200, await readFile(file), extname(file));
  } catch {
    send(404, await readFile(join(ROOT, '404.html')), '.html');
  }
});

let port = FIRST_PORT;
server.on('error', (error) => {
  if (error.code !== 'EADDRINUSE' || port >= LAST_PORT) throw error;
  console.log(`El puerto ${port} ya está en uso; pruebo con el ${port + 1}.`);
  port += 1;
  server.listen(port, 'localhost');
});
server.on('listening', () => {
  console.log(`\n  TALVEN está en http://localhost:${port}\n  Para cerrarlo: Ctrl + C\n`);
});
server.listen(port, 'localhost');
