// Oyunun kendisi ve bu yerel sunucu herhangi bir npm paketi gerektirmez.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'};

function createServer(options={}) {
  const serveRoot=options.root?path.resolve(options.root):root;
  const basePath=options.basePath||'/';
  if(!basePath.startsWith('/')||!basePath.endsWith('/'))throw Error('basePath / ile başlayıp bitmeli');
  return http.createServer((req, res) => {
    let file;
    try {
      let pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if(!pathname.startsWith(basePath)){res.writeHead(404);return res.end();}
      pathname='/'+pathname.slice(basePath.length);
      file = path.resolve(serveRoot, '.' + (pathname === '/' ? '/index.html' : pathname));
    } catch {
      res.writeHead(400);
      return res.end();
    }
    if (!file.startsWith(serveRoot + path.sep) || path.relative(serveRoot,file).split(path.sep).some(part=>part.startsWith('.')) || !types[path.extname(file)]) {
      res.writeHead(404);
      return res.end();
    }
    fs.readFile(file, (error, data) => {
      if (error) {
        res.writeHead(404);
        return res.end();
      }
      res.writeHead(200, {'Content-Type': types[path.extname(file)], 'Cache-Control': 'no-cache'});
      res.end(data);
    });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 8000);
  const server = createServer();
  server.on('error', error => { console.error(error.message); process.exitCode = 1; });
  server.listen(port, '0.0.0.0', () => console.log('Ferhat: Mutfak Canavarı — http://localhost:' + port));
}
module.exports = {createServer};
