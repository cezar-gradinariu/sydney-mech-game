// A tiny local web server. Browsers won't load module files straight from disk.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.mp3': 'audio/mpeg',
  '.webp': 'image/webp',
};

export const serve = (port = 8080) =>
  new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let file;
      try {
        file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      } catch {
        res.writeHead(400).end();
        return;
      }
      if (file !== root && !file.startsWith(root + path.sep)) return void res.writeHead(403).end();
      if (file.endsWith(path.sep) || file === root) file = path.join(file, 'index.html');
      fs.readFile(file, (err, data) => {
        if (err) return void res.writeHead(404).end('Not found');
        res
          .writeHead(200, {
            'content-type': types[path.extname(file)] || 'application/octet-stream',
            'cache-control': 'no-store',
          })
          .end(data);
      });
    });
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = await serve(Number(process.env.PORT) || 8080);
  console.log(`Sumi mech is at http://localhost:${server.address().port}  (Ctrl+C to stop)`);
}
