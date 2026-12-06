/* Voorlezen met de spraak van de browser: één plek voor alle apps (start, Stripmaker, Raadsels).
   Spraak.zeg(tekst, { rate, pitch, volume, taal, klaar })  leest voor (wat er nog klonk stopt eerst)
   Spraak.stop()                                    stopt het voorlezen
   Spraak.bezig()                                   true zolang er voorgelezen wordt
   Spraak.kan                                       false als de browser geen spraak heeft
   Spraak.heeftStem(taal)                           true/false, of null als dat (nog) niet te zeggen is
   Spraak.opStemmen(f)                              f() zodra de stemmen geladen zijn (of na 1,5 tel)

   Valkuilen op tablets waar dit omheen werkt:
   - Chrome op Android laat een zin vallen als speak() direct na cancel() komt: alleen cancel() als er iets
     klinkt, en dan even wachten.
   - De stemmen komen later binnen (voiceschanged); getVoices() is eerst vaak leeg. Een zin die al vóór die
     tijd in de rij stond, klinkt soms nooit: dan wachten we kort op de stemmen.
   - Taalcodes zijn soms nl_NL of NL-nl. Geen Nederlandse stem? Dan toch voorlezen met de standaardstem.
   - Lange teksten stoppen halverwege: we lezen per zin voor.
   - onend komt niet altijd: we kijken zelf ook of het klaar is.
   - Gaat de pagina naar de achtergrond, dan stopt het voorlezen. */
(function () {
  'use strict';
  const ss = window.speechSynthesis;
  const kan = !!(ss && window.SpeechSynthesisUtterance && typeof ss.speak === 'function');
  const taal = () => (window.I18N && I18N.bcp47) || 'nl-NL';
  const norm = l => String(l || '').toLowerCase().replace(/_/g, '-');

  /* ---- stemmen ---- */
  let stemmen = [], geladen = false;
  const wachters = [];
  function klaarMetLaden() { if (geladen) return; geladen = true; wachters.splice(0).forEach(f => { try { f(); } catch { } }); }
  function leesStemmen() { try { stemmen = ss.getVoices() || []; } catch { stemmen = []; } if (stemmen.length) klaarMetLaden(); }
  if (kan) {
    leesStemmen();
    if (ss.addEventListener) ss.addEventListener('voiceschanged', leesStemmen); else ss.onvoiceschanged = leesStemmen;
    setTimeout(klaarMetLaden, 1500); // sommige browsers melden nooit iets: dan maar zonder lijst
  }
  function opStemmen(f) { if (!kan) return; if (geladen) f(); else wachters.push(f); }
  function stemVoor(t) {
    const b = norm(t), kort = b.split('-')[0];
    return stemmen.find(v => norm(v.lang) === b && v.localService) || stemmen.find(v => norm(v.lang) === b) || stemmen.find(v => norm(v.lang).split('-')[0] === kort) || null;
  }
  function heeftStem(t) {
    if (!kan) return false;
    if (!geladen || !stemmen.length) return null; // lijst leeg: de browser vertelt het ons niet
    return !!stemVoor(t || taal());
  }

  /* ---- tekst in stukjes: per zin, en lange zinnen bij een spatie knippen ---- */
  function stukken(t) {
    const uit = [];
    for (let z of t.match(/[^.!?…]+[.!?…]*["')\]]*\s*/g) || [t]) {
      z = z.trim();
      while (z.length > 180) { let i = z.lastIndexOf(' ', 180); if (i < 60) i = 180; uit.push(z.slice(0, i)); z = z.slice(i).trim(); }
      if (z) uit.push(z);
    }
    return uit;
  }

  /* ---- voorlezen ---- */
  let beurt = 0, actief = false, klaarCb = null, wachtTimer = null, kijkTimer = null, bewaar = [];
  function eindig() {
    clearTimeout(wachtTimer); clearInterval(kijkTimer); wachtTimer = kijkTimer = null;
    actief = false; bewaar = [];
    const cb = klaarCb; klaarCb = null;
    if (cb) { try { cb(); } catch { } }
  }
  function spreek(mijn, t, opt) {
    if (mijn !== beurt) return;
    if (!geladen) { opStemmen(() => spreek(mijn, t, opt)); return; }
    const tl = opt.taal || taal(), v = stemVoor(tl), delen = stukken(t);
    try { if (ss.paused) ss.resume(); } catch { }
    // de zinnen bewaren: anders ruimt Chrome ze soms op en komt onend nooit
    bewaar = delen.map((d, i) => {
      const u = new SpeechSynthesisUtterance(d);
      u.lang = tl; if (v) u.voice = v; // geen stem in deze taal? dan de standaardstem, met de goede taal erbij
      u.rate = opt.rate || 0.9; u.pitch = opt.pitch || 1.05;
      if (opt.volume != null) u.volume = opt.volume; // fluisteren in een strip
      if (i === delen.length - 1) u.onend = u.onerror = () => { if (mijn === beurt) eindig(); };
      return u;
    });
    bewaar.forEach(u => ss.speak(u));
    // onend komt niet altijd: kijk zelf of het stil is (eerst even de tijd geven om te beginnen)
    let stil = 0;
    clearInterval(kijkTimer);
    kijkTimer = setInterval(() => {
      if (mijn !== beurt) return;
      if (ss.speaking || ss.pending) { stil = 0; return; }
      if (++stil >= 3) eindig();
    }, 700);
  }
  function zeg(tekst, opt) {
    if (!kan) return false;
    const t = String(tekst == null ? '' : tekst).replace(/\s+/g, ' ').trim();
    if (!t) return false;
    opt = opt || {};
    const mijn = ++beurt;
    const wasBezig = ss.speaking || ss.pending;
    eindig(); // een vorige "klaar" meteen afronden
    actief = true; klaarCb = opt.klaar || null;
    if (wasBezig) {
      ss.cancel();
      wachtTimer = setTimeout(() => spreek(mijn, t, opt), 120); // Chrome op Android: niet direct na cancel()
    } else spreek(mijn, t, opt); // meteen, nog binnen de tik (iPad)
    return true;
  }
  function stop() {
    if (!kan) return;
    beurt++;
    try { if (ss.speaking || ss.pending) ss.cancel(); } catch { }
    eindig();
  }
  function bezig() { return kan && (actief || ss.speaking || ss.pending); }

  if (kan) {
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
    window.addEventListener('pagehide', stop);
  }

  window.Spraak = { kan, zeg, stop, bezig, heeftStem, opStemmen };
})();
