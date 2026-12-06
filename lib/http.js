// Gedeelde hulpjes voor de server en de apps (alleen ingebouwde Node-modules).
'use strict';
const fs = require('fs');
const path = require('path');
const { Fout } = require('./i18n');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

function send(res, code, body, type = 'application/json; charset=utf-8', cache = 'no-store') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': cache });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function redirect(res, location, status = 301) {
  res.writeHead(status, { Location: location, 'Cache-Control': 'no-store' });
  res.end();
}

function readBody(req, limit = 80 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > limit) { reject(Fout(413, 'server.fout.teGroot')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function writeAtomic(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

function serveFile(res, file) {
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, 'Niet gevonden', 'text/plain; charset=utf-8'); // i18n-ok: kaal HTTP-antwoord, geen scherm
    const ext = path.extname(file).toLowerCase();
    // Lettertypes veranderen nooit (een nieuwe versie krijgt een nieuwe naam): lang bewaren mag.
    send(res, 200, buf, MIME[ext] || 'application/octet-stream', ext === '.woff2' ? 'public, max-age=31536000, immutable' : 'no-store');
  });
}

// Statisch bestand uit een map; paden buiten de map worden geweigerd.
function serveStatic(res, dir, rel) {
  if (rel === '' || rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(dir, rel));
  if (!file.startsWith(dir + path.sep)) return send(res, 403, 'Nee', 'text/plain; charset=utf-8'); // i18n-ok: kaal HTTP-antwoord, geen scherm
  serveFile(res, file);
}

module.exports = { MIME, send, redirect, readBody, writeAtomic, serveFile, serveStatic };
