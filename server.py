#!/usr/bin/env python3
# server.py — local dev proxy for OutboundIQ
# Works with Python 3 (no pip install needed)
#
# Run: python server.py
# Then open: http://localhost:3000

import http.server
import urllib.request
import urllib.parse
import os
import json
from pathlib import Path

PORT = 3000
API_KEY = 'OTUwZTBhZWQtZDg0YS00ZGI5LTk1ZGQtMDI1M2FjNDQxMzhlOmFaVmxlaldmVVF2aA=='
INSTANTLY_BASE = 'https://api.instantly.ai/api/v2'

MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css':  'text/css',
    '.js':   'application/javascript',
    '.json': 'application/json',
    '.png':  'image/png',
    '.ico':  'image/x-icon',
}

class Handler(http.server.BaseHTTPRequestHandler):

    def log_message(self, format, *args):
        # Clean log output
        print(f'  {self.command} {self.path.split("?")[0]}')

    def send_cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_cors()
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        qs     = urllib.parse.parse_qs(parsed.query)

        # ── Proxy /api/* → Instantly ──────────────────────────────────────────
        if parsed.path.startswith('/api/'):
            api_path = parsed.path[4:]  # strip /api
            params   = {k: v[0] for k, v in qs.items()}
                        query_str = urllib.parse.urlencode(params)
            target = f'{INSTANTLY_BASE}{api_path}?{query_str}'

            try:
                req = urllib.request.Request(target, headers={'Authorization': 'Bearer OTUwZTBhZWQtZDg0YS00ZGI5LTk1ZGQtMDI1M2FjNDQxMzhlOmFaVmxlaldmVVF2aA==', 'Content-Type': 'application/json'})
                with urllib.request.urlopen(req, timeout=30) as resp:
                    body = resp.read()
                    self.send_response(resp.status)
                    self.send_header('Content-Type', 'application/json')
                    self.send_cors()
                    self.end_headers()
                    self.wfile.write(body)
            except urllib.error.HTTPError as e:
                body = e.read()
                self.send_response(e.code)
                self.send_header('Content-Type', 'application/json')
                self.send_cors()
                self.end_headers()
                self.wfile.write(body)
            except Exception as e:
                self.send_response(502)
                self.send_header('Content-Type', 'application/json')
                self.send_cors()
                self.end_headers()
                self.wfile.write(json.dumps({'error': str(e)}).encode())
            return

        # ── Serve static files ────────────────────────────────────────────────
        file_path = 'index.html' if parsed.path == '/' else parsed.path.lstrip('/')
        full_path = Path(__file__).parent / file_path

        if not full_path.exists() or not full_path.is_file():
            self.send_response(404)
            self.end_headers()
            self.wfile.write(b'Not found')
            return

        ext  = full_path.suffix.lower()
        mime = MIME.get(ext, 'text/plain')
        data = full_path.read_bytes()

        self.send_response(200)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == '__main__':
    os.chdir(Path(__file__).parent)
    print(f'\n  ✓ OutboundIQ running at http://localhost:{PORT}')
    print(f'  ✓ Proxying Instantly API through local server')
    print(f'  → Open http://localhost:{PORT} in your browser\n')
    httpd = http.server.HTTPServer(('', PORT), Handler)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print('\n  Server stopped.')
