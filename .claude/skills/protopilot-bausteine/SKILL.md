---
name: protopilot-bausteine
description: Bausteine und Protokollvorlagen (Presets) von ProtoPilot anlegen, ändern, prüfen oder dokumentieren – in der echten Supabase-Datenbank (Team „Standard Textbausteine“ oder Standard-Bereich), als Sicherungsdatei oder als eingebaute Vorlage im Code. Verwenden, sobald jemand einen Baustein, eine Vorlage, ein Preset bzw. eine Protokollvorlage oder deren Felder, Optionen oder Text sehen, neu bauen, korrigieren oder umbenennen will, z. B. „bau mir eine Vorlage für …“, „bei C soll nur eine Auswahl gehen“, „Monitoring ins Preset“.
---

# ProtoPilot: Bausteine und Presets bearbeiten

Grundlage ist [`docs/BAUSTEINE.md`](../../../docs/BAUSTEINE.md): Feld-Syntax (Abschnitt 4), was getippt wird (5), Schreibregeln (6), Wege in die App (7), Ist-Stand mit IDs (8), Checkliste (9). Die Regeln aus `CLAUDE.md` gelten unverändert, vor allem: In der echten Datenbank ohne ausdrückliche Bitte nur `SELECT`, geschrieben wird erst nach Bestätigung des **genauen** SQL. Antworten auf Deutsch.

## Ablauf

1. **Vorbereiten:** `git pull`, `docs/BAUSTEINE.md` lesen (mindestens 4–9).
2. **Ist-Stand holen** (Supabase-Connector, Projekt `kplefdmhbnztaelsslka`, nur lesen):
   ```sql
   select i.id, i.kind, i.category, i.title, i.body, i.sort
   from public.items i
   where i.team_id = 'f587a775-c29f-4ccf-b94c-88c2a257aea2' and not i.deleted
   order by i.kind, i.sort;
   ```
   Für den Standard-Bereich `join public.teams t on t.id = i.team_id where t.is_standard`. Eigene Bausteine einzelner Benutzer nur auf Bitte des Besitzers lesen, nie ins Repository schreiben (es ist öffentlich). Die Zeilen als JSON in den Scratchpad legen und die Abschrift prüfen: `md5(body)` aus der Datenbank muss mit dem md5 übereinstimmen, das `tools/baustein-check.mjs` je Baustein ausgibt.
3. **Ziel klären**, falls nicht klar: Team „Standard Textbausteine“ (Standard für alle, neue Benutzer kommen automatisch hinein), Standard-Bereich, eigene Bausteine (Weg A/B in der App) oder eingebaute Vorlage `TEMPLATES` (Code-Änderung, Weg D).
4. **Entwurf bauen und prüfen.** Entwürfe als JSON-Liste `[{ "title": …, "body": …, "werte": {…} }]` in den Scratchpad schreiben, mit `werte` für typische Einsätze, und prüfen:
   ```bash
   node tools/baustein-check.mjs --json /pfad/entwurf.json
   ```
   Erst weiter, wenn **keine Fehler** gemeldet werden. Das Werkzeug lädt `fillTemplate` aus `webapp/compose.js` und zeigt den getippten Text für die Fälle Vorauswahl, Minimal (optionale Felder leer), Alles und Werte.
5. **Dem Menschen zeigen:** je Baustein Titel, Kategorie, Text (Codeblock), was Pflicht ist und getippte Beispiele aus dem Werkzeug. Medizinische Inhalte (Optionen, Scores, Maßnahmen, Formulierungen mit rechtlicher Bedeutung) ausdrücklich zur fachlichen Prüfung markieren, keine Medikamentenlisten erfinden. Was über den Auftrag hinausgeht, kennzeichnen.
6. **SQL bauen** (Vorlagen unten), **Trockenlauf** mit `SELECT` (Stand passt per md5, neue IDs frei, verwiesene Bausteine vorhanden), dann das **vollständige SQL ungekürzt** zeigen und auf „ja“ warten. Nie `…` in einem SQL-Block, der ausgeführt werden könnte.
7. **Ausführen** als **eine** Anweisung (alles oder nichts), danach nachprüfen: md5 je Eintrag = md5 aus dem Werkzeug, bei Presets alle Verweise vorhanden.
8. **Dokumentieren:** In `docs/BAUSTEINE.md` Abschnitt 8.1 ab „#### Protokollvorlagen (Presets)“ bis vor „#### Änderungsprotokoll“ ersetzen durch die Ausgabe von
   ```bash
   node tools/baustein-check.mjs --doku /pfad/team.json
   ```
   (`team.json` = aktueller, geprüfter Stand), Zahlen im Überblick anpassen, Eintrag mit Datum im Änderungsprotokoll. Sichtbare Neuerungen für alle Benutzer zusätzlich in `NEWS` (`webapp/support.js`) mit `tools/version.sh`, siehe `CLAUDE.md`. Tests (`cd tests && npm run test:offline`), auf den eigenen Branch committen und pushen. Nach `main` nur, wenn der Mensch das will.
9. **Abschluss melden:** was geändert ist, wie der Text aussieht, dass Geräte es mit der nächsten Synchronisation (spätestens 2 Minuten) bekommen und laufende Protokolle ihre Kopie behalten, offene fachliche Punkte.

## SQL-Vorlagen

Texte immer in `$t$…$t$` (kein Escaping von `'`). Neue IDs vorher erzeugen (z. B. `python3 -c "import uuid; print(uuid.uuid4())"`).

**Ändern, nur wenn noch der gelesene Stand gilt:**
```sql
with geaendert as (
  update public.items i set body = v.body
  from (values
    ('<id>'::uuid, '<md5 des gelesenen body>', $t$<neuer Text>$t$)
  ) as v(id, old_md5, body)
  where i.id = v.id and md5(i.body) = v.old_md5 and not i.deleted
  returning i.title
)
select title from geaendert;
```

**Neu im Team** (Presets: `kind` = `'protocol'`, `category` = `''`, `body` = `{"items":["<id>",…]}` in Reihenfolge, nur Bausteine aus demselben Team oder dem Standard-Bereich):
```sql
insert into public.items (id, team_id, kind, category, title, body, sort)
select v.id, 'f587a775-c29f-4ccf-b94c-88c2a257aea2'::uuid, v.kind, v.category, v.title, v.body, v.sort
from (values
  ('<id>'::uuid, 'module', '<Kategorie>', '<Titel>', $t$<Text>$t$, <sort>::float8)
) as v(id, kind, category, title, body, sort)
on conflict (id) do nothing
returning kind, title;
```
Mehrere Änderungen als CTEs in einer Anweisung zusammenfassen. `sort` bestimmt die Reihenfolge in der Liste (aktuelle Zeit in ms passt). `updated_at` setzt die Datenbank. Löschen heißt `update … set deleted = true where id = …`, nie `delete`.

**Nachprüfen:**
```sql
select i.title, md5(i.body) = v.soll as text_stimmt
from public.items i join (values ('<id>'::uuid, '<md5>')) as v(id, soll) on i.id = v.id;
```

## Fallstricke (alle schon einmal passiert)

- **Beschriftetes optionales Feld direkt nach einem Satzende** (`. Lagerung: {{Lagerung?:…}}.`) bleibt leer als „Lagerung: .“ stehen. Lösung: `, Lagerung: {{…}}` im vorigen Satz.
- **Satz nur aus beschrifteten optionalen Feldern:** Der letzte Abschnitt braucht etwas ohne Doppelpunkt (z. B. `…, SAMPLER {{SAMPLER?:nicht abgefragt}}.`), sonst bleibt bei leerer Karte die letzte Beschriftung stehen.
- **Optionales Feld mitten im Satz zwischen Leerzeichen** (`wird {{Zweck?}} {{Ziel}} gebracht`) ergibt leer ein doppeltes Leerzeichen. Lösung: fester Text oder Option eines Pflichtfelds.
- **Neuer Satz muss mit Großbuchstaben beginnen** (`. ` + Großbuchstabe trennt Sätze). Ein Satz, der mit `{{` beginnt, verschmilzt mit dem vorigen. Feste Wörter davor setzen (`Bewusstlosigkeit {{…}}`, `Pat. {{…}}.`).
- **Zeilenumbrüche trennen keine Abschnitte.** Mehrzeilige Bausteine im Stil `Beschriftung: {{…?}}, ⏎Nächste: …` bauen (so wie „Venenzugang“ oder SAMPLER im Preset „Wintersport“). Die Zeilen enden dann mit `, `. Eine Zeile wie `…}}. ⏎Nächste` oder ein Umbruch direkt hinter einem Feld verhindert das Wegfallen.
- **„stabil oder ausfüllbar“:** optionales Feld mit Vorauswahl vorne (`ABC: {{ABC?:*stabil|auffällig}}, …`), dahinter optionale Details (Schreibregel 10).
- **Zahlenfelder** nur für reine Zahlen, Blutdruck als Text.
- **Pflichtfelder ohne Vorauswahl** sperren das Senden. In „schnellen“ Presets nur das Nötigste als Pflicht. Werte, die nie aus Versehen im Protokoll stehen dürfen (z. B. „TNC durchgeführt“), ohne Vorauswahl.
- **Feld-Syntax nicht erweitern** (`CLAUDE.md`), Feldnamen ohne `{ } : | + ?`, je Baustein eindeutig.
- **Laufende Protokolle** behalten ihre Kopie, Presets verweisen per ID und nehmen immer die aktuelle Fassung.
- **Windows-Zeilenenden** aus dem SQL-Editor gleicht die App aus, neue Texte nur mit `\n`.
