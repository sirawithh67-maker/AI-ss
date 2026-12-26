import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { POST } from '../api/classify.mjs';

const root = fileURLToPath(new URL('../public', import.meta.url));
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript' };
const port = Number(process.env.PORT ?? 3000);

createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, 'http://localhost');
    if (url.pathname === '/api/classify') {
      if (incoming.method !== 'POST') {
        outgoing.writeHead(405, { Allow: 'POST' }).end();
        return;
      }
      const response = await POST(new Request(url, {
        method: 'POST', body: Readable.toWeb(incoming), duplex: 'half',
      }));
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      outgoing.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    const path = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
    if (!path.startsWith(root + sep)) {
      outgoing.writeHead(404).end();
      return;
    }
    const content = await readFile(path);
    const type = types[path.split('.').at(-1)] ?? 'application/octet-stream';
    outgoing.writeHead(200, { 'Content-Type': type + '; charset=utf-8' }).end(content);
  } catch (error) {
    outgoing.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
}).listen(port, '127.0.0.1', () => console.log(`Campus Desk: http://127.0.0.1:${port}`));
