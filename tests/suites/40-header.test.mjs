// Kopfzeile darf auf keiner Breite ueberlaufen (Version, Sync-Wolke, Verbinden)
import { newDevice } from '../lib/harness.mjs';

export const title = 'Kopfzeile auf allen Bildschirmbreiten';

export default async function (t) {
  const ok = (c, m) => t.ok(c, m);
  // Auch mit kuenftigen, breiteren Versionsnummern pruefen
  for (const [width, ver] of [[320, null], [360, null], [375, null], [390, null], [390, 'v0.88'], [390, 'v1.10'], [414, null], [430, 'v0.88'], [820, null]]) {
    const p = await newDevice(t, { name: `Kopf ${width}`, viewport: { width, height: 700 } });
    // Angemeldeten Zustand nachbilden: Wolke sichtbar (breiteste Variante)
    await p.evaluate((v) => { const d = document.querySelector('#syncDot'); d.hidden = false; d.className = 'sync on'; if (v) document.querySelector('#hdrVer').textContent = v; }, ver);
    const r = await p.evaluate(() => {
      const bar = document.querySelector('header .bar');
      const btn = document.querySelector('#connBtn').getBoundingClientRect();
      return { overflow: bar.scrollWidth > bar.clientWidth, btnInside: btn.right <= window.innerWidth, ver: document.querySelector('#hdrVer').textContent, text: getComputedStyle(document.querySelector('#connText')).display !== 'none' };
    });
    ok(!r.overflow && r.btnInside && /^v\d+\.\d+$/.test(r.ver), `${width}px: kein Überlauf, Version ${r.ver}, Statustext ${r.text ? 'sichtbar' : 'ausgeblendet'}`);
    // Mit der Meldung "Neue Version verfuegbar": neben der Versionsnummer, am Handy darunter
    const u = await p.evaluate(() => {
      document.querySelector('#updateBtn').hidden = false;
      const bar = document.querySelector('header .bar'); bar.classList.add('update');
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const b = box('#updateBtn'), v = box('#hdrVer'), c = box('#connBtn');
      return { overflow: bar.scrollWidth > bar.clientWidth || document.querySelector('#updateBtn').scrollWidth > Math.ceil(b.width), innen: b.left >= 0 && b.right <= innerWidth && c.right <= innerWidth,
        daneben: b.left >= v.right && b.left - v.right < 30 && b.top < v.bottom && b.bottom > v.top, darunter: b.top >= v.bottom && b.top - v.bottom < 30, kopf: Math.abs(c.top + c.height / 2 - v.top - v.height / 2) < 10 };
    });
    ok(!u.overflow && u.innen && u.kopf && (width > 640 ? u.daneben : u.darunter), `${width}px: Meldung „Neue Version verfügbar“ ${width > 640 ? 'neben' : 'unter'} der Versionsnummer`);
    await p.ctx.close();
  }
}
