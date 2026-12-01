# Bausteine und Protokollvorlagen – Arbeitsgrundlage

Alles, was man zum **Schreiben und Bearbeiten von Bausteinen und Protokollvorlagen („Presets“)** braucht: Begriffe, Syntax, was am Ende getippt wird, Schreibregeln, der aktuelle Bestand und die Wege in die App. Gedacht für die Arbeit mit Claude im Chat, genauso für Menschen. Technische Hintergründe stehen in [`ARCHITEKTUR.md`](ARCHITEKTUR.md).

> **Für Claude:** Erst diese Datei lesen, dann den Ist-Stand holen (Abschnitt 8). Entwürfe immer mit Beispielausgabe zeigen (Abschnitt 9). Medizinische Inhalte sind Vorschläge, die ein Mensch fachlich prüft. Die Datenbank-Regeln aus `CLAUDE.md` gelten unverändert: in der echten Datenbank nur lesen, schreiben nur auf ausdrückliche Bitte.

---

## 1. Begriffe

| Begriff | In der App | Im Code / in der Datenbank |
|---|---|---|
| **Baustein (einfach)** | Reiter *Bausteine*, ohne Felder. Antippen tippt den Text sofort. | `items`, `kind = 'module'` |
| **Baustein (interaktiv)** | Mit Feldern (`{{…}}`), Abzeichen „interaktiv“. Antippen legt ihn als Karte ins Protokoll. | `items`, `kind = 'module'` (alte Formulare: `'form'`, werden gleich behandelt) |
| **Protokollvorlage („Preset“)** | 📋-Knopf im Schreiben-Reiter, verwaltet unter *Bausteine → 📋 Protokollvorlagen* oder *▾* neben 📋 | `items`, `kind = 'protocol'`, `body` = Liste von Baustein-IDs |
| **Vorlagen (eingebaut)** | *Bausteine → Vorlagen*: fertige Bausteine zum Übernehmen | `TEMPLATES` in `webapp/compose.js` |
| **Standard-Bereich** | Abzeichen „Standard“, für alle Angemeldeten sichtbar | `items.team_id` = Team mit `is_standard = true` |
| **Team** | Abzeichen mit Teamnamen | `items.team_id` = Team-ID |
| **Eigene** | ohne Abzeichen | `items.owner_id` = Benutzer, `team_id = null` |

## 2. Wo Bausteine liegen

| Ebene | sichtbar für | anlegen / ändern | Speicherort |
|---|---|---|---|
| Eigene | nur Besitzer | Besitzer | Datenbank `items` (+ lokale Kopie `u.<id>.items`) |
| Team | Team-Mitglieder | Team-Admins | Datenbank `items` |
| Standard-Bereich | alle Angemeldeten | App-Admins | Datenbank `items` |
| Eingebaute Vorlagen | alle (Dialog *Vorlagen*) | Entwickler (Code) | `webapp/compose.js` → `TEMPLATES` |
| Auslieferungszustand | nur Vorschau und Betrieb ohne Konto | Entwickler (Code) | `webapp/app.js` → `DEFAULT_MODULES`, `DEFAULT_FORMS` + A–E aus `TEMPLATES` |

**Wichtig: Es sind immer Kopien.**
- Übernimmt man eine eingebaute Vorlage, entsteht ein eigener Baustein. Spätere Änderungen an `TEMPLATES` erreichen bereits übernommene Bausteine nicht.
- Fremde Team- oder Standard-Bausteine lassen sich mit ⧉ als eigene Kopie speichern. Auch die bekommt keine späteren Änderungen.
- Eine Karte im laufenden Protokoll enthält eine Kopie des Baustein-Texts (`tpl`). Ändert man den Baustein, bleibt das laufende Protokoll gleich.
- Eine **Protokollvorlage** verweist dagegen per ID auf die Bausteine. Beim Einfügen kommt immer deren aktuelle Fassung.

Neue Konten starten ohne eigene Bausteine. Sie sehen den Standard-Bereich und ihre Teams (falls in der Administration ein Standard-Team für neue Benutzer eingestellt ist, sind sie automatisch dort Mitglied).

## 3. Datenmodell

### Baustein

| Feld | Bedeutung | Grenze |
|---|---|---|
| `title` | Titel in der Liste und auf der Karte | 200 Zeichen |
| `category` | Überschrift in der Liste. Leer → „Allgemein“ (alte Formulare: „Formulare“) | 100 Zeichen |
| `body` | Text mit Feldern und Sondertasten | 20 000 Zeichen |
| `sort` | Reihenfolge innerhalb der Liste (Zahl, aufsteigend) | – |
| `kind` | `module` (oder alt `form`) | – |

Bisher verwendete Kategorien: `ABCDE`, `SAMPLER`, `Allgemein`, `Maßnahmen`, `Scores` (Vorlagen) sowie `Befund`, `Transport`, `Tasten` (Auslieferungszustand). Neue Kategorien sind erlaubt. Die Schreibweise sollte einheitlich bleiben, sonst entstehen doppelte Überschriften.

### Protokollvorlage („Preset“)

```json
{ "kind": "protocol", "title": "Trauma", "category": "", "body": "{\"items\": [\"<Baustein-ID>\", \"<Baustein-ID>\"]}" }
```

- `body` ist JSON mit den Baustein-IDs **in Reihenfolge**. Einfache Bausteine landen als Textblock im Protokoll, interaktive als Karte.
- Gelöschte oder nicht sichtbare Bausteine werden übersprungen. Die App meldet „… nicht mehr vorhanden“.
- **Team-Vorlagen** dürfen nur Bausteine aus diesem Team oder dem Standard-Bereich enthalten. **Standard-Vorlagen** dürfen nur Standard-Bausteine enthalten. So sieht jeder, der die Vorlage sieht, auch alle ihre Bausteine (`protocols.allowedFor`).
- Welche Vorlage der 📋-Knopf einfügt, steht in der Einstellung `defaultProtocol` (★ in der Liste). Sie wird mit dem Konto synchronisiert. Ohne Auswahl gilt: erste eigene Vorlage, sonst die erste aus dem Standard-Bereich.
- Der Freitext eines neuen Protokolls bleibt oben, eingefügte Bausteine kommen darunter.

## 4. Feld-Syntax (Spickzettel)

**Diese Syntax steht so in der Datenbank und darf nicht geändert oder erweitert werden** (siehe `CLAUDE.md`). Nur das Folgende verwenden:

| Schreibweise | Feld | Beispiel |
|---|---|---|
| `{{Name}}` | Text | `Lokalisation {{Lokalisation}}` |
| `{{Name:#}}` | Zahl (nur `123`, `-4`, `36,8`, `36.8`) | `HF {{HF:#}}/min` |
| `{{Name:a\|b\|c}}` | Einfachauswahl | `{{Pupillen:isokor|anisokor}}` |
| `{{Name+:a\|b\|c}}` | Mehrfachauswahl (Werte mit `, ` verbunden) | `{{Allergien+:keine bekannt|Penicillin|Latex}}` |
| `*` vor einer Option | Vorauswahl (Einfachauswahl: nur die erste zählt) | `{{Atmung:*unauffällig|Dyspnoe}}` |
| `?` am Namensende | optional, sonst **Pflichtfeld** | `{{Dosis?}}`, `{{Maßnahmen+?:…}}` |
| `{{Name:@med}}` | Suche in der Medikamente-Datenbank (Liste) | `{{Dauermedikation:@med}}` |
| `{{Name:@dx}}` | Suche in der Krankheiten-Datenbank (Liste) | `{{Vorerkrankungen:@dx}}` |
| `{{Name:@al1}}` / `@al2` | Medikamente aus Arzneimittelliste 1 / 2 als Knöpfe (Liste, „keine“ immer dabei) | `{{Medikamente:@al2}}` |
| `{{Name:@kb1}}` / `@kb2` | Krankheitsbild aus Arzneimittelliste 1 / 2 (ein Wert) | `{{Krankheitsbild?:@kb2}}` |
| `{{Name?:=Summe}}` | Summe der Punkte aller gewählten Optionen im Baustein | `{{Ergebnis?:=Summe}} Punkte` |

**Details**
- `+` und `?` stehen am Ende des Namens, die Reihenfolge ist egal (`Name+?`). Bei `@…`-Feldern und Summe nur `?` verwenden: `{{Name?:@kb2}}`.
- **Namen** dürfen `{ } : | + ?` nicht enthalten. Derselbe Name zweimal im selben Baustein ist **dasselbe Feld** mit demselben Wert. Der Name steht als Beschriftung über dem Eingabefeld, er sollte also kurz und eindeutig sein.
- **Optionen** dürfen `| { }` nicht enthalten. Kommas sind erlaubt (`rosig, warm, trocken`).
- **Ausschließende Optionen:** Beginnt eine Option mit „kein“, „unbekannt“ oder „nicht erhebbar“ (Groß-/Kleinschreibung egal), hebt sie bei Mehrfachauswahl die anderen auf und umgekehrt.
- **Datenbank-Suche** (`@med`, `@dx`) hat die Schnellauswahl „keine“ / „unbekannt“.
- **Arzneimittellisten:** Stehen `@alX` und `@kbX` derselben Liste im selben Baustein, gehören sie zusammen. Hat ein Medikament genau ein Krankheitsbild, wird es vorbelegt. Unter den Medikamenten erscheinen Dosierung und Hinweise aus der Liste. Die Optionen kommen immer aktuell aus der Datenbank, im Baustein stehen keine Medikamentennamen.
- **Punkte für die Summe** stehen am Ende der Option in Klammern: `(4 Punkte)`, `(1 Punkt)`, `(2 Pkt.)`, `(2 P.)`. Die Summe erscheint erst, wenn in **jedem** Auswahlfeld mit Punkten etwas gewählt ist. Die Klammer wird mitgetippt.
- Pflichtfelder: Fehlt ein Wert, sendet die App nichts und zeigt „Fehlende Angaben“. Zahlenfelder mit Text darin melden „keine Zahl“. **Blutdruck deshalb als Text** (`RR {{RR}} mmHg`), nicht als Zahl.

### Sondertasten

`{TAB}` `{SHIFT+TAB}` `{ENTER}` `{ESC}` `{BACKSPACE}` `{DEL}` `{HOME}` `{END}` `{LEFT}` `{RIGHT}` `{UP}` `{DOWN}` `{PAUSE}` `{PAUSE:500}` (ms) `{DATUM}` `{ZEIT}`. Damit lassen sich auch Masken im Zielgerät füllen, z. B. `{{Feld 1}}{TAB}{{Feld 2}}`.

### Zeichen

Der Dongle tippt als deutsche Tastatur. Möglich sind druckbares ASCII, Umlaute, `ß § ° ² ³ € µ ´`, Akzentbuchstaben (`á é …`) und typografische Zeichen. „–“, „—“ werden als `-`, „„“ “ als `"` getippt. Die App ersetzt `≥ ≤ ± × ÷ → ← • · ½ ¼ ¾ ‰` (z. B. `≥` → `>=`) und entfernt `® ™ ©`. Alles andere (z. B. Emoji) **fällt weg**.

## 5. Was am Ende getippt wird

Die App setzt die Werte ein und räumt leere Stellen auf (`fillTemplate` in `compose.js`). Ein Baustein wird an `, `, `: ` und `. ` vor einem Großbuchstaben in Abschnitte zerlegt (nicht innerhalb von Feldern). Alle Beispiele sind mit dem aktuellen Code geprüft:

| Regel | Baustein | Werte | getippt |
|---|---|---|---|
| Leerer Abschnitt fällt samt Komma weg | `RR {{RR}} mmHg, HF {{HF:#}}/min` | HF 80 | `HF 80/min` |
| Satzzeichen am Ende bleibt | `Atmung {{Atmung:*unauffällig\|Dyspnoe}}, AF {{AF?:#}}/min, SpO2 {{SpO2?:#}} %.` | nur Vorauswahl | `Atmung unauffällig.` |
| … | dasselbe | Dyspnoe, SpO2 92 | `Atmung Dyspnoe, SpO2 92 %.` |
| Beschriftung fällt mit weg (nur **optionale** Felder) | `Pat. wach, Schmerz: {{S?}}, RR {{RR}}` | RR 120/80 | `Pat. wach, RR 120/80` |
| … bei Pflichtfeld bleibt sie in der Vorschau stehen | `Pat. wach, Schmerz: {{S}}, RR {{RR}}` | RR 120/80 | `Pat. wach, Schmerz: RR 120/80` (Senden gesperrt, bis S gefüllt ist) |
| Leerer Satz fällt ganz weg (nur optional) | `Pat. wach. Monitoring {{Monitoring+?:SpO2\|EKG\|NIBP}} angelegt.` | nichts gewählt | `Pat. wach.` |
| Kein doppelter Punkt nach Abkürzung | `Medikamente: {{M:@al2}}, ⏎Dosis: {{Dosis?}}.` | Glucose 33 % i.v. | `Medikamente: Glucose 33 % i.v.` |
| Mehrfachauswahl | `Allergien: {{Allergien+:keine bekannt\|Penicillin\|Latex}}.` | Penicillin, Latex | `Allergien: Penicillin, Latex.` |
| Summe | `GCS – Augen: {{Augen:Spontan (4 Punkte)\|…}}, Verbal: {{Verbal:orientiert (5 Punkte)\|…}}. Summe: {{GCS?:=Summe}} Punkte` | 4 + 5 | `… Summe: 9 Punkte` |

Genauer:
- **Beschriftung** = letzte Zeile vor `: `, höchstens 4 Wörter / 40 Zeichen, ohne `.!?:;`. Sie fällt nur weg, wenn davor `, ` steht oder sie in einer eigenen Zeile beginnt.
- **Leerer Satz** fällt nur weg, wenn er einzeilig ist und zwischen Satzenden (`. `) oder am Anfang/Ende steht.
- Ergibt ein Baustein leeren Text, erscheint er nicht im Protokoll.
- Bausteine im Protokoll werden mit einer Leerzeile getrennt (Einstellung „Leerzeile zwischen den Blöcken im Protokoll“, sonst nur Zeilenumbruch).

## 6. Schreibregeln für gute Bausteine

1. **Ein Baustein = ein Thema** (ein Buchstabe des ABCDE/SAMPLER, eine Maßnahme, ein Score). Titel kurz, mit Kürzel vorne: `B – Belüftung`.
2. **Normalbefund vorauswählen** (`*`), damit ein unauffälliger Patient mit wenigen Tipps dokumentiert ist.
3. **Pflicht oder optional bewusst wählen:** Pflichtfeld = Erinnerung, die das Senden sperrt. Optional = darf leer bleiben und verschwindet dann samt Beschriftung.
4. **Beschriftung + optionales Feld** als `, Beschriftung: {{Feld?}}` oder in eigener Zeile schreiben, damit sie sauber wegfällt.
5. **Mehrfachauswahl mit Ausschluss:** eine Option „keine …“ / „kein …“ / „unbekannt“ an den Anfang, oft als Vorauswahl (`*keine Maßnahmen erforderlich`).
6. **Zahl nur für reine Zahlen.** Einheiten stehen als fester Text daneben (`{{HF:#}}/min`). Blutdruck, Bereiche und Uhrzeiten als Text.
7. **Feldnamen kurz und je Baustein eindeutig**, z. B. `Maßnahmen B` statt nur `Maßnahmen`, wenn mehrere Bausteine gleichzeitig im Protokoll stehen.
8. **Medikamente nie als feste Liste in den Baustein schreiben.** `@al1`/`@al2` oder `@med` verwenden, die Inhalte pflegen App-Admins in der Datenbank.
9. **Sprache:** sachlich, im Stil des Rettungsdienst-Protokolls („Pat.“, „i.v.“, „o.B.“), Umlaute verwenden.

## 7. Wege in die App

### A) In der App einfügen (für einzelne Bausteine am einfachsten)

1. *Bausteine → ＋ Neu*
2. Titel, Kategorie und den **Text** aus dem Chat einfügen (das Textfeld nimmt die Syntax direkt).
3. Unter *Speichern in* wählen: *Meine eigenen*, ein Team (Team-Admins) oder *Standard* (App-Admins).

Presets: *Bausteine → 📋 Protokollvorlagen → ＋ Neue Protokollvorlage*, Name eingeben, Bausteine in der gewünschten Reihenfolge antippen, Ziel wählen. Das Häkchen „Mit dem 📋-Knopf einfügen“ macht sie zur Vorlage für den Knopf.

### B) Sicherungsdatei (viele eigene Bausteine und Presets auf einmal)

*Einstellungen → Exportieren / Importieren.* Format:

```json
{
  "app": "dokustick",
  "version": 2,
  "items": [
    { "id": "b1", "kind": "module", "title": "B – Belüftung", "category": "ABCDE", "body": "B – Belüftung: …" },
    { "id": "p1", "kind": "protocol", "title": "Trauma", "category": "", "body": "{\"items\":[\"b1\"]}" }
  ]
}
```

- **Achtung: Der Import ersetzt alle eigenen Bausteine und Protokollvorlagen.** Team- und Standard-Einträge bleiben unberührt. Deshalb immer von einem aktuellen Export ausgehen und ihn ergänzen.
- Ein **Export enthält auch Team- und Standard-Einträge**. Beim Import würden sie zu eigenen Kopien. Vor dem Import also nur die eigenen Einträge in der Datei lassen.
- `id` darf beim Import ein beliebiger eindeutiger Text sein. Die App vergibt neue IDs und stellt die Verweise in Protokollvorlagen um. Verweise auf IDs, die nicht in der Datei stehen (z. B. Standard-Bausteine), bleiben unverändert.
- `settings` ist optional. Fehlt es, bleiben die Einstellungen, wie sie sind.

### C) Standard-Bereich per SQL (für alle Benutzer)

Normalerweise legen App-Admins Standard-Bausteine direkt in der App an (Weg A, *Speichern in: Standard*). Für viele Einträge auf einmal geht auch SQL, ausgeführt **von einem Menschen** im Supabase-SQL-Editor oder als Migration (Regeln in `CLAUDE.md`). Feste IDs machen das Skript wiederholbar und erlauben Verweise aus Protokollvorlagen:

```sql
-- Beispiel: ein Standard-Baustein und ein Standard-Preset, das ihn enthaelt
insert into public.items (id, team_id, kind, title, category, body, sort)
select v.id, t.id, v.kind, v.title, v.category, v.body, v.sort
from public.teams t,
  (values
    ('00000000-0000-4000-8000-000000000001'::uuid, 'module', 'B – Belüftung', 'ABCDE',
     $b$B – Belüftung: Atmung {{Atmung:*unauffällig|Dyspnoe}}, AF {{AF:#}}/min.$b$, 10),
    ('00000000-0000-4000-8000-000000000101'::uuid, 'protocol', 'Standard', '',
     '{"items":["00000000-0000-4000-8000-000000000001"]}', 10)
  ) as v(id, kind, title, category, body, sort)
where t.is_standard
on conflict (id) do nothing;
```

- `owner_id` bleibt leer, `team_id` = Standard-Team. `updated_at` setzt die Datenbank selbst.
- Texte in `$b$…$b$` brauchen kein Escaping von `'`. Zeilenumbrüche aus dem SQL-Editor (`\r\n`) gleicht die App aus.
- Ändern bestehender Einträge per `update … where id = '…'` (nie ohne `where`).
- Echte UUIDs verwenden (z. B. `gen_random_uuid()` vorher einmal ausführen), keine Beispiel-IDs übernehmen.

### D) Eingebaute Vorlagen im Code (`TEMPLATES`)

Für Bausteine, die jeder im Dialog *Vorlagen* übernehmen kann. Nur Bausteine, keine Presets. Das ist eine Code-Änderung mit dem vollen Ablauf aus `CLAUDE.md`: eigener Branch, Tests (`tests/suites/00-unit.test.mjs` sucht Vorlagen über den **Titel**, Titeländerungen also dort nachziehen), `tools/version.sh`, Eintrag in `NEWS` (`webapp/support.js`), `README.md`. Bausteine der Kategorie `ABCDE` mit Titel `A – ` bis `E – ` landen zusätzlich im Auslieferungszustand.

## 8. Ist-Stand

**Stand: 2026-12-01.** Bei Änderungen in der App veraltet dieser Abschnitt. Vor größeren Arbeiten neu holen.

### 8.1 Standard-Bereich in der Datenbank

**Noch nicht ausgelesen.** Am 2026-12-01 verweigerte die Datenbank dem Supabase-Connector die Anmeldung (`password authentication failed`), obwohl das Projekt lief. Wege zum Ist-Stand:

- **Connector (nur lesen):** Projekt `kplefdmhbnztaelsslka`, `execute_sql` mit

  ```sql
  select i.id, i.kind, i.category, i.title, i.body, i.sort
  from public.items i join public.teams t on t.id = i.team_id
  where t.is_standard and not i.deleted
  order by i.kind, i.category, i.sort;
  ```

- **Export aus der App** durch einen App-Admin (*Einstellungen → Exportieren*). Die Datei enthält auch die Standard-Einträge und kann in den Chat eingefügt werden.

Eigene und Team-Bausteine einzelner Benutzer sind persönliche Daten. Sie gehören **nicht** in diese Datei, denn das Repository ist öffentlich.

### 8.2 Eingebaute Vorlagen (`TEMPLATES`)

Vollständiger Text in `webapp/compose.js`. Übersicht (opt. = optional, sonst Pflichtfeld):

| Kategorie | Titel | Felder |
|---|---|---|
| ABCDE | c – Kritische Blutung | Kritische Blutung (Auswahl), HWS (Auswahl), Maßnahmen c (Mehrfach) |
| ABCDE | A – Atemwege | Atemwege (Auswahl), Maßnahmen A (Mehrfach) |
| ABCDE | B – Belüftung | Atmung (Auswahl), AF (Zahl), SpO2 (Zahl), Auskultation (Auswahl), Maßnahmen B (Mehrfach) |
| ABCDE | C – Kreislauf | Kreislauf (Auswahl), RR (Text), HF (Zahl), Rekap (Auswahl), Haut (Auswahl), Maßnahmen C (Mehrfach) |
| ABCDE | D – Neurologie | GCS (Auswahl), Pupillen (Auswahl), BZ (Zahl), FAST (Auswahl), Maßnahmen D (Mehrfach) |
| ABCDE | E – Exposure | Befund E (Auswahl), Temp (Zahl), Maßnahmen E (Mehrfach) |
| ABCDE | TNC – Traumacheck | TNC (Auswahl), Verletzungen (Auswahl) |
| SAMPLER | S – Symptome | Symptome (Text) |
| SAMPLER | A – Allergien | Allergien (Mehrfach) |
| SAMPLER | M – Medikation | Dauermedikation (@med) |
| SAMPLER | P – Patientengeschichte | Vorerkrankungen (@dx) |
| SAMPLER | L – Letzte Mahlzeit | Letzte Mahlzeit (Text) |
| SAMPLER | E – Ereignis | Ereignis (Text) |
| SAMPLER | R – Risikofaktoren | Risikofaktoren (Mehrfach) |
| Allgemein | Vitalparameter | RR (Text), HF (Zahl), SpO2 (Zahl), AF (Zahl), BZ (Zahl), Temp (Zahl), GCS (Auswahl) |
| Allgemein | Schmerz | NRS (Auswahl), Lokalisation (Text) |
| Allgemein | Verlauf | Zustand (Auswahl), Transport (Auswahl), Übergabe (Auswahl) |
| Maßnahmen | Venenzugang und Medikamente (Liste 2) | Aufklärung (Auswahl), Größe Venflon (Auswahl), Ort (Auswahl), Krankheitsbild (@kb2, opt.), Medikamente (@al2), Dosis (Text, opt.) |
| Maßnahmen | Medikamente Arzneimittelliste 1 | Aufklärung (Auswahl), Krankheitsbild (@kb1, opt.), Medikamente (@al1), Dosis (Text, opt.) |
| Maßnahmen | Medikamente Arzneimittelliste 2 (ohne Venenzugang) | Aufklärung (Auswahl), Krankheitsbild (@kb2, opt.), Medikamente (@al2), Dosis (Text, opt.) |
| Scores | GCS | Augen öffnen (Auswahl), Verbal (Auswahl), Motorisch (Auswahl), Ergebnis (Summe, opt.) |

Die Vorlagen B–E sind als Vorschläge gekennzeichnet.

### 8.3 Auslieferungszustand (`DEFAULT_MODULES`, `DEFAULT_FORMS` in `webapp/app.js`)

Nur in der Vorschau, ohne Konto und bei *Zurücksetzen*:
- **Befund:** Wach & orientiert · Keine Allergien · Keine Dauermedikation
- **Maßnahmen:** Monitoring · Venöser Zugang
- **Transport:** Transport liegend · Transportverweigerung
- **Tasten:** Tab · Enter · Datum & Uhrzeit
- **Formulare:** Vitalparameter · Kurzbefund · Felder mit Tab füllen
- dazu A–E aus den Vorlagen

### 8.4 Arzneimittellisten (Startdaten aus den Migrationen)

Quelle: Arzneimittelliste RD Tirol 2022, fachlich geprüft (Migrationen `…_arzneimittellisten*.sql`). In der Datenbank können App-Admins seither Einträge ergänzt oder geändert haben. Den aktuellen Stand liefert

```sql
select list, indication, name from public.drug_list_entries where approved order by list, indication, name;
```

**Liste 1** (`@al1` / `@kb1`)

| Krankheitsbild | Medikamente |
|---|---|
| Schwere allergische Reaktion | EpiPen 0,3 mg i.m. · EpiPen 0,15 mg i.m. · Suprarenin 1 mg/ml i.m. |
| Schwellung der oberen Atemwege | Suprarenin 1 mg/ml über Verneblermaske |
| Akutes Koronarsyndrom | Aspro Classic 320 mg p.o. |
| Akuter Bronchospasmus | Berodualin Inhalationslösung |
| Fieber mit Krampfanfall bei Kindern | Paracetamol Supp. 125 mg rektal · Paracetamol Supp. 250 mg rektal |
| Bestehender zerebraler Krampfanfall | Stesolid Rektiole 5 mg · Stesolid Rektiole 10 mg · Midazolam 5 mg/ml nasal über MAD |

**Liste 2** (`@al2` / `@kb2`)

| Krankheitsbild | Medikamente |
|---|---|
| Schwere allergische Reaktion | ELO-Mel isoton i.v. · Dibondrin 30 mg i.v. · Prednisolon i.v. |
| Allergische Reaktion | Dibondrin 30 mg i.v. |
| Hypoglykämie | Glucose 33 % i.v. |
| Hypovolämie | ELO-Mel isoton i.v. |
| Bestehender zerebraler Krampfanfall | Midazolam i.v. |
| Starke Schmerzen | Paracetamol 10 mg/ml i.v. · Penthrox Inhaler |
| Atem-Kreislauf-Stillstand | Suprarenin 1 mg/ml i.v. · Amiodaron 300 mg i.v. · Amiodaron 150 mg i.v. |

## 9. Ablauf im Chat (Checkliste für Claude)

1. **Ist-Stand holen:** Abschnitt 8 lesen. Für den Standard-Bereich die Abfrage aus 8.1 (nur `SELECT`) oder einen Export vom Menschen verwenden.
2. **Ziel klären:** eigene, Team- oder Standard-Bausteine? Weg A, B, C oder D (Abschnitt 7)?
3. **Entwurf zeigen**, je Baustein:
   - Titel, Kategorie und Text in einem Codeblock, zum direkten Einfügen
   - Feldliste (Name, Art, Pflicht/optional, Vorauswahl)
   - getippter Text mit Vorauswahl und mit typischen Werten, nach den Regeln aus Abschnitt 5 (bei Zweifel mit `fillTemplate` aus `compose.js` prüfen)
4. **Medizinisches** (Optionen, Scores, Dosierungen, Maßnahmen) als „fachlich prüfen“ kennzeichnen. Keine Medikamentenlisten erfinden.
5. **Ausliefern** über den vereinbarten Weg. In die echte Datenbank schreibt Claude nur auf ausdrückliche Bitte und nach Bestätigung des genauen SQL (`CLAUDE.md`).
6. **Diese Datei aktualisieren**, wenn sich Bestand oder Regeln ändern (Abschnitt 8 mit Datum).
