'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');
const { Lobby } = require('./lobby');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, '..', 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png',
};

/** Adresy tego komputera w sieci domowej, najbardziej prawdopodobne najpierw. */
function lanAddresses() {
  const virtual = /docker|veth|br-|vethernet|virtualbox|vmware|vmnet|wsl|hyper-v|tailscale|zerotier|utun|tun|tap/i;
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.internal || (a.family !== 'IPv4' && a.family !== 4) || a.address.startsWith('169.254.')) continue;
      let score = a.address.startsWith('192.168.') ? 0 : a.address.startsWith('10.') ? 1 : 2;
      if (virtual.test(name)) score += 10;
      out.push({ ip: a.address, score });
    }
  }
  return out.sort((a, b) => a.score - b.score).map((a) => a.ip);
}

/** Adresy, pod które mają wejść telefony - zależnie od tego, jak otwarto ekran TV. */
function baseUrls(req) {
  if (process.env.PUBLIC_URL) return [process.env.PUBLIC_URL.replace(/\/+$/, '')];
  const host = req.headers.host || `localhost:${PORT}`;
  if (/^(localhost|127\.|\[::1\])/.test(host)) {
    const ips = lanAddresses();
    if (ips.length) return ips.map((ip) => `http://${ip}:${PORT}`);
  }
  const https = String(req.headers['x-forwarded-proto'] || '').split(',')[0] === 'https';
  return [`${https ? 'https' : 'http'}://${host}`];
}

function serveFile(res, file) {
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Nie ma takiej strony'); }
    const ext = path.extname(file);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.woff2' ? 'max-age=604800' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(data);
  });
}

const lobby = new Lobby();

const server = http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); return res.end(); }
  const ua = req.headers['user-agent'] || '';
  const isPhone = /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua) && !/TV|Tizen|Web0S/i.test(ua);
  if (p === '/' && isPhone) { res.writeHead(302, { Location: '/graj' }); return res.end(); }
  if (p === '/' || p === '/tv') return serveFile(res, path.join(PUBLIC, 'tv.html'));
  if (p === '/graj' || /^\/graj\/[A-Za-z]{4}\/?$/.test(p)) return serveFile(res, path.join(PUBLIC, 'pad.html'));
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
  serveFile(res, file);
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
wss.on('connection', (ws, req) => {
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.joinLinks = async (code) => Promise.all(baseUrls(req).slice(0, 5).map(async (b) => {
    const url = `${b}/graj/${code}`;
    return { url, svg: await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#10262bff', light: '#0000' } }) };
  }));
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    // Błąd w jednej grze nie może wyłączyć zabawy we wszystkich pokojach.
    try { lobby.handle(ws, m); } catch (e) { console.error('Błąd obsługi wiadomości:', e); }
  });
  ws.on('close', () => { if (ws.room) ws.room.disconnect(ws); });
});
const beat = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 10000);
wss.on('close', () => clearInterval(beat));

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`Port ${PORT} jest zajęty. Uruchom na innym, np. PORT=3001 npm start`);
  else console.error(e);
  process.exit(1);
});
server.listen(PORT, () => {
  console.log('\n  GRA RODZINNA działa!\n');
  console.log(`  Na tym komputerze:   http://localhost:${PORT}`);
  for (const ip of lanAddresses()) console.log(`  Na telewizorze:      http://${ip}:${PORT}`);
  console.log('\n  Telefony dołączają, skanując kod QR z ekranu. Zatrzymanie: Ctrl+C\n');
});
