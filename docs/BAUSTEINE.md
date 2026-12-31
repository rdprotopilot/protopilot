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

**Derzeit** ist der Standard-Bereich leer. Die gemeinsamen Bausteine und Presets liegen im Team „Standard Textbausteine“, in das neue Benutzer automatisch kommen (Abschnitt 8.1).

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
- **Zeitangabe bei Krankheiten** (`@dx`, ab App-Version 0.59): Neben jeder gewählten Krankheit öffnet 🕑 ein Fenster für „seit …“ oder einen Zeitpunkt. Die Angabe steht dann im Wert: „Arterielle Hypertonie (seit 2015)“, „Zustand nach Myokardinfarkt (03/2019)“. Im Baustein ist dafür nichts nötig.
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
- **Beschriftung** = letzte Zeile vor `: `, höchstens 4 Wörter / 40 Zeichen, ohne `.!?:;`. Sie fällt mit weg, wenn hinter dem Feld `, ` folgt, oder (am Satzende) wenn davor `, ` steht oder sie in einer eigenen Zeile beginnt. Ein beschriftetes Feld direkt nach einem Satzende und vor dem Schlusspunkt (`. Lagerung: {{Lagerung?}}.`) bleibt als „Lagerung: .“ stehen.
- **Leerer Satz** fällt nur weg, wenn er einzeilig ist und zwischen Satzenden (`. `) oder am Anfang/Ende steht.
- Ergibt ein Baustein leeren Text, erscheint er nicht im Protokoll.
- **Eine Zeile je Angabe** (wie SAMPLER im Preset „Wintersport“): `S – Symptome: {{Symptome?}}, ⏎A – Allergien: {{…?}}, ⏎…`. Leere Zeilen fallen samt Umbruch weg, die Zeilen enden mit `, `, die letzte mit `.`. Fallen die ersten Zeilen weg, entfernt die App ab Version 0.50 den Zeilenumbruch am Anfang (ältere Versionen tippen dort eine leere Zeile).
- Bausteine im Protokoll werden mit einer Leerzeile getrennt (Einstellung „Leerzeile zwischen den Blöcken im Protokoll“, sonst nur Zeilenumbruch).

## 6. Schreibregeln für gute Bausteine

1. **Ein Baustein = ein Thema** (ein Buchstabe des ABCDE/SAMPLER, eine Maßnahme, ein Score). Titel kurz, mit Kürzel vorne: `B – Belüftung`.
2. **Normalbefund vorauswählen** (`*`), damit ein unauffälliger Patient mit wenigen Tipps dokumentiert ist.
3. **Pflicht oder optional bewusst wählen:** Pflichtfeld = Erinnerung, die das Senden sperrt. Optional = darf leer bleiben und verschwindet dann samt Beschriftung.
4. **Beschriftung + optionales Feld** als `, Beschriftung: {{Feld?}}` oder in eigener Zeile schreiben, damit sie sauber wegfällt. Besteht ein Satz nur aus beschrifteten optionalen Feldern, muss sein **letzter** Abschnitt ohne Doppelpunkt sein (z. B. `…, SAMPLER {{SAMPLER?:nicht abgefragt}}.`), sonst bleibt bei leerer Karte die letzte Beschriftung stehen.
5. **Mehrfachauswahl mit Ausschluss:** eine Option „keine …“ / „kein …“ / „unbekannt“ an den Anfang, oft als Vorauswahl (`*keine Maßnahmen erforderlich`).
6. **Zahl nur für reine Zahlen.** Einheiten stehen als fester Text daneben (`{{HF:#}}/min`). Blutdruck, Bereiche und Uhrzeiten als Text.
7. **Feldnamen kurz und je Baustein eindeutig**, z. B. `Maßnahmen B` statt nur `Maßnahmen`, wenn mehrere Bausteine gleichzeitig im Protokoll stehen.
8. **Medikamente nie als feste Liste in den Baustein schreiben.** `@al1`/`@al2` oder `@med` verwenden, die Inhalte pflegen App-Admins in der Datenbank.
9. **Sprache:** sachlich, im Stil des Rettungsdienst-Protokolls („Pat.“, „i.v.“, „o.B.“), Umlaute verwenden.
10. **„stabil oder ausfüllbar“:** ein optionales Auswahlfeld mit Vorauswahl vorne (`ABC: {{ABC?:*stabil|auffällig}}, A – Atemwege: {{Atemwege?:…}}, …`), dahinter optionale Detailfelder. Ohne Eingabe steht nur „ABC: stabil.“, mit „auffällig“ und Details die ausführliche Fassung (Preset „Wintersport“).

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
- Für das Team „Standard Textbausteine“ genauso, nur mit `where t.id = 'f587a775-c29f-4ccf-b94c-88c2a257aea2'` statt `where t.is_standard`.
- Texte in `$b$…$b$` brauchen kein Escaping von `'`. Zeilenumbrüche aus dem SQL-Editor (`\r\n`) gleicht die App aus.
- Ändern bestehender Einträge per `update … where id = '…'` (nie ohne `where`).
- Echte UUIDs verwenden (z. B. `gen_random_uuid()` vorher einmal ausführen), keine Beispiel-IDs übernehmen.

### D) Eingebaute Vorlagen im Code (`TEMPLATES`)

Für Bausteine, die jeder im Dialog *Vorlagen* übernehmen kann. Nur Bausteine, keine Presets. Das ist eine Code-Änderung mit dem vollen Ablauf aus `CLAUDE.md`: eigener Branch, Tests (`tests/suites/00-unit.test.mjs` sucht Vorlagen über den **Titel**, Titeländerungen also dort nachziehen), `tools/version.sh`, Eintrag in `NEWS` (`webapp/support.js`), `README.md`. Bausteine der Kategorie `ABCDE` mit Titel `A – ` bis `E – ` landen zusätzlich im Auslieferungszustand.

## 8. Ist-Stand

**Stand: 2026-12-16, aus der echten Datenbank gelesen.** Bei Änderungen in der App veraltet dieser Abschnitt. Vor größeren Arbeiten neu holen (nur `SELECT`).

Überblick der Datenbank: Standard-Bereich 0 Einträge · Team „Standard Textbausteine“ 28 Bausteine + 4 Protokollvorlagen · eigene Einträge der Benutzer 104 Bausteine + 24 alte Formulare. Eigene Bausteine sind persönliche Daten. Sie stehen nicht in dieser Datei, weil das Repository öffentlich ist, und werden nur auf Bitte des Besitzers gelesen.

### 8.1 Gemeinsame Bausteine: Team „Standard Textbausteine“

Der **Standard-Bereich ist leer** (0 Einträge). Die gemeinsamen Bausteine liegen im Team **„Standard Textbausteine“** (`f587a775-c29f-4ccf-b94c-88c2a257aea2`, bis 2026-12-01 „Standart Textbausteine“). Neue Benutzer kommen automatisch in dieses Team (`app_settings.default_team`), es hat 9 Mitglieder. Ändern dürfen nur die Team-Admins. Der folgende Text ist der exakte Datenbankstand vom 2026-12-16 (per Prüfsumme verglichen).

Neu auslesen (nur lesen):

```sql
select i.id, i.kind, i.category, i.title, i.body, i.sort, i.updated_at
from public.items i
where i.team_id = 'f587a775-c29f-4ccf-b94c-88c2a257aea2' and not i.deleted
order by i.kind, i.sort;
```

#### Protokollvorlagen (Presets)

- **ABCDE mit Sampler** (`93609358-e01b-4a6e-82af-abd477ff070c`), 18 Bausteine: Erster Eindruck → c – Kritische Blutung → A – Atemwege → B – Belüftung → C – Kreislauf → D – Neurologie → GCS → E – Exposure → TNC – Traumacheck → Monitoring → S – Symptome → A – Allergien → M – Medikation → P – Patientengeschichte → L – Letzte Mahlzeit → E – Ereignis → R – Risikofaktoren → Verlauf
- **ABCDE mit Arzneimittellisten** (`492e202d-bde7-4722-9b5b-95688a0630a5`), 20 Bausteine: Erster Eindruck → c – Kritische Blutung → A – Atemwege → B – Belüftung → C – Kreislauf → D – Neurologie → GCS → E – Exposure → TNC – Traumacheck → Monitoring → S – Symptome → A – Allergien → M – Medikation → P – Patientengeschichte → L – Letzte Mahlzeit → E – Ereignis → R – Risikofaktoren → Venenzugang → Medikamente Arzneimittelliste 1 → Verlauf
- **ABCDE Belassung/Transportverweigerung** (`85e81f9b-5fde-4e24-a801-8800ded6a1ae`), 18 Bausteine: Erster Eindruck → c – Kritische Blutung → A – Atemwege → B – Belüftung → C – Kreislauf → D – Neurologie → GCS → E – Exposure → TNC – Traumacheck → Monitoring → S – Symptome → A – Allergien → M – Medikation → P – Patientengeschichte → L – Letzte Mahlzeit → E – Ereignis → R – Risikofaktoren → Transportverweigerung
- **Wintersport** (`07644c92-8ace-4e57-8791-ab6556c43f33`), 8 Bausteine: Wintersport – Hergang → Wintersport – ABC → Wintersport – D → Wintersport – E → Wintersport – SAMPLER → Monitoring → Wintersport – Maßnahmen und Transport → Verlauf

#### Bausteine (28)

**Kategorie ABCDE**

##### c – Kritische Blutung

`5fc3ae3b-1b5a-4a67-af64-5257dbff809c`

```text
c – {{Kritische Blutung:*keine kritische Blutung|kritische Blutung}}, {{HWS:*kein V.a. HWS-Verletzung|V.a. HWS-Verletzung}}. Maßnahmen: {{Maßnahmen c+:*keine Interventionen notwendig|Tourniquet|Druckverband|manuelle Kompression|manuelle HWS-Stabilisierung|HWS-Immobilisation}}.
```

##### A – Atemwege

`53b2d4c3-e6a5-4139-b520-471509bf58c3`

```text
A – Atemwege: {{Atemwege:frei und sicher|gefährdet|verlegt}}, {{Rötung/Schwellung+:*keine Rötung oder Schwellung|Rötung|Schwellung}}, Atmung {{Atmung:*vorhanden|nicht vorhanden}}. Maßnahmen: {{Maßnahmen A+:*keine Interventionen notwendig|Wendltubus|Guedeltubus|Larynxtubus|Endotrachealtubus|i-gel Larynxmaske}}.
```

##### B – Belüftung

`67a3e194-3b7a-489f-9c1d-a62152e791f6`

```text
B – Belüftung: Atmung {{Atmung:*unauffällig|Dyspnoe|Tachypnoe|Bradypnoe|Apnoe|Hyperventilation}}, {{Zyanose:*keine Zyanose|Zyanose}}, AF {{AF?:#}}/min, Atemtiefe {{Atemtiefe:*normal|flach|vertieft}}, SpO2 {{SpO2?:#}} %, {{mit/ohne O2?:mit O2|ohne O2}}, {{Atemhilfsmuskulatur:*kein Einsatz der Atemhilfsmuskulatur|Einsatz der Atemhilfsmuskulatur}}, Brustkorbhebung: {{Brustkorbhebung:*seitengleich|nur linke Seite|nur rechte Seite}}. Maßnahmen: {{Maßnahmen B+:*keine Interventionen notwendig|O2-Gabe|assistierte Beatmung|kontrollierte Beatmung}}.
```

##### C – Kreislauf

`abe37eba-df68-4cf1-81bc-ac4d7676d335`

```text
C – Kreislauf: {{Kreislauf:*stabil|instabil|Schock}}, Radialispuls {{Radialispuls:*beidseits gut tastbar|schwach tastbar|nicht tastbar}}, {{Rhythmus:*rhythmisch|arrhythmisch}}, {{Frequenz:*normofrequent|tachykard|bradykard}}, RR {{RR?}} mmHg, HF {{HF?:#}}/min, Rekap.-Zeit peripher und zentral {{Rekap:*< 2 s|> 2 s}}, {{Äußere Blutungen:*keine äußeren Blutungen|äußere Blutung}}, Blutungsräume {{Blutungsräume:*o. B.|auffällig}}, Haut {{Haut:*rosig, warm, trocken|blass|kaltschweißig|zyanotisch|marmoriert}}. Maßnahmen: {{Maßnahmen C+:*keine Interventionen notwendig|i.v.-Zugang|i.o.-Zugang|Volumengabe|Blutstillung|Tourniquet|Beckenschlinge|Wundversorgung}}.
```

##### D – Neurologie

`15f79bbe-4a87-45f4-bab7-2f16b78e5012`

```text
D – Neurologie: {{Orientierung:*zeitlich, örtlich, situativ und persönlich orientiert|teilweise orientiert|desorientiert}}, GCS siehe Auswertung, Pupillen {{Pupillen:*isokor, mittelweit und lichtreaktiv|anisokor|lichtstarr}}, Extremitäten {{Extremitäten:*alle vier frei beweglich|eingeschränkt beweglich}}, {{Paresen:*keine Paresen|Paresen}}, MDS {{MDS:*unauffällig|auffällig}}, {{Intoxikation:*keine Intoxikation|V.a. Intoxikation}}, BZ {{BZ?}} mg/dl, FAST {{FAST:*negativ|positiv}}, Schmerzen NRS {{Schmerzen NRS?:0|1|2|3|4|5|6|7|8|9|10}}. Maßnahmen: {{Maßnahmen D+:*keine Interventionen notwendig|Glukosegabe|Stroke-Voranmeldung}}.
```

##### E – Exposure

`d2147c25-afad-40ec-ac3a-ece965ce57a4`

```text
E – Exposure: {{Befund E:*keine weiteren Auffälligkeiten|Verletzungen (siehe Freitext)}}, Temp. {{Temp?}} °C, Messort {{Temp.-Messort?:tympanal|axillar|oral|rektal}}. Maßnahmen: {{Maßnahmen E+:*keine Interventionen notwendig|Wärmeerhalt|Immobilisation|Wundversorgung|Schienung|TNC – Traumacheck}}, Lagerung: {{Lagerung+?:sitzend im Tragstuhl|liegend|erhöhter Oberkörper|Schocklagerung|Knierolle|flache Lagerung}}.
```

##### TNC – Traumacheck

`462720e0-7a73-45e5-bead-a445dac96a4f`

```text
TNC: {{TNC:*nicht durchgeführt (kein Trauma)|durchgeführt}}, {{Verletzungen:*keine offensichtlichen Verletzungen|Verletzungen (siehe Freitext)}}.
```

**Kategorie Erster Eindruck**

##### Erster Eindruck

`0be582cb-8f80-4d4c-b8e8-3dedfbf8253b`

```text
Erster Eindruck:
AVPU: {{AVPU:*A – Alert (wach)|V – Verbal (reagiert auf Ansprache)|P – Pain (reagiert auf Schmerzreiz)|U – Unresponsive (bewusstlos)}}, 
Ergebnis: {{Ergebnis:kritisch|nicht kritisch}}.
```

**Kategorie Scores**

##### GCS

`eea004c6-449f-4e19-a89b-66ce55f351f7`

```text
GCS – Augen öffnen: {{Augen öffnen:Spontan (4 Punkte)|auf Ansprache (3 Punkte)|auf Schmerzreiz (2 Punkte)|kein Öffnen (1 Punkt)}}
Verbal: {{Verbal:orientiert (5 Punkte)|desorientiert (4 Punkte)|einzelne Worte (3 Punkte)|sinnlose Laute (2 Punkte)|keine (1 Punkt)}}
Motorisch: {{Motorisch:auf Aufforderung (6 Punkte)|gezielte Bewegung (5 Punkte)|ungezielte Bewegung (4 Punkte)|Beugesynergismen (3 Punkte)|Strecksynergismen (2 Punkte)|keine (1 Punkt)}}
Ergebnis: {{Ergebnis?:=Summe}} Punkte
```

**Kategorie SAMPLER**

##### S – Symptome

`36607e04-e958-40f4-9861-79f078013758`

```text
S – Symptome: {{Symptome}}.
```

##### A – Allergien

`c2330e6a-351b-42d9-9216-336a317fef84`

```text
A – Allergien: {{Allergien+:keine bekannt|unbekannt|Penicillin|Pflaster|Latex|Kontrastmittel|Gräser}}.
```

##### M – Medikation

`04e21e24-2bda-4f21-aa3e-45310ff23eb6`

```text
M – Dauermedikation: {{Dauermedikation:@med}}.
```

##### P – Patientengeschichte

`0ce23068-1bcc-4c87-a019-5e6adb7bfd4d`

```text
P – Vorerkrankungen: {{Vorerkrankungen:@dx}}.
```

##### L – Letzte Mahlzeit

`0c5bccd8-0af9-414d-9880-d34b73bdd927`

```text
L – Letzte Mahlzeit/Ausscheidung: {{Letzte Mahlzeit}}.
```

##### E – Ereignis

`7b3c5c3a-cec5-4ee8-b60d-d9c43dc6aca8`

```text
E – Ereignis: siehe Notfallgeschehen.
```

##### R – Risikofaktoren

`e40d8a76-e236-4da1-8bf4-b425a8c9a3bc`

```text
R – Risikofaktoren: {{Risikofaktoren+:keine bekannt|Rauchen|Diabetes|Hypertonie|Adipositas|Schwangerschaft}}.
```

**Kategorie Maßnahmen**

##### Monitoring

`8deffdd7-8585-48a2-bda7-46942c0d014d`

```text
Monitoring {{Monitoring+?:SpO2|EKG|NIBP}} angelegt.
```

##### Venenzugang

`5479b531-9eca-4e22-82bc-24bec2f2ea7e`

```text
Venenzugang und Medikamente:
{{Aufklärung:*Patient wurde über mögliche Folgen des Zuganges sowie des zu gebenden Medikamentes aufgeklärt und ist mit der Maßnahme einverstanden.|Aufklärung nicht möglich, da Patient nicht ansprechbar.}}
Größe: {{Größe Venflon:Venflon Blau|Venflon Pink|Venflon Grün|Venflon Orange|Venflon Grau}}, 
Ort: {{Ort:Handrücken Links|Handrücken Rechts|Ellenbeuge Links|Ellenbeuge Rechts|Unterarm Links|Unterarm Rechts}}, 
Krankheitsbild: {{Krankheitsbild?:@kb2}}, 
Medikamente (Arzneimittelliste 2): {{Medikamente:@al2}}, 
Dosis: {{Dosis?}}.
```

##### Medikamente Arzneimittelliste 1

`58a82a55-4771-4420-8e4c-9f7a83fc0623`

```text
Medikamente nach Arzneimittelliste 1:
{{Aufklärung:*Patient wurde über die Maßnahme sowie mögliche Folgen des zu gebenden Medikamentes aufgeklärt und ist mit der Maßnahme einverstanden.|Aufklärung nicht möglich, da Patient nicht ansprechbar.}}
Krankheitsbild: {{Krankheitsbild?:@kb1}}, 
Medikamente: {{Medikamente:@al1}}, 
Dosis: {{Dosis?}}.
```

##### Medikamente Arzneimittelliste 2 (ohne Venenzugang)

`d1a31d25-b137-4eee-a1ce-4197e8570d05`

```text
Medikamente nach Arzneimittelliste 2 (ohne Venenzugang):
Venenzugang nicht möglich.
{{Aufklärung:*Patient wurde über die Maßnahme sowie mögliche Folgen des zu gebenden Medikamentes aufgeklärt und ist mit der Maßnahme einverstanden.|Aufklärung nicht möglich, da Patient nicht ansprechbar.}}
Krankheitsbild: {{Krankheitsbild?:@kb2}}, 
Medikamente: {{Medikamente:@al2}}, 
Dosis: {{Dosis?}}.
```

**Kategorie Verlauf**

##### Verlauf

`0b3501ff-c095-467e-b5ac-d9b3fed2ff40`

```text
Verlauf: {{Zustand:*Pat. zeigt sich zu jeder Zeit stabil|Zustand gebessert|Zustand verschlechtert}}, {{Transport:*komplikationsloser Transport|Transport mit Komplikationen (siehe Freitext)}}, {{Übergabe:*Zustand unverändert bei Übergabe|Zustand gebessert bei Übergabe|Zustand verschlechtert bei Übergabe}}.
```

**Kategorie Transport**

##### Transportverweigerung

`6e0c99c7-403a-4d38-91ec-8f858759ec03`

```text
Pat. {{Entscheidung:lehnt den Transport nach ausführlicher Aufklärung über mögliche Folgen ab|wird nach ausführlicher Aufklärung über mögliche Folgen vor Ort belassen}}. Pat. geht selbstständig {{Geht selbstständig?:zum Hausarzt|ins Krankenhaus}}.
```

**Kategorie Wintersport**

##### Wintersport – Hergang

`a9443177-1f3a-4927-8960-aa684b2f6d82`

```text
Pat. ist beim {{Sportart:*Skifahren|Snowboarden|Rodeln|Skitourengehen}} {{Hergang:*gestürzt|mit einer anderen Person zusammengestoßen|gegen ein Hindernis geprallt}} und hat sich dabei {{Verletzungsmuster+:eine Knieverletzung|eine Rückenverletzung|eine Kopfverletzung mit V.a. Commotio cerebri|eine Schnittwunde|eine Hüftverletzung|eine Schulterverletzung|eine Prellung}} zugezogen, Helm {{Helm?:getragen|nicht getragen}}, Unfallzeit ca. {{Unfallzeit?}} Uhr. Übernahme {{Übernahme?:von der Pistenrettung an der Talstation|von der Pistenrettung|an der Talstation|im Skigebiet|in der Unterkunft}}.
```

##### Wintersport – ABC

`65122c7a-3a28-4260-b062-de0af10c81fd`

```text
ABC: {{ABC?:*stabil|auffällig}}, A – Atemwege: {{Atemwege?:frei|gefährdet|verlegt}}, B – Atmung: {{Atmung?:unauffällig|Dyspnoe|Tachypnoe|Bradypnoe}}, AF {{AF?:#}}/min, SpO2 {{SpO2?:#}} %, C – Kreislauf: {{Kreislauf?:stabil|instabil}}, RR {{RR?}} mmHg, HF {{HF?:#}}/min, Haut: {{Haut?:rosig, warm, trocken|blass|kaltschweißig|zyanotisch}}, Rekap.-Zeit {{Rekap?:< 2 s|> 2 s}}.
```

##### Wintersport – D

`3d840a47-57d3-46b2-bc4d-95938c9cbb23`

```text
D – Neurologie: {{D?:*stabil|auffällig}}, Bewusstsein: {{Bewusstsein?:wach und orientiert|wach, teilweise orientiert|desorientiert|somnolent|bewusstlos}}, GCS – Augen öffnen: {{Augen öffnen?:Spontan (4 Punkte)|auf Ansprache (3 Punkte)|auf Schmerzreiz (2 Punkte)|kein Öffnen (1 Punkt)}}, Verbal: {{Verbal?:orientiert (5 Punkte)|desorientiert (4 Punkte)|einzelne Worte (3 Punkte)|sinnlose Laute (2 Punkte)|keine (1 Punkt)}}, Motorisch: {{Motorisch?:auf Aufforderung (6 Punkte)|gezielte Bewegung (5 Punkte)|ungezielte Bewegung (4 Punkte)|Beugesynergismen (3 Punkte)|Strecksynergismen (2 Punkte)|keine (1 Punkt)}}, GCS gesamt: {{GCS?:=Summe}} Punkte, Pupillen: {{Pupillen?:isokor, mittelweit und lichtreaktiv|anisokor|lichtstarr}}, Extremitäten: {{Extremitäten?:alle vier frei beweglich|eingeschränkt beweglich}}, {{Paresen?:keine Paresen|Paresen}}, {{Intoxikation?:keine Intoxikation|V.a. Intoxikation}}, BZ {{BZ?}} mg/dl. Bewusstlosigkeit {{Bewusstlosigkeit?:verneint|kurzzeitig|fraglich}}, Amnesie {{Amnesie?:verneint|vorhanden}}, {{Zeichen CC+?:Kopfschmerzen|Übelkeit|Erbrechen|Schwindel|Sehstörungen}}.
```

##### Wintersport – E

`6f4e8dc4-e356-4135-bc33-2b4fb4914732`

```text
E – Exposure: TNC {{TNC:durchgeführt|nicht durchgeführt}}, {{Weitere Verletzungen?:keine weiteren Verletzungen|weitere Verletzungen (siehe Freitext)}}. Befund: {{Befund+?:Schmerzen|Schwellung|Fehlstellung|Instabilität|Bewegungseinschränkung|nicht belastbar|Prellmarke|Blutung}}, Seite: {{Seite?:links|rechts|beidseits}}, Lokalisation: {{Lokalisation?}}, DMS: {{DMS?:intakt|eingeschränkt}}, Schmerz NRS {{NRS?:0|1|2|3|4|5|6|7|8|9|10}}.
```

##### Wintersport – SAMPLER

`3effe123-2c57-4df4-ad8a-a242548f9c06`

```text
S – Symptome: {{Symptome?}}, 
A – Allergien: {{Allergien+?:keine bekannt|Penicillin|Pflaster|Latex|Kontrastmittel|Gräser}}, 
M – Dauermedikation: {{Dauermedikation?:@med}}, 
P – Vorerkrankungen: {{Vorerkrankungen?:@dx}}, 
L – Letzte Mahlzeit: {{Letzte Mahlzeit?}}, 
E – Ereignis: {{Ereignis?:siehe Hergang}}, 
R – Risikofaktoren: {{Risikofaktoren+?:keine bekannt|Rauchen|Diabetes|Hypertonie|Adipositas|Schwangerschaft}}, 
SAMPLER {{SAMPLER?:nicht abgefragt}}.
```

##### Wintersport – Maßnahmen und Transport

`c6069e38-e4d3-4393-b73e-f4be7711abac`

```text
Maßnahmen: {{Maßnahmen Wintersport+:*keine Maßnahmen erforderlich|Kühlung|Schienung|Vakuummatratze|Wundversorgung|Druckverband|steril abgedeckt|Wärmeerhalt}}. Pat. {{Arzt/Sportclinic abgelehnt?:lehnt den empfohlenen Transport zum Arzt bzw. in die Sportclinic nach Aufklärung ab und wünscht den Transport ins Krankenhaus|lehnt den empfohlenen Transport zum Arzt bzw. in die Sportclinic wegen der Kosten der privaten Behandlung nach Aufklärung ab und wünscht den Transport ins Krankenhaus}}. Pat. wird zur weiteren Abklärung {{Transportart:*sitzend|liegend|im Tragstuhl}} {{Transportziel:*zum Arzt|in die Sportclinic|ins Krankenhaus}} gebracht.
```

#### Änderungsprotokoll

**2026-12-01** (auf Bitte, per SQL in der echten Datenbank, danach per Prüfsumme kontrolliert):
- C – Kreislauf: „Kreislauf“ jetzt Einfachauswahl (stabil / instabil / Schock)
- E – Exposure: „. Maßnahmen:“ statt „, Maßnahmen:“; Lagerung optional und als „, Lagerung: …“ hinter den Maßnahmen, Optionen kleingeschrieben; „TNC – Traumacheck“ mit Gedankenstrich
- B – Belüftung: „seitengleich / nur linke Seite / nur rechte Seite“ kleingeschrieben
- D – Neurologie: „Schmerzen NRS“ statt „Schmerzen VAS“ (Skala 0–10 wie in den eingebauten Vorlagen)
- E – Ereignis: „E – Ereignis: siehe Notfallgeschehen.“
- A – Atemwege: „i-gel“ ohne ®
- Erster Eindruck: Windows-Zeilenenden entfernt, Text unverändert
- Preset „ABCDE Mit Arzneimittellisten“ → „ABCDE mit Arzneimittellisten“
- Team „Standart Textbausteine“ → „Standard Textbausteine“
- Arzneimittellisten: alte Einträge „Stesolid Rektiole“ (Liste 1) und „Sedacoron 150 mg/3 ml i.v.“ (Liste 2) gelöscht, siehe 8.4

**2026-12-01, zweiter Schritt:**
- B – Belüftung: Auskultation entfernt (macht im Rettungsdienst in der Regel nur der Arzt)
- Monitoring in allen drei Presets: neu in „ABCDE mit Arzneimittellisten“ und „ABCDE Belassung/Transportverweigerung“, jeweils nach TNC
- Entscheidungen: Schmerzskala überall NRS (in der Datenbank kommt „VAS“ nirgends mehr vor). Die Presets bleiben je Arzneimittelliste getrennt, „Liste 2 (ohne Venenzugang)“ kommt nicht zusätzlich in „ABCDE mit Arzneimittellisten“. „GCS siehe Auswertung“ in D – Neurologie bleibt.
- Eingebaute Vorlage „B – Belüftung“ (`TEMPLATES` in `webapp/compose.js`) ebenfalls ohne Auskultation, App-Version 0.48
- Eigene Kopien der alten Vorlage B bei 5 Benutzern: Auskultation ebenfalls entfernt (nur dieser Teil, sonst unverändert). In der Datenbank enthält kein Baustein mehr eine Auskultation.

**2026-12-01, Wintersaison:** neues Preset **„Wintersport“** für Ski-, Snowboard- und Rodelunfälle, bei denen meist keine Werte erhoben werden und der Patient zum Arzt gebracht wird. Neu sind die Bausteine *Wintersport – Hergang*, *Wintersport – Befund* und *Wintersport – Maßnahmen und Transport* (Kategorie „Wintersport“). Dazu kommen *Monitoring* und *Verlauf* aus dem Team.
- Pflicht ist nur „Verletzung“, alles andere ist vorausgewählt (Skifahren, gestürzt, wach und orientiert, kreislaufstabil, keine Maßnahmen, sitzend zum Arzt) oder optional und fällt leer weg.
- Bei V.a. Commotio cerebri gibt es eigene optionale Felder (Bewusstlosigkeit, Amnesie, Zeichen) und für die Ausnahme den Satz „Pat. lehnt den empfohlenen Transport ins Krankenhaus nach Aufklärung ab …“.
- Fachlich zu prüfen: die ergänzten Optionen (Schulterverletzung, Prellung, Skitourengehen, Befund- und Maßnahmen-Listen) und der Wortlaut des Ablehnungssatzes.
- Für die Saison in der App unter *Bausteine → 📋 Protokollvorlagen* mit ☆ als 📋-Vorlage wählen (Einstellung je Benutzer).

**2026-12-01, Wintersport nach ABCDE:** neue Bausteine *Wintersport – ABC*, *Wintersport – D* und *Wintersport – SAMPLER*. Aus *Wintersport – Befund* wird *Wintersport – E (Verletzung)* mit TNC. Das Preset hat jetzt die Reihenfolge Hergang → ABC → D → E → SAMPLER → Monitoring → Maßnahmen und Transport → Verlauf.
- ABC und D: „stabil“ vorausgewählt, bei „auffällig“ voll ausfüllbar. In D stehen auch die Commotio-Felder (vorher in Befund). Die Vitalwerte sind von Befund nach ABC gewandert.
- E: TNC ist Pflicht **ohne** Vorauswahl („durchgeführt“ soll nie aus Versehen im Protokoll stehen), optional „keine weiteren Verletzungen“.
- SAMPLER: alle Punkte optional, „SAMPLER nicht abgefragt“ als letzte Option der Karte.
- Pflicht im ganzen Preset: nur Verletzung und TNC.
- *Wintersport – D*: GCS wie im Baustein „GCS“ mit Beschreibung und Punkten (Augen öffnen, Verbal, Motorisch, alle optional), die Summe rechnet die App (`GCS gesamt: … Punkte`). Vorher war es eine einfache Auswahl 15–3.
- *Wintersport – Maßnahmen und Transport*: „Krankenhaus abgelehnt“ ersetzt durch **„Arzt/Sportclinic abgelehnt“** (optional, mit oder ohne Grund „wegen der Kosten der privaten Behandlung“), der Satz steht jetzt vor dem Transport. Neues Transportziel „in die Sportclinic“. Hintergrund: Bei Wintersportverletzungen wird der Arzt vor Ort empfohlen, der ist meist privat und nicht jeder hat eine passende Versicherung. Für die seltene Commotio ohne Krankenhaus gibt es keinen eigenen Satz mehr, dafür den Team-Baustein *Transportverweigerung*.
- In der App unter „Was ist neu“ als **Version 0.49** angekündigt (`NEWS` in `webapp/support.js`).

**2026-12-16, Wintersport: Verletzungsmuster und SAMPLER untereinander:**
- *Wintersport – Hergang*: neues Pflichtfeld **Verletzungsmuster** (die bisherige Auswahl „Verletzung“ aus E), damit man beim Lesen sofort den Überblick hat: „… gestürzt, mit Helm. Verletzungsmuster: Knieverletzung. Übernahme …“.
- *Wintersport – E* (vorher „E (Verletzung)“): „E – Exposure: TNC …“ zuerst (Pflicht), danach optional die Details „Befund: …, Seite: …, Lokalisation: …, DMS: …, Schmerz NRS …“.
- *Wintersport – SAMPLER*: jeder Buchstabe in einer eigenen Zeile (Zeilen enden mit `, `, leere Zeilen fallen weg), „SAMPLER nicht abgefragt“ als eigene letzte Zeile.
- Dafür App-Version **0.50**: `fillTemplate` entfernt einen Zeilenumbruch am Textanfang, wenn die ersten Zeilen weggefallen sind (sonst wäre eine leere Zeile getippt worden). Angekündigt unter „Was ist neu“.
- Danach: Das Verletzungsmuster steht im ersten Satz statt als eigener Satz „Verletzungsmuster: …“: „Pat. ist beim Skifahren gestürzt und hat sich dabei eine Knieverletzung zugezogen, Helm getragen.“ Die Optionen haben dafür einen Artikel („eine Knieverletzung“), die Commotio heißt „eine Kopfverletzung mit V.a. Commotio cerebri“, Helm „getragen / nicht getragen“ statt „mit / ohne Helm“.

#### Offene Fragen

Keine.

### 8.2 Eingebaute Vorlagen (`TEMPLATES`)

Vollständiger Text in `webapp/compose.js`. Übersicht (opt. = optional, sonst Pflichtfeld):

| Kategorie | Titel | Felder |
|---|---|---|
| ABCDE | c – Kritische Blutung | Kritische Blutung (Auswahl), HWS (Auswahl), Maßnahmen c (Mehrfach) |
| ABCDE | A – Atemwege | Atemwege (Auswahl), Maßnahmen A (Mehrfach) |
| ABCDE | B – Belüftung | Atmung (Auswahl), AF (Zahl), SpO2 (Zahl), Maßnahmen B (Mehrfach) |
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

### 8.4 Arzneimittellisten (Datenbank)

Quelle: Arzneimittelliste RD Tirol 2022, fachlich geprüft (Migrationen `…_arzneimittellisten*.sql`), gepflegt von den App-Admins in der App. Stand der Datenbank am 2026-12-01, alle Einträge freigegeben. Neu auslesen:

```sql
select list, indication, name, approved from public.drug_list_entries order by list, indication, name;
```

**Liste 1** (`@al1` / `@kb1`)

| Krankheitsbild | Medikamente |
|---|---|
| Akuter Bronchospasmus | Berodualin Inhalationslösung |
| Akutes Koronarsyndrom | Aspro Classic 320 mg p.o. |
| Bestehender zerebraler Krampfanfall | Midazolam 5 mg/ml nasal über MAD · Stesolid Rektiole 5 mg · Stesolid Rektiole 10 mg |
| Fieber mit Krampfanfall bei Kindern | Paracetamol Supp. 125 mg rektal · Paracetamol Supp. 250 mg rektal |
| Schwellung der oberen Atemwege | Suprarenin 1 mg/ml über Verneblermaske |
| Schwere allergische Reaktion | EpiPen 0,15 mg i.m. · EpiPen 0,3 mg i.m. · Suprarenin 1 mg/ml i.m. |

**Liste 2** (`@al2` / `@kb2`)

| Krankheitsbild | Medikamente |
|---|---|
| Allergische Reaktion | Dibondrin 30 mg i.v. |
| Atem-Kreislauf-Stillstand | Amiodaron 150 mg i.v. · Amiodaron 300 mg i.v. · Suprarenin 1 mg/ml i.v. |
| Bestehender zerebraler Krampfanfall | Midazolam i.v. |
| Hypoglykämie | Glucose 33 % i.v. |
| Hypovolämie | ELO-Mel isoton i.v. |
| Schwere allergische Reaktion | Dibondrin 30 mg i.v. · ELO-Mel isoton i.v. · Prednisolon i.v. |
| Starke Schmerzen | Paracetamol 10 mg/ml i.v. · Penthrox Inhaler |

**Bereinigt am 2026-12-01:** Die alten Einträge „Stesolid Rektiole“ (ohne Dosis) und „Sedacoron 150 mg/3 ml i.v.“ standen unverändert neben der Korrektur aus `20261028200000_arzneimittellisten_korrektur.sql`. Deren `delete`-Befehle waren offenbar nie gelaufen, oder die Startdaten-Migration wurde danach noch einmal ausgeführt. Sie wurden mit denselben Bedingungen wie in der Korrektur-Migration gelöscht. **Achtung:** Wird `20261028180000_arzneimittellisten.sql` erneut ausgeführt, kommen sie wieder. Danach immer auch die Korrektur-Migration ausführen.

## 9. Ablauf im Chat (Checkliste für Claude)

Den vollständigen Ablauf mit SQL-Vorlagen und Fallstricken enthält der Projekt-Skill **`protopilot-bausteine`** (`.claude/skills/protopilot-bausteine/SKILL.md`). Claude Code lädt ihn automatisch, wenn es um Bausteine oder Presets geht.

**Prüfwerkzeug** `tools/baustein-check.mjs`: rechnet Bausteine mit dem echten App-Code (`fillTemplate` aus `webapp/compose.js`, Zeichenprüfung aus `webapp/app.js`) durch, ohne Browser und ohne Datenbank. Es zeigt Felder, den getippten Text (Vorauswahl, Minimal, Alles, eigene Werte) und die md5-Prüfsumme und meldet Reste wie „Lagerung: .“, doppelte Leerzeichen, uneinheitliche Feldnamen und Zeichen, die der Dongle nicht tippt (Exit-Code 1 bei Fehlern).

```bash
node tools/baustein-check.mjs "Pat. {{Bewusstsein:*wach|somnolent}}."   # ein Text
node tools/baustein-check.mjs --werte '{"AF":"18"}' "AF {{AF:#}}/min"     # mit eigenen Werten
node tools/baustein-check.mjs --json entwurf.json                          # Liste, Datenbank-Zeilen oder Sicherung
node tools/baustein-check.mjs --vorlagen                                   # alle eingebauten Vorlagen
node tools/baustein-check.mjs --doku team.json                             # Markdown für Abschnitt 8.1
```

1. **Ist-Stand holen:** Abschnitt 8 lesen, bei Bedarf mit den Abfragen aus 8.1 und 8.4 auffrischen (Supabase-Connector, Projekt `kplefdmhbnztaelsslka`, nur `SELECT`). Ohne Connector: Export aus der App vom Menschen.
2. **Ziel klären:** eigene, Team- oder Standard-Bausteine? Weg A, B, C oder D (Abschnitt 7)?
3. **Entwurf zeigen**, je Baustein:
   - Titel, Kategorie und Text in einem Codeblock, zum direkten Einfügen
   - Feldliste (Name, Art, Pflicht/optional, Vorauswahl)
   - getippter Text mit Vorauswahl und mit typischen Werten, nach den Regeln aus Abschnitt 5 (mit `tools/baustein-check.mjs` geprüft, keine Fehler)
4. **Medizinisches** (Optionen, Scores, Dosierungen, Maßnahmen) als „fachlich prüfen“ kennzeichnen. Keine Medikamentenlisten erfinden.
5. **Ausliefern** über den vereinbarten Weg. In die echte Datenbank schreibt Claude nur auf ausdrückliche Bitte und nach Bestätigung des genauen SQL (`CLAUDE.md`).
   - SQL zum Ausführen immer **vollständig** zeigen, nie mit `…` gekürzt: Menschen kopieren es in den SQL-Editor. Eine Kurzfassung nur als Tabelle „vorher/nachher“ zeigen, nicht als SQL-Block.
   - Änderungen an Bausteinen mit `md5(body) = '<gelesener Stand>'` absichern, alles in **einer** Anweisung (alles oder nichts), vorher Trockenlauf mit `SELECT`, danach Prüfsummen vergleichen.
   - Danach Abschnitt 8 aktualisieren (Bestand mit `--doku`, Änderungsprotokoll).
6. **Diese Datei aktualisieren**, wenn sich Bestand oder Regeln ändern (Abschnitt 8 mit Datum).
