// Erzeugt den getippten Text im Laptop der Infoseite (website/index.html, Abschnitt "So geht's").
// Jedes Zeichen wird ein <span class="c" style="--i:N">, jeder Absatz ein <div class="tp"> mit
// erstem (--s) und letztem Zeichen (--e). style.css blendet die Zeichen ueber --p nacheinander ein.
//
// Text unten aendern, dann:  node tools/infoseite-tipptext.mjs
// Pruefen ohne Schreiben:     node tools/infoseite-tipptext.mjs --pruefen   (Exit-Code 1, wenn veraltet)
//
// Der Text stammt aus den Bausteinen A und B (docs/BAUSTEINE.md). Laenge ab etwa 400 Zeichen pruefen:
// Er muss in das Feld "Befund" passen (Handy und Desktop).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TEXT = [
  'Pat. sitzend im Wohnzimmer angetroffen, ansprechbar.',
  'A – Atemwege: frei und sicher, keine Rötung oder Schwellung, Atmung vorhanden. Maßnahmen: keine Interventionen notwendig.',
  'B – Belüftung: Atmung unauffällig, keine Zyanose, AF 14/min, Atemtiefe normal, SpO2 97 %, kein Einsatz der Atemhilfsmuskulatur, Brustkorbhebung: seitengleich. Maßnahmen: keine Interventionen notwendig.',
];

const START = '<!-- TIPPTEXT: erzeugt mit "node tools/infoseite-tipptext.mjs", Text dort aendern -->';
const ENDE = '<!-- /TIPPTEXT -->';
const esc = (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c);

export function tipptext(text = TEXT) {
  let i = 0;
  const paras = text.map((t, k) => {
    const s = i;
    const chars = [...t].map((ch) => `<span class="c" style="--i:${i++}">${esc(ch)}</span>`).join('');
    // letzter Absatz: Schreibmarke bleibt am Ende stehen
    const e = k === text.length - 1 ? 1000000 : i - 1;
    return `<div class="tp" style="--s:${s};--e:${e}">${chars}<i class="k"></i></div>`;
  });
  return `<div class="tx" style="--n:${i}">${paras.join('')}</div>`;
}

export const INDEX = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'website', 'index.html');

export function einsetzen(html) {
  const a = html.indexOf(START), b = html.indexOf(ENDE);
  if (a < 0 || b < a) throw new Error('Marken TIPPTEXT fehlen in website/index.html');
  return html.slice(0, a + START.length) + '\n' + tipptext() + '\n' + html.slice(b);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const html = fs.readFileSync(INDEX, 'utf8');
  const neu = einsetzen(html);
  if (process.argv.includes('--pruefen')) {
    console.log(neu === html ? 'Tipptext ist aktuell.' : 'Tipptext ist veraltet: node tools/infoseite-tipptext.mjs ausfuehren.');
    process.exit(neu === html ? 0 : 1);
  }
  fs.writeFileSync(INDEX, neu);
  console.log('Tipptext eingesetzt:', [...TEXT.join('')].length, 'Zeichen');
}
