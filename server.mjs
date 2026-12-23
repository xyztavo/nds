// Servidor local estático para o NDS Web.
// Usa Cross-Origin-Opener-Policy/Embedder-Policy para habilitar SharedArrayBuffer
// e o core melonDS com threads (menos stutter/áudio picotado).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2] || process.env.PORT || 8000);
const host = process.env.HOST || '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.nds': 'application/octet-stream',
  '.data': 'application/octet-stream',
};

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end('Bad Request');
    return;
  }
  if (pathname === '/') pathname = '/index.html';

  const filePath = path.join(__dirname, pathname);
  if (!filePath.startsWith(__dirname + path.sep) && filePath !== __dirname) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  const serve = (target) => {
    fs.stat(target, (err, stat) => {
      if (err || !stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404 — arquivo não encontrado');
        return;
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Content-Length': stat.size,
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Cache-Control': 'no-cache',
      });
      fs.createReadStream(target).pipe(res);
    });
  };

  // Rotas como /delve ou /boundless-black-2 servem o index.html (SPA fallback).
  if (!path.extname(pathname)) {
    fs.stat(filePath, (err, stat) => {
      if (!err && stat.isFile()) serve(filePath);
      else serve(path.join(__dirname, 'index.html'));
    });
    return;
  }
  serve(filePath);
});

server.listen(port, host, () => {
  console.log(`NDS Web: http://${host}:${port}`);
});
