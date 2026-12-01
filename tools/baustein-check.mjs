#!/usr/bin/env node
// Prueft Bausteine mit dem echten App-Code (webapp/compose.js und webapp/app.js),
// ohne Browser und ohne Datenbank. Zeigt die Felder und den getippten Text in
// mehreren Faellen und meldet Reste wie "Lagerung: ." oder doppelte Leerzeichen.
//
//   node tools/baustein-check.mjs "Text mit {{Feld}}"           Text direkt
//   node tools/baustein-check.mjs --datei baustein.txt         Text aus einer Datei
//   node tools/baustein-check.mjs --werte '{"AF":"18"}' "..."  zusaetzlich mit eigenen Werten
//   node tools/baustein-check.mjs --json bausteine.json        mehrere Bausteine (siehe unten)
//   node tools/baustein-check.mjs --vorlagen                   alle eingebauten Vorlagen (TEMPLATES)
//   node tools/baustein-check.mjs --doku bausteine.json        Markdown fuer docs/BAUSTEINE.md, Abschnitt 8.1
//   Zusatz --maschinell: Ergebnis als JSON statt als Text
//
// --json/--doku lesen: eine Liste [{ id?, kind?, title?, category?, body, werte? }]
// (z.B. die Zeilen aus der Abfrage in docs/BAUSTEINE.md), eine ProtoPilot-Sicherung
// ({ app: 'dokustick', items: [...] }) oder [[body, werte|null], ...].
// Eintraege mit kind 'protocol' werden bei --json uebersprungen.
//
// Faelle je Baustein:
//   Vorauswahl  wie nach dem Einfuegen; Pflichtfelder ohne Vorauswahl mit Beispielwert
//   Minimal     alle optionalen Felder leer (auch abgewaehlte Vorauswahl), Pflichtfelder wie oben
//   Alles       jedes Feld ausgefuellt (Vorauswahl bzw. erste Option bzw. Beispielwert)
//   Werte       nur mit --werte bzw. "werte" in der JSON-Datei
//
// Exit-Code 1, wenn ein Fehler gefunden wurde.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MARKER = '/* ================= Protokoll (Schreiben)';

// Reine Funktionen der App laden (Feld-Syntax, fillTemplate, Zeichen fuer den Dongle)
export function loadApp() {
  const compose = fs.readFileSync(path.join(ROOT, 'webapp/compose.js'), 'utf8');
  const cut = compose.indexOf(MARKER);
  if (cut < 0) throw new Error(`webapp/compose.js: Markierung "${MARKER}" nicht gefunden – tools/baustein-check.mjs anpassen.`);
  const app = fs.readFileSync(path.join(ROOT, 'webapp/app.js'), 'utf8');
  const consts = ['TOKEN_RE', 'NORMALIZE', 'SUPPORTED'].map((n) => {
    const m = app.match(new RegExp(`^const ${n} = .*;$`, 'm'));
    if (!m) throw new Error(`webapp/app.js: "const ${n} = ...;" nicht gefunden – tools/baustein-check.mjs anpassen.`);
    return m[0];
  });
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(`${consts.join('\n')}\n${compose.slice(0, cut)}
globalThis.api = { FIELD_RE, parseField, formFields, initialValues, fillTemplate, isListField, TEMPLATES, TOKEN_RE, NORMALIZE, SUPPORTED };`, ctx);
  return ctx.api;
}

const A = loadApp();
const TYPE = { single: 'Auswahl', multi: 'Mehrfach', text: 'Text', number: 'Zahl', med: '@med', dx: '@dx', sum: 'Summe', al1: '@al1', al2: '@al2', kb1: '@kb1', kb2: '@kb2' };

// Reste im getippten Text, die auf ein falsch gebautes Feld hindeuten
const RESTE = [
  [/[:,] *[.,;](?=\s|$)/, 'Satzzeichen ohne Inhalt (z. B. „Lagerung: .“)'],
  [/ \.(?=\s|$)/, 'Leerzeichen vor dem Punkt (z. B. „Pat. .“)'],
  [/[^\n ] {2,}\S/, 'doppeltes Leerzeichen'],
  [/: +$/m, 'Beschriftung ohne Wert am Zeilenende'],
  [/\{\{|\}\}/, 'nicht erkanntes Feld ({{ oder }} im Text)'],
  [/^[\s,.:;]/, 'Text beginnt mit Satzzeichen oder Leerzeichen'],
  [/[,:;] *$/, 'Text endet mit Komma oder Doppelpunkt'],
];

const md5 = (s) => crypto.createHash('md5').update(s, 'utf8').digest('hex');
const sample = (f) => {
  if (f.type === 'single') return f.defaults[0] || f.options[0] || 'Beispiel';
  if (f.type === 'multi') return f.defaults.length ? [...f.defaults] : [f.options[0] || 'Beispiel'];
  if (f.type === 'number') return '1';
  if (f.type === 'sum') return '';
  return A.isListField(f) ? ['Beispiel'] : 'Beispiel';
};
const empty = (f) => (A.isListField(f) ? [] : '');
const isEmpty = (v) => (Array.isArray(v) ? !v.length : !String(v || '').trim());

function check(body, { title = '', werte = null } = {}) {
  const fields = A.formFields(body);
  const fehler = [], hinweise = [];

  // Gleicher Name mit anderer Definition: die App nimmt nur die erste
  const seen = new Map();
  for (const m of body.matchAll(A.FIELD_RE)) {
    const f = A.parseField(m[1], m[2]);
    const def = JSON.stringify([f.type, f.options, f.defaults, f.optional]);
    if (seen.has(f.name) && seen.get(f.name) !== def) fehler.push(`Feld „${f.name}“ kommt mehrfach mit unterschiedlicher Definition vor (die App nutzt nur die erste).`);
    seen.set(f.name, def);
  }
  for (const f of fields) {
    const dup = f.options.filter((o, i) => f.options.indexOf(o) !== i);
    if (dup.length) hinweise.push(`Feld „${f.name}“: Option doppelt: ${[...new Set(dup)].join(', ')}`);
  }

  // Zeichen wie in app.js (normalize + unsupportedChars)
  if (/\r/.test(body)) hinweise.push('Windows-Zeilenenden (\\r\\n): die App gleicht sie aus, besser nur \\n.');
  const ersetzt = [...new Set([...body].filter((c) => A.NORMALIZE[c] != null))];
  if (ersetzt.length) hinweise.push('Wird beim Tippen ersetzt: ' + ersetzt.map((c) => (A.NORMALIZE[c] ? `${c} → ${A.NORMALIZE[c]}` : `${c} entfällt`)).join(', '));
  const norm = [...body.replace(/\r\n?/g, '\n')].map((c) => A.NORMALIZE[c] ?? c).join('').replace(A.TOKEN_RE, '');
  const fehlt = [...new Set([...norm].filter((c) => { const n = c.codePointAt(0); return !((n >= 0x20 && n <= 0x7e) || A.SUPPORTED.has(c)); }))];
  if (fehlt.length) hinweise.push('Kann der Dongle nicht tippen (fällt weg): ' + fehlt.join(' '));

  // Faelle
  const base = A.initialValues(body);
  const vorauswahl = Object.fromEntries(fields.map((f) => [f.name, !f.optional && isEmpty(base[f.name]) ? sample(f) : base[f.name]]));
  const minimal = Object.fromEntries(fields.map((f) => [f.name, f.optional ? empty(f) : vorauswahl[f.name]]));
  const alles = Object.fromEntries(fields.map((f) => [f.name, sample(f)]));
  const faelle = { Vorauswahl: vorauswahl, Minimal: minimal, Alles: alles };
  if (werte) faelle.Werte = { ...base, ...werte };
  const texte = {};
  for (const [fall, v] of Object.entries(faelle)) {
    const out = A.fillTemplate(body, v);
    texte[fall] = out;
    if (!out) continue;
    for (const [re, was] of RESTE) {
      const m = out.match(re);
      if (m) fehler.push(`${fall}: ${was} bei „${out.slice(Math.max(0, m.index - 20), m.index + m[0].length + 10).replace(/\n/g, '⏎')}“`);
    }
  }
  const pflichtOhne = fields.filter((f) => !f.optional && f.type !== 'sum' && !f.defaults.length).map((f) => f.name);
  return {
    title, md5: md5(body),
    felder: fields.map((f) => ({ name: f.name, art: TYPE[f.type] || f.type, optional: f.optional, vorauswahl: f.defaults, optionen: f.options })),
    pflichtOhneVorauswahl: pflichtOhne, texte, fehler: [...new Set(fehler)], hinweise,
  };
}

// Eingaben einlesen
function readList(file) {
  let data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (data && !Array.isArray(data) && Array.isArray(data.items)) data = data.items;
  if (!Array.isArray(data)) throw new Error(`${file}: erwartet wird eine Liste oder eine ProtoPilot-Sicherung.`);
  return data.map((x) => (Array.isArray(x) ? { body: x[0], werte: x[1] || null } : x));
}

// Markdown fuer docs/BAUSTEINE.md, Abschnitt 8.1 (Presets und Bausteine eines Bereichs)
const ORDER = ['ABCDE', 'Erster Eindruck', 'Scores', 'SAMPLER', 'Maßnahmen', 'Verlauf', 'Transport'];
function doku(items) {
  const mods = items.filter((x) => x.kind !== 'protocol' && !x.deleted);
  const byId = new Map(mods.map((m) => [m.id, m]));
  const cats = [...new Set(mods.map((m) => m.category || ''))].sort((a, b) => {
    const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b, 'de');
  });
  const out = ['#### Protokollvorlagen (Presets)', ''];
  for (const p of items.filter((x) => x.kind === 'protocol' && !x.deleted).sort((a, b) => a.sort - b.sort)) {
    let ids = [];
    try { ids = JSON.parse(p.body).items || []; } catch { /* leer */ }
    out.push(`- **${p.title}** (\`${p.id}\`), ${ids.length} Bausteine: ` + ids.map((id) => byId.get(id)?.title || `(fehlt: ${id})`).join(' → '));
  }
  out.push('', `#### Bausteine (${mods.length})`, '');
  for (const c of cats) {
    out.push(`**Kategorie ${c || '(ohne)'}**`, '');
    for (const m of mods.filter((x) => (x.category || '') === c).sort((a, b) => a.sort - b.sort)) {
      out.push(`##### ${m.title}`, '', `\`${m.id}\``, '', '```text', String(m.body).replace(/\r\n?/g, '\n'), '```', '');
    }
  }
  return out.join('\n');
}

function print(r) {
  const q = (s) => (s ? `„${s.replace(/\n/g, ' ⏎ ')}“` : '(leer – erscheint nicht im Protokoll)');
  console.log(`\n== ${r.title || '(ohne Titel)'}   md5 ${r.md5}`);
  console.log('Felder:', r.felder.length ? '' : '(keine – wird beim Antippen sofort getippt)');
  for (const f of r.felder) {
    const extra = [f.optional ? 'optional' : 'Pflicht', f.vorauswahl.length ? `Vorauswahl „${f.vorauswahl.join(', ')}“` : null, f.optionen.length ? `${f.optionen.length} Optionen` : null].filter(Boolean).join(', ');
    console.log(`  - ${f.name} (${f.art}; ${extra})`);
  }
  if (r.pflichtOhneVorauswahl.length) console.log('Muss im Einsatz gewählt werden:', r.pflichtOhneVorauswahl.join(', '));
  for (const [fall, t] of Object.entries(r.texte)) console.log(`${(fall + ':').padEnd(12)} ${q(t)}`);
  for (const h of r.hinweise) console.log('  ! Hinweis:', h);
  for (const f of r.fehler) console.log('  ✗ Fehler:', f);
  if (!r.fehler.length) console.log('  ✓ keine Reste im getippten Text');
}

function main(argv) {
  const opt = { maschinell: argv.includes('--maschinell') };
  const args = argv.filter((a) => a !== '--maschinell');
  const take = (flag) => { const i = args.indexOf(flag); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
  const werte = take('--werte');
  const datei = take('--datei');
  const json = take('--json');
  const dokuFile = take('--doku');
  const vorlagen = args.includes('--vorlagen');

  if (dokuFile) { console.log(doku(readList(dokuFile))); return 0; }

  let list;
  if (vorlagen) list = A.TEMPLATES.map((t) => ({ title: t.title, body: t.body }));
  else if (json) list = readList(json).filter((x) => x.kind !== 'protocol');
  else {
    const body = datei ? fs.readFileSync(datei, 'utf8').replace(/\n$/, '') : args.filter((a) => !a.startsWith('--')).join(' ') || (!process.stdin.isTTY ? fs.readFileSync(0, 'utf8').replace(/\n$/, '') : '');
    if (!body) { console.error('Aufruf siehe Kopf von tools/baustein-check.mjs'); return 2; }
    list = [{ title: '', body, werte: werte ? JSON.parse(werte) : null }];
  }
  const results = list.map((x) => check(String(x.body ?? ''), { title: x.title || '', werte: x.werte || null }));
  if (opt.maschinell) console.log(JSON.stringify(results, null, 2));
  else {
    results.forEach(print);
    const n = results.reduce((s, r) => s + r.fehler.length, 0);
    console.log(`\n${results.length} Baustein(e) geprüft, ${n ? n + ' Fehler' : 'keine Fehler'}.`);
  }
  return results.some((r) => r.fehler.length) ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
