import path from 'node:path';
import { readFileSync } from 'node:fs';
import { newDevice, ROOT } from '../lib/harness.mjs';

export const title = 'Medikamentensuche: alle Varianten im Protokoll, Reihenfolge der Dosen, Suchfeld im Reiter Datenbank bleibt stehen';

export default async function (t) {
  const ok = (c, m) => t.ok(c, m);
  const p = await newDevice(t, { name: 'Medikamentensuche', context: { deviceScaleFactor: 2 } });
  // Mitgelieferte Startliste direkt in den Speicher der App, dazu eine angemeldete Cloud nachstellen
  const med = readFileSync(path.join(ROOT, 'data', 'medikamente-oesterreich.csv'), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).slice(1).filter(Boolean)
    .map((l, i) => { const [trade_name, ingredient = '', dose = ''] = l.split(';'); return { id: 'm' + i, trade_name, ingredient, dose, approved: true }; });
  const zahl = (wort) => med.filter((e) => `${e.trade_name} ${e.ingredient} ${e.dose}`.toLowerCase().includes(wort)).length;
  await p.evaluate((m) => {
    Object.assign(catalog, { med: m, available: true });
    Object.defineProperty(cloud, 'enabled', { get: () => true, configurable: true });
    cloud.account = { id: 'test', email: 'test@test.at' };
    doc = [moduleBlock({ title: 'SAMPLER', body: 'Dauermedikation: {{Dauermedikation:@med}}\nLetzte Mahlzeit: {{Mahlzeit?}}' })];
    renderDoc();
    cloud.render();
    catalog.render();
  }, med);

  // --- Protokoll: alle Treffer statt der ersten 8
  const field = p.locator('.block-mod [data-field=Dauermedikation]');
  const search = field.locator('input[type=search]');
  const items = field.locator('.sugg-item');
  const names = () => items.evaluateAll((n) => n.map((x) => x.querySelector('.grow').firstChild.textContent));
  await search.fill('concor');
  const concor = await names();
  ok(concor.length === zahl('concor') && concor.length > 8, `„concor“: alle ${concor.length} Varianten statt höchstens 8`);
  ok(concor.slice(0, 4).join('|') === 'Concor 1,25 mg|Concor 2,5 mg|Concor 5 mg|Concor 10 mg', 'Dosen aufsteigend: ' + concor.slice(0, 4).join(', '));
  ok(await field.locator(`text="${concor.length} Treffer"`).isVisible(), 'Anzahl der Treffer steht darüber');
  await p.setViewportSize({ width: 320, height: 640 });
  const hoehen = await items.evaluateAll((n) => n.map((x) => ({ zeile: x.clientHeight, text: x.querySelector('.grow').offsetHeight })));
  ok(hoehen.some((h) => h.text > 30) && hoehen.every((h) => h.zeile >= h.text + 16), 'Zweizeilige Treffer werden nicht gestaucht (320 px breit)');
  await p.setViewportSize({ width: 390, height: 844 });
  await search.fill('quetiapin');
  ok(await items.count() === zahl('quetiapin') && await items.count() > 40, `Suche nach Wirkstoff „quetiapin“: alle ${await items.count()} Treffer`);
  const box = await field.locator('.sugg-list').evaluate((n) => ({ sicht: n.clientHeight, ganz: n.scrollHeight }));
  ok(box.sicht <= 316 && box.ganz > box.sicht, `Liste scrollt in sich (${box.sicht} von ${box.ganz} px sichtbar)`);
  ok(await field.locator('.sugg-free').evaluate((n) => { const r = n.getBoundingClientRect(), l = n.parentNode.querySelector('.sugg-list').getBoundingClientRect(); return r.top >= l.bottom && r.top - l.bottom < 20; }), '„Als Freitext übernehmen“ bleibt direkt unter der Liste');
  await p.screenshot({ path: t.out + '/14-treffer.png' });
  const last = (await names()).at(-1);
  await items.last().click();
  ok(await field.locator('.chip.sel').first().textContent() === last + '✕' && await field.locator('.sugg-item').count() === 0, 'Letzter Treffer lässt sich antippen: ' + last);
  await search.fill('concor 5');
  await search.press('Enter');
  ok(await field.locator('.chip.sel').last().textContent() === 'Concor 5 mg✕', '„concor 5“ und Eingabetaste: übernimmt 5 mg, nicht 1,25 mg');
  await search.fill('concor');
  ok(!(await names()).includes('Concor 5 mg'), 'Bereits gewählte Variante wird nicht noch einmal angeboten');

  // Sehr kurze Suche: in Schritten, aber nichts geht verloren
  await search.fill('am');
  const alle = zahl('am');
  ok(await items.count() === 100, `„am“: zuerst 100 von ${alle} Treffern`);
  const more = field.locator('.sugg-list > .btn');
  ok(await more.textContent() === `Weitere anzeigen (${alle - 100})`, 'Schaltfläche nennt den Rest: ' + await more.textContent());
  await more.click();
  ok(await items.count() === 200, 'Weitere 100 Treffer angehängt');
  while (await more.count()) await more.click();
  ok(await items.count() === alle && new Set(await names()).size > 100, `Am Ende alle ${alle} Treffer, Schaltfläche verschwindet`);
  await search.fill('gibtesnicht');
  ok(await items.count() === 0 && await field.locator('.sugg-list').count() === 0 && await field.locator('text=als Freitext übernehmen').isVisible(), 'Ohne Treffer: nur Freitext');

  // --- Reiter Datenbank: Suchfeld bleibt beim Synchronisieren stehen
  await p.click('nav button[data-tab=db]');
  const db = p.locator('#dbBody input[type=search]');
  await db.click();
  await p.keyboard.type('bisoprolol');
  await p.keyboard.press('ArrowLeft');
  const state = () => p.evaluate(() => { const a = document.activeElement; return { feld: a.type, wert: a.value, cursor: a.selectionStart, karten: document.querySelectorAll('#dbBody .mod').length }; });
  const vorher = await state();
  await p.evaluate(() => { window.__feld = document.activeElement; catalog.med = [...catalog.med, { id: 'neu', trade_name: 'Neuprolol', ingredient: 'Bisoprolol', dose: '5 mg', approved: true }]; catalog.render(); });
  const nachher = await state();
  ok(nachher.feld === 'search' && nachher.wert === 'bisoprolol' && nachher.cursor === vorher.cursor && await p.evaluate(() => document.activeElement === __feld), 'Synchronisation: Suchfeld, Text und Cursor bleiben (Tastatur bleibt offen)');
  ok(nachher.karten === vorher.karten + 1 && await p.isVisible('#dbBody .mod:has-text("Neuprolol")'), 'Neue Einträge erscheinen trotzdem in der Liste');
  ok((await p.textContent('#dbBody')).includes(`${med.length + 1} freigegeben`), 'Anzahl der Einträge aktualisiert');
  await db.fill('');
  ok(await p.locator('#dbBody .mod').count() === 200, 'Ohne Suche: zuerst 200 Einträge');
  await p.click('#dbBody >> text=Weitere anzeigen');
  ok(await p.locator('#dbBody .mod').count() === 400, '„Weitere anzeigen“ zeigt 200 mehr');
  await p.evaluate(() => catalog.render());
  ok(await p.locator('#dbBody .mod').count() === 400, 'Synchronisation klappt die Liste nicht wieder ein');
  await db.fill('concor');
  await p.click('#dbTabs button[data-kind=dx]');
  ok(await p.inputValue('#dbBody input[type=search]') === '' && await p.locator('#dbBody input[type=search]').count() === 1, 'Anderer Reiter: leeres Suchfeld');
  await p.click('#dbTabs button[data-kind=med]');
  ok(await p.inputValue('#dbBody input[type=search]') === '' && await p.locator('#dbBody .mod').count() === 200, 'Zurück bei den Medikamenten: Suche leer, wieder 200 Einträge');
}
