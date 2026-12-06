// Startscherm: titel en naam uit /site.json (de configuratie), tegels uit /apps.json (het app-register).
'use strict';
(async function () {
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uur = new Date().getHours();
  const groet = uur < 12 ? 'Goedemorgen' : uur < 18 ? 'Hoi' : 'Goedenavond';
  try {
    const site = await (await fetch('site.json')).json();
    document.title = site.titel;
    document.getElementById('titel').textContent = '🏫 ' + site.titel;
    document.getElementById('groet').textContent = groet + (site.kindNaam ? ' ' + site.kindNaam : '') + '!';
  } catch { document.getElementById('groet').textContent = groet + '!'; }
  const nav = document.getElementById('tegels');
  try {
    const apps = await (await fetch('apps.json')).json();
    nav.innerHTML = apps.map(a =>
      `<a class="tegel" href="${esc(a.url)}" style="--kleur:${esc(a.kleur)}">` +
      `<span class="icoon">${esc(a.icoon)}</span><span class="naam">${esc(a.naam)}</span>` +
      `<span class="uitleg">${esc(a.uitleg)}</span></a>`).join('') +
      '<div class="tegel binnenkort"><span class="icoon">✨</span><span class="naam">Binnenkort</span>' +
      '<span class="uitleg">Er komen nog meer apps!</span></div>';
  } catch {
    nav.innerHTML = '<p class="fout">Kan de server niet bereiken 😕</p>';
  }
})();
