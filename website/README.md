# Infoseite protopilot.at

Statische Website (HTML und CSS, ohne Skripte, Cookies oder externe Schriften) für das Webhosting bei Hetzner.

| Datei | Inhalt |
|---|---|
| `index.html` | Startseite: Start mit Foto, So geht's (Ablauf beim Scrollen), Bausteine zum Antippen, Stick verbinden, Sicherheit, Bezug, Fragen |
| `impressum.html` | Impressum (§ 5 ECG, § 25 MedienG) |
| `datenschutz.html` | Datenschutzerklärung für Website und Web-App |
| `404.html` | Seite für falsche Adressen |
| `.htaccess` | Kurzadresse `protopilot.at/app`, Sicherheits-Header, Zwischenspeichern |
| `style.css` | Aussehen und Bewegung (nur CSS), passt sich hellem und dunklem Modus an |
| `fonts/` | Schrift Schibsted Grotesk (selbst gehostet, Lizenz `OFL.txt`) |
| `img/` | Logo, Fotos vom Stick (`stick-*`, `set-*`, jeweils auch `-dunkel-`), Vorschaubild für WhatsApp & Co. |
| `favicon.svg`, `favicon.ico` | Symbol im Browser-Tab |

## Vor dem Hochladen ausfüllen

- [x] `impressum.html` und `datenschutz.html`: Name, Anschrift, Speicherdauer der Zugriffsprotokolle (7 Tage)
- [ ] Mit Hetzner den **Vertrag zur Auftragsverarbeitung** abschließen (im Hetzner-Kundenkonto), darauf verweist die Datenschutzerklärung.
- [ ] Postfach **info@protopilot.at** anlegen (Kontaktadresse in `index.html`, `impressum.html` und `datenschutz.html`).
- [x] „Was kostet ProtoPilot?“ und Bezug: nur persönlich, rund 60 € Selbstkosten (inkl. Serveranteil), einmalig, ohne Abo

## Hochladen

1. Mit einem FTP-Programm (z. B. FileZilla) verbinden. Server, Benutzer und Passwort stehen in der Hetzner-Verwaltung (konsoleH) beim Webhosting unter den FTP-Zugangsdaten.
2. In den Ordner `public_html` wechseln. Die Platzhalterseite von Hetzner dort löschen.
3. Den **Inhalt** dieses Ordners `website/` hochladen, also `index.html`, `img/`, `fonts/` usw., nicht den Ordner selbst. `.htaccess` nicht vergessen (versteckte Datei). Diese `README.md` braucht es am Server nicht.
   - Seit der Neugestaltung (Ende 2026) nicht mehr gebraucht: `img/app-protokoll.webp`, `img/app-gcs.webp`, `img/app-bausteine.webp`. Am Server löschen.
4. https://protopilot.at im Browser öffnen und mit Strg+F5 neu laden.

Ohne FTP-Programm geht es auch im Browser mit **WebFTP** in der konsoleH. Die Umleitung von `http://` auf `https://` erledigt Hetzner bereits.

## Später ändern

Die Dateien nur mit einem reinen Texteditor bearbeiten (z. B. Notepad++). Ein Web-Editor mit Vorschau wirft den Kopf der Seite (`<head>`, Verweis auf `style.css`) weg, dann fehlt das ganze Aussehen.

- **Neue Adresse der Web-App** (nach dem Umzug auf den eigenen Server): nur in `.htaccess` die Zieladresse bei `RedirectMatch` ändern. Alle Knöpfe „Web-App öffnen“ zeigen auf `/app`.
- **Datenschutz nach dem Server-Umzug:** In `datenschutz.html` den Absatz „Mit Konto“ anpassen (eigener Server statt Supabase, Standort).
- **Logo, Favicon und Vorschaubild** kommen aus dem Repository `rdprotopilot/branding` und werden dort mit `node export.mjs` neu erzeugt und hier abgelegt.
- **Name:** Kommt statt ProtoPilot ein anderer Name, „ProtoPilot“ in allen `.html`-Dateien ersetzen, im Repository `rdprotopilot/branding` in `make.py` den Schriftzug ändern und beide Skripte neu laufen lassen.
- **Fotos vom Stick** liegen auf einem gleichmäßig hellen Untergrund (`#e9eceb`, dieselbe Farbe wie die Fotoflächen in `style.css`), damit sie ohne Rand in die Seite übergehen. Neue Fotos auf grauem Untergrund aufnehmen, mit etwas Abstand zum Bildrand, und mit `tools/fotos-glaetten.py` aufbereiten (braucht Python mit Pillow und NumPy). Der Aufruf für das Foto oben auf der Startseite:
  ```sh
  python3 tools/fotos-glaetten.py stick.jpg --name stick --zuschnitt 548,440,1424,840 --breiten 876,600 --dunkel 1b2524 --ziel website/img
  ```
  Für das Set beim Bezug: `--name set --zuschnitt 110,230,1840,840 --breiten 1730,960`. Der Zuschnitt hängt vom Foto ab. `--dunkel` erzeugt die Fassung für den dunklen Modus.
- **Getippter Text im Laptop** (Abschnitt „So geht's“): In `tools/infoseite-tipptext.mjs` ändern und `node tools/infoseite-tipptext.mjs` ausführen. Das Werkzeug setzt jedes Zeichen als eigenes Element zwischen die Marken `TIPPTEXT` in `index.html`. Nicht von Hand bearbeiten.
- **Bewegung** läuft nur, wenn das Gerät nicht auf „Bewegung reduzieren“ steht. Der Ablauf beim Scrollen braucht einen Browser mit Scroll-Animationen (Chrome, Edge, Safari ab 26). Alle anderen zeigen den fertigen Zustand.
- **Prüfen:** `cd tests && npm run test:offline` enthält die Testreihe `85-website` (nur eigene Dateien, keine Skripte, kein seitlicher Überlauf, Ruhezustand, Ablauf, dunkler Modus, Unterseiten). Entwurf und Begründungen: [`docs/entwuerfe/2026-12-31-infoseite-neugestaltung.md`](../docs/entwuerfe/2026-12-31-infoseite-neugestaltung.md).
