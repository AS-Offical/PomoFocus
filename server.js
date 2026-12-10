const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const core = require('./core');

const PORT = Number(process.env.PORT) || 4173, HOST = process.env.HOST || '127.0.0.1';

const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', core.CSP);
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.method === 'POST' && req.url === '/api/notion/query') {
    let body = '';
    let tooBig = false;
    req.on('data', part => { if (tooBig) return; body += part; if (body.length > core.MAX_BODY) { tooBig = true; sendJson(res, 413, { error: 'Request too large.' }); req.destroy(); } });
    req.on('end', async () => {
      if (tooBig) return;
      const { status, body: out } = await core.notionQuery(body);
      sendJson(res, status, out);
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD, POST' }).end(); return; }
  const rel = core.resolveStatic(req.url);
  if (!rel) { res.writeHead(404).end('Not found'); return; }
  fs.readFile(path.join(core.root, rel), (error, data) => {
    if (error) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, core.staticHeaders(rel));
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});
function sendJson(res, status, value) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(value)); }

if (require.main === module) server.listen(PORT, HOST, () => console.log(`Pomofocus clone: http://${HOST}:${PORT}`));
module.exports = server;
