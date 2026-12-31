// Zeitangabe bei Krankheiten: 🕑-Knopf neben jeder gewaehlten Krankheit, Fenster "Wann?"
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { newDevice, ROOT } from '../lib/harness.mjs';

export const title = 'Krankheiten: Zeitangabe „seit …“ oder Zeitpunkt (🕑-Knopf)';

export default async function (t) {
  const ok = (c, m) => t.ok(c, m);
  const p = await newDevice(t, { name: 'Zeitangabe', context: { deviceScaleFactor: 2 } });
  // Mitgelieferte Startliste der Krankheiten direkt in den Speicher der App
  const dx = readFileSync(path.join(ROOT, 'data', 'krankheiten-volkskrankheiten.csv'), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).slice(1).filter(Boolean)
    .map((l, i) => { const [name, abbreviation = ''] = l.split(';'); return { id: 'd' + i, name, abbreviation, approved: true }; });
  await p.evaluate((d) => {
    Object.assign(catalog, { dx: d, available: true });
    doc = [moduleBlock({ title: 'P – Vorerkrankungen', body: 'P – Vorerkrankungen: {{Vorerkrankungen:@dx}}, Dauermedikation: {{Medikation?:@med}}.' })];
    renderDoc();
  }, dx);

  const field = p.locator('.block-mod [data-field=Vorerkrankungen]');
  const search = field.locator('input[type=search]');
  const values = () => p.evaluate(() => doc[0].values.Vorerkrankungen);
  const text = () => p.evaluate(() => docText());
  const clock = (name) => field.locator(`button[aria-label="Zeitangabe zu ${name}"]`);
  const dlg = p.locator('#dlg');
  const isOpen = () => dlg.evaluate((d) => d.open);
  const pick = async (q, name) => { await search.fill(q); await field.locator('.sugg-item', { hasText: name }).first().click(); };

  ok(await field.locator('.chip.when').count() === 0, 'Ohne gewählte Krankheit kein 🕑-Knopf (auch nicht bei „keine“/„unbekannt“)');

  // --- Krankheit waehlen: daneben der Knopf, bei Medikamenten nicht
  await pick('Arterielle Hyp', 'Arterielle Hypertonie');
  ok(await clock('Arterielle Hypertonie').isVisible(), 'Neben der gewählten Krankheit steht der 🕑-Knopf');
  const med = p.locator('.block-mod [data-field=Medikation] input[type=search]');
  await med.fill('Concor 5 mg');
  await med.press('Enter');
  ok(await p.locator('.block-mod [data-field=Medikation] .chip.sel').count() === 1 && await p.locator('.block-mod [data-field=Medikation] .chip.when').count() === 0, 'Bei Medikamenten gibt es keinen 🕑-Knopf');

  // --- "seit" (Vorauswahl) + Jahr
  await clock('Arterielle Hypertonie').click();
  ok(await isOpen() && (await dlg.locator('h3').textContent()) === 'Wann? – Arterielle Hypertonie', 'Fenster „Wann? – Arterielle Hypertonie“');
  ok(await dlg.locator('.chip.sel').allTextContents().then((x) => x.join('|')) === 'seit', '„seit“ ist vorausgewählt, kein Monat');
  ok(await dlg.locator('button:has-text("Zeitangabe entfernen")').count() === 0, 'Ohne Zeitangabe kein „Zeitangabe entfernen“');
  await dlg.locator('input[inputmode=numeric]').fill('2015');
  await p.screenshot({ path: t.out + '/15-zeitangabe-fenster.png' });
  await dlg.locator('button:has-text("Übernehmen")').click();
  ok(!(await isOpen()) && JSON.stringify(await values()) === JSON.stringify(['Arterielle Hypertonie (seit 2015)']), 'Übernommen: „Arterielle Hypertonie (seit 2015)“');
  ok(await clock('Arterielle Hypertonie').isVisible() && await field.locator('.chip.sel', { hasText: 'Arterielle Hypertonie (seit 2015)' }).count() === 1, 'Knopf zeigt die Zeitangabe, 🕑 bleibt daneben');

  // --- Zeitpunkt mit Monat
  await pick('Myokard', 'Zustand nach Myokardinfarkt');
  await clock('Zustand nach Myokardinfarkt').click();
  await dlg.locator('.chip:has-text("Zeitpunkt")').click();
  await dlg.locator('input[inputmode=numeric]').fill('2019');
  await dlg.locator('.chip:has-text("Mär")').click();
  await dlg.locator('button:has-text("Übernehmen")').click();
  ok((await values())[1] === 'Zustand nach Myokardinfarkt (03/2019)', 'Zeitpunkt mit Monat: „Zustand nach Myokardinfarkt (03/2019)“');
  ok(await text() === 'P – Vorerkrankungen: Arterielle Hypertonie (seit 2015), Zustand nach Myokardinfarkt (03/2019), Dauermedikation: Concor 5 mg.', 'Protokolltext: ' + await text());

  // --- ungueltiges Jahr: Fenster bleibt offen, nichts geaendert
  await clock('Zustand nach Myokardinfarkt').click();
  ok(await dlg.locator('input[inputmode=numeric]').inputValue() === '2019' && await dlg.locator('.chip.sel').allTextContents().then((x) => x.join('|')) === 'Zeitpunkt|Mär', 'Beim erneuten Öffnen ist die Angabe vorausgefüllt (Zeitpunkt, März, 2019)');
  await dlg.locator('input[inputmode=numeric]').fill('1850');
  await dlg.locator('button:has-text("Übernehmen")').click();
  ok(await isOpen() && await p.locator('text=Bitte ein Jahr zwischen 1900').count() > 0, 'Jahr 1850: Hinweis, Fenster bleibt offen');
  await dlg.locator('button:has-text("Abbrechen")').click();
  ok((await values())[1] === 'Zustand nach Myokardinfarkt (03/2019)', 'Abbrechen ändert nichts');

  // --- Freitext hat Vorrang vor Jahr/Monat, Klammern werden entfernt
  await clock('Arterielle Hypertonie').click();
  await dlg.locator('input[inputmode=numeric]').fill('2010');
  await dlg.locator('input[placeholder^="z. B. seit 3 Jahren"]').fill('seit (mind.) 3 Jahren');
  await dlg.locator('button:has-text("Übernehmen")').click();
  ok((await values())[0] === 'Arterielle Hypertonie (seit mind. 3 Jahren)', 'Freitext gilt statt Jahr: „(seit mind. 3 Jahren)“');
  await clock('Arterielle Hypertonie').click();
  ok(await dlg.locator('input[placeholder^="z. B. seit 3 Jahren"]').inputValue() === 'seit mind. 3 Jahren' && await dlg.locator('input[inputmode=numeric]').inputValue() === '', 'Freitext wird beim Öffnen im freien Feld vorausgefüllt');

  // --- Zeitangabe entfernen
  await dlg.locator('button:has-text("Zeitangabe entfernen")').click();
  ok(!(await isOpen()) && (await values())[0] === 'Arterielle Hypertonie', '„Zeitangabe entfernen“: wieder nur „Arterielle Hypertonie“');

  // --- Bereits gewaehlte Krankheit mit Zeitangabe: kein Doppel, Zeitangabe bleibt
  await clock('Zustand nach Myokardinfarkt').click();
  await dlg.locator('button:has-text("Übernehmen")').click();
  await search.fill('Zustand nach Myokardinfarkt');
  ok(await field.locator('.sugg-item', { hasText: /^Zustand nach Myokardinfarkt/ }).count() === 0, 'Gewählte Krankheit mit Zeitangabe erscheint nicht mehr in den Vorschlägen');
  await field.locator('button:has-text("als Freitext übernehmen")').click();
  ok(JSON.stringify(await values()) === JSON.stringify(['Arterielle Hypertonie', 'Zustand nach Myokardinfarkt (03/2019)']), 'Noch einmal als Freitext: kein Doppel, Zeitangabe bleibt');

  // --- Antippen der Krankheit entfernt sie weiterhin
  await field.locator('.chip.sel', { hasText: 'Zustand nach Myokardinfarkt (03/2019)' }).click();
  ok(JSON.stringify(await values()) === JSON.stringify(['Arterielle Hypertonie']) && await clock('Zustand nach Myokardinfarkt').count() === 0, 'Antippen der Krankheit entfernt sie samt 🕑-Knopf');

  // --- Monat abwaehlen, "seit" mit Monat, Zeitpunkt ohne Monat
  await clock('Arterielle Hypertonie').click();
  await dlg.locator('.chip:has-text("Mai")').click();
  await dlg.locator('.chip:has-text("Mai")').click();
  ok(await dlg.locator('.chip.sel').allTextContents().then((x) => x.join('|')) === 'seit', 'Monat lässt sich wieder abwählen');
  await dlg.locator('.chip:has-text("Mai")').click();
  await dlg.locator('input[inputmode=numeric]').fill('2015');
  await dlg.locator('button:has-text("Übernehmen")').click();
  ok((await values())[0] === 'Arterielle Hypertonie (seit 05/2015)', '„seit“ mit Monat: „(seit 05/2015)“');
  await clock('Arterielle Hypertonie').click();
  await dlg.locator('.chip:has-text("Zeitpunkt")').click();
  await dlg.locator('.chip:has-text("Mai")').click();
  await dlg.locator('input[inputmode=numeric]').fill('2019');
  await dlg.locator('button:has-text("Übernehmen")').click();
  ok((await values())[0] === 'Arterielle Hypertonie (2019)', 'Zeitpunkt ohne Monat: „(2019)“');

  // --- Uebernehmen ohne Eingabe: keine Zeitangabe
  await pick('Diabetes mellitus Typ 2', 'Diabetes mellitus Typ 2');
  await clock('Diabetes mellitus Typ 2').click();
  await dlg.locator('button:has-text("Übernehmen")').click();
  ok(!(await isOpen()) && (await values())[1] === 'Diabetes mellitus Typ 2', 'Übernehmen ohne Eingabe: keine Zeitangabe');
  await p.screenshot({ path: t.out + '/15-zeitangabe-karte.png' });
}
