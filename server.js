// GhostGram — serveur Node.js sans dépendance externe
// Lancer avec : npm start
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const MAX_BODY = 16 * 1024;
const posts = [];

const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; base-uri 'self'; frame-ancestors 'none'");
  res.setHeader('Cache-Control', 'no-store');

  const url = new URL(req.url, 'http://localhost');

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, service: 'GhostGram' });
  }
  if (req.method === 'GET' && url.pathname === '/api/posts') {
    return sendJson(res, 200, { posts: posts.slice(0, 100) });
  }
  if (req.method === 'POST' && url.pathname === '/api/posts') {
    if (!req.headers['content-type'] || !req.headers['content-type'].includes('application/json')) {
      return sendJson(res, 415, { error: 'Le format doit être JSON.' });
    }
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (Buffer.byteLength(body) > MAX_BODY) {
        sendJson(res, 413, { error: 'Publication trop volumineuse.' });
        req.destroy();
      }
    });
    req.on('end', () => {
      let data;
      try { data = JSON.parse(body); } catch { return sendJson(res, 400, { error: 'JSON invalide.' }); }
      const author = typeof data.author === 'string' ? data.author.trim().slice(0, 32) : '';
      const content = typeof data.content === 'string' ? data.content.trim().slice(0, 1000) : '';
      if (!author || !content) return sendJson(res, 400, { error: 'Le pseudo et le message sont obligatoires.' });
      posts.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), author, content, createdAt: new Date().toISOString() });
      if (posts.length > 100) posts.length = 100;
      return sendJson(res, 201, { posts: posts.slice(0, 100) });
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendJson(res, 405, { error: 'Méthode non autorisée.' });
  }

  const requested = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  const filePath = path.resolve(ROOT, '.' + requested);
  if (!filePath.startsWith(ROOT + path.sep)) return sendJson(res, 403, { error: 'Accès interdit.' });
  fs.readFile(filePath, (error, content) => {
    if (error) return sendJson(res, 404, { error: 'Page introuvable.' });
    const ext = path.extname(filePath);
    const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
    res.statusCode = 200;
    res.setHeader('Content-Type', types[ext] || 'application/octet-stream');
    if (req.method === 'HEAD') return res.end();
    res.end(content);
  });
});

function sendJson(res, status, value) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(value));
}

server.listen(PORT, '0.0.0.0', () => {
  console.log('GhostGram prêt sur le port ' + PORT);
});
