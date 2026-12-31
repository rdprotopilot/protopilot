// Infoseite website/ (protopilot.at): nur eigene Dateien, keine Skripte, kein seitlicher Ueberlauf,
// Ruhezustand ohne Bewegung, Ablauf beim Scrollen, Bausteine zum Antippen, dunkle Fotos, Unterseiten
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { serveStatic, ROOT, config } from '../lib/harness.mjs';

export const title = 'Infoseite protopilot.at (website/)';

const SITE = path.join(ROOT, 'website');
const local = (from, url) => path.join(SITE, url.startsWith('/') ? url : path.join(path.dirname(from), url)).split(/[?#]/)[0];

export default async function (t) {
  const ok = (c, m) => t.ok(c, m);

  // ---------- Dateien pruefen (ohne Browser) ----------
  const pages = fs.readdirSync(SITE).filter((f) => f.endsWith('.html'));
  const css = fs.readFileSync(path.join(SITE, 'style.css'), 'utf8');
  for (const f of pages) {
    const html = fs.readFileSync(path.join(SITE, f), 'utf8');
    ok(!/<script\b/i.test(html) && !/\son[a-z]+=/i.test(html), `${f}: kein Skript`);
    const res = [
      ...[...html.matchAll(/\s(?:src|srcset)="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(/\s+/)[0])),
      ...[...html.matchAll(/<link\b([^>]*)>/g)].filter((m) => !/rel="canonical"/.test(m[1])).map((m) => (m[1].match(/href="([^"]+)"/) || [])[1]).filter(Boolean),
    ];
    const fremd = res.filter((u) => /^(https?:)?\/\//.test(u));
    ok(fremd.length === 0, `${f}: nichts von fremden Servern ${fremd.join(' ')}`);
    const fehlt = res.filter((u) => !/^(https?:)?\/\//.test(u) && !fs.existsSync(local(f, u)));
    const seiten = [...html.matchAll(/<a\b[^>]*href="([^"#:]+\.html)"/g)].map((m) => m[1]).filter((u) => !fs.existsSync(local(f, u)));
    ok(fehlt.length === 0 && seiten.length === 0, `${f}: alle verlinkten Dateien vorhanden ${[...fehlt, ...seiten].join(' ')}`);
    const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    ok(imgs.every((i) => /\salt="[^"]+"/.test(i) && /\swidth="\d+"/.test(i) && /\sheight="\d+"/.test(i)), `${f}: ${imgs.length} Bilder mit alt, width und height`);
  }
  const urls = [...css.matchAll(/url\(\s*["']?([^"')]+)/g)].map((m) => m[1]);
  ok(!/@import/.test(css) && urls.every((u) => !/^(https?:)?\/\//.test(u) && fs.existsSync(local('style.css', u))), `style.css: nur eigene Dateien (${urls.join(', ')})`);
  const tool = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'infoseite-tipptext.mjs'), '--pruefen'], { encoding: 'utf8' });
  ok(tool.status === 0, `Getippter Text passt zu tools/infoseite-tipptext.mjs: ${tool.stdout.trim()}`);

  // ---------- Im Browser ----------
  const port = config.port + 2;
  const server = await serveStatic(SITE, { port });
  const base = `http://127.0.0.1:${port}`;
  const open = async (name, url, opts = {}) => {
    const ctx = await t.browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
    const p = await ctx.newPage();
    p.bad = [];
    p.on('pageerror', (e) => t.errors.push(`${name}: ${e.message}`));
    p.on('response', (r) => r.status() >= 400 && p.bad.push(`${r.status()} ${r.url()}`));
    p.on('requestfailed', (r) => p.bad.push(`Fehler ${r.url()}`));
    await p.goto(base + url);
    await p.evaluate(() => document.fonts.ready);
    p.ctx = ctx;
    return p;
  };
  const noOverflow = (p) => p.evaluate(() => { scrollTo(200, scrollY); const r = document.documentElement.scrollWidth <= innerWidth && scrollX === 0; scrollTo(0, scrollY); return r; });

  try {
    // Breiten: kein seitliches Scrollen, alle Dateien geladen, Schrift aus fonts/
    for (const width of [320, 390, 820, 1100, 1280]) {
      const p = await open(`Infoseite ${width}`, '/', { viewport: { width, height: 800 } });
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => requestAnimationFrame(r)); } });
      const font = await p.evaluate(() => document.fonts.check('700 16px "Schibsted Grotesk"') && [...document.fonts].some((f) => f.status === 'loaded'));
      ok(await noOverflow(p) && p.bad.length === 0 && font, `${width}px: kein seitlicher Überlauf, alles geladen, eigene Schrift ${p.bad.join(' ')}`);
      await p.ctx.close();
    }

    // Alte und neue Sprungadressen
    const p = await open('Anker', '/');
    const ids = ['inhalt', 'so-gehts', 'funktionen', 'stick', 'datenschutz', 'bezug', 'fragen'];
    const missing = await p.evaluate((ids) => ids.filter((i) => !document.getElementById(i)), ids);
    ok(missing.length === 0, `Sprungadressen vorhanden: ${ids.map((i) => '#' + i).join(' ')}`);
    const cap = await p.innerText('#bezug figcaption');
    ok(/Stick, Etui und Karte/.test(cap), `Set-Foto mit Bildunterschrift: „${cap}“`);

    // Bausteine zum Antippen: der Satz wechselt
    await p.click('label[for="atm3"]');
    await p.click('label[for="mb2"]');
    const satz = await p.innerText('.prev');
    ok(/Atmung Tachypnoe\. Maßnahmen: O2-Gabe\./.test(satz) && !/unauffällig|keine Interventionen/.test(satz), `Baustein zum Antippen: „${satz}“`);
    await p.keyboard.press('ArrowRight');
    ok(/assistierte Beatmung/.test(await p.innerText('.prev')), 'Auswahl auch mit der Tastatur');
    await p.ctx.close();

    // Ruhezustand ohne Bewegung: alle Schritte sichtbar, Text fertig, Handy verdeckt nichts
    for (const width of [390, 1280]) {
      const r = await open(`Ruhezustand ${width}`, '/', { viewport: { width, height: 800 }, reducedMotion: 'reduce' });
      await r.locator('.story').scrollIntoViewIfNeeded();
      const s = await r.evaluate(() => {
        const box = (q) => document.querySelector(q).getBoundingClientRect();
        const cut = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const chars = [...document.querySelectorAll('.tx .c')];
        return {
          steps: [...document.querySelectorAll('.step')].every((e) => getComputedStyle(e).opacity === '1' && e.getBoundingClientRect().height > 0),
          text: chars.length > 300 && chars.every((c) => parseFloat(getComputedStyle(c).fontSize) > 0),
          free: !cut(box('.cphone'), box('.tab')),
          inside: box('.cphone').bottom <= box('.story').bottom,
          story: Math.round(box('.story').height),
        };
      });
      ok(s.steps && s.text && s.free && s.inside, `${width}px ohne Bewegung: drei Schritte, fertiger Text, Handy neben dem Laptop (Abschnitt ${s.story}px hoch)`);
      await r.ctx.close();
    }

    // Mit Bewegung (Chromium): Szene bleibt stehen und spielt beim Scrollen ab
    const a = await open('Ablauf', '/', { viewport: { width: 1280, height: 800 } });
    const at = async (f) => {
      await a.evaluate((f) => { const s = document.querySelector('.story'); const top = s.getBoundingClientRect().top + scrollY; scrollTo(0, top + (s.offsetHeight - innerHeight) * f); }, f);
      await a.waitForTimeout(250);
      return a.evaluate(() => {
        const cs = (q) => getComputedStyle(document.querySelector(q));
        const chars = [...document.querySelectorAll('.tx .c')];
        const shown = chars.filter((c) => parseFloat(getComputedStyle(c).fontSize) > 0).length;
        const vis = [...document.querySelectorAll('.step')].map((e) => +getComputedStyle(e).opacity > .5);
        return { stage: Math.round(document.querySelector('.stage').getBoundingClientRect().top), plug: cs('.cstick').transform, phone: +cs('.cphone').opacity, shown, total: chars.length, step: vis.indexOf(true) + 1, steps: vis.filter(Boolean).length };
      });
    };
    const s05 = await at(.05), s22 = await at(.22), s50 = await at(.5), s99 = await at(.99);
    ok(s22.stage === 0 && s50.stage === 0, 'Szene bleibt beim Scrollen stehen');
    ok(s05.plug !== 'none' && s22.step === 1 && s22.steps === 1 && s22.plug === 'none' && s22.phone < .1 && s22.shown === 0, `Anfang: Schritt 1, Stick rutscht hinein, Handy noch nicht da, Text leer`);
    ok(s50.step === 2 && s50.phone > .9 && s50.shown === 0, `50 %: Schritt 2, Handy da`);
    ok(s99.step === 3 && s99.phone < .1 && s99.shown === s99.total, `Ende: Schritt 3, Handy weg, Text fertig (${s99.shown}/${s99.total} Zeichen)`);
    await a.ctx.close();

    // Dunkler Modus: dunkle Fassungen der Fotos und das helle Logo
    const d = await open('Dunkel', '/', { colorScheme: 'dark' });
    await d.evaluate(() => document.querySelector('#bezug').scrollIntoView());
    await d.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
    const srcs = await d.evaluate(() => [...document.images].map((i) => i.currentSrc.split('/').pop()));
    ok(srcs.some((s) => /^stick-dunkel-/.test(s)) && srcs.some((s) => /^set-dunkel-/.test(s)) && srcs.includes('logo-dunkel.svg'), `Dunkler Modus: ${srcs.join(', ')}`);
    await d.ctx.close();

    // Unterseiten
    for (const [url, name] of [['/impressum.html', 'Impressum'], ['/datenschutz.html', 'Datenschutz'], ['/404.html', '404']]) {
      const u = await open(name, url, { viewport: { width: 390, height: 800 } });
      const h1 = await u.innerText('h1');
      ok(await noOverflow(u) && u.bad.length === 0 && h1.length > 3, `${name}: lädt ohne Fehler, kein Überlauf („${h1}“) ${u.bad.join(' ')}`);
      await u.ctx.close();
    }
  } finally {
    server.close();
  }
}
