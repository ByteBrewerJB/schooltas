// Service worker van School: laat een vriendelijke pagina zien als de server niet te bereiken is.
// Hij bewaart verder niets en bemoeit zich alleen met het openen van een pagina. Scripts, plaatjes en de API
// gaan altijd gewoon naar de server, zodat een kind nooit in een oude versie werkt.
'use strict';
const CACHE = 'schooltas-__VERSIE__'; // server.js vult de versie in: na elke deploy wordt offline.html opnieuw opgehaald
const OFFLINE = '/offline.html';
const WACHT_MS = 10000;
// De app geeft deze codes zelf nooit bij een pagina. Ze komen van de proxy ervoor: de server start net
// opnieuw (502, 503, 504), of je bent niet op het thuisnetwerk (403).
const GEEN_SCHOOL = [403, 502, 503, 504];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.add(new Request(OFFLINE, { cache: 'reload' }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(namen => Promise.all(namen.filter(n => n.startsWith('schooltas-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.mode === 'navigate' && e.request.method === 'GET') e.respondWith(openPagina(e.request));
});

async function openPagina(verzoek) {
  let klok;
  const teLang = new Promise((_, mis) => { klok = setTimeout(() => mis(new Error('geen antwoord')), WACHT_MS); }); // i18n-ok: niemand ziet deze
  try {
    const r = await Promise.race([fetch(verzoek), teLang]);
    return GEEN_SCHOOL.includes(r.status) ? await caches.match(OFFLINE) || r : r;
  } catch (fout) {
    const r = await caches.match(OFFLINE);
    if (r) return r;
    throw fout;
  } finally { clearTimeout(klok); }
}
