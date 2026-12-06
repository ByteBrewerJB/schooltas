// Stripmaker – een strip mailen naar vaste adressen (ingesteld door een ouder in data/strip/mail.json).
// Het kind kiest alleen een naam uit het lijstje; adressen intypen kan niet. Zonder extra pakketten (eigen kleine SMTP).
'use strict';
const fs = require('fs');
const path = require('path');
const net = require('net');
const tls = require('tls');
const os = require('os');

// De datamap wordt door api.js ingesteld met setDataDir (standaard data/strip/).
let DIR = path.join(__dirname, '..', '..', 'data', 'strip');
const CONF = () => path.join(DIR, 'mail.json');
function setDataDir(dir) { DIR = dir; }
const MAX_PER_DAY = 20;
let sentToday = { day: '', n: 0 };

function config() {
  try {
    const c = JSON.parse(fs.readFileSync(CONF(), 'utf8'));
    const rec = (c.ontvangers || []).filter(r => r && r.naam && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email || ''));
    const s = c.smtp || {};
    const ok = !!(s.host && s.gebruiker && s.wachtwoord && !/VUL_HIER/.test(s.wachtwoord + s.gebruiker) && rec.length);
    return { ok, smtp: s, van: c.van || s.gebruiker, ontvangers: rec };
  } catch { return { ok: false, ontvangers: [] }; }
}
function publicInfo() { const c = config(); return { ingesteld: c.ok, ontvangers: c.ok ? c.ontvangers.map(r => r.naam) : [] }; }

// ---- piepkleine SMTP-client ----
function smtpSession(s) {
  const port = Number(s.poort || s.port || 465), host = s.host;
  return new Promise((resolve, reject) => {
    let sock, buf = '', waiter = null;
    const onData = d => { buf += d.toString('utf8'); check(); };
    const check = () => {
      if (!waiter) return;
      const lines = buf.split('\r\n'); // een antwoord is klaar als er een regel "123 ..." (met spatie) staat
      for (let i = 0; i < lines.length - 1; i++) if (/^\d{3} /.test(lines[i]) || /^\d{3}$/.test(lines[i])) {
        const resp = lines.slice(0, i + 1).join('\n'); buf = lines.slice(i + 1).join('\r\n');
        const w = waiter; waiter = null; w(resp); return;
      }
    };
    const read = () => new Promise(r => { waiter = r; check(); });
    const cmd = async (line, expect) => {
      if (line != null) sock.write(line + '\r\n');
      const r = await read();
      if (expect && !expect.test(r)) throw new Error('Mailserver zegt: ' + r.split('\n').pop().slice(0, 160));
      return r;
    };
    const attach = so => { sock = so; so.on('data', onData); so.on('error', reject); so.setTimeout(30000, () => so.destroy(new Error('Mailserver reageert niet'))); };
    const ready = () => resolve({ cmd, upgrade, end: () => sock.end() });
    const upgrade = () => new Promise((res2, rej2) => {
      sock.removeListener('data', onData);
      const t = tls.connect({ socket: sock, servername: host }, () => { attach(t); res2(); });
      t.on('error', rej2);
    });
    if (port === 465) { const t = tls.connect({ host, port, servername: host }, ready); attach(t); }
    else { const n = net.connect({ host, port }, ready); attach(n); }
  });
}

async function sendMail({ to, subject, text, png, filename, html, htmlName }) { // png en html zijn allebei optioneel
  const c = config(); const s = c.smtp;
  const conn = await smtpSession(s);
  const me = 'stripmaker.' + (os.hostname() || 'local').toLowerCase().replace(/[^a-z0-9.-]/g, '');
  await conn.cmd(null, /^220/m);
  let ehlo = await conn.cmd('EHLO ' + me, /^250/m);
  if (Number(s.poort || s.port || 465) !== 465) {
    if (!/STARTTLS/i.test(ehlo)) throw new Error('Mailserver kan niet beveiligd verbinden');
    await conn.cmd('STARTTLS', /^220/m); await conn.upgrade(); ehlo = await conn.cmd('EHLO ' + me, /^250/m);
  }
  await conn.cmd('AUTH PLAIN ' + Buffer.from('\0' + s.gebruiker + '\0' + s.wachtwoord).toString('base64'), /^235/m);
  await conn.cmd(`MAIL FROM:<${c.van}>`, /^250/m);
  await conn.cmd(`RCPT TO:<${to.email}>`, /^25[01]/m);
  await conn.cmd('DATA', /^354/m);
  const b = 'grens' + Date.now().toString(36);
  const enc = t => '=?UTF-8?B?' + Buffer.from(t).toString('base64') + '?=';
  const b64 = buf => buf.toString('base64').replace(/.{76}/g, '$&\r\n');
  const msg = [
    `From: ${enc('Stripmaker')} <${c.van}>`, `To: ${enc(to.naam)} <${to.email}>`, `Subject: ${enc(subject)}`,
    `Date: ${new Date().toUTCString()}`, `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@${me}>`, 'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${b}"`, '', `--${b}`, 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '',
    b64(Buffer.from(text)),
    ...(png ? [`--${b}`, `Content-Type: image/png; name="${filename}"`, 'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; filename="${filename}"`, '', b64(png)] : []),
    ...(html ? [`--${b}`, `Content-Type: text/html; charset=utf-8; name="${htmlName}"`, 'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; filename="${htmlName}"`, '', b64(html)] : []),
    `--${b}--`, '',
  ].join('\r\n').replace(/^\./gm, '..');
  await conn.cmd(msg + '\r\n.', /^250/m);
  await conn.cmd('QUIT').catch(() => { }); conn.end();
}

// Gmail en de meeste mailservers nemen tot 25 MB; base64 maakt alles 4/3 groter. Past het niet,
// dan gaat alleen het plaatje mee.
const HTML_MAX = 15 * 1024 * 1024, SAMEN_MAX = 18 * 1024 * 1024;

// Vanuit de app: { naar: 'Oma', titel, auteur, bericht, soort: 'plaatje' | 'filmpje', png: dataURL, html: tekst
// van de losse bekijk-pagina }. 'plaatje' stuurt alleen de PNG mee, 'filmpje' alleen het bekijk-bestand.
// Zonder soort (oudere app) gaan ze allebei mee, zoals vroeger.
async function sendStrip(j) {
  const c = config();
  if (!c.ok) throw new Error('Mailen is nog niet ingesteld');
  const to = c.ontvangers.find(r => r.naam === j.naar); if (!to) throw new Error('Die naam staat niet in het lijstje');
  const soort = j.soort === 'filmpje' || j.soort === 'plaatje' ? j.soort : null;
  let png = null;
  if (soort !== 'filmpje') {
    const m = /^data:image\/png;base64,(.+)$/.exec(j.png || ''); if (!m) throw new Error('Geen plaatje');
    png = Buffer.from(m[1], 'base64'); if (png.length > 15 * 1024 * 1024) throw new Error('Plaatje is te groot');
  }
  const day = new Date().toDateString(); if (sentToday.day !== day) sentToday = { day, n: 0 };
  if (sentToday.n >= MAX_PER_DAY) throw new Error('Je hebt vandaag al genoeg gemaild. Morgen weer!');
  const titel = String(j.titel || 'Mijn strip').slice(0, 80), auteur = String(j.auteur || j.kind || '').slice(0, 40), bericht = String(j.bericht || '').slice(0, 500);
  const naam = (titel.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'strip').slice(0, 40);
  let html = soort !== 'plaatje' && typeof j.html === 'string' && /^<!DOCTYPE html>/i.test(j.html) ? Buffer.from(j.html, 'utf8') : null;
  if (soort === 'filmpje' && !html) throw new Error('Het filmpje is niet gelukt. Stuur het plaatje!');
  if (html && (html.length > HTML_MAX || html.length + (png ? png.length : 0) > SAMEN_MAX)) {
    if (soort === 'filmpje') throw new Error('Het filmpje is te groot om te mailen. Stuur het plaatje!');
    html = null;
  }
  const text = `Hoi ${to.naam}!\n\n${auteur ? auteur + ' heeft' : 'Er is'} een strip voor je gemaakt: "${titel}".${png ? ' Je vindt hem als plaatje bij deze mail.' : ''}\n`
    + (html ? `\nOpen de bijlage ${naam}.html om de strip te bekijken, vakje voor vakje, met muziek en geluid.\n(Op een telefoon of tablet: eerst de bijlage downloaden en dan openen in de browser.)\n` : '')
    + `${bericht ? '\n' + bericht + '\n' : ''}\nGemaakt met de Stripmaker`;
  try { await sendMail({ to, subject: `Een strip ${j.kind ? 'van ' + String(j.kind).slice(0, 40) + ' ' : ''}voor jou: ${titel}`, text, png, filename: naam + '.png', html, htmlName: naam + '.html' }); }
  catch (e) { console.error('mail:', e.message); throw new Error(/ 53[45] /.test(e.message) ? 'Het mailwachtwoord klopt niet. Vraag papa om het te checken.' : /ENOTFOUND|ECONN|reageert/.test(e.message) ? 'Geen verbinding met de mailserver. Probeer het zo nog eens.' : e.message); }
  sentToday.n++;
  fs.appendFileSync(path.join(DIR, 'mail.log'), `${new Date().toISOString()}\t${j.kind || ''}\t${to.naam}\t${titel}${png ? '\t+png' : ''}${html ? '\t+html' : ''}\n`);
}

module.exports = { publicInfo, sendStrip, setDataDir };
