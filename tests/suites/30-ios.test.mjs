import { devices } from 'playwright';
import { newDevice } from '../lib/harness.mjs';

export const title = 'iPhone/iPad: Bluefy-Hinweis, Diktat über Tastatur';

export default async function (t) {
  const ok = (c, m) => t.ok(c, m);
  const page = (context, init) => newDevice(t, { name: 'iOS', context: { ...context, permissions: ['clipboard-read', 'clipboard-write'] }, init });
  // iPad (iPadOS gibt sich als Mac aus)
  const ipadUA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
  const ipad = await page({ viewport: { width: 820, height: 1180 }, userAgent: ipadUA, hasTouch: true, isMobile: false },
    "Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' }); Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }); delete window.webkitSpeechRecognition; delete window.SpeechRecognition;");
  ok(await ipad.evaluate(() => IS_IOS), 'iPad (meldet sich als Mac) wird als iOS erkannt');
  ok(await ipad.isVisible('#statusArea >> text=Bluefy laden') && await ipad.isVisible('#statusArea >> text=Link kopieren'), 'iPad: Bluefy-Hinweis mit Knöpfen');
  ok(await ipad.getAttribute('#statusArea a', 'href') === 'https://apps.apple.com/app/id1492822055', 'Link zu Bluefy im App Store');
  await ipad.click('#statusArea >> text=Link kopieren');
  ok(await ipad.evaluate(() => navigator.clipboard.readText()) === t.base + '/index.html', 'App-Link in Zwischenablage kopiert');
  ok(!(await ipad.locator('.mic').count()), 'iPad: kein Diktat-Knopf');
  await ipad.screenshot({ path: t.out + '/70-ipad.png' });
  // iPhone
  // iPhone; der Browser meldet eine Spracherkennung, die in Bluefy aber nicht funktioniert
  const iphone = await page(devices['iPhone 13'], 'window.webkitSpeechRecognition = function () {};');
  ok(await iphone.isVisible('#statusArea >> text=Bluefy laden'), 'iPhone: Bluefy-Hinweis');
  ok(!(await iphone.locator('.mic').count()), 'iPhone: kein Diktat-Knopf, auch wenn der Browser eine Spracherkennung meldet');
  const hint = () => iphone.evaluate(() => {
    const ta = document.querySelector('.doc-text'), h = document.querySelector('.text-hint'), i = h.querySelector('.ico-mic').getBoundingClientRect();
    const f = ta.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(h); const c = r.getBoundingClientRect();
    return { visible: getComputedStyle(h).display !== 'none', text: h.textContent, icon: i.width >= 15 && getComputedStyle(h.querySelector('.ico-mic')).webkitMaskImage.includes('svg'),
      inside: c.left >= f.left && c.right <= f.right && c.top >= f.top && c.bottom <= f.bottom, placeholder: ta.placeholder, hidden: getComputedStyle(ta, '::placeholder').color === 'rgba(0, 0, 0, 0)' };
  });
  let h = await hint();
  ok(h.visible && h.icon && h.text.includes('auf der Tastatur diktieren') && !h.text.includes('🎤'), 'Leeres Protokoll: Hinweis mit Linien-Mikrofon wie auf der Tastatur');
  ok(h.hidden && h.placeholder.includes('mit Mikrofon auf der Tastatur'), 'Echter Platzhalter unsichtbar, für Bildschirmleser als Text');
  await iphone.screenshot({ path: t.out + '/72-iphone-leer.png' });
  await iphone.evaluate(() => { ['A', 'B'].forEach((l) => addToDoc(TEMPLATES.find((x) => x.title.startsWith(l)), { quiet: true })); });
  h = await hint();
  ok(h.visible && h.inside && h.text === 'Freitext … Diktat:  auf der Tastatur', 'Mit Bausteinen: kurzer Hinweis passt ins Feld');
  ok(await iphone.evaluate(() => { const b = document.querySelector('.text-hint').getBoundingClientRect(); return document.elementFromPoint(b.left + 40, b.top + 20).tagName === 'TEXTAREA'; }), 'Antippen geht durch den Hinweis ins Textfeld');
  await iphone.locator('.doc-text').first().fill('P');
  ok(!(await hint()).visible, 'Hinweis verschwindet beim Schreiben');
  await iphone.locator('.doc-text').first().fill('');
  ok(await iphone.evaluate(() => { const ta = document.querySelector('.doc-text'); ta.focus(); ta.setRangeText('Pat. wach.', 0, 0, 'end'); ta.dispatchEvent(new Event('input')); clearDoc(); return doc.length === 1 && !doc[0].text; }), 'Schreiben und Einsatz beenden ohne Knopf fehlerfrei');
  await iphone.evaluate(() => { ['A', 'B'].forEach((l) => addToDoc(TEMPLATES.find((x) => x.title.startsWith(l)), { quiet: true })); });
  await iphone.screenshot({ path: t.out + '/71-iphone.png' });
  await iphone.click('nav button[data-tab=settings]');
  ok(await iphone.isVisible('#dictIos') && (await iphone.textContent('#dictIos')).includes('Diktierfunktion aktivieren'), 'Einstellungen → Diktat: Hinweis auf die Tastatur');
  ok(await iphone.locator('#dictIos .ico-mic').isVisible(), 'Dort auch das Linien-Mikrofon');
  ok((await iphone.evaluate(() => deviceInfo())).includes('Diktat: über die Tastatur (iOS)'), 'Geräteinfos für Tickets: Diktat über die Tastatur');
  await iphone.locator('#dictIos').scrollIntoViewIfNeeded();
  await iphone.screenshot({ path: t.out + '/73-iphone-einstellungen.png' });
  // Desktop ohne Bluetooth (z.B. Firefox): alter Hinweis
  const desk = await page({ viewport: { width: 1200, height: 800 } }, "Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 0 });");
  ok(!(await desk.evaluate(() => IS_IOS)) && await desk.isVisible('#statusArea >> text=Android: Chrome verwenden'), 'Desktop: allgemeiner Hinweis, kein iOS');
  ok(await desk.locator('.mic').count() === 1 && await desk.getAttribute('.doc-text', 'placeholder') === 'Text eingeben, diktieren oder Bausteine hinzufügen …' && await desk.evaluate(() => $('#dictIos').hidden && !document.querySelector('.text-hint')), 'Desktop: Diktat-Knopf bleibt, kein iOS-Hinweis');
}
