'use strict';

/**
 * توك توك قليوب — سيرفر HTTP بدون أي مكتبات خارجية.
 *   /         تطبيق العميل
 *   /captain  تطبيق الكابتن
 *   /admin    لوحة الأدمن (صفحة وتسجيل دخول منفصلين)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const api = require('./lib/api');
const store = require('./lib/store');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
};

const PAGES = {
  '/': 'index.html',
  '/captain': 'captain.html',
  '/admin': 'admin.html'
};

const NOT_FOUND = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
  '<title>غير موجود</title><body style="font-family:system-ui;padding:48px;text-align:center;background:#f4f6f8">' +
  '<h1 style="font-size:22px">الصفحة غير موجودة</h1>' +
  '<p style="color:#64748b"><a href="/">تطبيق العميل</a> · <a href="/captain">تطبيق الكابتن</a> · <a href="/admin">لوحة الأدمن</a></p>' +
  '</body></html>';

const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  } catch (_) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('طلب غير صالح');
  }

  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch (_) { pathname = url.pathname; }

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    api.handle(req, res, url).catch((err) => {
      console.error('[api] خطأ غير متوقع:', err);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      }
      try { res.end(JSON.stringify({ error: 'خطأ غير متوقع في السيرفر' })); } catch (_) {}
    });
    return;
  }

  const clean = pathname.replace(/\/+$/, '') || '/';
  const rel = PAGES[clean] || clean.replace(/^\/+/, '');
  const filePath = path.resolve(PUBLIC_DIR, rel);
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('ممنوع');
  }

  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(NOT_FOUND);
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=120'
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

store.init();

server.listen(PORT, HOST, () => {
  const base = 'http://localhost:' + PORT;
  console.log('');
  console.log('  توك توك قليوب — السيرفر شغال');
  console.log('  ------------------------------------------');
  console.log('  تطبيق العميل:  ' + base + '/');
  console.log('  تطبيق الكابتن: ' + base + '/captain');
  console.log('  لوحة الأدمن:   ' + base + '/admin');
  console.log('  ------------------------------------------');
  console.log('  بيانات البيانات: ' + store.DB_FILE);
  console.log('');
});
