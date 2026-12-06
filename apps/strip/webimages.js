// Plaatjes van internet: zoeken via Openverse (vrij te gebruiken plaatjes, volwassen inhoud uit)
// en veilig ophalen van een geplakte link. Alles gaat via de server, zodat de browser
// het plaatje mag gebruiken (en het in de strip bewaard kan worden).
'use strict';
const dns = require('dns').promises;
const http = require('http');
const https = require('https');
const net = require('net');
const { Fout } = require('../../lib/i18n');

// Kinderen typen in hun eigen taal; Openverse kent vooral Engelse woorden. Dit woordenboekje is voor Nederlands;
// andere talen gaan meteen naar de vertaaldienst (zie translate).
const NL = {
  hond: 'dog', puppy: 'puppy', kat: 'cat', poes: 'cat', kitten: 'kitten', paard: 'horse', koe: 'cow', varken: 'pig', schaap: 'sheep',
  kip: 'chicken', eend: 'duck', vogel: 'bird', uil: 'owl', vis: 'fish', haai: 'shark', walvis: 'whale', dolfijn: 'dolphin',
  konijn: 'rabbit', muis: 'mouse', beer: 'bear', leeuw: 'lion', tijger: 'tiger', olifant: 'elephant', giraf: 'giraffe', giraffe: 'giraffe',
  aap: 'monkey', zebra: 'zebra', krokodil: 'crocodile', slang: 'snake', schildpad: 'turtle', kikker: 'frog', vlinder: 'butterfly',
  bij: 'bee', spin: 'spider', pinguin: 'penguin', 'pinguïn': 'penguin', vos: 'fox', wolf: 'wolf', egel: 'hedgehog', eekhoorn: 'squirrel',
  draak: 'dragon', dino: 'dinosaur', dinosaurus: 'dinosaur', eenhoorn: 'unicorn', monster: 'monster', spook: 'ghost', heks: 'witch',
  tovenaar: 'wizard', ridder: 'knight', prinses: 'princess', prins: 'prince', koning: 'king', koningin: 'queen', piraat: 'pirate',
  robot: 'robot', alien: 'alien', superheld: 'superhero', ninja: 'ninja', clown: 'clown', zeemeermin: 'mermaid', fee: 'fairy',
  jongen: 'boy', meisje: 'girl', kind: 'child', kinderen: 'children', baby: 'baby', man: 'man', vrouw: 'woman', opa: 'grandfather',
  oma: 'grandmother', mama: 'mother', papa: 'father', familie: 'family', vriend: 'friend', juf: 'teacher', meester: 'teacher',
  dokter: 'doctor', politie: 'police', brandweer: 'firefighter', astronaut: 'astronaut', voetballer: 'football player',
  auto: 'car', bus: 'bus', trein: 'train', vliegtuig: 'airplane', helikopter: 'helicopter', boot: 'boat', schip: 'ship',
  fiets: 'bicycle', raket: 'rocket', vrachtwagen: 'truck', tractor: 'tractor', brandweerauto: 'fire truck', politieauto: 'police car',
  huis: 'house', kasteel: 'castle', school: 'school', winkel: 'shop', boerderij: 'farm', kerk: 'church', toren: 'tower', brug: 'bridge',
  boom: 'tree', bloem: 'flower', bos: 'forest', berg: 'mountain', zee: 'sea', strand: 'beach', zon: 'sun', maan: 'moon', ster: 'star',
  sterren: 'stars', wolk: 'cloud', regen: 'rain', sneeuw: 'snow', sneeuwpop: 'snowman', regenboog: 'rainbow', vulkaan: 'volcano',
  planeet: 'planet', ruimte: 'space', aarde: 'earth', eiland: 'island', woestijn: 'desert', jungle: 'jungle', grot: 'cave',
  bal: 'ball', voetbal: 'soccer ball', ballon: 'balloon', cadeau: 'gift', taart: 'cake', ijsje: 'ice cream', snoep: 'candy',
  appel: 'apple', banaan: 'banana', aardbei: 'strawberry', pizza: 'pizza', patat: 'french fries', friet: 'french fries', brood: 'bread',
  kaas: 'cheese', ei: 'egg', koekje: 'cookie', chocolade: 'chocolate', schat: 'treasure', schatkist: 'treasure chest', kroon: 'crown',
  zwaard: 'sword', schild: 'shield', toverstaf: 'magic wand', boek: 'book', computer: 'computer', telefoon: 'phone', televisie: 'television',
  gitaar: 'guitar', trommel: 'drum', piano: 'piano', muziek: 'music', hart: 'heart', vuur: 'fire', bliksem: 'lightning', explosie: 'explosion',
  feest: 'party', verjaardag: 'birthday', kerst: 'christmas', kerstboom: 'christmas tree', sinterklaas: 'saint nicholas',
  kerstman: 'santa claus', halloween: 'halloween', pompoen: 'pumpkin', paasei: 'easter egg', vlag: 'flag', kaart: 'map',
  blij: 'happy', boos: 'angry', verdrietig: 'sad', bang: 'scared', grappig: 'funny', lief: 'cute', groot: 'big', klein: 'small',
  rood: 'red', blauw: 'blue', groen: 'green', geel: 'yellow', paars: 'purple', roze: 'pink', oranje: 'orange', zwart: 'black', wit: 'white',
  voetballen: 'soccer', zwemmen: 'swimming', rennen: 'running', dansen: 'dancing', slapen: 'sleeping', eten: 'eating', spelen: 'playing',
  skateboard: 'skateboard', speeltuin: 'playground', glijbaan: 'slide', schommel: 'swing', tent: 'tent', kampvuur: 'campfire',
};
const SKIP = new Set(['de', 'het', 'een', 'en', 'met', 'van', 'op', 'in']);
// Kleine extra rem op zoekwoorden die niet in een kinderapp horen.
const BLOCK = /\b(sex|seks|naakt|naked|nude|porn|porno|bloot|xxx|bikini|lingerie|gore|lijk|corpse|blood|bloed|drugs?|wiet|cocaine|alcohol|bier|wine|wijn|gun|geweer|pistool|weapon|wapen|kill|dood|murder|moord)\b/i;

// Eerst ons eigen woordenboekje; kent dat een woord niet, dan vertalen we de hele zoekvraag
// met de gratis vertaaldienst MyMemory (Nederlands -> Engels). Lukt dat niet, dan zoeken we gewoon met wat er getypt is.
const tCache = new Map();
async function translate(q, taal = 'nl') {
  const nl = taal === 'nl';
  const words = String(q).toLowerCase().trim().split(/\s+/).filter(w => w && !(nl && SKIP.has(w)));
  if (taal === 'en') return words.join(' ');
  if (nl && words.every(w => NL[w])) return words.map(w => NL[w]).join(' ');
  const key = taal + ':' + words.join(' ');
  if (tCache.has(key)) return tCache.get(key);
  try {
    const r = await fetch('https://api.mymemory.translated.net/get?langpair=' + encodeURIComponent(taal) + '|en&q=' + encodeURIComponent(words.join(' ')), { signal: AbortSignal.timeout(6000) });
    const j = await r.json();
    const t = String(j && j.responseData && j.responseData.translatedText || '').toLowerCase().replace(/[^a-z0-9 \-']/g, ' ').replace(/\s+/g, ' ').trim();
    if (r.ok && t && !/mymemory|quota|invalid/i.test(t)) { tCache.set(key, t); return t; }
  } catch { /* geen vertaling, dan het woordenboekje */ }
  return words.map(w => (nl && NL[w]) || w).join(' ');
}

const ALLOWED_EXT = /^(jpg|jpeg|png|gif|svg|webp)$/i;
async function search(q, soort = 'tekening', page = 1, taal = 'nl') {
  if (!q || !q.trim()) return { results: [] };
  if (BLOCK.test(q)) return { results: [], blocked: true };
  const en = await translate(q, taal);
  if (BLOCK.test(en)) return { results: [], blocked: true };
  // Eerst precies zoeken; vinden we niets, dan steeds wat ruimer (bij meer woorden: het langste woord).
  const words = en.split(' ').filter(w => w.length > 2 && !['with', 'and', 'the'].includes(w));
  const main = words.slice().sort((a, b) => b.length - a.length)[0];
  const tries = soort === 'foto' ? [en, main] : [en + ' cartoon', en, main && main + ' cartoon'];
  const out = { results: [], en, more: false }, seen = new Set();
  for (const t of [...new Set(tries.filter(Boolean))]) {
    const r = await searchOnce(t, soort, page);
    for (const x of r.results) if (!seen.has(x.url)) { seen.add(x.url); out.results.push(x); }
    out.more = out.more || r.more;
    if (out.results.length >= 12) break;
  }
  return out;
}
async function searchOnce(term, soort, page) {
  const p = new URLSearchParams({ page_size: '20', page: String(Math.max(1, Math.min(12, page | 0 || 1))), mature: 'false' });
  p.set('q', term);
  if (soort === 'foto') {
    p.set('category', 'photograph');
    p.set('source', 'stocksnap,wikimedia,rawpixel,inaturalist,animaldiversity,nappy');
  } else {
    p.set('category', 'illustration,digitized_artwork');
  }
  const r = await fetch('https://api.openverse.org/v1/images/?' + p, { headers: { 'User-Agent': 'Stripmaker/1.0 (kids comic maker)' }, signal: AbortSignal.timeout(15000) });
  if (r.status === 429) throw Fout(429, 'strip.fout.teVeelGezocht');
  if (!r.ok) throw Fout(502, 'strip.fout.zoekenLuktNiet', { code: r.status });
  const j = await r.json();
  const results = (j.results || [])
    .filter(x => !x.mature && (!x.filetype || ALLOWED_EXT.test(x.filetype)))
    .map(x => ({ thumb: x.thumbnail, url: x.url, title: x.title || '', credit: [x.creator, x.license ? (/^cc/i.test(x.license) ? '' : 'CC ') + String(x.license).toUpperCase() + (x.license_version ? ' ' + x.license_version : '') : ''].filter(Boolean).join(' · '), page: x.foreign_landing_url }));
  return { results, more: (j.page || 1) < (j.page_count || 1) };
}

// Adressen in het eigen netwerk (en andere niet-openbare adressen) mogen nooit opgehaald worden.
const PRIVE = new net.BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]]) PRIVE.addSubnet(a, n, 'ipv4');
for (const [a, n] of [['::', 127], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['2001:db8::', 32], ['64:ff9b::', 96]]) PRIVE.addSubnet(a, n, 'ipv6');
function isPrivate(ip) {
  const m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (m) ip = m[1];
  return PRIVE.check(ip, net.isIPv6(ip) ? 'ipv6' : 'ipv4');
}
// De controle gebeurt op het moment van verbinden (niet ervoor): zo kan een website niet eerst een openbaar
// en daarna een eigen adres opgeven (DNS-rebinding).
function veiligOpzoeken(host, opts, cb) {
  dns.lookup(host, { all: true }).then(addrs => {
    if (!addrs.length) return cb(Fout(400, 'strip.fout.websiteBestaatNiet'));
    if (addrs.some(a => isPrivate(a.address))) return cb(Fout(400, 'strip.fout.linkMagNiet'));
    if (opts && opts.all) return cb(null, addrs);
    cb(null, addrs[0].address, addrs[0].family);
  }, () => cb(Fout(400, 'strip.fout.websiteBestaatNiet')));
}
function haal(u) {
  return new Promise((resolve, reject) => {
    const mod = u.protocol === 'https:' ? https : http;
    const req = mod.get(u, { lookup: veiligOpzoeken, timeout: 20000,
      headers: { 'User-Agent': 'Mozilla/5.0 Stripmaker/1.0', Accept: 'image/*' } }, resolve);
    req.on('timeout', () => req.destroy(Fout(400, 'strip.fout.ophalenLuktNiet', { code: 'timeout' })));
    req.on('error', reject);
  });
}
// Haalt een plaatje op van internet. Niet naar adressen in het eigen netwerk (dat is voor de veiligheid).
async function fetchImage(raw, max = 15 * 1024 * 1024) {
  let u; try { u = new URL(String(raw).trim()); } catch { throw Fout(400, 'strip.fout.geenGoedeLink'); }
  for (let hop = 0; hop < 5; hop++) {
    if (!/^https?:$/.test(u.protocol)) throw Fout(400, 'strip.fout.alleenHttp');
    // Bij een IP-adres in de link slaat Node het opzoeken over, dus dat controleren we hier zelf.
    const ip = u.hostname.replace(/^\[|\]$/g, '');
    if (net.isIP(ip) && isPrivate(ip)) throw Fout(400, 'strip.fout.linkMagNiet');
    const r = await haal(u);
    const loc = r.headers.location;
    if (r.statusCode >= 300 && r.statusCode < 400 && loc) { r.resume(); u = new URL(loc, u); continue; }
    if (r.statusCode < 200 || r.statusCode >= 300) { r.resume(); throw Fout(400, 'strip.fout.ophalenLuktNiet', { code: r.statusCode }); }
    const ct = String(r.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (!/^image\/(png|jpeg|jpg|gif|webp|svg\+xml)$/.test(ct)) { r.resume(); throw Fout(400, 'strip.fout.geenPlaatjeLink'); }
    const chunks = []; let size = 0;
    for await (const c of r) { size += c.length; if (size > max) { r.destroy(); throw Fout(400, 'strip.fout.plaatjeTeGroot'); } chunks.push(c); }
    return { type: ct === 'image/jpg' ? 'image/jpeg' : ct, buf: Buffer.concat(chunks) };
  }
  throw Fout(400, 'strip.fout.teVeelDoorverwijzingen');
}

module.exports = { search, fetchImage, translate };
