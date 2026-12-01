// Pruefwerkzeug tools/baustein-check.mjs: rechnet wie die App und findet Reste im getippten Text
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { newDevice, ROOT } from '../lib/harness.mjs';

export const title = 'Prüfwerkzeug für Bausteine (tools/baustein-check.mjs)';

const TOOL = path.join(ROOT, 'tools', 'baustein-check.mjs');
const run = (...args) => spawnSync(process.execPath, [TOOL, ...args], { encoding: 'utf8' });

export default async function (t) {
  const ok = (c, m) => t.ok(c, m);

  // Das Werkzeug laedt dieselben Funktionen wie die App: gleiches Ergebnis wie im Browser
  const { loadApp } = await import(pathToFileURL(TOOL).href);
  const A = loadApp();
  const p = await newDevice(t, { name: 'Prüfwerkzeug' });
  const browser = await p.evaluate(() => TEMPLATES.map((x) => fillTemplate(x.body, initialValues(x.body))));
  const tool = A.TEMPLATES.map((x) => A.fillTemplate(x.body, A.initialValues(x.body)));
  ok(tool.length > 0 && JSON.stringify(tool) === JSON.stringify(browser), `Gleicher Text wie im Browser für alle ${tool.length} Vorlagen`);

  // Eingebaute Vorlagen: keine Reste
  const v = run('--vorlagen', '--maschinell');
  const res = JSON.parse(v.stdout || '[]');
  const errs = res.flatMap((r) => r.fehler).join(' | ');
  ok(v.status === 0 && res.length === tool.length && !errs, 'Eingebaute Vorlagen ohne Fehler' + (errs ? ': ' + errs : ''));

  // Fehler: beschriftetes optionales Feld nach einem Satzende bleibt als "Lagerung: ." stehen
  const bad = run('--maschinell', 'Maßnahmen: {{M+:*keine|Kühlung}}. Lagerung: {{Lagerung?:liegend|sitzend}}.');
  const r1 = JSON.parse(bad.stdout || '[{}]')[0];
  ok(bad.status === 1 && r1.texte.Minimal === 'Maßnahmen: keine. Lagerung: .' && r1.fehler.some((f) => f.includes('Lagerung: .')), 'Rest „Lagerung: .“ wird als Fehler gemeldet, Exit-Code 1');
  const fixed = run('--maschinell', 'Maßnahmen: {{M+:*keine|Kühlung}}, Lagerung: {{Lagerung?:liegend|sitzend}}.');
  ok(fixed.status === 0 && JSON.parse(fixed.stdout)[0].texte.Minimal === 'Maßnahmen: keine.', 'Mit „, Lagerung:“ fällt die Beschriftung sauber weg');
  const space = JSON.parse(run('--maschinell', 'Pat. wird {{Zweck?:zur Abklärung}} {{Ziel:*zum Arzt|ins Krankenhaus}} gebracht.').stdout)[0];
  ok(space.fehler.some((f) => f.includes('doppeltes Leerzeichen')), 'Optionales Feld mitten im Satz: doppeltes Leerzeichen erkannt');
  const dup = JSON.parse(run('--maschinell', '{{Atmung:a|b}}, später {{Atmung:c|d}}.').stdout)[0];
  ok(dup.fehler.some((f) => f.includes('unterschiedlicher Definition')), 'Gleicher Feldname mit anderer Definition erkannt');

  // Hinweise: Zeichen, die der Dongle nicht tippt oder die ersetzt werden; Windows-Zeilenenden
  const chars = JSON.parse(run('--maschinell', 'Pat. 🙂 wach ≥ 2 h, i-gel®.\r\nOK').stdout)[0];
  ok(chars.hinweise.some((h) => h.includes('🙂')) && chars.hinweise.some((h) => h.includes('≥ → >=')) && chars.hinweise.some((h) => h.includes('® entfällt')) && chars.hinweise.some((h) => h.includes('Windows')), 'Hinweise zu Zeichen und Zeilenenden');

  // Eigene Werte
  const w = JSON.parse(run('--maschinell', '--werte', '{"HF":"80"}', 'RR {{RR}} mmHg, HF {{HF:#}}/min').stdout)[0];
  ok(w.texte.Werte === 'HF 80/min' && w.texte.Vorauswahl === 'RR Beispiel mmHg, HF 1/min', 'Fall „Werte“ und Beispielwerte für Pflichtfelder');

  // --json mit ProtoPilot-Sicherung und --doku fuer docs/BAUSTEINE.md
  fs.mkdirSync(t.out, { recursive: true });
  const file = path.join(t.out, 'baustein-check.json');
  fs.writeFileSync(file, JSON.stringify({ app: 'dokustick', items: [
    { id: 'p1', kind: 'protocol', title: 'Test', category: '', body: '{"items":["m1","fehlt"]}', sort: 1 },
    { id: 'm1', kind: 'module', title: 'Baustein A', category: 'ABCDE', body: 'A – {{A?:*frei}}.', sort: 1 },
  ] }));
  const j = run('--json', file, '--maschinell');
  ok(j.status === 0 && JSON.parse(j.stdout).length === 1, '--json liest eine Sicherung und überspringt Protokollvorlagen');
  const d = run('--doku', file).stdout;
  ok(d.includes('- **Test** (`p1`), 2 Bausteine: Baustein A → (fehlt: fehlt)') && d.includes('##### Baustein A') && d.includes('A – {{A?:*frei}}.'), '--doku erzeugt Presets und Bausteine als Markdown');
}
