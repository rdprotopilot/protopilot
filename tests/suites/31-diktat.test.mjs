import { newDevice } from '../lib/harness.mjs';

export const title = 'Diktat: Knopf im Freitextfeld, Ziel, Zwischenergebnis, Cursor';

// Spracherkennung zum Steuern: __say(text, final) liefert ein Ergebnis wie der Browser
const FAKE_SPEECH = () => {
  window.__recs = 0;
  window.SpeechRecognition = function () {
    window.__rec = this; window.__recs++;
    this.start = () => { this.running = true; };
    this.stop = () => { this.running = false; this.onend && this.onend(); };
  };
  window.__say = (text, final = true) => {
    const r = [{ transcript: text }]; r.isFinal = final;
    window.__rec.onresult({ resultIndex: 0, results: [r] });
  };
};

export default async function (t) {
  const ok = (c, m) => t.ok(c, m);
  const p = await newDevice(t, { name: 'Diktat', init: FAKE_SPEECH, context: { hasTouch: true, isMobile: true } });
  const state = () => p.evaluate(() => ({
    listening, rec: document.querySelectorAll('.mic.rec').length,
    target: document.querySelector('.block-text.listening')?.dataset.block || null,
    texts: doc.filter((b) => b.type === 'text').map((b) => b.text),
  }));
  const micOf = (i) => p.locator('#docBlocks .block-text .mic').nth(i);

  // --- Leeres Protokoll: Knopf im Freitextfeld, nicht mehr unten in der Leiste
  ok(!(await p.locator('#micBtn').count()), 'Kein Diktat-Knopf mehr unter dem Protokoll');
  ok(await p.locator('#docBlocks .block-text .mic').count() === 1, 'Freitextfeld hat einen Diktat-Knopf 🎤');
  ok(await p.getAttribute('.block-text .mic', 'aria-label') === 'Diktat in dieses Feld', 'Knopf beschriftet (Bildschirmleser)');

  // --- Langes Protokoll: Knopf ohne Scrollen erreichbar
  await p.evaluate(() => {
    sessionStorage.clear(); clearDoc();
    ['A', 'B', 'C', 'D', 'E'].forEach((l) => addToDoc(TEMPLATES.find((x) => x.title.startsWith(l)), { quiet: true }));
    doc[0].text = 'Pat. sitzend angetroffen.'; saveDoc(); renderDoc();
    window.scrollTo(0, 0);
  });
  const vh = p.viewportSize().height;
  const box = await micOf(0).boundingBox();
  ok(box && box.y >= 0 && box.y + box.height <= vh, `Fünf Bausteine im Protokoll: 🎤 am angehefteten Freitext ohne Scrollen sichtbar (y=${box && Math.round(box.y)})`);
  ok(box.width >= 44 && box.height >= 44, 'Trefffläche mindestens 44 px');
  // Knopf liegt im Feld und ueberdeckt weder Werkzeuge noch Text
  const geo = await p.evaluate(() => {
    const card = document.querySelector('.block-text');
    const r = (s) => card.querySelector(s).getBoundingClientRect();
    const ta = r('textarea'), mic = r('.mic'), tools = r('.block-tools');
    return { inside: mic.left >= ta.left && mic.right <= ta.right && mic.top >= ta.top && mic.bottom <= ta.bottom, belowTools: mic.top >= tools.bottom, padRight: parseFloat(getComputedStyle(card.querySelector('textarea')).paddingRight), micW: ta.right - mic.left };
  });
  ok(geo.inside && geo.belowTools, 'Knopf im Feld unter 📌 ⠿ ✕');
  ok(geo.padRight >= geo.micW, 'Text läuft nicht unter den Knopf');
  await p.screenshot({ path: t.out + '/31-diktat-knopf.png' });

  // --- Diktat starten: Ziel ist dieses Feld, Text kommt ans Ende (nicht vor den vorhandenen Text)
  await micOf(0).click();
  let s = await state();
  ok(s.listening && s.rec === 1 && s.target === (await p.evaluate(() => doc[0].id)), 'Antippen startet das Diktat in diesem Feld (Knopf rot)');
  ok(await p.textContent('.block-text.listening .interim') === '' && await p.isVisible('.block-text.listening .interim'), 'Unter dem Feld: Platz für das Zwischenergebnis („Ich höre zu …“)');
  await p.evaluate(() => __say('klagt über brustschmerzen punkt'));
  s = await state();
  ok(s.texts[0] === 'Pat. sitzend angetroffen. Klagt über brustschmerzen.', 'Diktat ans Ende des Freitexts, groß nach Satzende: ' + JSON.stringify(s.texts[0]));
  await p.evaluate(() => __say('seit zwei stunden', false));
  ok(await p.textContent('.block-text.listening .interim') === 'seit zwei stunden', 'Zwischenergebnis direkt unter dem Feld');
  await p.screenshot({ path: t.out + '/31-diktat-laeuft.png' });

  // Neuer Baustein waehrend des Diktats: Feld wird neu gezeichnet, Diktat bleibt dort
  await p.evaluate(() => addToDoc(TEMPLATES.find((x) => x.title.startsWith('A')), { quiet: true }));
  s = await state();
  ok(s.listening && s.rec === 1 && s.target === (await p.evaluate(() => doc[0].id)), 'Nach dem Neuzeichnen weiter rot markiert');
  await p.evaluate(() => __say('seit zwei stunden punkt'));
  s = await state();
  ok(s.texts[0] === 'Pat. sitzend angetroffen. Klagt über brustschmerzen. Seit zwei stunden.', 'Nach dem Neuzeichnen weiter am Ende angefügt: ' + JSON.stringify(s.texts[0]));

  // Im selben Feld erneut antippen: Diktat aus
  await micOf(0).click();
  s = await state();
  ok(!s.listening && s.rec === 0 && !s.target, 'Erneut antippen beendet das Diktat');
  ok(await p.evaluate(() => !__rec.running), 'Spracherkennung gestoppt');

  // --- Zweites Freitextfeld: Diktat wechselt dorthin
  await p.evaluate(() => { doc.push(textBlock('Keine Allergien bekannt.')); saveDoc(); renderDoc(); });
  ok(await p.locator('#docBlocks .block-text .mic').count() === 2, 'Jedes Freitextfeld hat einen eigenen Knopf');
  await micOf(0).click();
  await p.evaluate(() => { __recs = 0; });
  await micOf(1).click();
  s = await state();
  ok(s.listening && s.rec === 1 && s.target === (await p.evaluate(() => doc[doc.length - 1].id)), 'Knopf im anderen Feld: Diktat wechselt dorthin, nur dieser Knopf rot');
  ok(await p.evaluate(() => __recs === 0 && __rec.running), 'Dabei kein Neustart der Spracherkennung');
  await p.evaluate(() => __say('keine dauermedikation punkt'));
  s = await state();
  ok(s.texts[1] === 'Keine Allergien bekannt. Keine dauermedikation.', 'Text landet im zweiten Feld: ' + JSON.stringify(s.texts[1]));
  // Antippen eines anderen Felds lenkt das Diktat dorthin (wie bisher)
  await p.locator('#docBlocks .block-text textarea').first().focus();
  s = await state();
  ok(s.target === (await p.evaluate(() => doc[0].id)), 'Fokus in ein anderes Feld: rote Markierung wandert mit');

  // Feld mit laufendem Diktat entfernen: Diktat aus
  await p.evaluate(() => removeBlock(doc[0]));
  s = await state();
  ok(!s.listening && s.rec === 0, 'Feld entfernt: Diktat beendet');

  // --- Einsatz beenden beendet ein laufendes Diktat
  await micOf(0).click();
  ok((await state()).listening, 'Diktat läuft wieder');
  await p.click('#endBtn');
  await p.click('#dlg button[type=submit]');
  s = await state();
  ok(!s.listening && s.rec === 0 && s.texts.length === 1 && s.texts[0] === '', 'Einsatz beendet: Diktat aus, neues leeres Protokoll');

  // --- „＋ Taste“ nach dem Neuzeichnen: ans Ende statt an den Anfang
  await p.evaluate(() => { doc[0].text = 'RR 120/80'; saveDoc(); renderDoc(); activeBlockId = null; });
  await p.selectOption('#tokenSel', '{TAB}');
  ok((await state()).texts[0] === 'RR 120/80{TAB}', '＋ Taste fügt am Ende ein: ' + JSON.stringify((await state()).texts[0]));
}
