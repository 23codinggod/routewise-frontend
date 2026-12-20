import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

// The same folder name as on GitHub Pages, so a path that would break there breaks here too.
const BASE = '/routewise-frontend/';
const PORT = process.env.PORT ?? 5500;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (!pathname.startsWith(BASE)) {
    res.writeHead(302, { Location: BASE }).end();
    return;
  }

  // normalize removes any ../ that tries to leave the project folder.
  const relativePath = normalize(`/${decodeURIComponent(pathname.slice(BASE.length))}`);
  const filePath = join(process.cwd(), relativePath === normalize('/') ? 'index.html' : relativePath);
  try {
    const content = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': CONTENT_TYPES[extname(filePath)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(content);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(PORT, () => {
  console.log(`RouteWise is at http://localhost:${PORT}${BASE}`);
});
