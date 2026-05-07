// server.js — OutboundIQ local dev server
// Proxies /api/* → Instantly v2 with Bearer auth
// Run: node server.js  → http://localhost:3000

const http  = require('http');
const https = require('https');
const fs    = require('fs');
const path  = require('path');
const url   = require('url');

const PORT = 3000;
const HOST = 'api.instantly.ai';

// Load API key from config.json
let API_KEY = process.env.INSTANTLY_API_KEY || '';
const cfgPath = path.join(__dirname, 'config.json');
if (!API_KEY && fs.existsSync(cfgPath)) {
  try { API_KEY = JSON.parse(fs.readFileSync(cfgPath, 'utf8')).apiKey || ''; } catch {}
}
if (!API_KEY) {
  console.error('\n  ✗ No API key! Edit config.json and set your Instantly v2 key.\n');
  process.exit(1);
}

const MIME = {
  '.html':'text/html;charset=utf-8','.css':'text/css',
  '.js':'application/javascript','.json':'application/json',
  '.png':'image/png','.ico':'image/x-icon',
};

// Exact v2 path map
const PATH_MAP = {
  '/campaigns':              '/campaigns',
  '/accounts':               '/accounts',
  '/campaigns/analytics':    '/campaigns/analytics',
  '/campaigns/analytics/daily': '/campaigns/analytics/daily',
  '/accounts/analytics/daily':  '/accounts/analytics/daily',
  '/accounts/warmup-analytics': '/accounts/warmup-analytics',
};

function makeProxy(localPath, query) {
  const v2 = PATH_MAP[localPath] || localPath;
  const q  = Object.assign({}, query);
  delete q.api_key;
  const qs = Object.keys(q).length
    ? '?' + Object.entries(q).map(([k,v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')
    : '';
  return '/api/v2' + v2 + qs;
}

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);

  if (req.method === 'OPTIONS') {
    res.writeHead(200, {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});
    res.end(); return;
  }

  if (parsed.pathname.startsWith('/api/')) {
    const local  = parsed.pathname.replace(/^\/api/, '');
    const target = makeProxy(local, parsed.query);
    const method = req.method === 'POST' ? 'POST' : 'GET';
    console.log(`  → ${method} ${target}`);

    const opts = {
      hostname: HOST, port: 443, path: target, method,
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    };

    const proxy = https.request(opts, (apiRes) => {
      let body = '';
      apiRes.on('data', c => body += c);
      apiRes.on('end', () => {
        console.log(`  ← ${apiRes.statusCode} (${body.length}b)`);
        res.writeHead(apiRes.statusCode, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(body);
      });
    });
    proxy.on('error', err => {
      res.writeHead(502, {'Content-Type':'application/json','Access-Control-Allow-Origin':'*'});
      res.end(JSON.stringify({error: err.message}));
    });

    if (method === 'POST') {
      let body = '';
      req.on('data', c => body += c);
      req.on('end', () => { proxy.write(body); proxy.end(); });
    } else {
      proxy.end();
    }
    return;
  }

  const fp = path.join(__dirname, parsed.pathname === '/' ? 'index.html' : parsed.pathname.slice(1));
  fs.readFile(fp, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'text/plain'});
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`\n  ✓ OutboundIQ → http://localhost:${PORT}`);
  console.log(`  ✓ Key: ${API_KEY.slice(0,10)}...  (Instantly v2)\n`);
});
