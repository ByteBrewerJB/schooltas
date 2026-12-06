// Publiek-check: doe alsof de repo openbaar is. Zoekt in alle bestanden die in Git (zouden) komen naar
// privégegevens: LAN-IP's, e-mailadressen, Windows-gebruikerspaden, en alle waarden en verboden woorden
// uit config/school.config.json. Faalt (exit 1) als er iets gevonden wordt.
//   node tools/check-publiek.js            controleert de bestanden van nu
//   node tools/check-publiek.js --historie controleert ook alle commits (git log -p --all)
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const REPO = path.join(__dirname, '..');
const git = (...a) => execFileSync('git', a, { cwd: REPO, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

// Algemene patronen. Voorbeeldwaarden (192.0.2.x, example.com, noreply-adressen) mogen wel.
const PATRONEN = [
  { naam: 'LAN-IP', re: /\b(?:192\.168|10\.\d{1,3})\.\d{1,3}\.\d{1,3}\b/g,
    mag: m => /\.0\.0$/.test(m) }, // netwerkblokken (192.168.0.0, 10.0.0.0) zijn geen eigen adres
  { naam: 'e-mailadres', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
    // GitHub zelf (merge-commits, Dependabot) gebruikt noreply@ en support@github.com: geen privégegevens.
    mag: m => /@(example\.(com|org|net)|voorbeeld\.nl|users\.noreply\.github\.com|anthropic\.com)$/i.test(m)
      || /^(noreply|support)@github\.com$/i.test(m) || /VUL_HIER/.test(m) },
  { naam: 'Windows-gebruikerspad', re: /[A-Z]:\\\\?Users\\\\?[A-Za-z]/g },
];

// Waarden uit de eigen configuratie: alles wat daar ingevuld staat is per definitie privé.
function privewoorden() {
  const f = path.join(REPO, 'config', 'school.config.json');
  if (!fs.existsSync(f)) return [];
  const c = JSON.parse(fs.readFileSync(f, 'utf8'));
  const set = new Set((c.publiekCheck && c.publiekCheck.verbodenWoorden) || []);
  const NIET_PRIVE = new Set(['publiekCheck', 'rol', 'avatar', 'kleur', 'login']); // geen privégegevens
  const generiek = new Set(['school', 'data', '/opt/school/data', '/opt/school/backups', 'portainer_api_key']);
  (function walk(o, k) {
    if (o && typeof o === 'object') { for (const [kk, v] of Object.entries(o)) if (!kk.startsWith('_') && !NIET_PRIVE.has(kk)) walk(v, kk); return; }
    if (typeof o !== 'string' || o.length < 4 || generiek.has(o.toLowerCase())) return;
    if (/^\d+(\.\d+)?$/.test(o) || /^172\.(1[6-9]|2\d|3[01])\.0\.1$/.test(o)) return; // getallen, Docker-gateways
    set.add(o);
    if (/^[\w.-]+\.[a-z]{2,}$/i.test(o)) set.add(o.split('.').slice(-2).join('.')); // ook het hoofddomein
    if (/^[A-Za-z]:\\/.test(o)) set.add(o.replace(/\\/g, '/'));
  })(c);
  return [...set].filter(w => w.length >= 4);
}

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const WOORDEN = privewoorden().map(w => ({ naam: 'privé: ' + w, re: new RegExp(esc(w), 'gi') }));
const ALLES = [...PATRONEN, ...WOORDEN];

function zoek(tekst, waar, vondsten) {
  const regels = tekst.split('\n');
  regels.forEach((r, i) => {
    for (const p of ALLES) {
      for (const m of r.matchAll(p.re)) {
        if (p.mag && p.mag(m[0])) continue;
        vondsten.push(`${waar}:${i + 1}: ${p.naam}: ${r.trim().slice(0, 120)}`);
      }
    }
  });
}

const vondsten = [];
const bestanden = git('ls-files', '--cached', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean);
// Afbeeldingen kun je niet op tekst controleren. Screenshots in docs/img/ mogen daarom alleen van het
// demo-script komen (tools/screenshots.js, verzonnen namen); de metadata van elk plaatje wordt wel doorzocht.
// Geluiden (mp3) zijn ook binair: daarvan alleen de bestandsnaam en de metadata.
const DEMO_FOTOS = (() => { try { return new Set([...fs.readFileSync(path.join(REPO, 'tools', 'screenshots.js'), 'utf8').matchAll(/foto\('([\w-]+)'\)/g)].map(m => m[1])); } catch { return new Set(); } })();
for (const f of bestanden) {
  const vol = path.join(REPO, f);
  if (!fs.existsSync(vol)) continue;
  if (/\.(png|jpg|jpeg|gif|webp|ico|mp3)$/i.test(f)) {
    zoek(f, '(bestandsnaam)', vondsten);
    const m = /^docs\/img\/([\w-]+)\.png$/.exec(f);
    if (/^docs\//.test(f) && !(m && DEMO_FOTOS.has(m[1]))) vondsten.push(`${f}: afbeelding in docs/ die niet door tools/screenshots.js (demo-gegevens) gemaakt is`);
    for (const p of WOORDEN) if (p.re.test(fs.readFileSync(vol, 'latin1'))) vondsten.push(`${f}: ${p.naam} in de metadata van het plaatje`), p.re.lastIndex = 0;
    continue;
  }
  zoek(fs.readFileSync(vol, 'utf8'), f, vondsten);
  zoek(f, '(bestandsnaam)', vondsten);
}
if (process.argv.includes('--historie')) {
  zoek(git('log', '-p', '--all', '--format=commit %H%n%B'), '(historie)', vondsten);
  // Auteurs zijn bewust openbaar (naam + noreply-adres); alleen echte e-mailadressen tellen als probleem.
  for (const a of new Set(git('log', '--all', '--format=%an <%ae>%n%cn <%ce>').split(/\r?\n/).filter(Boolean))) {
    console.log('  auteur in historie: ' + a);
    for (const m of a.matchAll(PATRONEN[1].re)) if (!PATRONEN[1].mag(m[0])) vondsten.push('(auteur): echt e-mailadres: ' + a);
  }
}

if (vondsten.length) {
  console.log(`Publiek-check: ${vondsten.length} probleem/problemen gevonden:`);
  for (const v of vondsten.slice(0, 60)) console.log('  ' + v);
  if (vondsten.length > 60) console.log(`  ... en nog ${vondsten.length - 60}`);
  process.exit(1);
}
console.log(`Publiek-check: in orde (${bestanden.length} bestanden, ${WOORDEN.length} privéwoorden uit de configuratie gecontroleerd).`);
