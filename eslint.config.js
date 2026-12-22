// ESLint (alleen de aanbevolen regels), zie "Lint" in docs/DEPLOY.md. Draait in CI; lokaal:
//   npm install --no-save --no-package-lock eslint@10.16.0 @eslint/js@10.0.1 globals@17.15.0
//   npx eslint .
// De app zelf gebruikt geen npm-pakketten: node_modules komt niet in Git en niet in de Docker-image.
//
// De browserbestanden zijn gewone <script>s die samen één globale ruimte delen (art.js maakt ART, app.js
// maakt tr, esc, mini...). Daarom leest deze config elke index.html, zoekt welke scripts erin staan en wat
// die bovenaan (of als window.X) maken, en geeft dat als globals aan de andere scripts van dezelfde pagina.
'use strict';
const fs = require('fs');
const path = require('path');
const js = require('@eslint/js');
const globals = require('globals');
const espree = require('espree');

const ROOT = __dirname;
const PAGINAS = ['start/index.html', 'apps/strip/public/index.html', 'apps/raadsels/public/index.html', 'apps/tafels/public/index.html', 'apps/knikker/public/index.html'];
const rel = p => path.relative(ROOT, p).split(path.sep).join('/');

// Wat een script zelf maakt: declaraties bovenaan en alles wat aan window.X wordt toegekend.
function maaktZelf(bestand) {
  const ast = espree.parse(fs.readFileSync(bestand, 'utf8'), { ecmaVersion: 'latest', sourceType: 'script' });
  const namen = new Map(); // naam -> 'readonly' of 'writable' (let/var: een ander script mag het veranderen)
  let soort = 'readonly';
  const naamVan = id => { if (id && id.type === 'Identifier') namen.set(id.name, soort); else if (id && id.type === 'ObjectPattern') id.properties.forEach(p => naamVan(p.value || p.argument)); else if (id && id.type === 'ArrayPattern') id.elements.forEach(naamVan); };
  for (const st of ast.body) {
    soort = st.type === 'VariableDeclaration' && st.kind !== 'const' ? 'writable' : 'readonly';
    if (st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration') naamVan(st.id);
    if (st.type === 'VariableDeclaration') st.declarations.forEach(d => naamVan(d.id));
  }
  (function loop(n) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && n.left.object.type === 'Identifier' && n.left.object.name === 'window' && n.left.property.type === 'Identifier' && !namen.has(n.left.property.name)) namen.set(n.left.property.name, 'readonly');
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(loop); else if (v && typeof v.type === 'string') loop(v); }
  })(ast);
  return namen;
}

// per browserbestand: de globals van alle scripts op dezelfde pagina('s), behalve wat het zelf maakt
const perBestand = new Map();
for (const pagina of PAGINAS) {
  const html = fs.readFileSync(path.join(ROOT, pagina), 'utf8');
  // een app draait onder /<id>/: "../i18n.js" is dan /i18n.js uit start/ (taal.js maakt de server zelf)
  const scripts = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map(m => pagina.startsWith('apps/') && m[1].startsWith('../') ? path.join(ROOT, 'start', m[1].slice(3)) : path.resolve(ROOT, path.dirname(pagina), m[1])).filter(f => fs.existsSync(f));
  const maakt = new Map(scripts.map(f => [f, maaktZelf(f)]));
  for (const f of scripts) {
    const g = perBestand.get(rel(f)) || {};
    for (const [ander, namen] of maakt) if (ander !== f) for (const [n, soort] of namen) if (!maakt.get(f).has(n)) g[n] = soort;
    perBestand.set(rel(f), g);
  }
}

module.exports = [
  { ignores: ['node_modules/', 'data/', 'backups/', 'config/', 'deploy/'] },
  js.configs.recommended,
  {
    // server, tools, de serverkant van apps en de puzzels
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'commonjs', globals: { ...globals.node } },
    rules: { 'no-empty': ['error', { allowEmptyCatch: true }], 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }] },
  },
  {
    // alles wat naar de browser gaat
    files: ['start/**/*.js', 'apps/*/public/**/*.js'],
    languageOptions: { sourceType: 'script', globals: { ...globals.browser } },
  },
  ...[...perBestand].map(([bestand, g]) => ({ files: [bestand], languageOptions: { globals: g } })),
  {
    // een script dat iets voor de andere scripts maakt, gebruikt het daar zelf soms niet: dat is geen fout
    files: ['start/**/*.js', 'apps/*/public/**/*.js'],
    rules: { 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', vars: 'local' }] },
  },
];
