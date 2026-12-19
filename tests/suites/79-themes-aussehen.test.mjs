// Aussehen aller Themes ohne Datenbank: hell und dunkel, Kontraste, Groessen, Vorschau, Browser-Leiste.
// Prueft jedes Theme aus THEMES, also auch kuenftige. Screenshots der Schlicht-Themes in tests/test-output/.
import { newDevice } from '../lib/harness.mjs';

export const title = 'Themes: hell und dunkel, Kontraste, Treffflächen, Vorschau; Schlicht Türkis und Schlicht Schwarz';

export default async function (t) {
  const ok = (c, m) => t.ok(c, m);
  const p = await newDevice(t, { name: 'Themes' });
  // Ohne Konto: Freigabe so, als haette app_info alle Themes fuer alle freigegeben
  await p.evaluate(() => { cloud.info = { ...cloud.info, themes: THEMES.map((x) => x.id) }; themes.refresh(); });
  const list = await p.evaluate(() => THEMES.map(({ id, name, color, dark }) => ({ id, name, color, dark })));
  ok(list.every((x) => /^[a-z0-9-]{1,40}$/.test(x.id)) && new Set(list.map((x) => x.id)).size === list.length,
    'IDs gültig und eindeutig: ' + list.map((x) => x.id).join(', '));
  ok(list.some((x) => x.id === 'schlicht-tuerkis') && list.some((x) => x.id === 'schlicht-schwarz'), 'Schlicht Türkis und Schlicht Schwarz vorhanden');

  // Farben und Masse im gewaehlten Theme und Modus (mode: 'light' | 'dark')
  const look = (skin, mode) => p.evaluate(([skin, mode]) => {
    settings.theme = mode; settings.skin = skin; applyTheme(); renderSettings();
    const cs = getComputedStyle(document.documentElement);
    const probe = el('span', {});
    document.body.append(probe);
    // Farbe als [r, g, b, a] (0-255, a 0-1); Variablen koennen Hex, rgb() oder rgba() sein
    const rgba = (name) => {
      probe.style.color = ''; probe.style.color = cs.getPropertyValue(name).trim();
      const m = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number);
      return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1];
    };
    const over = (top, bottom) => top.slice(0, 3).map((c, i) => c * top[3] + bottom[i] * (1 - top[3])).concat(1);
    const lum = (c) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return Math.round((x + 0.05) / (y + 0.05) * 100) / 100; };
    const bg = over(rgba('--bg'), [255, 255, 255, 1]);
    const surface = over(rgba('--surface'), bg);
    const surface2 = over(rgba('--surface-2'), surface);
    const accent = over(rgba('--accent'), surface);
    const contrast = {
      'Text auf Fläche': ratio(over(rgba('--text'), surface), surface),
      'Grauer Text auf Fläche': ratio(over(rgba('--muted'), surface), surface),
      'Grauer Text auf grauer Fläche': ratio(over(rgba('--muted'), surface2), surface2),
      'Akzentfarbe als Text': ratio(accent, surface),
      'Schrift auf Akzentfarbe': ratio(over(rgba('--accent-text'), accent), accent),
      'Rot als Text': ratio(over(rgba('--danger'), surface), surface),
    };
    // Aufgeklappte Auswahlliste wie in Chrome/Edge unter Windows: Hintergrund des Feldes mit Weiss
    // gemischt, darueber der Hintergrund des Eintrags (war weisse Schrift auf weiss, Version 0.51)
    const parse = (str) => { const m = str.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1]; };
    const opt = getComputedStyle(document.querySelector('#theme option')), selCs = getComputedStyle(document.querySelector('#theme'));
    const popup = over(parse(opt.backgroundColor), over(parse(selCs.backgroundColor), [255, 255, 255, 1]));
    contrast['Aufgeklappte Auswahlliste'] = ratio(over(parse(opt.color), popup), popup);
    // Treffflaechen und gewaehlte Chips (Testelemente, danach wieder entfernt)
    const box = el('div', { class: 'card pad' },
      el('button', { type: 'button', class: 'btn' }, 'Knopf'),
      el('button', { type: 'button', class: 'btn small' }, 'Klein'),
      el('button', { type: 'button', class: 'chip' }, 'Chip'),
      el('button', { type: 'button', class: 'chip sel' }, 'Gewählt'));
    document.querySelector('main').append(box);
    const [btn, small, chip, sel] = box.children;
    const selBg = getComputedStyle(sel).backgroundColor;
    probe.style.color = cs.getPropertyValue('--accent').trim();
    const sizes = { btn: btn.offsetHeight, small: small.offsetHeight, chip: chip.offsetHeight, nav: document.querySelector('nav button').offsetHeight };
    const res = {
      skin: document.documentElement.dataset.skin || '',
      meta: document.querySelector('meta[name=theme-color]').content,
      vars: ['--bg', '--surface', '--surface-2', '--text', '--accent', '--border'].map((n) => cs.getPropertyValue(n).trim()).join(' '),
      contrast, sizes,
      selIsAccent: selBg === getComputedStyle(probe).color,
      blur: ['header', 'nav', '.card'].map((s) => getComputedStyle(document.querySelector(s)).backdropFilter).filter((x) => x && x !== 'none').length,
    };
    box.remove(); probe.remove();
    return res;
  }, [skin, mode]);

  const std = { light: await look('', 'light'), dark: await look('', 'dark') };
  ok(std.light.vars !== std.dark.vars, 'Standard: hell und dunkel unterscheiden sich');

  for (const th of list) {
    for (const mode of ['light', 'dark']) {
      const r = await look(th.id, mode);
      const label = `${th.name} ${mode === 'light' ? 'hell' : 'dunkel'}`;
      ok(r.skin === th.id, `${label}: angewendet`);
      ok(r.vars !== std[mode].vars, `${label}: eigene Farben (Block in themes.css)`);
      ok(r.meta === (mode === 'light' ? th.color : th.dark), `${label}: Browser-Leiste ${r.meta}`);
      const low = Object.entries(r.contrast).filter(([k, v]) => v < (k === 'Text auf Fläche' ? 7 : 4.5));
      ok(!low.length, `${label}: Kontraste reichen (Text ab 7:1, sonst ab 4,5:1)` + (low.length ? ' – zu schwach: ' + JSON.stringify(Object.fromEntries(low)) : ''));
      ok(r.sizes.btn >= 44 && r.sizes.small >= 36 && r.sizes.chip >= 36 && r.sizes.nav >= 48, `${label}: Treffflächen groß genug ${JSON.stringify(r.sizes)}`);
      ok(r.selIsAccent, `${label}: gewählter Chip in der Akzentfarbe`);
      if (th.id.startsWith('schlicht-')) ok(r.blur === 0, `${label}: keine Unschärfe-Effekte (iPad)`);
    }
    const dark = await look(th.id, 'dark'), light = await look(th.id, 'light');
    ok(dark.vars !== light.vars, `${th.name}: eigener dunkler Modus`);
  }

  // Vorschau in der Administration: jedes Theme hat eine eigene Vorschau
  const previews = await p.evaluate(() => THEMES.map((x) => {
    const box = el('div', { class: 'skin-preview', 'data-preview': x.id }, el('i'), el('i'), el('i'));
    document.querySelector('main').append(box);
    const cs = getComputedStyle(box), btn = getComputedStyle(box.children[1]);
    const filled = (s) => s.backgroundImage !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor);
    const r = { id: x.id, ok: filled(cs) && filled(btn) && box.children[1].offsetWidth > 0 };
    box.remove();
    return r;
  }));
  ok(previews.every((x) => x.ok), 'Vorschau für jedes Theme: ' + JSON.stringify(previews));

  // Schlicht: Unterschied der Varianten nur in der Akzentfarbe
  const tu = await look('schlicht-tuerkis', 'light'), sw = await look('schlicht-schwarz', 'light');
  const base = (r) => r.vars.split(' ').filter((_, i) => i !== 4).join(' ');
  ok(base(tu) === base(sw) && tu.vars !== sw.vars, 'Schlicht Türkis und Schwarz: gleiche Flächen, andere Akzentfarbe');

  // Dialog ohne Unschaerfe und fast deckend (iPad: sonst verrutscht der Cursor bei offener Tastatur)
  for (const id of ['schlicht-tuerkis', 'schlicht-schwarz']) {
    await look(id, 'light');
    await p.evaluate(() => openDialog('Krankheit hinzufügen', [field('Name', el('input', { type: 'text', name: 'n', value: 'Hyperurikämie' })), field('Beschreibung', el('textarea', { name: 'b' }, 'Krankhaft erhöhter Harnsäurespiegel'))], { onSave: () => {} }));
    await p.focus('#dlg input[name=n]');
    // Ring wird eingeblendet (Uebergang .15 s)
    await p.waitForFunction(() => getComputedStyle(document.querySelector('#dlg input[name=n]')).boxShadow.includes('3px'), null, { timeout: 2000 }).catch(() => {});
    const dlg = await p.evaluate(() => {
      const d = document.querySelector('#dlg');
      const bf = (n) => getComputedStyle(n).backdropFilter;
      const alpha = Number((getComputedStyle(d).backgroundColor.match(/[\d.]+(?=\))/) || ['1'])[0]);
      const input = getComputedStyle(d.querySelector('input[name=n]'));
      return { dialog: bf(d), inner: [...d.querySelectorAll('*')].map(bf).filter((x) => x && x !== 'none').length, alpha, ring: input.boxShadow };
    });
    ok((dlg.dialog === 'none' || !dlg.dialog) && dlg.inner === 0 && dlg.alpha >= 0.95, `${id}: Dialog deckend, ohne Unschärfe ${JSON.stringify({ ...dlg, ring: undefined })}`);
    ok(/rgba?\(/.test(dlg.ring) && dlg.ring.includes('3px'), `${id}: Fokusring am Eingabefeld (${dlg.ring})`);
    await p.screenshot({ path: `${t.out}/79-${id}-dialog.png` });
    await p.click('#dlg >> text=Abbrechen');
  }

  // Screenshots: Schreiben, Bausteine, Einstellungen, jeweils hell und dunkel
  for (const id of ['schlicht-tuerkis', 'schlicht-schwarz']) {
    for (const mode of ['light', 'dark']) {
      await look(id, mode);
      await p.click('nav button[data-tab=write]');
      await p.evaluate(() => {
        document.querySelectorAll('#docBlocks .block-mod').forEach((b) => b.querySelector('.block-head button[title*="ntfernen"], .block-head button[aria-label*="ntfernen"]')?.click());
        const ta = document.querySelector('.doc-text'); ta.value = 'Pat. sitzend im Wohnzimmer angetroffen, ansprechbar.'; ta.dispatchEvent(new Event('input', { bubbles: true }));
        if (!document.querySelector('#docBlocks .block-mod')) TEMPLATES.filter((x) => /^[AB] – /.test(x.title)).forEach((m) => addToDoc(m, { quiet: true }));
      });
      await p.waitForFunction(() => !document.querySelector('#toast.show'), null, { timeout: 8000 });
      const m = mode === 'light' ? 'hell' : 'dunkel';
      await p.screenshot({ path: `${t.out}/79-${id}-schreiben-${m}.png` });
      await p.click('nav button[data-tab=modules]');
      await p.screenshot({ path: `${t.out}/79-${id}-bausteine-${m}.png` });
      await p.click('nav button[data-tab=settings]');
      await p.evaluate(() => document.querySelector('#skinField').scrollIntoView({ block: 'center' }));
      await p.screenshot({ path: `${t.out}/79-${id}-einstellungen-${m}.png` });
    }
  }
  // Auswahl in den Einstellungen
  await p.click('nav button[data-tab=settings]');
  const opts = await p.$$eval('#skin option', (o) => o.map((x) => x.textContent));
  ok(opts.includes('Schlicht Türkis') && opts.includes('Schlicht Schwarz'), 'Einstellungen: ' + opts.join(', '));
  await p.selectOption('#skin', 'schlicht-tuerkis');
  ok((await p.textContent('#skinHelp')).includes('shadcn/ui'), 'Beschreibung unter der Auswahl');
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('dokustick.settings')).skin) === 'schlicht-tuerkis', 'Auswahl bleibt auf dem Gerät gespeichert');
  await p.ctx.close();
}
