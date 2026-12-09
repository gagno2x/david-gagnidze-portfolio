// Local preview server with automatic rebuild. Zero dependencies.
//   npm run dev   → http://localhost:3000
// Edits in content/, src/ or public/ rebuild the site; refresh the browser to see them.
// The contact form's /api/contact endpoint is answered with a "not connected" reply here;
// use `vercel dev` (see docs/MAINTENANCE.md) to test the real serverless function.

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
// Show [[TODO]] placeholders as highlighted marks while previewing locally.
// (Run `SHOW_TODOS=0 npm run dev` to see exactly what visitors will see.)
process.env.SHOW_TODOS ??= '1';
const { build } = await import('../build.js');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 3000;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain', '.ico': 'image/x-icon',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json',
};

await build();

// Rebuild on change. Builds run one at a time so quick successive saves can't collide.
let timer;
let queue = Promise.resolve();
const rebuild = () => {
  queue = queue.then(() => build()).catch((e) => console.error('✗ Build failed:\n', e.message));
};
for (const dir of ['content', 'src', 'public']) {
  watch(join(ROOT, dir), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(rebuild, 150);
  });
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/contact') {
    const body = req.method === 'GET' ? { ok: true, configured: false } : { ok: false, error: 'not_configured' };
    res.writeHead(req.method === 'GET' ? 200 : 503, { 'content-type': 'application/json' });
    return res.end(JSON.stringify(body));
  }
  let path = join(DIST, decodeURIComponent(url.pathname));
  try {
    if ((await stat(path)).isDirectory()) path = join(path, 'index.html');
  } catch {
    if (!extname(path)) path += '.html';
  }
  try {
    const body = await readFile(path);
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': TYPES['.html'] });
    try { res.end(await readFile(join(DIST, '404.html'))); } catch { res.end('Not found (rebuilding…)'); }
  }
}).listen(PORT, () => console.log(`→ Preview at http://localhost:${PORT}  (Ctrl+C to stop)`));
