// Updates muessen trotz HTTP-Cache (GitHub Pages: max-age=600) sofort ankommen.
// Hintergrund: Bis v0.15 lieferte der Offline-Speicher nach einem Update bis zu 10 Minuten die alte Version aus.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { serveStatic, WEBAPP } from '../lib/harness.mjs';

export const title = 'Updates trotz Zwischenspeicher, automatisches Neuladen, Offline-Start';

// Wie tools/version.sh, aber fuer die Kopie
function setVersion(dir, v) {
  const edit = (f, re, rep) => { const p = path.join(dir, f); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(re, rep)); };
  edit('sw.js', /^const VERSION = '[0-9.]+';/m, `const VERSION = '${v}';`);
  edit('app.js', /^const APP_VERSION = '[0-9.]+';/m, `const APP_VERSION = '${v}';`);
  edit('index.html', /\.js\?v=[0-9.]+"/g, `.js?v=${v}"`);
}

export default async function (t) {
  const ok = (c, m) => t.ok(c, m);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dokustick-update-'));
  fs.cpSync(WEBAPP, dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'config.js'), 'window.DOKUSTICK_CONFIG = {};');
  setVersion(dir, '9.1');
  const port = t.config.port + 1;
  const server = await serveStatic(dir, { port, maxAge: 600 });
  try {
    const ctx = await t.browser.newContext();
    const p = await ctx.newPage();
    p.on('pageerror', (e) => t.errors.push('Update: ' + e.message));
    // Nach einem Update laedt sich die Seite selbst neu. Abfragen, die da hineinfallen, wiederholen
    const until = async (page, fn, arg, ms = 10000) => {
      for (const end = Date.now() + ms; Date.now() < end; await page.waitForTimeout(100)) {
        const v = await page.evaluate(fn, arg).catch(() => null);
        if (v) return v;
      }
      return null;
    };
    const version = (page = p) => until(page, () => APP_VERSION);
    const isVersion = (page, v) => until(page, (x) => APP_VERSION === x, v);
    // Update ganz fertig: neuer Service Worker aktiv, alte Speicher weg, Seite neu geladen
    const settled = async (v) => {
      const done = () => until(p, async (x) => {
        const reg = await navigator.serviceWorker.getRegistration();
        return APP_VERSION === x && navigator.serviceWorker.controller && !reg.installing && !reg.waiting && reg.active.state === 'activated'
          && (await caches.keys()).filter((k) => k.startsWith('dokustick-v')).join() === 'dokustick-v' + x;
      }, v, 15000);
      await done(); await p.waitForTimeout(300); await done();
    };
    await p.goto(`http://127.0.0.1:${port}/index.html`);
    await settled('9.1');
    await p.reload();
    ok(await version() === '9.1' && await p.evaluate(() => !!navigator.serviceWorker.controller), 'Ausgangsversion 9.1, Offline-Speicher aktiv');
    const dictFiles = () => p.evaluate(async () => ((await caches.has('dokustick-dict-1')) ? (await (await caches.open('dokustick-dict-1')).keys()).length : 0));
    await until(p, async () => (await caches.has('dokustick-dict-1')) && (await (await caches.open('dokustick-dict-1')).keys()).length === 9, null, 15000);
    ok(await dictFiles() === 9, 'Wörterbuch (9 Dateien) im eigenen Offline-Speicher');

    setVersion(dir, '9.2');
    await p.reload();
    ok(await version() === '9.2', 'Update 9.2 kommt beim ersten Neuladen an (trotz max-age=600)');
    await settled('9.2');

    setVersion(dir, '9.3');
    await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
    await isVersion(p, '9.3');
    ok(await version() === '9.3', 'Update 9.3 lädt bei offener App automatisch neu');
    // Die Seite laedt schon neu, waehrend der neue Service Worker noch aufraeumt -> darauf warten
    await settled('9.3');
    const dict = await dictFiles(), stores = (await p.evaluate(() => caches.keys())).filter((k) => k.startsWith('dokustick-v'));
    ok(dict === 9 && stores.length === 1, `Nach Updates: Wörterbuch bleibt (${dict} Dateien), alte App-Speicher sind gelöscht (${stores.join(', ')})`);

    // Offen gelassene App: Meldung neben der Versionsnummer statt automatischem Neuladen
    const back = (q) => q.evaluate(() => { lastUpdateCheck = 0; document.dispatchEvent(new Event('visibilitychange')); });
    await back(p); await p.waitForTimeout(500);
    ok(await p.isHidden('#updateBtn'), 'Aktuelle Version: keine Meldung');
    setVersion(dir, '9.4');
    await p.evaluate(() => { window.__offen = true; doc = [textBlock('Mein Protokoll')]; renderDoc(); });
    await back(p);
    await p.waitForSelector('#updateBtn:visible', { timeout: 5000 });
    ok((await p.textContent('#updateBtn')).includes('Neue Version verfügbar') && await version() === '9.3' && await p.evaluate(() => window.__offen === true), 'Neue Version bei offener App: Meldung im Kopf, lädt nicht von selbst neu');
    await p.evaluate(() => { sendJob = {}; });
    await p.click('#updateBtn');
    ok((await p.textContent('#toast')).includes('Senden') && await version() === '9.3', 'Während des Sendens wird nicht neu geladen');
    await p.evaluate(() => { sendJob = null; window.__dongle = true; Object.defineProperty(ble, 'connected', { get: () => window.__dongle, configurable: true }); window.confirm = (m) => { window.__frage = m; return false; }; });
    await p.click('#updateBtn');
    ok(await p.evaluate(() => /Dongle/.test(window.__frage)) && await version() === '9.3', 'Mit verbundenem Dongle: Rückfrage, Abbrechen lädt nicht neu');
    await p.evaluate(() => { window.__dongle = false; });
    await p.click('#updateBtn');
    await settled('9.4');
    ok(await version() === '9.4' && await p.isHidden('#updateBtn'), 'Antippen lädt Version 9.4, Meldung ist weg');
    ok(await p.evaluate(() => doc.some((b) => b.text === 'Mein Protokoll')), 'Das Protokoll bleibt beim Update erhalten');

    // Ohne Service Worker (manche iOS-Browser)
    const ctx2 = await t.browser.newContext({ serviceWorkers: 'block' });
    const q = await ctx2.newPage();
    await q.goto(`http://127.0.0.1:${port}/index.html`);
    setVersion(dir, '9.10');
    await back(q);
    await q.waitForSelector('#updateBtn:visible', { timeout: 5000 });
    ok(true, 'Ohne Offline-Speicher: Meldung erscheint auch (9.10 ist neuer als 9.4)');
    await ctx2.setOffline(true);
    await q.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => true }); });
    await q.click('#updateBtn');
    await q.waitForSelector('#toast.err.show');
    ok((await q.textContent('#toast')).includes('Keine Verbindung') && await q.isVisible('#sendBtn'), 'Kein Netz beim Antippen: App bleibt nutzbar');
    await ctx2.setOffline(false);
    await q.click('#updateBtn');
    await isVersion(q, '9.10');
    ok(await version(q) === '9.10', 'Ohne Offline-Speicher: Antippen lädt die neue Version trotz max-age=600');
    await ctx2.close();
    setVersion(dir, '9.4');

    await ctx.setOffline(true);
    await p.reload(); await p.waitForTimeout(1500);
    ok(await version() === '9.4' && await p.isVisible('#sendBtn'), 'Offline: App startet aus dem Speicher');
    await p.waitForFunction(() => spell.h, null, { timeout: 15000 }).catch(() => {});
    ok(await p.evaluate(() => !!spell.h && spell.check('Der Pateint').length === 1), 'Offline: Rechtschreibprüfung funktioniert');
    await ctx.close();
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
