// Vertaal-check: zoekt (1) tekst voor gebruikers die nog vast in de code staat in plaats van in
// locales/nl.json, (2) sleutels die gebruikt worden maar niet in nl.json staan, (3) sleutels in nl.json die
// nergens gebruikt worden, (4) HTML-tekst met data-tr die anders is dan nl.json, en (5) sleutels die in een
// andere taal ontbreken (alleen ter info: die vallen terug op Nederlands).
//   node tools/check-i18n.js            -> meldt alles; stopt met een fout bij (2) en (4)
//   node tools/check-i18n.js --streng   -> ook een fout bij vaste tekst
// Een regel met "i18n-ok" erin wordt overgeslagen (bijvoorbeeld een fontnaam of een melding voor de beheerder);
// regels met console. of log( ook (het logboek is voor de beheerder, niet voor de kinderen).
// De raadsels van de uil en de groepen van 'Wie hoort er niet bij?' (apps/raadsels/puzzels/) staan met hun
// antwoorden alleen op de server en zijn daarom brontekst in de code, geen sleutels.
// Namen van spullen, dieren, houdingen en geluiden staan als Nederlandse brontekst in de tekeningen- en
// pakketbestanden; andere talen vertalen ze per id in locales/<taal>.json onder "dingen" (zie docs/vertalen.md).
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const REPO = path.join(__dirname, '..');
const streng = process.argv.includes('--streng');
const bestanden = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: REPO, encoding: 'utf8' })
  .split(/\r?\n/).filter(Boolean).filter(f => fs.existsSync(path.join(REPO, f)));

// Bestanden met Nederlandse brontekst als gegevens (namen van dingen) of zonder tekst voor gebruikers.
const DATA = [/^apps\/raadsels\/puzzels\/(uil|vreemd)\.js$/, /^apps\/strip\/public\/art\.js$/, /^apps\/strip\/public\/pakketten\//, /^apps\/strip\/public\/music\.js$/, /^apps\/strip\/public\/sfx\.js$/,
  /^tools\//, /^deploy\//, /^lib\/i18n\.js$/, /^start\/i18n\.js$/];
const CODE = bestanden.filter(f => /^(start|apps|lib)\/.*\.(js|html)$|^server\.js$/.test(f) && !DATA.some(r => r.test(f)) && !/\/locales\//.test(f));
const lees = f => fs.readFileSync(path.join(REPO, f), 'utf8');

// ---------- sleutels ----------
function leesJson(f) { try { return JSON.parse(lees(f)); } catch (e) { console.error(`${f}: ${e.message}`); process.exitCode = 1; return {}; } }
const plat = (o, pre = '', uit = {}) => { for (const [k, v] of Object.entries(o || {})) { if (k.startsWith('_')) continue; const s = pre ? pre + '.' + k : k; if (v && typeof v === 'object') plat(v, s, uit); else uit[s] = v; } return uit; };
const localeBestanden = bestanden.filter(f => /(^|\/)locales\/[a-z]{2}(-[A-Z]{2})?\.json$/.test(f));
const perTaal = {};
for (const f of localeBestanden) { const taal = path.basename(f, '.json'); perTaal[taal] = Object.assign(perTaal[taal] || {}, plat(leesJson(f))); }
const nl = perTaal.nl || {};
const alleSleutels = Object.keys(nl);
const isSleutel = k => k in nl || alleSleutels.some(x => x.startsWith(k + '.')); // ook { one, other }

// Zeker gebruikt: tr('sleutel'), Fout(400, 'sleutel') en data-tr="sleutel" (ontbreekt zo'n sleutel, dan is dat een fout).
// Ook gebruikt: elke tekst tussen aanhalingstekens die precies een sleutel is (bijvoorbeeld tr(x ? 'a.b' : 'a.c')).
const gebruikt = new Map(), genoemd = new Set(), voorvoegsels = new Set();
for (const f of CODE) {
  const tekst = lees(f);
  for (const m of tekst.matchAll(/\btr\(\s*['"`]([\w.-]*[\w-])['"`]/g)) gebruikt.set(m[1], f);
  for (const m of tekst.matchAll(/\bFout\(\s*\d+\s*,\s*['"`]([\w.-]*[\w-])['"`]/g)) gebruikt.set(m[1], f);
  for (const m of tekst.matchAll(/data-tr(?:-[a-z-]+)?="([\w.-]+)"/g)) gebruikt.set(m[1], f);
  for (const m of tekst.matchAll(/['"`]([a-z][\w-]*(?:\.[\w-]+)+)['"`]/g)) if (isSleutel(m[1])) genoemd.add(m[1]);
  // Opgebouwde sleutels: tr('strip.tab.' + id) of een hulpje als T = k => tr('school.nieuws.' + k).
  for (const m of tekst.matchAll(/\btr\(\s*['"`]([\w.-]+\.)['"`]\s*\+/g)) voorvoegsels.add(m[1]);
}
const ontbreekt = [...gebruikt].filter(([k]) => !isSleutel(k));
const isGebruikt = k => { const d = k.split('.'); while (d.length) { const x = d.join('.'); if (gebruikt.has(x) || genoemd.has(x)) return true; d.pop(); } return false; };
// "dingen", "zoekwoorden" en "apps" vertalen brontekst uit de data; die hoeven niet in de code te staan.
const ongebruikt = alleSleutels.filter(k => !isGebruikt(k) && ![...voorvoegsels].some(v => k.startsWith(v)) && !/^(dingen|zoekwoorden|apps)\./.test(k));

// ---------- vaste tekst ----------
const NL = new Set(('de het een en of je jij jouw jullie ik we wij ze zij hij van op in uit aan bij met voor naar om te tot door over onder niet geen nog al ook maar wel dan als dat dit die wat wie waar hoe hier daar er is zijn was kan kun mag moet wil gaat komt staat heb hebt heeft eerst daarna even nu meer minder alles iets niets ja nee klaar terug nieuw nieuwe tik klik kies probeer opnieuw').split(' '));
const vondsten = [], verschil = [];
function zinnetje(s) {
  if (/^[a-z][\w-]*(\.[\w-]+)+$/.test(s.trim())) return false; // een sleutel
  const kaal = s.replace(/\$\{[^}]*\}/g, ' ').replace(/<[^>]*>/g, ' ').replace(/&\w+;/g, ' ').replace(/https?:\S+/g, ' ');
  const woorden = kaal.toLowerCase().match(/[a-zà-ÿ]+/g) || [];
  if (/\s/.test(kaal.trim()) && woorden.length >= 2 && woorden.some(w => NL.has(w))) return true;
  return /^\s*[A-Z][a-zà-ÿ]{2,}(?: [a-zà-ÿ]+)?[!?.…]?\s*$/.test(kaal) && !/^(Arial|Segoe|Comic|Andika|Lexend|Playpen|Roboto|Nunito|Error|Date|Math|Promise|Content|Accept|Cache|GET|POST|PUT|DELETE|Escape|Backspace|Enter|Arrow\w*|Tab|Shift|Control)/.test(kaal.trim());
}
for (const f of CODE) {
  lees(f).split(/\r?\n/).forEach((r, i) => {
    if (/i18n-ok|\bconsole\.|\blog\(/.test(r)) return;
    const code = r.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/ .*$/, '').replace(/\/\*.*?\*\//g, '').replace(/^\s*(\*|\/\*).*$/, '').replace(/<!--.*?-->/g, '');
    const stukken = [];
    if (f.endsWith('.html')) {
      // Een element met data-tr="sleutel" houdt de Nederlandse tekst (te zien zonder script); die moet gelijk zijn aan nl.json.
      for (const m of code.matchAll(/<(\w+)([^<>]*)>([^<>]+)</g)) {
        const t = /data-tr="([\w.-]+)"/.exec(m[2]);
        if (!t) { stukken.push(m[3]); continue; }
        if (typeof nl[t[1]] === 'string' && nl[t[1]] !== m[3].trim()) verschil.push(`${f}:${i + 1}: "${m[3].trim()}" maar nl.json zegt "${nl[t[1]]}" (${t[1]})`);
      }
      for (const m of code.matchAll(/<\w+([^<>]*)>/g)) {
        for (const a of m[1].matchAll(/(?<![\w-])(title|placeholder|aria-label|alt)="([^"]+)"/g)) {
          const t = new RegExp(`data-tr-${a[1]}="([\\w.-]+)"`).exec(m[1]);
          if (!t) stukken.push(a[2]);
          else if (typeof nl[t[1]] === 'string' && nl[t[1]] !== a[2]) verschil.push(`${f}:${i + 1}: ${a[1]}="${a[2]}" maar nl.json zegt "${nl[t[1]]}" (${t[1]})`);
        }
      }
    } else {
      for (const m of code.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
        const s = m[1] ?? m[2] ?? m[3] ?? '';
        for (const x of s.matchAll(/>([^<>$]+)</g)) stukken.push(x[1]); // tekst tussen tags in een template
        stukken.push(s.replace(/<[^>]*>/g, ' '));
      }
    }
    for (const s of stukken) if (s.trim() && zinnetje(s)) { vondsten.push(`${f}:${i + 1}: ${s.trim().slice(0, 80)}`); break; }
  });
}

// ---------- melden ----------
const andere = Object.keys(perTaal).filter(t => t !== 'nl');
console.log(`Vertaal-check: ${alleSleutels.length} sleutels in nl, ${gebruikt.size} gebruikt in ${CODE.length} bestanden; andere talen: ${andere.join(', ') || 'geen'}.`);
if (ontbreekt.length) { console.log(`\nONTBREEKT in nl.json (${ontbreekt.length}):`); for (const [k, f] of ontbreekt) console.log(`  ${k}  (${f})`); }
if (verschil.length) { console.log(`\nHTML-tekst anders dan nl.json (${verschil.length}):`); for (const v of verschil) console.log('  ' + v); }
if (ongebruikt.length) { console.log(`\nNergens gebruikt (${ongebruikt.length}):`); for (const k of ongebruikt) console.log(`  ${k}`); }
if (vondsten.length) { console.log(`\nVaste tekst in de code (${vondsten.length}, mogelijk; zet "i18n-ok" op de regel als het zo moet):`); for (const v of vondsten) console.log('  ' + v); }
for (const t of andere) { const mis = alleSleutels.filter(k => !(k in perTaal[t])); if (mis.length) console.log(`\n${t}: ${mis.length} van ${alleSleutels.length} sleutels nog niet vertaald (valt terug op nl).`); }
if (ontbreekt.length || verschil.length || (streng && vondsten.length)) { console.log('\nVertaal-check: NIET in orde.'); process.exitCode = 1; }
else console.log('\nVertaal-check: in orde' + (vondsten.length ? ' (wel vaste tekst gevonden, zie hierboven)' : '') + '.');
