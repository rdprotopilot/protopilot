# Neugestaltung der Infoseite protopilot.at

Stand 31.12.2026 · Status: **freigegeben und umgesetzt** (Branch `claude/relaxed-pascal-vm6f16`, Abweichungen unter „Umsetzung“)

Vorlage zum Ansehen: [`2026-12-31-infoseite-neugestaltung/entwurf.html`](2026-12-31-infoseite-neugestaltung/entwurf.html) (Richtung C, darunter zum Vergleich A und B). Die Datei lokal im Browser öffnen. Sie lädt ihre Schriften von Google, das gilt nur für den Entwurf, nicht für die echte Seite.

## Worum es geht

Die Infoseite `website/` erklärt Kolleginnen und Kollegen im Rettungsdienst, was ProtoPilot ist, und soll sie überzeugen, es auszuprobieren. Die jetzige Seite wirkt langweilig und „nach KI gemacht“:

- Pill-Etikett über der Überschrift, ein farbiges Wort in der Überschrift;
- acht gleiche Karten mit gleichem Radius und Schatten;
- jeder Abschnitt im selben Takt;
- schräges Handy mit schwebendem Abzeichen, Häkchenreihe.

Kollegen fragen meistens zwei Dinge:

1. **Wie funktioniert das alles, vor allem die Bausteine?**
2. **Wie verbinde ich den Stick?**

Die neue Seite beantwortet genau das. Bewegung setzt sie nur dort ein, wo sie die Funktion zeigt. Dazu kommen echte Fotos vom Stick.

## Ziele

- Wer die Seite einmal durchscrollt, hat den Ablauf verstanden: einstecken, am Handy oder Tablet antippen, senden.
- Bausteine kann man auf der Seite selbst ausprobieren (antippen, der Satz ändert sich).
- Das Verbinden mit dem Stick ist mit den LED-Zuständen erklärt, samt Voraussetzungen (Android/Chrome, iPhone/iPad mit Bluefy, Zielgerät mit USB und deutschem Layout).
- Der Stick ist als echtes Foto zu sehen, oben groß und beim Preis mit Etui.
- Ein paar Übergänge, die man bemerkt (Ablauf beim Scrollen, Stick schiebt sich herein), ohne dass die Seite zappelt.
- Alle Fakten der jetzigen Seite bleiben erhalten, jeder an einer Stelle (Zuordnung unten).

## Nicht-Ziele

- Keine Änderung an der Web-App. Insbesondere kein neuer Direktlink in die Vorschau; die Seite verweist auf den vorhandenen Knopf „Vorschau ansehen“ auf der Anmeldeseite.
- Kein neues Vorschaubild für WhatsApp & Co. (`img/vorschau.png` bleibt), kein neues Logo oder Favicon.
- Keine neuen Inhalte zu Medizin, Vorlagen oder Medikamenten. Der Beispieltext stammt aus den echten Bausteinen A und B (`docs/BAUSTEINE.md`).
- Kein Umbau von Impressum und Datenschutz über das Aussehen hinaus.

## Darf nicht passieren

- Die Seite lädt etwas von fremden Servern, setzt Cookies oder braucht JavaScript. Die Datenschutzerklärung sagt ausdrücklich „keine externen Schriften“.
- Ohne Unterstützung für Scroll-Animationen (z. B. Firefox) oder mit „Bewegung reduzieren“ fehlt Inhalt oder ist verdeckt. Dann muss der fertige Zustand vollständig lesbar dastehen.
- Am Handy wird die Seite seitlich breiter als der Bildschirm.
- Der Hinweis „Du dokumentierst, ProtoPilot schreibt.“ (nur Erhobenes dokumentieren, keine medizinischen Entscheidungen) fällt weg.
- Alte Sprungadressen (`#so-gehts`, `#funktionen`, `#datenschutz`, `#bezug`, `#fragen`) führen ins Leere.

## Rahmen

- Statische Seite für das Webhosting bei Hetzner. Ein Mensch lädt sie per FTP hoch (`website/README.md`). Ein Merge nach `main` stellt sie also noch nicht online.
- Nur HTML und CSS, wie bisher. Was sich bewegt oder antippen lässt, ist reines CSS.
- Texte auf Deutsch, Anrede „du“, Tonfall wie bisher.
- `impressum.html`, `datenschutz.html` und `404.html` teilen sich `style.css` und müssen nach dem Umbau weiter gut aussehen.
- Heller und dunkler Modus (`prefers-color-scheme`), wie bisher.
- Die Seite wird oft am Handy geöffnet (Link im Chat), Breite ab 320 px.

## Ansätze

**Gestaltung.** Drei Richtungen als Entwurfsseite gezeigt:

- **A Vorführung:** dunkle Bühne, der Ablauf läuft als Schleife von 12 s.
- **B Protokollbogen:** die Seite als Formular, das sich beim Scrollen ausfüllt.
- **C Schritt für Schritt:** großes Foto, dann spielt der Ablauf beim Scrollen in drei Schritten ab.

Gewählt ist **C**, mit dem Wunsch „Zusammenstellen am Handy oder Tablet“. Deshalb wird in der Szene das Handy zum Tablet. A erklärt weniger gründlich. B ist originell, liest sich aber eher wie ein Formular als wie eine Einladung.

**Umsetzung** (meine Wahl, bitte beim Lesen prüfen):

1. **`website/` direkt neu bauen, auf dem Branch, gleiche Dateinamen. Empfohlen.** Kein Werkzeug kommt dazu, das Hochladen bleibt wie gewohnt. Alte Bilder, die wegfallen, löscht man beim Hochladen am Server.
2. Neue Seite neben der alten (`neu.html`) und später tauschen. Damit könnte man online testen, bevor man umschaltet. Allerdings gibt es dann zwei Seiten zu pflegen, und `neu.html` wäre öffentlich auffindbar.
3. Ein Seitengenerator (Templates für Kopf und Fuß). Er spart bei vier Seiten kaum etwas, bringt aber einen Build-Schritt, und den gibt es im Projekt bewusst nicht.

## Aufbau der Seite

Skizze (Desktop; am Handy alles untereinander, Foto jeweils über dem Text):

```
┌ Kopf: Logo · So geht's · Bausteine · Stick verbinden · Bezug · Fragen · [Web-App öffnen] ┐
│ HELLGRAU   Drei Handgriffe,              [ Foto: Stick, groß, freigestellt ]              │
│            dann steht's drin.                                                            │
│            Text · [Stick anfragen]                                                       │
├ NACHT (Petrol dunkel), bleibt beim Scrollen stehen ───────────────────────────────────────┤
│  1 Einstecken / 2 Antippen / 3 Senden     [ Szene: Laptop, Stick, Handy → Tablet ]        │
├ HELL ─────────────────────────────────────────────────────────────────────────────────────┤
│  So funktionieren Bausteine     [ Karte „B – Belüftung“ zum Antippen, Satz darunter ]     │
│  sechs kurze Punkte in zwei Reihen                                                       │
├ MINT ─────────────────────────────────────────────────────────────────────────────────────┤
│  Stick verbinden: drei gezeichnete Sticks mit LED · Voraussetzungen · ohne Internet       │
├ HELL ─────────────────────────────────────────────────────────────────────────────────────┤
│  Sicher und datensparsam: drei Punkte · Hinweis „Du dokumentierst …“                      │
├ HELLGRAU ─────────────────────────────────────────────────────────────────────────────────┤
│  [ Foto: Stick, Etui, Karte, breit ]                                                     │
│  Probier's auf deiner nächsten Schicht.   Preis · [E-Mail schreiben] · info@protopilot.at │
├ HELL ─────────────────────────────────────────────────────────────────────────────────────┤
│  Häufige Fragen (aufklappbar)                                                            │
└ Fuß: © · privates Projekt · Impressum · Datenschutz ──────────────────────────────────────┘
```

### Kopf

- Logo links, rechts der Knopf „Web-App öffnen“ (→ `/app`). Die Unterseiten behalten statt der Sprunglinks den Knopf „Zur Startseite“.
- Dazwischen Sprunglinks, ab 1040 px sichtbar, darunter ausgeblendet.
- Der Kopf liegt auf dem hellgrauen Grund der ersten Fläche; die erste Fläche beginnt also schon hinter dem Kopf.
- Nicht klebend. Die Szene darunter braucht die ganze Bildschirmhöhe.

### Start (`#inhalt`)

- Überschrift „Drei Handgriffe, dann steht's drin.“
- Text: „Der Stick schreibt dein Protokoll ins Dokumentationsprogramm. **Zusammenstellen tust du es am Handy oder Tablet.**“
- Knopf „Stick anfragen“ (→ `#bezug`).
- Rechts das Stick-Foto, etwa so breit wie die Textspalte. Fläche in `#e9eceb`, der Farbe des freigestellten Fotos.
- Kein Etikett über der Überschrift.
- `<title>` und Beschreibung bleiben „ProtoPilot – Dein Pilot fürs Protokoll“.

### So geht's (`#so-gehts`)

So wie im Entwurf.

**Schritttexte:**
- **1 Einstecken:** Den Stick ans Tablet oder an den PC stecken. Er meldet sich wie eine Tastatur, installiert wird nichts.
- **2 Antippen:** In der Web-App am Handy oder Tablet Bausteine antippen und Werte eintragen. Dazwischen Freitext tippen oder diktieren.
- **3 Senden:** Am Zielgerät ins Textfeld klicken und in der App auf „Alles senden“ tippen. Der Stick schreibt das Protokoll, samt Umlauten.

**Szene** (gezeichnet, `aria-hidden`):
- Laptop mit dem Fenster „Einsatzdokumentation“ und einem Feld „Befund“.
- Der Stick (gezeichnet im Blau des echten Gehäuses, mit Platine und Öse) rutscht seitlich hinein. Die LED blinkt blau und wird dann grün.
- Das Handy kommt dazu. Ein Auswahlknopf wird angetippt, die Werte AF 14 und SpO2 97 erscheinen.
- Das Handy wird breiter zum Tablet (zweispaltig), dann wird „Alles senden“ gedrückt.
- Orange Funkpunkte fliegen zum Stick, das Handy geht aus dem Bild.
- Der Text erscheint Zeichen für Zeichen im Laptop, die LED flackert grün.

**Text im Laptop** (aus `docs/BAUSTEINE.md`, gekürzt auf A und B ohne O2):
1. „Pat. sitzend im Wohnzimmer angetroffen, ansprechbar.“
2. „A – Atemwege: frei und sicher, keine Rötung oder Schwellung, Atmung vorhanden. Maßnahmen: keine Interventionen notwendig.“
3. „B – Belüftung: Atmung unauffällig, keine Zyanose, AF 14/min, Atemtiefe normal, SpO2 97 %, kein Einsatz der Atemhilfsmuskulatur, Brustkorbhebung: seitengleich. Maßnahmen: keine Interventionen notwendig.“

### Bausteine (`#funktionen`)

- Überschrift „So funktionieren Bausteine“.
- Text: „Ein Baustein ist ein Satz mit Lücken. Du tippst an, was zutrifft, und ProtoPilot setzt den Satz zusammen. Probier's gleich hier aus.“
- **Karte „B – Belüftung“ zum Antippen:**
  - Atmung: unauffällig / Dyspnoe / Tachypnoe / Bradypnoe.
  - Maßnahmen B: keine Interventionen notwendig / O2-Gabe / assistierte Beatmung.
  - Darunter der fertige Satz; der gewählte Teil ist hervorgehoben.
  - Hinweis: „Gekürzt. Der echte Baustein hat noch AF, SpO2 und weitere Felder.“
- **Sechs Punkte in zwei Reihen** (Texte von der jetzigen Seite, leicht gekürzt):
  1. Protokollvorlagen
  2. Eigene Bausteine (mit Scores wie der GCS)
  3. Im Team
  4. Pflichtfelder & Rückfrage
  5. Diktat & Rechtschreibung
  6. Medikamente & Krankheiten
- Schlusszeile: „Selbst ausprobieren, auch ohne Konto: Web-App öffnen und auf „Vorschau ansehen“ tippen.“ Dazu der Knopf „Web-App öffnen“.

### Stick verbinden (`#stick`)

So wie im Entwurf:

- Text: „Einmal koppeln, danach nimmt der Stick nur noch deine Geräte an. Die LED zeigt dir, was er gerade macht.“
- **Drei gezeichnete Sticks:**
  - blinkt blau · Einstecken (eine Minute koppelbereit);
  - leuchtet grün · Koppeln („Verbinden“, „ProtoPilot“ wählen, bestätigen);
  - flackert grün · Tippen lassen.
- **Voraussetzungen:**
  - Android mit Chrome;
  - iPhone und iPad mit der kostenlosen App Bluefy;
  - Zielgerät mit USB-Anschluss und Tastaturlayout Deutsch (Österreich oder Deutschland).
- Eine Zeile „Bis zu vier Geräte, Kopplungen löschst du in der App unter Einstellungen“.
- Neu dazu: „Die Verbindung zum Stick läuft über Bluetooth und braucht kein Internet, auch nicht im Funkloch.“

### Sicherheit (`#datenschutz`)

- Überschrift „Sicher und datensparsam“ und ein Satz Einleitung („Protokolle verlassen dein Handy nur auf einem Weg: über den Stick ins Zielgerät.“).
- **Drei Punkte** (Texte von der jetzigen Seite):
  - Protokolle bleiben am Handy;
  - Nur gekoppelte Geräte (verschlüsselt);
  - Diktat mit Bedacht.
- Danach **unverändert** der Hinweis „Du dokumentierst, ProtoPilot schreibt.“ mit seinem ganzen Text.
- Link „Mehr dazu in der Datenschutzerklärung“.

### Bezug (`#bezug`)

- Fläche in `#e9eceb`, oben das Foto vom Set, breit.
- Bildunterschrift: „Stick, Etui und Karte mit QR-Code zur Anleitung“.
- Überschrift „Probier's auf deiner nächsten Schicht.“
- Text: „ProtoPilot ist gerade in der Testphase. Den Stick gibt es nur in kleiner Stückzahl und nur persönlich, zum Selbstkostenpreis von derzeit rund 60 €, einmalig und ohne Abo. Schreib eine kurze E-Mail, dann bekommst du alle Infos zum Stick und zum Zugang.“
- Knopf „E-Mail schreiben“ (`mailto:` mit dem bisherigen Betreff). Die Adresse info@protopilot.at steht zusätzlich als Text daneben.

### Fragen (`#fragen`)

Aufklappbar (`<details>`), Texte unverändert von der jetzigen Seite. Es bleiben die fünf Fragen, die weiter oben nicht schon beantwortet sind:

1. Funktioniert das mit unserem Dokumentationsprogramm?
2. Brauche ich Internet?
3. Werden Patientendaten gespeichert?
4. Kann jemand anderer über meinen Stick tippen?
5. Was kostet ProtoPilot?

Es entfallen: „Muss ich am Zielgerät etwas installieren?“ (Schritt 1), „Welche Handys und Tablets?“ (Stick verbinden) und „Kann ich eigene Bausteine anlegen?“ (Bausteine).

### Fuß

Wie bisher: © 2026 ProtoPilot · Privates Projekt ohne Verbindung zu Rettungsorganisationen oder Herstellern von Dokumentationssoftware · Impressum · Datenschutz.

### Wo die Inhalte der jetzigen Seite hinkommen

| Jetzt | Neu |
|---|---|
| Start „Dein Pilot fürs Protokoll.“, Etikett, drei Häkchen | neuer Start; Slogan bleibt im `<title>`; Häkchen-Aussagen stehen in Schritt 1, Stick verbinden und Sicherheit |
| So funktioniert's (Grafik + drei Schritte) | So geht's (Szene) |
| 8 Funktionskarten | 6 Punkte bei Bausteine; „Interaktive Bausteine“ ist die Karte zum Antippen; „Funktioniert ohne Netz“ steht bei Stick verbinden |
| So sieht's aus (3 Bildschirmfotos) | **entfällt**: Szene, Karte zum Antippen und der Hinweis auf die Vorschau zeigen die App |
| Sicherheit (4 Punkte + Hinweis) | Sicherheit (3 Punkte + Hinweis); „Nichts zu installieren“ steht in Schritt 1 |
| Bezug + „Das brauchst du“ | Bezug; „Das brauchst du“ steht bei Stick verbinden |
| 8 Fragen | 5 Fragen |

## Bewegung

Grundregel: Der Grundzustand im CSS ist immer der **fertige** Zustand. Bewegung kommt nur dazu:

- innerhalb von `@media (prefers-reduced-motion: no-preference)`;
- für Scroll-Animationen zusätzlich innerhalb von `@supports (animation-timeline: view())`.

| Wo | Was | Technik |
|---|---|---|
| Start | Stick schiebt sich leicht gedreht herein (1,1 s), Text steigt auf. Beim Weiterscrollen gleitet der Stick nach unten weg und wird kleiner | `@keyframes` beim Laden; `animation-timeline: view()`, Bereich `exit` |
| So geht's | Szene bleibt stehen (`position: sticky`, Abschnitt 330vh hoch). Die drei Schritte wechseln, die Szene spielt ab wie oben beschrieben | benannte `view-timeline` `--story`, Bereiche in % wie im Entwurf |
| Getippter Text | Zeichen für Zeichen, Schreibmarke am Absatzende | registrierte Eigenschaft `@property --p`, je Zeichen `<span style="--i:N">`, Sichtbarkeit über `round()`/`clamp()` (siehe Entwurf) |
| Bausteine | Auswahl ändert den Satz | versteckte Radioknöpfe + `:has()`; Standardtext auch ohne `:has` |
| Stick verbinden | LEDs blinken blau bzw. flackern grün | `@keyframes` in Dauerschleife |
| Bezug | Set-Foto steigt beim Hereinscrollen auf | `animation-timeline: view()`, Bereich `entry` |

Weitere Einblendungen gibt es nicht.

Die Prozentwerte der Szene stehen im Entwurf (`entwurf.html`, Abschnitt „C“ im `<style>`) und gelten als Vorlage.

**Stolperfallen aus dem Entwurf:**
- Die Kurzschreibweise `animation` setzt `animation-timeline` zurück, also `animation-timeline` danach angeben.
- `sticky` greift nur, wenn das hohe Element direkt das Elternelement ist.
- `overflow-x: clip` statt `hidden` verwenden, sonst greift `sticky` nicht.

**Ohne Bewegung muss die Szene sauber dastehen.** Im Entwurf verdeckt das Handy dann einen Teil des Laptop-Texts und ragt unten aus der Fläche (beim Umbau beheben). Ruhezustand:
- Laptop mit fertigem Text, Stick steckt, LED grün;
- das Handy steht daneben oder darunter, ohne Text zu verdecken;
- alle drei Schritte stehen untereinander.

## Fotos

**Quelle:** vier eigene Aufnahmen auf grauem Untergrund (Stick schräg, Stick von oben, Etui geschlossen, Set mit Etui, Deckel und Karte).

**Bearbeitet mit** [`tools/fotos-glaetten.py`](../../tools/fotos-glaetten.py) (Python mit Pillow und NumPy):
- Ausleuchtung herausgerechnet, Untergrund auf gleichmäßiges `#e9eceb` gebracht;
- Kratzer und Krümel entfernt, weiche Schatten am Objekt behalten;
- Farben über den Untergrund neutralisiert, leicht nachgeschärft.

**Fertige Dateien** in [`img/`](2026-12-31-infoseite-neugestaltung/img/):

| Datei | Einsatz | Größe |
|---|---|---|
| `stick-876.webp`, `stick-600.webp` | Start, `srcset` | 30 / 15 KB |
| `set-1730.webp`, `set-960.webp` | Bezug, `srcset` | 85 / 31 KB |
| `stick-oben-490.webp`, `etui-910.webp` | nicht eingeplant, Reserve | 28 / 72 KB |

**Einbau:**
- Mit `width`/`height` einbauen, das Set-Foto mit `loading="lazy"`.
- Die Ränder laufen über eine CSS-Maske weich aus. Kleine Farbabweichungen durch die WebP-Kompression (±1) sieht man dann nicht.
- Alternativtexte wie im Entwurf.

## Gestaltung

- **Farben** aus dem Logo:
  - Petrol `#0b6f6a` für Knöpfe und Hervorhebung;
  - Orange `#ffa62b` für Schrittnummern und Funkpunkte;
  - Mint `#bfe3df`, Fläche „Stick verbinden“ `#e2efec`;
  - Tinte `#10201e`, Nachtfläche `#0d2826`, Fotoflächen `#e9eceb`.
- **Gezeichneter Stick:** Gehäuse `#1e3392` (aus dem Foto gemessen), Platine `#0b2f56`, Kontakte `#e5c782`.
- **Schrift:** Schibsted Grotesk (OFL) für alles.
  - Selbst gehostet als variable WOFF2 (Gewicht 400–800), Teilmenge Latein mit Umlauten, ß, €, „“ und –.
  - Liegt unter `website/fonts/` mit der Lizenzdatei.
  - `font-display: swap`, Ersatzschrift `system-ui`.
- **Größen:** Überschrift im Start `clamp(2.5rem, …, 5.2rem)`, Fließtext 16–17 px, nichts unter 13 px, Klickflächen mindestens 44 px.
- **Dunkler Modus:**
  - Die Nachtfläche bleibt; helle und mintfarbene Flächen bekommen dunkle Gegenstücke, die Karte zum Antippen ebenso. Als Ausgangspunkt die Töne des jetzigen dunklen Modus (`#0e1414`, `#172020`, `#1f2a2a`, Text `#e6eeed`, Akzent `#3fb8ae`).
  - Fotoflächen: Die Fotos bekommen eine zweite Fassung, in der das Objekt auf den dunklen Flächenton gesetzt ist (eingebunden mit `<picture>` und `media="(prefers-color-scheme: dark)"`).
  - Zeigen sich dabei helle Säume an den Kanten, bleiben die Fotoflächen auch im dunklen Modus hell (wie ein Leuchttisch). Das ist die Rückfallebene.
  - Logo: `logo-dunkel.svg` wie bisher.
- **Unterseiten:** Impressum, Datenschutz und 404 bekommen Kopf, Fuß, Schrift und Farben der neuen Seite, Inhalt unverändert.

## Technik

- **Dateien:**
  - `website/index.html` und `website/style.css` neu, eine gemeinsame CSS-Datei für alle Seiten;
  - `website/fonts/` neu;
  - `website/img/stick-*.webp` und `set-*.webp` neu, dazu die dunklen Fassungen;
  - `website/img/app-*.webp` entfallen.
- Der getippte Text braucht ein `<span>` je Zeichen (374 Stück). Im Entwurf erzeugt sie ein kleines Skript. Für `website/index.html` einmal erzeugen und fertig einfügen, ohne Build-Schritt.
  - Wo das Erzeugungsskript liegt, entscheidet der Umsetzende (z. B. `tools/`).
  - Einen Kommentar im HTML ergänzen, wie man den Text ändert.
- **`.htaccess`:** `AddType font/woff2 .woff2` und Zwischenspeichern für Schriften (30 Tage) ergänzen. Sonst bleibt alles gleich.
- **Kopf jeder Seite:** Schrift vorladen (`<link rel="preload" as="font" type="font/woff2" crossorigin>`).
- **Ziel:** beim ersten Laden unter 400 KB insgesamt.
- **Browser:**
  - Scroll-Animationen laufen in Chrome/Edge/Android und Safari ab Version 26.
  - Firefox und ältere Browser zeigen den Ruhezustand.

## Prüfung

- **Neue Testreihe `tests/suites/85-website.test.mjs`**, läuft bei `npm run test:offline` mit. Sie prüft:
  - In allen `website/*.html` und in `style.css` gibt es kein `<script>`, keine Ressource von fremden Servern (`src`, `<link href>`, `url()`); Links mit `<a href>` nach außen sind erlaubt.
  - Jede lokal verlinkte Datei existiert.
  - Jedes `<img>` hat `alt`, `width` und `height`.
  - Bei 320, 390, 820 und 1280 px gibt es keinen seitlichen Überlauf.
  - Mit „Bewegung reduzieren“ sind alle drei Schritte sichtbar, der Laptop-Text ist vollständig und wird nicht vom Handy verdeckt.
  - Mit Bewegung (Chromium) ist die Szene beim Scrollen am Anfang, bei 22 %, 50 % und am Ende im erwarteten Zustand (Stick rutscht hinein / steckt / Handy sichtbar / Text fertig).
  - Die Karte zum Antippen ändert den Satz (Tachypnoe, O2-Gabe).
  - Die alten Anker `#so-gehts`, `#funktionen`, `#datenschutz`, `#bezug` und `#fragen` existieren.
  - Impressum, Datenschutz und 404 laden ohne Fehler.
- **Von Hand, durch einen Menschen:** echtes iPhone (Safari) und Android-Handy (Chrome). Szene, getippter Text, dunkler Modus und „Bewegung reduzieren“ ansehen. Auf dem Laptop zusätzlich Firefox.
- **Unterlagen:**
  - `website/README.md` anpassen: Dateiliste, Schriften, Fotos statt Bildschirmfotos, welche alten Dateien am Server zu löschen sind.
  - `tests/README.md`: Zeile für die neue Testreihe.

## Ablauf bis online

1. Auf dem Branch bauen, Tests grün, Screenshots ansehen.
2. Durchsicht durch euch (Entwurfsseite und echte Seite lokal).
3. Nach `main` übernehmen.
4. Ein Mensch lädt per FTP hoch:
   - neu: `fonts/`, die neuen Bilder;
   - geändert: alle `.html`, `style.css`, `.htaccess`;
   - am Server löschen: `img/app-*.webp`.

## Dem Umsetzenden überlassen

- Genaue Abstände, Breiten, Brüche bei Handy und Tablet, solange der Entwurf erkennbar bleibt.
- Die Höhe der Szene am Handy darf kürzer sein als 330vh, wenn sie sich zu lang anfühlt.
- Die kurzen Texte der sechs Bausteine-Punkte: aus den jetzigen Karten kürzen, ohne neue Aussagen.
- Wie die dunklen Fotofassungen entstehen (umgesetzt als Option `--dunkel` in `tools/fotos-glaetten.py`).
- Woher die Schrift kommt (Google-Fonts-Repository oder Fontsource), solange die Lizenz beiliegt.

## Offen

- ~~Bildunterschrift beim Set-Foto~~ geklärt (31.12.2026): Etui und Karte gehören zum Stick. Die Unterschrift lautet „Stick, Etui und Karte mit QR-Code zur Anleitung“.

## Meine Entscheidungen zum Prüfen

1. Umsetzung direkt in `website/` (Ansatz 1).
2. Die drei Bildschirmfotos der App entfallen; stattdessen ein Hinweis auf „Vorschau ansehen“ in der App.
3. Acht Funktionskarten werden sechs Punkte bei den Bausteinen; „ohne Netz“ steht bei Stick verbinden.
4. Acht Fragen werden fünf; die drei entfallenen sind weiter oben beantwortet.
5. Start nur mit „Stick anfragen“; „Web-App öffnen“ steht im Kopf.
6. Dunkler Modus mit dunklen Fotofassungen, Rückfall auf helle Fotoflächen.

## Umsetzung (31.12.2026)

Gebaut wie oben beschrieben. Beim Bauen entschieden:

- **Bildunterschrift beim Set-Foto:** zuerst weggelassen, nach der Antwort zu „Offen“ ergänzt.
- **Dunkle Fotos:** `tools/fotos-glaetten.py --dunkel 1b2524` setzt das Objekt auf den dunklen Flächenton. Untergrund, der durch Löcher (Öse, Etui) oder zwischen Objekt und Schatten zu sehen ist, wird dabei mit abgedunkelt, auch wenn er heller ist als der übrige Untergrund (Loch im Etui). Grau heißt dabei grau im Verhältnis zur Ausleuchtung, so bleibt die helle Fase am Stick stehen. Die Maske wird vor dem Hochrechnen geglättet, helle Pixel am Rand werden durchscheinend: keine Treppen an schrägen Kanten, kein harter Schnitt. Die Rückfallebene (helle Fotoflächen) war nicht nötig.
- **Szene:** Maße in `cqw` der Szenenbreite statt in % der Höhe (`--h`). So kann das Handy im Ruhezustand unter dem Laptop im Fluss stehen, ohne die übrigen Teile zu verschieben.
- **Handy:** Laptop-Text am Handy größer (`2.6cqw`), Szene dort 300vh statt 330vh hoch.
- **Überlauf:** Die Fotos ragen über ihre Spalte hinaus. `overflow-x: clip` sitzt auf Start, So geht's und Bezug.
- **Getippter Text:** Er wird mit `tools/infoseite-tipptext.mjs` zwischen den Marken `TIPPTEXT` in `website/index.html` eingesetzt. Die Testreihe prüft, dass beide zusammenpassen.
- **Bildschirmfotos:** `img/app-*.webp` sind gelöscht. Am Server müssen sie beim Hochladen von Hand entfernt werden.
